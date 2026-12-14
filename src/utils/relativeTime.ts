import type { Translate } from "@/i18n";
import { formatDateVI } from "./format";

/** "Vừa xong", "5 phút trước", "3 giờ trước", "2 ngày trước", quá 7 ngày → ngày cụ thể */
export const relativeTime = (iso: string, t: Translate, now: Date = new Date()): string => {
  const then = new Date(iso);
  const diffMin = Math.floor((now.getTime() - then.getTime()) / 60000);
  if (diffMin < 1) return t("notif.justNow");
  if (diffMin < 60) return t("notif.minutesAgo", { n: diffMin });
  const hours = Math.floor(diffMin / 60);
  if (hours < 24) return t("notif.hoursAgo", { n: hours });
  const days = Math.floor(hours / 24);
  if (days <= 7) return t("notif.daysAgo", { n: days });
  return formatDateVI(then);
};
