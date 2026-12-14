import { describe, it, expect, beforeEach } from 'vitest'
import { relativeTime } from '@/utils/relativeTime'
import { translate, useLocale } from '@/i18n'

describe('relativeTime', () => {
    beforeEach(() => useLocale.getState().setLocale('vi'))
    const now = new Date('2026-12-14T10:00:00Z')

    it('dưới 1 phút / phút / giờ / ngày', () => {
        expect(relativeTime('2026-12-14T09:59:40Z', translate, now)).toBe('Vừa xong')
        expect(relativeTime('2026-12-14T09:45:00Z', translate, now)).toBe('15 phút trước')
        expect(relativeTime('2026-12-14T07:00:00Z', translate, now)).toBe('3 giờ trước')
        expect(relativeTime('2026-12-12T10:00:00Z', translate, now)).toBe('2 ngày trước')
    })

    it('quá 7 ngày → ngày cụ thể', () => {
        expect(relativeTime('2026-11-01T10:00:00Z', translate, now)).toMatch(/2026/)
    })
})
