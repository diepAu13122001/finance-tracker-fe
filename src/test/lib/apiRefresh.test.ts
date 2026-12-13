import { describe, it, expect, beforeEach, vi } from "vitest";
import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import { api, refreshSession } from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";

const user = { email: "me@test.vn", firstName: "Lười", planId: "FREE" as const };

const respond = (config: InternalAxiosRequestConfig, status: number, data: unknown): Promise<AxiosResponse> => {
  const res = { data, status, statusText: String(status), headers: {}, config } as AxiosResponse;
  return status >= 400
    ? Promise.reject(new AxiosError("fail", String(status), config, null, res))
    : Promise.resolve(res);
};

let refreshCalls = 0;
let refreshOk = true;

beforeEach(() => {
  refreshCalls = 0;
  refreshOk = true;
  useAuthStore.setState({ user, token: "old-access", refreshToken: "refresh-1" });
  // Giả lập backend: token cũ → 401; /refresh → token mới mang gói PLUS
  api.defaults.adapter = async (config) => {
    if (config.url === "/api/auth/refresh") {
      refreshCalls++;
      return refreshOk
        ? respond(config, 200, { token: "new-access", refreshToken: "refresh-2", planId: "PLUS", email: user.email, firstName: user.firstName })
        : respond(config, 400, { message: "expired" });
    }
    const auth = String(config.headers?.Authorization ?? "");
    return auth === "Bearer new-access" ? respond(config, 200, { ok: true }) : respond(config, 401, { error: "TOKEN_EXPIRED" });
  };
});

describe("Làm mới token tự động", () => {
  it("401 → làm mới 1 lần → gửi lại request với token mới, cập nhật gói", async () => {
    const res = await api.get("/api/goals");

    expect(res.data).toEqual({ ok: true });
    expect(refreshCalls).toBe(1);
    const s = useAuthStore.getState();
    expect(s.token).toBe("new-access");
    expect(s.refreshToken).toBe("refresh-2");
    expect(s.user?.planId).toBe("PLUS");
  });

  it("Nhiều request 401 cùng lúc chỉ gọi /refresh một lần", async () => {
    await Promise.all([api.get("/a"), api.get("/b"), api.get("/c")]);
    expect(refreshCalls).toBe(1);
  });

  it("Refresh token hết hạn → đăng xuất", async () => {
    refreshOk = false;
    vi.spyOn(console, "error").mockImplementation(() => {}); // jsdom không điều hướng được
    await expect(api.get("/api/goals")).rejects.toBeInstanceOf(AxiosError);
    expect(useAuthStore.getState().token).toBeNull();
    expect(useAuthStore.getState().refreshToken).toBeNull();
  });

  it("Không có refresh token → refreshSession() trả false, không gọi mạng", async () => {
    useAuthStore.setState({ refreshToken: null });
    expect(await refreshSession()).toBe(false);
    expect(refreshCalls).toBe(0);
  });
});
