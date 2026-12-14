import { describe, it, expect } from 'vitest'
import { buildGroupSpendingChart, findGroupForCategory, formatMonthLabel, groupHouseholdItems, normalizeName } from '@/utils/household'
import type { HouseholdGroup, HouseholdItemResponse, ItemCategory } from '@/types/household'

const item = (id: string, groupId: string | null, extra: Partial<HouseholdItemResponse> = {}): HouseholdItemResponse => ({
    id, name: id, brand: null, category: 'OTHER', aiCategory: null, price: null, purchaseDate: null, expiryDate: null,
    quantity: null, unit: null, status: 'IN_USE', notifyBeforeDays: 7, notes: null, createdAt: '2026-12-01T00:00:00',
    daysUntilExpiry: null, expiringSoon: false, expired: false, groupId, ...extra,
})
const group = (id: string, sortOrder: number, name = id): HouseholdGroup => ({ id, name, color: '#000000', sortOrder, itemCount: 0 })

describe('groupHouseholdItems', () => {
    const groups = [group('b', 1), group('a', 0), group('empty', 2)]

    it('theo thứ tự nhóm, giữ thứ tự món, chưa phân nhóm xếp cuối', () => {
        const items = [item('x1', 'b'), item('y1', null), item('x2', 'a'), item('x3', 'b')]
        const s = groupHouseholdItems(items, groups, false)
        expect(s.map(x => x.id)).toEqual(['a', 'b', null])
        expect(s[1].items.map(i => i.id)).toEqual(['x1', 'x3'])
    })

    it('includeEmpty hiện cả nhóm chưa có món', () => {
        const s = groupHouseholdItems([item('x', 'a')], groups, true)
        expect(s.map(x => x.id)).toEqual(['a', 'b', 'empty'])
    })

    it('món thuộc nhóm đã bị xóa → vào Chưa phân nhóm', () => {
        const s = groupHouseholdItems([item('x', 'deleted')], groups, false)
        expect(s).toHaveLength(1)
        expect(s[0].id).toBeNull()
    })

    it('đếm món cần chú ý (hết hạn / sắp hết hạn)', () => {
        const s = groupHouseholdItems([item('x', 'a', { expired: true }), item('y', 'a', { expiringSoon: true }), item('z', 'a')], groups, false)
        expect(s[0].attention).toBe(2)
    })
})

describe('findGroupForCategory', () => {
    const vi = { SKINCARE: 'Chăm sóc da', HOUSECARE: 'Vệ sinh nhà', FOOD: 'Thực phẩm', CLOTHES: 'Quần áo', OTHER: 'Khác' } as Record<ItemCategory, string>
    const en = { SKINCARE: 'Skincare', HOUSECARE: 'Home care', FOOD: 'Food', CLOTHES: 'Clothes', OTHER: 'Other' } as Record<ItemCategory, string>

    it('khớp tên nhóm bỏ dấu, không phân biệt hoa thường, theo mọi ngôn ngữ', () => {
        const groups = [group('g1', 0, 'thuc pham'), group('g2', 1, 'Skincare')]
        expect(findGroupForCategory('FOOD', groups, [vi, en])?.id).toBe('g1')
        expect(findGroupForCategory('SKINCARE', groups, [vi, en])?.id).toBe('g2')
    })

    it('không có nhóm trùng → null', () => {
        expect(findGroupForCategory('CLOTHES', [group('g1', 0, 'Tủ lạnh')], [vi, en])).toBeNull()
    })
})

describe('normalizeName', () => {
    it('bỏ dấu và đổi đ → d', () => {
        expect(normalizeName('  Đồ Dùng ')).toBe('do dung')
    })
})

describe("buildGroupSpendingChart", () => {
  const labels = { noGroup: "Chưa phân nhóm", other: "Nhóm khác" };
  const row = (month: string, groupId: string | null, totalSpent: number) => ({
    month, groupId, groupName: groupId ? `Nhóm ${groupId}` : null, groupColor: groupId ? "#3b82f6" : null, totalSpent, itemCount: 1,
  });

  it("gom theo tháng, mỗi nhóm một khóa, nhóm chi nhiều nhất đứng đầu", () => {
    const { rows, series } = buildGroupSpendingChart([
      row("2026-12", "a", 100), row("2026-11", "b", 500), row("2026-12", null, 50), row("2026-11", "a", 30),
    ], labels);
    expect(series.map((s) => s.key)).toEqual(["b", "a", "__none"]);
    expect(series.find((s) => s.key === "__none")?.name).toBe("Chưa phân nhóm");
    expect(rows).toEqual([
      { month: "2026-11", b: 500, a: 30 },
      { month: "2026-12", a: 100, __none: 50 },
    ]);
  });

  it("quá nhiều nhóm thì gộp phần ít vào Nhóm khác", () => {
    const data = ["a", "b", "c", "d"].map((g, i) => row("2026-12", g, (4 - i) * 100));
    const { rows, series } = buildGroupSpendingChart(data, labels, 3);
    expect(series.map((s) => s.key)).toEqual(["a", "b", "__other"]);
    expect(series[2]).toMatchObject({ name: "Nhóm khác", total: 300 });
    expect(rows[0]).toEqual({ month: "2026-12", a: 400, b: 300, __other: 300 });
  });
});

describe("formatMonthLabel", () => {
  it("đổi YYYY-MM thành M/YYYY", () => {
    expect(formatMonthLabel("2026-03")).toBe("3/2026");
  });
});
