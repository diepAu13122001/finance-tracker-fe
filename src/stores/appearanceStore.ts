import { create } from "zustand";
import { persist } from "zustand/middleware";

// ─── Types ────────────────────────────────────────────────────────────────────

export const THEMES = [
  { id: "chanh", label: "Chanh" },
  { id: "troi", label: "Trời" },
  { id: "dao", label: "Đào" },
  { id: "oaihuong", label: "Oải hương" },
  { id: "nang", label: "Nắng" },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];
export type ColorScheme = "light" | "dark";

interface AppearanceState {
  theme: ThemeId;
  scheme: ColorScheme;
  setTheme: (theme: ThemeId) => void;
  setScheme: (scheme: ColorScheme) => void;
  toggleScheme: () => void;
}

const isThemeId = (v: unknown): v is ThemeId =>
  THEMES.some((t) => t.id === v);

const isScheme = (v: unknown): v is ColorScheme => v === "light" || v === "dark";

/** Lần đầu mở app: theo cài đặt sáng/tối của hệ điều hành. */
const systemScheme = (): ColorScheme =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";

/** Ghi theme/scheme lên <html> để CSS (data-theme, data-scheme) áp dụng. */
export const applyAppearance = ({ theme, scheme }: Pick<AppearanceState, "theme" | "scheme">) => {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.dataset.scheme = scheme;
};

// ─── Store ────────────────────────────────────────────────────────────────────
// Lưu ở localStorage key "appearance" — index.html đọc key này trước khi React chạy.

export const useAppearance = create<AppearanceState>()(
  persist(
    (set) => ({
      theme: "chanh",
      scheme: systemScheme(),
      setTheme: (theme) => set({ theme: isThemeId(theme) ? theme : "chanh" }),
      setScheme: (scheme) => set({ scheme: isScheme(scheme) ? scheme : "light" }),
      toggleScheme: () => set((s) => ({ scheme: s.scheme === "dark" ? "light" : "dark" })),
    }),
    {
      name: "appearance",
      partialize: (s) => ({ theme: s.theme, scheme: s.scheme }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<AppearanceState>;
        return {
          ...current,
          theme: isThemeId(p.theme) ? p.theme : current.theme,
          scheme: isScheme(p.scheme) ? p.scheme : current.scheme,
        };
      },
    },
  ),
);

// Đồng bộ <html> với store khi khởi động và mỗi khi đổi
if (typeof document !== "undefined") {
  applyAppearance(useAppearance.getState());
  useAppearance.subscribe(applyAppearance);
}
