import { useCallback } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { vi, type Messages } from "./vi";
import { en } from "./en";

// Chuyển ngữ Việt/Anh — không dùng thư viện ngoài.
// - Từ điển gốc: vi.ts. en.ts phải có ĐỦ khóa (TypeScript báo lỗi nếu thiếu).
// - Khóa dạng "nav.dashboard"; tham số dạng {name}: t("dashboard.hello", { name: "Minh" }).
// - Trong component: const t = useT(). Ngoài React (toast, store): translate(key).

export const LOCALES = [
  { id: "vi", label: "Tiếng Việt", short: "VI" },
  { id: "en", label: "English", short: "EN" },
] as const;

export type Locale = (typeof LOCALES)[number]["id"];

const DICTS: Record<Locale, Messages> = { vi, en };

/** Mọi khóa lá của từ điển, dạng "a.b.c" */
type Leaves<T, P extends string = ""> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Leaves<T[K], `${P}${K}.`>;
}[keyof T & string];

export type MessageKey = Leaves<Messages>;
export type MessageParams = Record<string, string | number>;

const isLocale = (v: unknown): v is Locale => LOCALES.some((l) => l.id === v);

const lookup = (dict: Messages, key: string): string | undefined => {
  let node: unknown = dict;
  for (const part of key.split(".")) {
    if (node === null || typeof node !== "object") return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === "string" ? node : undefined;
};

/** Dịch một khóa; thiếu bản dịch thì dùng tiếng Việt, thiếu nữa thì trả lại chính khóa. */
export const translateTo = (locale: Locale, key: MessageKey, params?: MessageParams): string => {
  const text = lookup(DICTS[locale], key) ?? lookup(vi, key) ?? key;
  return params
    ? text.replace(/\{(\w+)\}/g, (m, name: string) => (name in params ? String(params[name]) : m))
    : text;
};

// ─── Store ngôn ngữ ───────────────────────────────────────────────────────────

interface LocaleState {
  locale: Locale;
  setLocale: (locale: Locale) => void;
}

/** Ghi ngôn ngữ lên <html lang> (trình đọc màn hình, gạch nối, font). */
export const applyLocale = ({ locale }: Pick<LocaleState, "locale">) => {
  document.documentElement.lang = locale;
};

// Mặc định tiếng Việt (thị trường chính); lưu ở localStorage "locale".
export const useLocale = create<LocaleState>()(
  persist(
    (set) => ({
      locale: "vi",
      setLocale: (locale) => set({ locale: isLocale(locale) ? locale : "vi" }),
    }),
    {
      name: "locale",
      partialize: (s) => ({ locale: s.locale }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<LocaleState>;
        return { ...current, locale: isLocale(p.locale) ? p.locale : current.locale };
      },
    },
  ),
);

if (typeof document !== "undefined") {
  applyLocale(useLocale.getState());
  useLocale.subscribe(applyLocale);
}

/** Dịch theo ngôn ngữ hiện tại — dùng ngoài React (toast, service). */
export const translate = (key: MessageKey, params?: MessageParams) =>
  translateTo(useLocale.getState().locale, key, params);

export type Translate = (key: MessageKey, params?: MessageParams) => string;

/** Hook dịch: component tự vẽ lại khi đổi ngôn ngữ. */
export const useT = (): Translate => {
  const locale = useLocale((s) => s.locale);
  return useCallback(
    (key: MessageKey, params?: MessageParams) => translateTo(locale, key, params),
    [locale],
  );
};

/** Locale cho Intl (ngày, số) */
export const intlLocale = (locale: Locale) => (locale === "en" ? "en-US" : "vi-VN");
