import { api } from "@/lib/api";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  refreshToken?: string;
  email: string;
  firstName: string;
  planId: "FREE" | "PLUS" | "PREMIUM";
  message: string;
}

/** Nhà cung cấp đăng nhập mạng xã hội */
export type OAuthProvider = "google" | "apple" | "facebook";

const isMock = import.meta.env.VITE_MOCK_API === "true";

// ─── API calls ────────────────────────────────────────────────────────────────
// Tách ra khỏi code component để dễ test, dễ tái sử dụng, và tập trung xử lý lỗi ở một chỗ (ở api.ts)
export const authService = {
  register: async (data: RegisterRequest): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>("/api/auth/register", data);
    return response.data;
  },

  login: async (data: LoginRequest): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>("/api/auth/login", data);
    return response.data;
  },

  /** Các nhà cung cấp backend đã cấu hình (chỉ hiện nút của những cái này) */
  getOAuthProviders: async (): Promise<OAuthProvider[]> =>
    (await api.get<OAuthProvider[]>("/api/auth/oauth/providers")).data,

  /**
   * URL bắt đầu đăng nhập: chuyển CẢ TRANG tới backend, backend chuyển tiếp sang nhà cung cấp.
   * Chế độ mock không có backend → đi thẳng tới trang nhận kết quả với vé giả.
   */
  oauthStartUrl: (provider: OAuthProvider): string =>
    isMock
      ? `/auth/callback#ticket=mock-${provider}`
      : `${api.defaults.baseURL ?? ""}/api/auth/oauth/${provider}/start`,

  /** Đổi vé một lần (nhận ở #ticket=…) lấy token */
  exchangeOAuthTicket: async (ticket: string): Promise<AuthResponse> =>
    (await api.post<AuthResponse>("/api/auth/oauth/exchange", { ticket }, { skipAuthRefresh: true })).data,
};
