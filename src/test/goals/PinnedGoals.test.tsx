import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { useLocale } from '@/i18n'
import type { GoalResponse } from '@/types/goal'

const state: { level: boolean; goals: Partial<GoalResponse>[] } = { level: true, goals: [] }

vi.mock('@/hooks/usePlan', () => ({ usePlan: () => ({ hasLevel: () => state.level }) }))
vi.mock('@/hooks/useGoals', () => ({
    useGoals: () => ({ data: state.goals, isLoading: false, isError: false }),
}))

const { PinnedGoals } = await import('@/components/goals/PinnedGoals')

const g = (id: string, pinned: boolean, chartType: 'RING' | 'SLOTH' = 'RING'): Partial<GoalResponse> => ({
    id, name: `Mục tiêu ${id}`, categoryName: `Mục tiêu ${id}`, categoryColor: '#123456', targetAmount: 1_000_000,
    currentAmount: 500_000, remainingAmount: 500_000, progressPercent: 50, achieved: false, startDate: '2026-01-01',
    deadline: null, daysLeft: null, monthlyRequired: null, chartType, pinned,
})

const renderIt = () => render(<MemoryRouter><PinnedGoals /></MemoryRouter>)

beforeEach(() => {
    useLocale.setState({ locale: 'vi' })
    state.level = true
})

describe('PinnedGoals (đầu trang chủ)', () => {
    it('Chỉ hiện mục tiêu đã ghim, đúng dạng biểu đồ', () => {
        state.goals = [g('a', true, 'RING'), g('b', false), g('c', true, 'SLOTH')]
        const { container } = renderIt()

        expect(screen.getByRole('article', { name: 'Mục tiêu a' })).toBeInTheDocument()
        expect(screen.getByRole('article', { name: 'Mục tiêu c' })).toBeInTheDocument()
        expect(screen.queryByRole('article', { name: 'Mục tiêu b' })).not.toBeInTheDocument()
        // Biểu đồ con lười có sticker; vòng tròn thì không
        expect(container.querySelectorAll('img[src*="sloth-face"]')).toHaveLength(1)
    })

    it('Chưa ghim gì → lời mời đặt mục tiêu', () => {
        state.goals = [g('a', false)]
        renderIt()
        expect(screen.getByRole('button', { name: 'Đặt mục tiêu' })).toBeInTheDocument()
    })

    it('Gói Free → không hiện gì', () => {
        state.level = false
        state.goals = [g('a', true)]
        const { container } = renderIt()
        expect(container).toBeEmptyDOMElement()
    })
})
