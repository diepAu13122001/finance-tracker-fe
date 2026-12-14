import { describe, it, expect, beforeEach } from 'vitest'
import {
    DEFAULT_WIDGET_ORDER,
    normalizeOrder,
    resolveDashboardLayout,
    type DashboardWidgetId,
} from '@/lib/dashboardWidgets'
import { useDashboardLayout } from '@/stores/dashboardLayoutStore'
import type { PlanId } from '@/types/plans'

const LEVEL: Record<PlanId, number> = { FREE: 1, PLUS: 2, PREMIUM: 3 }
const planOf = (plan: PlanId) => (required: PlanId) => LEVEL[plan] >= LEVEL[required]
const ids = (r: { id: DashboardWidgetId }[]) => r.map(w => w.id)

describe('resolveDashboardLayout', () => {
    it('Free chỉ thấy phần được dùng, không có ô khóa Plus/Premium', () => {
        const r = ids(resolveDashboardLayout({ order: DEFAULT_WIDGET_ORDER, hidden: [] }, planOf('FREE')))
        expect(r).toEqual(['overview', 'reminders', 'quickLinks', 'periodAnalytics', 'recent'])
    })

    it('Plus thấy AI, ví… nhưng không thấy Tủ đồ nhà (Premium)', () => {
        const r = ids(resolveDashboardLayout({ order: DEFAULT_WIDGET_ORDER, hidden: [] }, planOf('PLUS')))
        expect(r).toContain('quickEntry')
        expect(r).toContain('wallets')
        expect(r).not.toContain('household')
    })

    it('Free/Plus bỏ qua bố cục đã lưu (chỉ Premium được tùy chỉnh)', () => {
        const custom = { order: [...DEFAULT_WIDGET_ORDER].reverse(), hidden: ['overview'] as DashboardWidgetId[] }
        const r = ids(resolveDashboardLayout(custom, planOf('PLUS')))
        expect(r[0]).toBe('quickEntry')
        expect(r).toContain('overview')
    })

    it('Premium: theo thứ tự đã lưu và ẩn phần đã tắt', () => {
        const order: DashboardWidgetId[] = ['recent', 'overview', ...DEFAULT_WIDGET_ORDER.filter(i => i !== 'recent' && i !== 'overview')]
        const r = ids(resolveDashboardLayout({ order, hidden: ['quickEntry'] }, planOf('PREMIUM')))
        expect(r.slice(0, 2)).toEqual(['recent', 'overview'])
        expect(r).not.toContain('quickEntry')
        expect(r).toContain('household')
    })

    it('hai widget nửa hàng liền nhau xếp cạnh nhau, đứng lẻ thì chiếm cả hàng', () => {
        const paired = resolveDashboardLayout({ order: DEFAULT_WIDGET_ORDER, hidden: [] }, planOf('PREMIUM'))
        expect(paired.filter(w => w.span === 'half').map(w => w.id)).toEqual(['wallets', 'topSpending'])

        const alone = resolveDashboardLayout({ order: DEFAULT_WIDGET_ORDER, hidden: ['topSpending'] }, planOf('PREMIUM'))
        expect(alone.find(w => w.id === 'wallets')?.span).toBe('full')
    })
})

describe('normalizeOrder', () => {
    it('bỏ id lạ/trùng và thêm widget còn thiếu vào cuối', () => {
        const r = normalizeOrder(['recent', 'hack', 'recent', 'overview'])
        expect(r.slice(0, 2)).toEqual(['recent', 'overview'])
        expect(r).toHaveLength(DEFAULT_WIDGET_ORDER.length)
        expect(new Set(r).size).toBe(r.length)
    })
})

describe('dashboardLayoutStore', () => {
    beforeEach(() => useDashboardLayout.getState().reset())

    it('bật/tắt và đổi thứ tự', () => {
        const s = useDashboardLayout.getState()
        s.toggle('recent')
        expect(useDashboardLayout.getState().hidden).toEqual(['recent'])
        s.toggle('recent')
        expect(useDashboardLayout.getState().hidden).toEqual([])

        s.move('overview', -1)
        const order = useDashboardLayout.getState().order
        expect(order.indexOf('overview')).toBe(DEFAULT_WIDGET_ORDER.indexOf('overview') - 1)
    })

    it('không di chuyển ra ngoài đầu/cuối danh sách', () => {
        useDashboardLayout.getState().move(DEFAULT_WIDGET_ORDER[0], -1)
        expect(useDashboardLayout.getState().order).toEqual(DEFAULT_WIDGET_ORDER)
    })
})
