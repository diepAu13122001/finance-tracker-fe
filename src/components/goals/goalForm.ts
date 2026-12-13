import { z } from 'zod'
import type { Translate } from '@/i18n'
import { parseSmartVNDInput } from '@/utils/format'

/** Ngày hôm nay dạng YYYY-MM-DD theo giờ máy (không lệch múi giờ như toISOString). */
export const todayISO = () => {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Schema form mục tiêu — tạo theo ngôn ngữ hiện tại để câu báo lỗi đổi theo. */
export const makeGoalSchema = (t: Translate) => z.object({
    categoryId: z.string().min(1, t('goals.categoryRequired')),
    name: z.string().max(60, t('goals.nameMax')),
    target: z.string().refine(v => {
        const n = parseSmartVNDInput(v || '')
        return Number.isFinite(n) && n > 0
    }, t('goals.targetRequired')),
    startDate: z.string().min(1),
    deadline: z.string(),
    chartType: z.enum(['RING', 'SLOTH']),
    pinned: z.boolean(),
}).refine(d => !d.deadline || d.deadline >= d.startDate, {
    path: ['deadline'],
    message: t('goals.deadlineBeforeStart'),
})

export type GoalFormData = z.infer<ReturnType<typeof makeGoalSchema>>
