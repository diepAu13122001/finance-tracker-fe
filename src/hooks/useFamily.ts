import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { familyService } from "@/services/familyService";
import { refreshSession } from "@/lib/api";
import { notify } from "@/lib/toast";
import { getApiErrorMessage } from "@/utils/errorUtils";

const KEY = ["family"] as const;

export const useFamily = () =>
  useQuery({ queryKey: KEY, queryFn: familyService.getMine, staleTime: 60 * 1000 });

/**
 * Sau khi tham gia / rời / giải tán: làm mới phiên để JWT mang gói mới
 * (thành viên nhận hoặc mất Premium), rồi tải lại mọi dữ liệu dùng chung.
 */
const useFamilyMutation = <A,>(fn: (a: A) => Promise<unknown>, refreshPlan: boolean, successMsg?: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: async () => {
      if (refreshPlan) await refreshSession();
      await qc.invalidateQueries();
      if (successMsg) notify.success(successMsg);
    },
    onError: (err) => notify.error(getApiErrorMessage(err)),
  });
};

export const useCreateFamily = (msg?: string) => useFamilyMutation((name: string) => familyService.create(name), false, msg);
export const useRenameFamily = (msg?: string) => useFamilyMutation((name: string) => familyService.rename(name), false, msg);
export const useJoinFamily = (msg?: string) => useFamilyMutation((code: string) => familyService.join(code), true, msg);
export const useRegenerateCode = (msg?: string) => useFamilyMutation(() => familyService.regenerateCode(), false, msg);
export const useRemoveMember = (msg?: string) => useFamilyMutation((userId: string) => familyService.removeMember(userId), false, msg);
export const useLeaveFamily = (msg?: string) => useFamilyMutation(() => familyService.leave(), true, msg);
export const useDissolveFamily = (msg?: string) => useFamilyMutation(() => familyService.dissolve(), true, msg);
