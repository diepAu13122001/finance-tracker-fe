import { api } from "@/lib/api";
import type {
  HouseholdGroup,
  HouseholdGroupRequest,
  HouseholdItemRequest,
  HouseholdItemResponse,
  HouseholdAnalyticsSummary,
  HouseholdQuery,
  RestockPrediction,
  ReviewRequest,
  ReviewResponse,
} from "@/types/household";

interface HouseholdPage {
  content: HouseholdItemResponse[];
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

export interface TopRatedItem {
  itemId: string;
  name: string;
  brand: string | null;
  category: string;
  avgRating: number;
  reviewCount: number;
  wouldBuyPct: number | null;
}

/** Bỏ các tham số rỗng để URL gọn và cache key ổn định */
export const toHouseholdParams = (query: HouseholdQuery, page: number, size: number) => {
  const params: Record<string, string | number> = { page, size };
  if (query.status) params.status = query.status;
  if (query.groupId) params.groupId = query.groupId;
  if (query.expiry && query.expiry !== "ALL") params.expiry = query.expiry;
  if (query.sort) params.sort = query.sort;
  if (query.q?.trim()) params.q = query.q.trim();
  return params;
};

export const householdService = {
  search: async (query: HouseholdQuery = {}, page = 0, size = 200): Promise<HouseholdPage> => {
    const { data } = await api.get<HouseholdPage>("/api/household", {
      params: toHouseholdParams(query, page, size),
    });
    return data;
  },

  getById: async (id: string): Promise<HouseholdItemResponse> => {
    const { data } = await api.get<HouseholdItemResponse>(`/api/household/${id}`);
    return data;
  },

  create: async (req: HouseholdItemRequest): Promise<HouseholdItemResponse> => {
    const { data } = await api.post<HouseholdItemResponse>("/api/household", req);
    return data;
  },

  update: async (id: string, req: HouseholdItemRequest): Promise<HouseholdItemResponse> => {
    const { data } = await api.put<HouseholdItemResponse>(`/api/household/${id}`, req);
    return data;
  },

  updateStatus: async (id: string, status: HouseholdItemResponse["status"]): Promise<HouseholdItemResponse> => {
    const { data } = await api.patch<HouseholdItemResponse>(`/api/household/${id}/status`, null, {
      params: { status },
    });
    return data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/api/household/${id}`);
  },

  // ── Đánh giá: thêm / sửa / xóa / xem của cả nhà ──
  saveReview: async (id: string, req: ReviewRequest): Promise<ReviewResponse> => {
    const { data } = await api.put<ReviewResponse>(`/api/household/${id}/review`, req);
    return data;
  },

  deleteReview: async (id: string): Promise<void> => {
    await api.delete(`/api/household/${id}/review`);
  },

  getReviews: async (id: string): Promise<ReviewResponse[]> => {
    const { data } = await api.get<ReviewResponse[]>(`/api/household/${id}/reviews`);
    return data;
  },

  // ── Nhóm tùy chỉnh ──
  getGroups: async (): Promise<HouseholdGroup[]> => {
    const { data } = await api.get<HouseholdGroup[]>("/api/household/groups");
    return data;
  },

  createGroup: async (req: HouseholdGroupRequest): Promise<HouseholdGroup> => {
    const { data } = await api.post<HouseholdGroup>("/api/household/groups", req);
    return data;
  },

  updateGroup: async (id: string, req: HouseholdGroupRequest): Promise<HouseholdGroup> => {
    const { data } = await api.put<HouseholdGroup>(`/api/household/groups/${id}`, req);
    return data;
  },

  deleteGroup: async (id: string): Promise<void> => {
    await api.delete(`/api/household/groups/${id}`);
  },

  reorderGroups: async (ids: string[]): Promise<HouseholdGroup[]> => {
    const { data } = await api.put<HouseholdGroup[]>("/api/household/groups/order", { ids });
    return data;
  },

  getAnalytics: async (): Promise<HouseholdAnalyticsSummary> => {
    const { data } = await api.get<HouseholdAnalyticsSummary>("/api/household/analytics/summary");
    return data;
  },

  getTopRated: async (category?: string, limit = 10): Promise<TopRatedItem[]> => {
    const params: Record<string, unknown> = { limit };
    if (category) params.category = category;
    const { data } = await api.get<TopRatedItem[]>("/api/household/top-rated", { params });
    return data;
  },

  getRestockPrediction: async (id: string): Promise<RestockPrediction> => {
    const { data } = await api.get<RestockPrediction>(`/api/ai/restock-prediction/${id}`);
    return data;
  },
};
