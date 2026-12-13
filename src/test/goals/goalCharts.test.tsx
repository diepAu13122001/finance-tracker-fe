import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { GoalRing } from '@/components/goals/GoalRing'
import { SlothClimb } from '@/components/goals/SlothClimb'
import { goalStatusText } from '@/components/goals/goalText'
import { makeGoalSchema } from '@/components/goals/goalForm'
import { translate, useLocale } from '@/i18n'
import type { GoalResponse } from '@/types/goal'

const goal = (over: Partial<GoalResponse> = {}): GoalResponse => ({
    id: 'g1', name: 'Mua xe', categoryId: 'c1', categoryName: 'Tiết kiệm', categoryIcon: 'car',
    categoryColor: '#22c55e', categoryType: 'EXPENSE', targetAmount: 10_000_000, currentAmount: 2_500_000,
    remainingAmount: 7_500_000, progressPercent: 25, achieved: false, startDate: '2026-01-01',
    deadline: null, daysLeft: null, monthlyRequired: null, chartType: 'RING', pinned: true, sortOrder: 0,
    ...over,
})

beforeEach(() => useLocale.setState({ locale: 'vi' }))

describe('Biểu đồ mục tiêu', () => {
    it('Vòng tròn: hiện % và giá trị progressbar, chặn trong 0..100', () => {
        const { rerender } = render(<GoalRing percent={42.4} color="#000" label="Tiến độ" />)
        const bar = screen.getByRole('progressbar', { name: 'Tiến độ' })
        expect(bar).toHaveAttribute('aria-valuenow', '42')
        expect(bar).toHaveTextContent('42%')

        rerender(<GoalRing percent={180} color="#000" label="Tiến độ" />)
        expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100')
    })

    it('Con lười: chưa đạt dùng sticker leo cây, đạt 100% đổi sang cúp', () => {
        const { container, rerender } = render(<SlothClimb percent={30} color="#0f0" label="Lười" />)
        expect(container.querySelector('img')?.getAttribute('src')).toContain('sloth-face')
        expect(screen.getByRole('progressbar', { name: 'Lười' })).toHaveAttribute('aria-valuenow', '30')

        rerender(<SlothClimb percent={100} color="#0f0" label="Lười" />)
        expect(container.querySelector('img')?.getAttribute('src')).toContain('sloth-trophy')
    })
})

describe('goalStatusText()', () => {
    const t = translate

    it('Đã đạt → chỉ báo đạt mục tiêu', () => {
        expect(goalStatusText(goal({ achieved: true, remainingAmount: 0 }), t)).toEqual(['Đã đạt mục tiêu!'])
    })

    it('Có hạn → số ngày còn lại + số cần mỗi tháng', () => {
        const parts = goalStatusText(goal({ daysLeft: 45, monthlyRequired: 3_750_000 }), t)
        expect(parts[0]).toBe('Còn 45 ngày')
        expect(parts[1]).toMatch(/^Cần thêm .+\/tháng$/)
    })

    it('Quá hạn và hạn hôm nay', () => {
        expect(goalStatusText(goal({ daysLeft: -3, monthlyRequired: 7_500_000 }), t)[0]).toBe('Quá hạn 3 ngày')
        expect(goalStatusText(goal({ daysLeft: 0, monthlyRequired: 7_500_000 }), t)[0]).toBe('Hạn chót hôm nay')
    })

    it('Không hạn → số tiền còn thiếu', () => {
        expect(goalStatusText(goal(), t)[0]).toMatch(/^Còn thiếu /)
    })
})

describe('makeGoalSchema()', () => {
    const schema = makeGoalSchema(translate)
    const base = { categoryId: 'c1', name: '', target: '50m', startDate: '2026-01-01', deadline: '', chartType: 'SLOTH' as const, pinned: true }

    it('Nhận kiểu gõ tắt 50m và hạn trống', () => {
        expect(schema.safeParse(base).success).toBe(true)
    })

    it('Thiếu danh mục / số tiền 0 → lỗi', () => {
        expect(schema.safeParse({ ...base, categoryId: '' }).success).toBe(false)
        expect(schema.safeParse({ ...base, target: '0' }).success).toBe(false)
        expect(schema.safeParse({ ...base, target: 'abc' }).success).toBe(false)
    })

    it('Hạn chót trước ngày bắt đầu → lỗi ở trường deadline', () => {
        const r = schema.safeParse({ ...base, deadline: '2025-12-31' })
        expect(r.success).toBe(false)
        if (!r.success) expect(r.error.issues[0].path).toEqual(['deadline'])
    })
})
