import { api } from "@/lib/api";
import type { Reminder, ReminderPayRequest, ReminderRequest, ReminderSummary } from "@/types/reminder";

export const reminderService = {
  list: async (includeDone = false): Promise<Reminder[]> =>
    (await api.get<Reminder[]>("/api/reminders", { params: { includeDone } })).data,
  summary: async (): Promise<ReminderSummary> => (await api.get<ReminderSummary>("/api/reminders/summary")).data,
  create: async (req: ReminderRequest): Promise<Reminder> => (await api.post<Reminder>("/api/reminders", req)).data,
  update: async (id: string, req: ReminderRequest): Promise<Reminder> =>
    (await api.put<Reminder>(`/api/reminders/${id}`, req)).data,
  delete: async (id: string): Promise<void> => {
    await api.delete(`/api/reminders/${id}`);
  },
  pay: async (id: string, req: ReminderPayRequest): Promise<Reminder> =>
    (await api.post<Reminder>(`/api/reminders/${id}/pay`, req)).data,
  skip: async (id: string): Promise<Reminder> => (await api.post<Reminder>(`/api/reminders/${id}/skip`)).data,
};
