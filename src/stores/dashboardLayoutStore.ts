import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  DEFAULT_WIDGET_ORDER,
  isWidgetId,
  normalizeOrder,
  type DashboardWidgetId,
} from "@/lib/dashboardWidgets";

// Bố cục trang chủ do người dùng Premium tự chỉnh (bật/tắt + thứ tự).
// Lưu trên trình duyệt (localStorage "dashboard-layout"); chỉ là tùy chọn hiển thị,
// không mở khóa tính năng nào — quyền dùng tính năng vẫn do backend kiểm tra.

interface DashboardLayoutState {
  order: DashboardWidgetId[];
  hidden: DashboardWidgetId[];
  toggle: (id: DashboardWidgetId) => void;
  move: (id: DashboardWidgetId, direction: -1 | 1) => void;
  reset: () => void;
}

export const useDashboardLayout = create<DashboardLayoutState>()(
  persist(
    (set) => ({
      order: [...DEFAULT_WIDGET_ORDER],
      hidden: [],
      toggle: (id) =>
        set((s) => ({
          hidden: s.hidden.includes(id) ? s.hidden.filter((h) => h !== id) : [...s.hidden, id],
        })),
      move: (id, direction) =>
        set((s) => {
          const order = [...s.order];
          const from = order.indexOf(id);
          const to = from + direction;
          if (from < 0 || to < 0 || to >= order.length) return s;
          [order[from], order[to]] = [order[to], order[from]];
          return { order };
        }),
      reset: () => set({ order: [...DEFAULT_WIDGET_ORDER], hidden: [] }),
    }),
    {
      name: "dashboard-layout",
      partialize: (s) => ({ order: s.order, hidden: s.hidden }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<DashboardLayoutState>;
        return {
          ...current,
          order: normalizeOrder(Array.isArray(p.order) ? p.order : []),
          hidden: Array.isArray(p.hidden) ? p.hidden.filter(isWidgetId) : [],
        };
      },
    },
  ),
);
