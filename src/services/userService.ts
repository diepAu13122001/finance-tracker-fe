import { api } from "@/lib/api";
import type { PlanId } from "@/types/plans";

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
}

export const userService = {
  getProfile: async (): Promise<UserProfile> => (await api.get<UserProfile>("/api/users/me")).data,
};
