export type ItemCategory =
  | "SKINCARE"
  | "HOUSECARE"
  | "FOOD"
  | "CLOTHES"
  | "OTHER";
export type ItemStatus = "IN_USE" | "FINISHED" | "NEED_RESTOCK";

export interface HouseholdItemResponse {
  id: string;
  name: string;
  brand: string | null;
  category: ItemCategory;
  aiCategory: string | null;
  price: number | null;
  purchaseDate: string | null;
  expiryDate: string | null;
  quantity: number | null;
  unit: string | null;
  status: ItemStatus;
  notifyBeforeDays: number;
  notes: string | null;
  createdAt: string;
  // Nhóm tùy chỉnh (null = chưa phân nhóm)
  groupId?: string | null;
  groupName?: string | null;
  groupColor?: string | null;
  // Gia đình: ai đã thêm món này
  addedBy?: string | null;
  addedByMe?: boolean;
  /** Đánh giá của chính tôi (để xem lại / sửa) */
  myReview?: ReviewResponse | null;
  // Computed từ backend
  daysUntilExpiry: number | null;
  expiringSoon: boolean;
  expired: boolean;
}

export interface HouseholdItemRequest {
  name: string;
  brand?: string;
  category?: ItemCategory;
  groupId?: string | null;
  price?: number;
  purchaseDate?: string;
  expiryDate?: string;
  quantity?: number;
  unit?: string;
  notifyBeforeDays?: number;
  notes?: string;
  linkToTransaction?: boolean;
}

export interface ReviewRequest {
  rating: number; // 1-5
  reviewText?: string;
  wouldBuyAgain?: boolean;
}

export interface ReviewResponse {
  id: string;
  rating: number;
  reviewText: string | null;
  wouldBuyAgain: boolean | null;
  reviewedAt: string;
  updatedAt: string | null;
  reviewerName: string | null;
  mine: boolean;
}

/** Nhóm đồ dùng do người dùng tự đặt */
export interface HouseholdGroup {
  id: string;
  name: string;
  color: string;
  sortOrder: number;
  itemCount: number;
}

export interface HouseholdGroupRequest {
  name: string;
  color?: string;
}

/** Lọc theo hạn dùng */
export type ExpiryWindow = "ALL" | "EXPIRED" | "D7" | "D30" | "D90" | "NO_EXPIRY";
/** Thứ tự sắp xếp danh sách */
export type HouseholdSort = "SMART" | "EXPIRY" | "NEWEST" | "NAME" | "PRICE_DESC" | "PURCHASE_DESC";

export interface HouseholdQuery {
  status?: ItemStatus;
  groupId?: string; // id nhóm hoặc "NONE"
  expiry?: ExpiryWindow;
  sort?: HouseholdSort;
  q?: string;
}

export const EXPIRY_WINDOWS: ExpiryWindow[] = ["ALL", "EXPIRED", "D7", "D30", "D90", "NO_EXPIRY"];
export const HOUSEHOLD_SORTS: HouseholdSort[] = ["SMART", "EXPIRY", "NEWEST", "NAME", "PRICE_DESC", "PURCHASE_DESC"];

/** Bảng màu cho nhóm (giống màu danh mục) */
export const GROUP_COLORS = ["#22c55e", "#3b82f6", "#ec4899", "#f59e0b", "#8b5cf6", "#14b8a6", "#ef4444", "#6b7280"];

export interface HouseholdAnalyticsItem {
  month: string; // "YYYY-MM" — khớp với field month của BE
  /** null = món chưa phân nhóm */
  groupId: string | null;
  groupName: string | null;
  groupColor: string | null;
  totalSpent: number;
  itemCount: number;
}

export interface HouseholdAnalyticsSummary {
  currentMonthTotal: number;
  previousMonthTotal: number;
  percentageChange: number | null;
  breakdown: HouseholdAnalyticsItem[];
}

export interface RestockPrediction {
  itemId: string;
  itemName: string;
  predictedRunOutDate: string | null;
  estimatedDaysLeft: number | null;
  explanation: string;
  hasEnoughData: boolean;
}

export const ITEM_CATEGORY_CONFIG: Record<
  ItemCategory,
  {
    label: string;
    emoji: string;
    color: string;
  }
> = {
  SKINCARE: { label: "Chăm sóc da", emoji: "💆", color: "#ec4899" },
  HOUSECARE: { label: "Vệ sinh nhà", emoji: "🏠", color: "#3b82f6" },
  FOOD: { label: "Thực phẩm", emoji: "🍎", color: "#22c55e" },
  CLOTHES: { label: "Quần áo", emoji: "👗", color: "#f59e0b" },
  OTHER: { label: "Khác", emoji: "📦", color: "#6b7280" },
};

export const ITEM_STATUS_CONFIG: Record<
  ItemStatus,
  {
    label: string;
    color: string;
    bg: string;
  }
> = {
  IN_USE: { label: "Đang dùng", color: "#22c55e", bg: "bg-success-50" },
  FINISHED: { label: "Đã hết", color: "#6b7280", bg: "bg-surface-muted" },
  NEED_RESTOCK: { label: "Cần mua thêm", color: "#f59e0b", bg: "bg-amber-50" },
};
