import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { goalService } from "@/services/goalService";
import type { GoalRequest, GoalResponse } from "@/types/goal";
import { notify } from "@/lib/toast";
import { getApiErrorMessage } from "@/utils/errorUtils";
import { usePlan } from "@/hooks/usePlan";
import { translate } from "@/i18n";

export const GOAL_KEYS = { all: ["goals"] as const };

/** Danh sách mục tiêu (Plus+). Không gọi API khi chưa đủ gói. */
export const useGoals = () => {
  const { hasLevel } = usePlan();
  return useQuery({
    queryKey: GOAL_KEYS.all,
    queryFn: goalService.getAll,
    enabled: hasLevel("PLUS"),
    staleTime: 60 * 1000,
  });
};

const useGoalMutation = <TVars>(
  mutationFn: (vars: TVars) => Promise<unknown>,
  success?: (data: unknown, vars: TVars) => string | null,
) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (data, vars) => {
      queryClient.invalidateQueries({ queryKey: GOAL_KEYS.all });
      const msg = success?.(data, vars);
      if (msg) notify.success(msg);
    },
    onError: (err: unknown) => notify.error(getApiErrorMessage(err)),
  });
};

export const useCreateGoal = () =>
  useGoalMutation(
    (req: GoalRequest) => goalService.create(req),
    (data) => translate("goals.created", { name: (data as GoalResponse).name }),
  );

export const useUpdateGoal = () =>
  useGoalMutation(
    ({ id, request }: { id: string; request: GoalRequest }) => goalService.update(id, request),
    (data) => translate("ui.updatedName", { name: (data as GoalResponse).name }),
  );

export const usePinGoal = () =>
  useGoalMutation(
    ({ id, pinned }: { id: string; pinned: boolean }) => goalService.setPinned(id, pinned),
    (_d, { pinned }) => translate(pinned ? "goals.pinnedToast" : "goals.unpinnedToast"),
  );

export const useReorderGoals = () =>
  useGoalMutation((ids: string[]) => goalService.reorder(ids));

export const useDeleteGoal = () =>
  useGoalMutation(
    (id: string) => goalService.delete(id),
    () => translate("ui.deleted"),
  );
