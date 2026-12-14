import { api } from "@/lib/api";
import type { PlanId } from "@/types/plans";
import type { OAuthProvider } from "@/services/authService";

export interface UserProfile {
  email: string;
  firstName: string;
  lastName: string | null;
  monthStartDay: number | null;
  /** Gói hiệu lực (đã tính Premium từ gia đình) */
  planId: PlanId;
  planStatus: string | null;
  expiresAt: string | null;
  /** Gói tự mua */
  ownPlanId: PlanId;
  planSource: "OWN" | "FAMILY";
  lifetime: boolean;
  /** false = tài khoản tạo bằng mạng xã hội, chưa đặt mật khẩu */
  hasPassword: boolean;
}

export interface LinkedAccounts {
  hasPassword: boolean;
  /** nhà cung cấp đang bật ở backend */
  availableProviders: OAuthProvider[];
  identities: { provider: OAuthProvider; email: string | null; linkedAt: string }[];
}

export const userService = {
  getProfile: async (): Promise<UserProfile> => (await api.get<UserProfile>("/api/users/me")).data,
  getLinkedAccounts: async (): Promise<LinkedAccounts> =>
    (await api.get<LinkedAccounts>("/api/users/me/identities")).data,
  unlinkAccount: async (provider: OAuthProvider): Promise<LinkedAccounts> =>
    (await api.delete<LinkedAccounts>(`/api/users/me/identities/${provider}`)).data,
};
