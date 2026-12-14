import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { priceTrackerService } from "@/services/priceTrackerService";
import type { PriceRecordRequest, PriceWatchRequest } from "@/types/priceTracker";
import { notify } from "@/lib/toast";
import { getApiErrorMessage } from "@/utils/errorUtils";

const KEYS = {
  all: ["price-tracker"] as const,
  list: ["price-tracker", "list"] as const,
  detail: (id: string) => ["price-tracker", "detail", id] as const,
};

export const usePriceWatches = (enabled = true) =>
  useQuery({ queryKey: KEYS.list, queryFn: priceTrackerService.list, staleTime: 60 * 1000, enabled });

export const usePriceWatch = (id: string | null) =>
  useQuery({ queryKey: KEYS.detail(id ?? ""), queryFn: () => priceTrackerService.get(id!), enabled: !!id });

const usePriceMutation = <A, R>(fn: (a: A) => Promise<R>, successMsg?: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEYS.all });
      if (successMsg) notify.success(successMsg);
    },
    onError: (err) => notify.error(getApiErrorMessage(err)),
  });
};

export const useSavePriceRecords = (msg?: string) =>
  usePriceMutation((records: PriceRecordRequest[]) => priceTrackerService.saveRecords(records), msg);
export const useCreateWatch = (msg?: string) => usePriceMutation((req: PriceWatchRequest) => priceTrackerService.create(req), msg);
export const useUpdateWatch = (msg?: string) =>
  usePriceMutation(({ id, req }: { id: string; req: PriceWatchRequest }) => priceTrackerService.update(id, req), msg);
export const useDeleteWatch = (msg?: string) => usePriceMutation((id: string) => priceTrackerService.delete(id), msg);
export const useDeletePriceRecord = (msg?: string) =>
  usePriceMutation((recordId: string) => priceTrackerService.deleteRecord(recordId), msg);
