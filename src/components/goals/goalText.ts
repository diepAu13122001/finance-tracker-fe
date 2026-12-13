import type { Translate } from '@/i18n'
import type { GoalResponse } from '@/types/goal'
import { formatCompactVND } from '@/utils/format'

/** Dòng phụ dưới tiến độ: đã đạt / quá hạn / còn N ngày / cần thêm mỗi tháng. */
export const goalStatusText = (g: GoalResponse, t: Translate): string[] => {
    if (g.achieved) return [t('goals.achieved')]
    const parts: string[] = []
    if (g.daysLeft !== null) {
        if (g.daysLeft < 0) parts.push(t('goals.overdue', { days: -g.daysLeft }))
        else if (g.daysLeft === 0) parts.push(t('goals.dueToday'))
        else parts.push(t('goals.daysLeft', { days: g.daysLeft }))
    }
    if (g.monthlyRequired) parts.push(t('goals.monthlyRequired', { amount: formatCompactVND(g.monthlyRequired) }))
    else parts.push(t('goals.remaining', { amount: formatCompactVND(g.remainingAmount) }))
    return parts
}
