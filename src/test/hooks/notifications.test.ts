import { describe, it, expect } from 'vitest'
import { pickNewForPopup } from '@/hooks/useNotifications'
import type { AppNotification } from '@/types/notification'

const n = (id: string, createdAt: string, isRead = false): AppNotification =>
    ({ id, type: 'REMINDER_DUE', title: id, message: '', relatedId: '', link: '/reminders', isRead, createdAt })

describe('pickNewForPopup', () => {
    const list = [n('a', '2026-12-14T10:00:00'), n('b', '2026-12-14T09:00:00'), n('c', '2026-12-14T11:00:00', true)]

    it('chưa có mốc → mọi tin chưa đọc', () => {
        expect(pickNewForPopup(list, null).map(x => x.id)).toEqual(['a', 'b'])
    })
    it('chỉ tin mới hơn mốc đã hiện và chưa đọc', () => {
        expect(pickNewForPopup(list, '2026-12-14T09:30:00').map(x => x.id)).toEqual(['a'])
    })
})
