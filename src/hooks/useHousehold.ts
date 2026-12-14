import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { householdService } from "@/services/householdService";
import type {
  HouseholdGroupRequest,
  HouseholdItemRequest,
  HouseholdQuery,
  ItemStatus,
  ReviewRequest,
} from "@/types/household";
import { notify } from "@/lib/toast";
import { getApiErrorMessage } from "@/utils/errorUtils";
import { translate } from "@/i18n";

export const HOUSEHOLD_KEYS = {
  all: ["household"] as const,
  list: (query: HouseholdQuery) => ["household", "list", query] as const,
  detail: (id: string) => ["household", "detail", id] as const,
  reviews: (id: string) => ["household", "reviews", id] as const,
  groups: ["household", "groups"] as const,
  topRated: (category?: string) => ["household", "top-rated", category] as const,
  analytics: ["household", "analytics"] as const,
  restockPrediction: (id: string) => ["household", "restock-prediction", id] as const,
};

/** Danh sách đồ dùng theo bộ lọc (dùng chung trong gia đình). enabled=false khi chưa đủ gói. */
export const useHouseholdList = (query: HouseholdQuery, enabled = true) =>
  useQuery({
    queryKey: HOUSEHOLD_KEYS.list(query),
    queryFn: () => householdService.search(query),
    staleTime: 60 * 1000,
    enabled,
  });

export const useHouseholdItem = (id: string, enabled = true) =>
  useQuery({
    queryKey: HOUSEHOLD_KEYS.detail(id),
    queryFn: () => householdService.getById(id),
    enabled: enabled && !!id,
  });

export const useHouseholdGroups = (enabled = true) =>
  useQuery({
    queryKey: HOUSEHOLD_KEYS.groups,
    queryFn: householdService.getGroups,
    staleTime: 5 * 60 * 1000,
    enabled,
  });

export const useItemReviews = (id: string, enabled = true) =>
  useQuery({
    queryKey: HOUSEHOLD_KEYS.reviews(id),
    queryFn: () => householdService.getReviews(id),
    enabled: enabled && !!id,
  });

export const useTopRatedItems = (category?: string, enabled = true) =>
  useQuery({
    queryKey: HOUSEHOLD_KEYS.topRated(category),
    queryFn: () => householdService.getTopRated(category),
    staleTime: 5 * 60 * 1000,
    enabled,
  });

export const useHouseholdAnalytics = () =>
  useQuery({
    queryKey: HOUSEHOLD_KEYS.analytics,
    queryFn: () => householdService.getAnalytics(),
    staleTime: 5 * 60 * 1000,
  });

const useInvalidateHousehold = () => {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: HOUSEHOLD_KEYS.all });
};

export const useCreateHouseholdItem = () => {
  const invalidate = useInvalidateHousehold();
  return useMutation({
    mutationFn: (req: HouseholdItemRequest) => householdService.create(req),
    onSuccess: () => {
      invalidate();
      notify.success(translate("notice.itemAdded"));
    },
    onError: (err) => notify.error(getApiErrorMessage(err)),
  });
};

export const useUpdateHouseholdItem = () => {
  const invalidate = useInvalidateHousehold();
  return useMutation({
    mutationFn: ({ id, req }: { id: string; req: HouseholdItemRequest }) => householdService.update(id, req),
    onSuccess: () => {
      invalidate();
      notify.success(translate("ui.updated"));
    },
    onError: (err) => notify.error(getApiErrorMessage(err)),
  });
};

export const useUpdateItemStatus = () => {
  const invalidate = useInvalidateHousehold();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: ItemStatus }) => householdService.updateStatus(id, status),
    onSuccess: () => invalidate(),
    onError: (err) => notify.error(getApiErrorMessage(err)),
  });
};

export const useDeleteHouseholdItem = () => {
  const invalidate = useInvalidateHousehold();
  return useMutation({
    mutationFn: (id: string) => householdService.delete(id),
    onSuccess: () => {
      invalidate();
      notify.success(translate("ui.deleted"));
    },
    onError: (err) => notify.error(getApiErrorMessage(err)),
  });
};

/** Thêm hoặc sửa đánh giá của tôi (mỗi người 1 đánh giá / món) */
export const useSaveReview = () => {
  const invalidate = useInvalidateHousehold();
  return useMutation({
    mutationFn: ({ id, req }: { id: string; req: ReviewRequest }) => householdService.saveReview(id, req),
    onSuccess: () => {
      invalidate();
      notify.success(translate("notice.reviewThanks"));
    },
    onError: (err) => notify.error(getApiErrorMessage(err)),
  });
};
/** Tên cũ */
export const useAddReview = useSaveReview;

export const useDeleteReview = () => {
  const invalidate = useInvalidateHousehold();
  return useMutation({
    mutationFn: (id: string) => householdService.deleteReview(id),
    onSuccess: () => {
      invalidate();
      notify.success(translate("ui.deleted"));
    },
    onError: (err) => notify.error(getApiErrorMessage(err)),
  });
};

// ── Nhóm ──
export const useCreateGroup = () => {
  const invalidate = useInvalidateHousehold();
  return useMutation({
    mutationFn: (req: HouseholdGroupRequest) => householdService.createGroup(req),
    onSuccess: () => invalidate(),
    onError: (err) => notify.error(getApiErrorMessage(err)),
  });
};

export const useUpdateGroup = () => {
  const invalidate = useInvalidateHousehold();
  return useMutation({
    mutationFn: ({ id, req }: { id: string; req: HouseholdGroupRequest }) => householdService.updateGroup(id, req),
    onSuccess: () => invalidate(),
    onError: (err) => notify.error(getApiErrorMessage(err)),
  });
};

export const useDeleteGroup = () => {
  const invalidate = useInvalidateHousehold();
  return useMutation({
    mutationFn: (id: string) => householdService.deleteGroup(id),
    onSuccess: () => invalidate(),
    onError: (err) => notify.error(getApiErrorMessage(err)),
  });
};

export const useReorderGroups = () => {
  const invalidate = useInvalidateHousehold();
  return useMutation({
    mutationFn: (ids: string[]) => householdService.reorderGroups(ids),
    onSuccess: () => invalidate(),
    onError: (err) => notify.error(getApiErrorMessage(err)),
  });
};

export const useRestockPrediction = (id: string, enabled = true) =>
  useQuery({
    queryKey: HOUSEHOLD_KEYS.restockPrediction(id),
    queryFn: () => householdService.getRestockPrediction(id),
    enabled: enabled && !!id,
    staleTime: 5 * 60 * 1000,
  });
