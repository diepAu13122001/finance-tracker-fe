import type { HouseholdAnalyticsItem, HouseholdGroup, HouseholdItemResponse, ItemCategory } from "@/types/household";

export interface HouseholdSection {
  /** id nhóm, hoặc null = chưa phân nhóm */
  id: string | null;
  name: string | null;
  color: string | null;
  items: HouseholdItemResponse[];
  /** số món hết hạn / sắp hết hạn trong nhóm */
  attention: number;
}

/**
 * Chia danh sách (đã được backend sắp xếp) thành từng nhóm theo thứ tự nhóm người dùng đặt,
 * giữ nguyên thứ tự món trong nhóm. Món chưa phân nhóm (hoặc nhóm không còn) xếp cuối.
 * includeEmpty: hiện cả nhóm chưa có món (khi không lọc) để người dùng thêm nhanh.
 */
export const groupHouseholdItems = (
  items: HouseholdItemResponse[],
  groups: HouseholdGroup[],
  includeEmpty: boolean,
): HouseholdSection[] => {
  const ordered = [...groups].sort((a, b) => a.sortOrder - b.sortOrder);
  const byId = new Map<string, HouseholdItemResponse[]>();
  const ungrouped: HouseholdItemResponse[] = [];
  const known = new Set(ordered.map((g) => g.id));

  for (const item of items) {
    if (item.groupId && known.has(item.groupId)) {
      const list = byId.get(item.groupId) ?? [];
      list.push(item);
      byId.set(item.groupId, list);
    } else {
      ungrouped.push(item);
    }
  }

  const attentionOf = (list: HouseholdItemResponse[]) =>
    list.filter((i) => i.expired || i.expiringSoon).length;

  const sections: HouseholdSection[] = ordered
    .map((g) => {
      const list = byId.get(g.id) ?? [];
      return { id: g.id, name: g.name, color: g.color, items: list, attention: attentionOf(list) };
    })
    .filter((s) => includeEmpty || s.items.length > 0);

  if (ungrouped.length > 0) {
    sections.push({ id: null, name: null, color: null, items: ungrouped, attention: attentionOf(ungrouped) });
  }
  return sections;
};

/** Bỏ dấu + chữ thường để so tên (đ → d) */
export const normalizeName = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .trim();

/**
 * AI trả về loại cố định (SKINCARE, FOOD…). Tìm nhóm của người dùng có tên trùng với tên loại
 * (theo mọi ngôn ngữ truyền vào), ví dụ nhóm "Thực phẩm" ↔ FOOD. Không có → null.
 */
export const findGroupForCategory = (
  category: ItemCategory,
  groups: HouseholdGroup[],
  labelsByLocale: Array<Record<ItemCategory, string>>,
): HouseholdGroup | null => {
  const names = new Set(labelsByLocale.map((labels) => normalizeName(labels[category])));
  return groups.find((g) => names.has(normalizeName(g.name))) ?? null;
};

export interface GroupSeries {
  /** khóa trong mỗi dòng dữ liệu biểu đồ */
  key: string;
  name: string;
  color: string;
  total: number;
}

export interface GroupSpendingChart {
  /** mỗi tháng một dòng: { month: "2026-12", [key nhóm]: số tiền } */
  rows: Array<Record<string, number | string>>;
  /** các lớp của cột chồng, nhóm chi nhiều nhất ở dưới cùng */
  series: GroupSeries[];
}

const NO_GROUP_KEY = "__none";
const OTHER_KEY = "__other";
const NEUTRAL = "#94a3b8";

/**
 * Đổi dữ liệu phẳng (tháng, nhóm, tiền) của backend thành dạng cho biểu đồ cột chồng.
 * Giữ tối đa maxSeries nhóm chi nhiều nhất; các nhóm còn lại gộp vào "Khác" để biểu đồ dễ đọc.
 */
export const buildGroupSpendingChart = (
  breakdown: HouseholdAnalyticsItem[],
  labels: { noGroup: string; other: string },
  maxSeries = 6,
): GroupSpendingChart => {
  const totals = new Map<string, GroupSeries>();
  for (const row of breakdown) {
    const key = row.groupId ?? NO_GROUP_KEY;
    const s = totals.get(key) ?? {
      key,
      name: row.groupId ? row.groupName ?? labels.noGroup : labels.noGroup,
      color: row.groupId ? row.groupColor ?? NEUTRAL : NEUTRAL,
      total: 0,
    };
    s.total += row.totalSpent;
    totals.set(key, s);
  }

  const ranked = [...totals.values()].sort((a, b) => b.total - a.total);
  const kept = ranked.length > maxSeries ? ranked.slice(0, maxSeries - 1) : ranked;
  const keptKeys = new Set(kept.map((s) => s.key));
  const rest = ranked.filter((s) => !keptKeys.has(s.key));
  const series = rest.length > 0
    ? [...kept, { key: OTHER_KEY, name: labels.other, color: NEUTRAL, total: rest.reduce((a, s) => a + s.total, 0) }]
    : kept;

  const byMonth = new Map<string, Record<string, number | string>>();
  for (const row of breakdown) {
    const key = row.groupId ?? NO_GROUP_KEY;
    const target = keptKeys.has(key) ? key : OTHER_KEY;
    const r = byMonth.get(row.month) ?? { month: row.month };
    r[target] = Number(r[target] ?? 0) + row.totalSpent;
    byMonth.set(row.month, r);
  }
  const rows = [...byMonth.values()].sort((a, b) => String(a.month).localeCompare(String(b.month)));
  return { rows, series };
};

/** "2026-12" → "12/2026" */
export const formatMonthLabel = (month: string) => {
  const [y, m] = month.split("-");
  return y && m ? `${Number(m)}/${y}` : month;
};
