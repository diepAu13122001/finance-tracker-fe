import type { HouseholdGroup, HouseholdItemResponse, ItemCategory } from "@/types/household";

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
