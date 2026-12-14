import { api } from "@/lib/api";
import type { Family } from "@/types/family";

export const familyService = {
  /** null nếu chưa ở gia đình nào (backend trả 204) */
  getMine: async (): Promise<Family | null> => {
    const res = await api.get<Family | "">("/api/family");
    return res.status === 204 || !res.data ? null : (res.data as Family);
  },
  create: async (name: string): Promise<Family> => (await api.post<Family>("/api/family", { name })).data,
  rename: async (name: string): Promise<Family> => (await api.patch<Family>("/api/family", { name })).data,
  join: async (inviteCode: string): Promise<Family> =>
    (await api.post<Family>("/api/family/join", { inviteCode })).data,
  regenerateCode: async (): Promise<Family> => (await api.post<Family>("/api/family/invite-code")).data,
  removeMember: async (userId: string): Promise<Family> =>
    (await api.delete<Family>(`/api/family/members/${userId}`)).data,
  leave: async (): Promise<void> => {
    await api.post("/api/family/leave");
  },
  dissolve: async (): Promise<void> => {
    await api.delete("/api/family");
  },
};
