import { intlLocale, translate, useLocale } from "@/i18n";
// ─── Format tiền VND ──────────────────────────────────────────────────────────

/**
 * Format đầy đủ: 45000 → "45.000 ₫"
 */
export const formatVND = (amount: number): string => {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(amount);
};

/**
 * Format rút gọn: 1200000 → "1,2M" | 45000 → "45k"
 * Dùng cho trục Y của chart
 */
export const formatShortVND = (amount: number): string => {
  // Số âm (vd. số dư tích lũy âm) → rút gọn phần trị tuyệt đối rồi thêm dấu "-"
  if (amount < 0) return `-${formatShortVND(-amount)}`;
  if (amount >= 1_000_000_000) {
    return `${(amount / 1_000_000_000).toFixed(1)}B`;
  }
  if (amount >= 1_000_000) {
    return `${(amount / 1_000_000).toFixed(1)}M`;
  }
  if (amount >= 1_000) {
    return `${(amount / 1_000).toFixed(0)}k`;
  }
  return amount.toString();
};

/**
 * Format gọn kiểu Việt Nam cho thẻ/ô: 17500000 → "17,5tr" | 1200000000 → "1,2 tỷ" | 215000 → "215k"
 */
export const formatCompactVND = (amount: number): string => {
  const sign = amount < 0 ? "-" : "";
  const abs = Math.abs(amount);
  const fmt = (n: number) =>
    new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(n);
  if (abs >= 1_000_000_000) return `${sign}${fmt(abs / 1_000_000_000)}${translate("misc.billion")}`;
  if (abs >= 1_000_000) return `${sign}${fmt(abs / 1_000_000)}${translate("misc.million")}`;
  if (abs >= 1_000) return `${sign}${Math.round(abs / 1_000)}k`;
  return `${sign}${abs}đ`;
};

/**
 * Parse input của user: "45.000" hoặc "45000" → 45000
 * Người dùng có thể gõ có dấu chấm hoặc không
 */
export const parseVNDInput = (value: string): number => {
  const cleaned = value.replace(/\./g, "").replace(/[^0-9]/g, "");
  return parseInt(cleaned, 10) || 0;
};

/**
 * Format ngày theo chuẩn Việt Nam: 2026-01-14 → "14/01/2026"
 */
export const formatDateVI = (date: string | Date): string => {
  const d = typeof date === "string" ? new Date(date) : date;
  // Định dạng ngày theo ngôn ngữ đang chọn (vi: 14/01/2026, en: 1/14/2026)
  return new Intl.DateTimeFormat(intlLocale(useLocale.getState().locale)).format(d);
};

/**
 * Hôm nay → "Hôm nay"
 * Hôm qua → "Hôm qua"
 * Khác    → "14/01/2026"
 */
export const formatRelativeDateVI = (dateStr: string): string => {
  const date = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const isToday = date.toDateString() === today.toDateString();
  const isYesterday = date.toDateString() === yesterday.toDateString();

  if (isToday) return translate("common.today");
  if (isYesterday) return translate("common.yesterday");
  return formatDateVI(dateStr);
};

// Thêm vào format.ts
/**
 * Cho phép gõ tắt: "45k" → 45000, "1.5m" → 1500000
 */
export const parseSmartVNDInput = (value: string): number => {
  const lower = value.toLowerCase().trim();

  if (lower.endsWith("k")) {
    return parseFloat(lower) * 1_000;
  }
  if (lower.endsWith("m")) {
    return parseFloat(lower) * 1_000_000;
  }
  if (lower.endsWith("b")) {
    return parseFloat(lower) * 1_000_000_000;
  }

  return parseVNDInput(value);
};
