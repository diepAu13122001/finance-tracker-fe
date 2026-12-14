import { describe, it, expect } from 'vitest'
import { findGroupForCategory, groupHouseholdItems, normalizeName } from '@/utils/household'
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
