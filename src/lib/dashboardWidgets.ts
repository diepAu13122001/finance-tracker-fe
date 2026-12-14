import type { PlanId } from "@/types/plans";

// Các thành phần (widget) của trang chủ. Thứ tự trong mảng = bố cục mặc định.
// requires: gói tối thiểu được DÙNG widget — gói thấp hơn không thấy widget đó trên trang chủ
// (không hiện ô bị khóa). Tên/mô tả hiển thị nằm ở i18n: widgets.<id>.label/desc.
// size "half": hai widget half liền nhau được xếp cạnh nhau trên màn rộng.

export const DASHBOARD_WIDGETS = [
  { id: "quickEntry", requires: "PLUS", size: "full" },
  { id: "creditAlert", requires: "PLUS", size: "full" },
  { id: "overview", requires: "FREE", size: "full" },
  { id: "reminders", requires: "FREE", size: "full" },
  { id: "household", requires: "PREMIUM", size: "full" },
  { id: "quickLinks", requires: "FREE", size: "full" },
  { id: "periodAnalytics", requires: "FREE", size: "full" },
  { id: "wallets", requires: "PLUS", size: "half" },
  { id: "topSpending", requires: "PLUS", size: "half" },
  { id: "recent", requires: "FREE", size: "full" },
] as const satisfies readonly {
  id: string;
  requires: PlanId;
  size: "full" | "half";
}[];

export type DashboardWidgetId = (typeof DASHBOARD_WIDGETS)[number]["id"];
export type DashboardWidget = (typeof DASHBOARD_WIDGETS)[number];

export const DEFAULT_WIDGET_ORDER: DashboardWidgetId[] = DASHBOARD_WIDGETS.map((w) => w.id);

export const isWidgetId = (v: unknown): v is DashboardWidgetId =>
  DASHBOARD_WIDGETS.some((w) => w.id === v);

export const getWidget = (id: DashboardWidgetId): DashboardWidget =>
  DASHBOARD_WIDGETS.find((w) => w.id === id)!;

/**
 * Làm sạch thứ tự đã lưu: bỏ id lạ/trùng, thêm widget mới (chưa có trong bản lưu) vào cuối
 * theo đúng vị trí mặc định tương đối.
 */
export const normalizeOrder = (order: readonly unknown[]): DashboardWidgetId[] => {
  const seen = new Set<DashboardWidgetId>();
  for (const id of order) if (isWidgetId(id)) seen.add(id);
  const result = [...seen];
  for (const id of DEFAULT_WIDGET_ORDER) if (!seen.has(id)) result.push(id);
  return result;
};

export interface DashboardLayout {
  order: readonly DashboardWidgetId[];
  hidden: readonly DashboardWidgetId[];
}

export interface ResolvedWidget {
  id: DashboardWidgetId;
  /** "full" = chiếm cả hàng; "half" = nửa hàng trên màn rộng */
  span: "full" | "half";
}

/**
 * Danh sách widget thực sự hiện trên trang chủ.
 * - Chỉ Premium được tùy chỉnh: gói khác luôn dùng bố cục mặc định, bỏ qua bản đã lưu.
 * - Widget vượt gói hiện tại bị bỏ hẳn (không hiện ô khóa).
 * - Widget "half" đứng một mình được kéo thành "full" để không để trống nửa hàng.
 */
export const resolveDashboardLayout = (
  layout: DashboardLayout,
  hasLevel: (required: PlanId) => boolean,
): ResolvedWidget[] => {
  const canCustomize = hasLevel("PREMIUM");
  const order = canCustomize ? normalizeOrder(layout.order) : DEFAULT_WIDGET_ORDER;
  const hidden = new Set(canCustomize ? layout.hidden : []);

  const visible = order.filter((id) => !hidden.has(id) && hasLevel(getWidget(id).requires));

  const result: ResolvedWidget[] = [];
  for (let i = 0; i < visible.length; i++) {
    const id = visible[i];
    const nextId = visible[i + 1];
    if (getWidget(id).size === "half" && nextId && getWidget(nextId).size === "half") {
      result.push({ id, span: "half" }, { id: nextId, span: "half" });
      i++;
    } else {
      result.push({ id, span: "full" });
    }
  }
  return result;
};
