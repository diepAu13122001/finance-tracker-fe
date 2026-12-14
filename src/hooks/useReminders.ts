import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { reminderService } from "@/services/reminderService";
import type { ReminderPayRequest, ReminderRequest } from "@/types/reminder";
import { notify } from "@/lib/toast";
import { getApiErrorMessage } from "@/utils/errorUtils";

const KEYS = {
  all: ["reminders"] as const,
  list: (includeDone: boolean) => ["reminders", "list", includeDone] as const,
  summary: ["reminders", "summary"] as const,
};

export const useReminders = (includeDone = false) =>
  useQuery({ queryKey: KEYS.list(includeDone), queryFn: () => reminderService.list(includeDone), staleTime: 60 * 1000 });

export const useReminderSummary = (enabled = true) =>
  useQuery({ queryKey: KEYS.summary, queryFn: reminderService.summary, staleTime: 60 * 1000, enabled });

const useReminderMutation = <A,>(fn: (a: A) => Promise<unknown>, successMsg?: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEYS.all });
      // Trả tiền có thể tạo giao dịch → số dư, ví thay đổi
      qc.invalidateQueries({ queryKey: ["transactions"] });
      qc.invalidateQueries({ queryKey: ["wallets"] });
      if (successMsg) notify.success(successMsg);
    },
    onError: (err) => notify.error(getApiErrorMessage(err)),
  });
};

export const useCreateReminder = (msg?: string) => useReminderMutation((req: ReminderRequest) => reminderService.create(req), msg);
export const useUpdateReminder = (msg?: string) =>
  useReminderMutation(({ id, req }: { id: string; req: ReminderRequest }) => reminderService.update(id, req), msg);
export const useDeleteReminder = (msg?: string) => useReminderMutation((id: string) => reminderService.delete(id), msg);
export const usePayReminder = (msg?: string) =>
  useReminderMutation(({ id, req }: { id: string; req: ReminderPayRequest }) => reminderService.pay(id, req), msg);
export const useSkipReminder = (msg?: string) => useReminderMutation((id: string) => reminderService.skip(id), msg);
