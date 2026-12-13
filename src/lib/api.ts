import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";
import { notify } from "@/lib/toast";
import { useAuthStore } from "@/stores/authStore";
import { translate } from "@/i18n";
import type { PlanId } from "@/types/plans";

declare module "axios" {
  interface AxiosRequestConfig {
    /** Không thử làm mới token cho request này (vd. chính request làm mới). */
    skipAuthRefresh?: boolean;
    /** Đánh dấu request đã được gửi lại sau khi làm mới token. */
    _retried?: boolean;
  }
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:8080",
  headers: { "Content-Type": "application/json" },
  timeout: 10000,
});

// Chế độ không cần backend (npm run dev:mock). Vite loại bỏ nhánh này khỏi bản build thường.
if (import.meta.env.VITE_MOCK_API === "true") {
  api.defaults.adapter = async (config) =>
    (await import("@/mocks/mockAdapter")).mockAdapter(config);
}

// ─── Làm mới token ────────────────────────────────────────────────────────────

interface RefreshResponse {
  token: string;
  refreshToken: string;
  planId: PlanId;
  firstName: string;
  email: string;
}

let refreshing: Promise<boolean> | null = null;

/**
 * Đổi refresh token lấy access token mới (backend đọc lại gói từ DB, nên sau khi
 * nâng cấp gói token mới mang gói mới ngay). Nhiều request 401 cùng lúc chỉ gọi 1 lần.
 * Trả về false nếu không có refresh token hoặc refresh token cũng hết hạn.
 */
export const refreshSession = (): Promise<boolean> => {
  if (refreshing) return refreshing;
  const { refreshToken, user } = useAuthStore.getState();
  if (!refreshToken) return Promise.resolve(false);

  refreshing = api
    .post<RefreshResponse>("/api/auth/refresh", { refreshToken }, { skipAuthRefresh: true })
    .then(({ data }) => {
      useAuthStore.getState().setAuth(
        {
          email: data.email ?? user?.email ?? "",
          firstName: data.firstName ?? user?.firstName ?? "",
          planId: data.planId,
        },
        data.token,
        data.refreshToken,
      );
      return true;
    })
    .catch(() => false)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
};

const expireSession = () => {
  useAuthStore.getState().logout();
  notify.error(translate("misc.sessionExpired"));
  window.location.href = "/login";
};

// ─── Interceptors ─────────────────────────────────────────────────────────────

api.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().token;
    if (token && !config.skipAuthRefresh) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ error?: string }>) => {
    const status = error.response?.status;
    const errorCode = error.response?.data?.error;
    const config = error.config as InternalAxiosRequestConfig | undefined;

    // 401 — token hết hạn: thử làm mới 1 lần rồi gửi lại; không được thì đăng xuất
    if (status === 401 && config && !config.skipAuthRefresh) {
      if (!config._retried && (await refreshSession())) {
        config._retried = true;
        return api(config);
      }
      expireSession();
      return Promise.reject(error);
    }

    // 403 PLAN_UPGRADE_REQUIRED: không redirect ở đây — mỗi component tự xử lý qua getErrorCode(err).
    if (status === 403 && errorCode === "PLAN_UPGRADE_REQUIRED") {
      console.debug("[API] 403 PLAN_UPGRADE_REQUIRED — component will handle");
      return Promise.reject(error);
    }

    if (!error.response) {
      console.warn("[API] Network error", error.message);
    }

    return Promise.reject(error);
  },
);
