import { api } from "@/lib/api";
import type { NotificationPage } from "@/types/notification";

export const notificationService = {
  list: async (page = 0, size = 20, unreadOnly = false): Promise<NotificationPage> =>
    (await api.get<NotificationPage>("/api/notifications", { params: { page, size, unreadOnly } })).data,
  markRead: async (id: string): Promise<void> => {
    await api.patch(`/api/notifications/${id}/read`);
  },
  markAllRead: async (): Promise<void> => {
    await api.patch("/api/notifications/read-all");
  },
  delete: async (id: string): Promise<void> => {
    await api.delete(`/api/notifications/${id}`);
  },
  deleteRead: async (): Promise<void> => {
    await api.delete("/api/notifications/read");
  },
};
