// ─── Plan IDs ────────────────────────────────────────────────────────────────

export type PlanId = "FREE" | "PLUS" | "PREMIUM";

// ─── Feature Keys ─────────────────────────────────────────────────────────────
// Mọi tính năng bị giới hạn trong app phải được liệt kê ở đây.
// Khi thêm tính năng mới, thêm vào đây trước — buộc bạn quyết định
// tính năng đó thuộc gói nào trước khi viết code.

export type Feature =
  | "unlimited_transactions"
  | "categories"
  | "financial_goals"
  | "budgets"
  | "dark_mode"
  | "custom_accent_colors"
  | "csv_export"
  | "analytics_advanced"
  | "ai_voice_input"
  | "ai_assistant"
  | "ai_categorization"
  | "household_tracker"
  | "expiry_notifications"
  | "product_reviews"
  | "reminders_unlimited"
  | "price_tracking"
  | "family_account";

// ─── Plan Levels ──────────────────────────────────────────────────────────────
// Cấp độ số cho phép so sánh >= đơn giản.
// PREMIUM (3) >= PLUS (2) >= FREE (1)

export const PLAN_LEVELS: Record<PlanId, number> = {
  FREE: 1,
  PLUS: 2,
  PREMIUM: 3,
};

// ─── Feature → Gói tối thiểu yêu cầu ─────────────────────────────────────────

export const FEATURE_PLAN: Record<Feature, PlanId> = {
  unlimited_transactions: "PLUS",
  categories: "PLUS",
  financial_goals: "PLUS",
  budgets: "PLUS",
  dark_mode: "PLUS",
  custom_accent_colors: "PLUS",
  csv_export: "PLUS",
  analytics_advanced: "PLUS",
  ai_voice_input: "PLUS",
  ai_assistant: "PLUS",
  ai_categorization: "PREMIUM",
  household_tracker: "PREMIUM",
  expiry_notifications: "PREMIUM",
  product_reviews: "PREMIUM",
  // Plus = người cần PHÂN TÍCH chi tiêu; Premium = đa năng: chi tiêu + nhà cửa + gia đình
  reminders_unlimited: "PLUS",
  price_tracking: "PREMIUM",
  family_account: "PREMIUM",
};

// ─── Plan Config (nhãn, giới hạn) ────────────────────────────────────────────

export interface PlanConfig {
  id: PlanId;
  name: string;
  nameVi: string;
  /** Giá trọn đời (thanh toán một lần) */
  priceVnd: number;
  lifetime: boolean;
  maxTransactionsPerMonth: number; // -1 = không giới hạn
  /** Lượt AI mỗi tháng (fair use) — khớp AiQuotaService ở backend */
  maxAiMessagesPerMonth: number;
  /** Số nhắc việc đang bật tối đa, -1 = không giới hạn */
  maxReminders: number;
  /** Số người dùng chung (gồm chủ) */
  familySeats: number;
}

export const PLAN_CONFIG: Record<PlanId, PlanConfig> = {
  FREE: {
    id: "FREE",
    name: "Free",
    nameVi: "Miễn phí",
    priceVnd: 0,
    lifetime: false,
    maxTransactionsPerMonth: 50,
    maxAiMessagesPerMonth: 0,
    maxReminders: 3,
    familySeats: 1,
  },
  PLUS: {
    id: "PLUS",
    name: "Plus",
    nameVi: "Plus",
    priceVnd: 399_000,
    lifetime: true,
    maxTransactionsPerMonth: -1,
    maxAiMessagesPerMonth: 30,
    maxReminders: -1,
    familySeats: 1,
  },
  PREMIUM: {
    id: "PREMIUM",
    name: "Premium",
    nameVi: "Premium",
    priceVnd: 799_000,
    lifetime: true,
    maxTransactionsPerMonth: -1,
    maxAiMessagesPerMonth: 300,
    maxReminders: -1,
    familySeats: 5,
  },
};

/** Giá nâng cấp Plus trọn đời → Premium (trả phần chênh lệch). Backend là nguồn đúng (/api/payments/quotes). */
export const UPGRADE_PLUS_TO_PREMIUM_VND = PLAN_CONFIG.PREMIUM.priceVnd - PLAN_CONFIG.PLUS.priceVnd;

// ─── Hàm hỗ trợ ───────────────────────────────────────────────────────────────

/**
 * Trả về true nếu `userPlan` có quyền truy cập `feature`.
 * Ví dụ: canUseFeature('PLUS', 'categories') → true
 *         canUseFeature('FREE', 'categories') → false
 */
export function canUseFeature(userPlan: PlanId, feature: Feature): boolean {
  const required = PLAN_LEVELS[FEATURE_PLAN[feature]];
  const user = PLAN_LEVELS[userPlan];
  return user >= required;
}

/**
 * Trả về tên gói tối thiểu cần thiết cho một tính năng, bằng tiếng Việt.
 * Dùng trong upgrade prompt: "Tính năng này cần gói Plus"
 */
export function requiredPlanName(feature: Feature): string {
  return PLAN_CONFIG[FEATURE_PLAN[feature]].nameVi;
}
