import { describe, it, expect } from 'vitest'
import { toHouseholdParams } from '@/services/householdService'

describe('toHouseholdParams', () => {
    it('bỏ tham số rỗng và expiry=ALL', () => {
        expect(toHouseholdParams({ expiry: 'ALL', q: '  ' }, 0, 200)).toEqual({ page: 0, size: 200 })
    })
    it('giữ bộ lọc, cắt khoảng trắng ở từ khóa', () => {
        expect(toHouseholdParams({ status: 'IN_USE', groupId: 'NONE', expiry: 'D7', sort: 'EXPIRY', q: ' sữa ' }, 1, 50))
            .toEqual({ page: 1, size: 50, status: 'IN_USE', groupId: 'NONE', expiry: 'D7', sort: 'EXPIRY', q: 'sữa' })
    })
})
