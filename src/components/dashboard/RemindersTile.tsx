import { useNavigate } from 'react-router-dom'
import { BellRing } from 'lucide-react'
import { useReminderSummary } from '@/hooks/useReminders'
import { formatDateVI, formatVND } from '@/utils/format'
import { useT } from '@/i18n'

/** Ô "Nhắc việc" trên trang chủ: khoản gần nhất + số quá hạn. Ẩn khi chưa có nhắc việc nào. */
export const RemindersTile = () => {
    const navigate = useNavigate()
    const t = useT()
    const { data } = useReminderSummary()
    if (!data || (!data.next && data.overdue === 0)) return null
    const next = data.next

    return (
        <section aria-label={t('reminders.title')} className="rounded-3xl bg-surface p-5 flex flex-col sm:flex-row sm:items-center gap-3 min-w-0">
            <button type="button" onClick={() => navigate('/reminders')}
                className="flex items-center gap-2 text-base font-bold text-text-primary hover:underline shrink-0">
                <BellRing size={18} aria-hidden="true" /> {t('reminders.title')}
            </button>
            {next && (
                <p className="text-sm text-text-secondary flex-1 min-w-0 truncate">
                    {t('reminders.nextUp')}: <strong className="text-text-primary">{next.title}</strong>
                    {next.amount != null && <> · <span className="tabular-nums">{formatVND(next.amount)}</span></>}
                    {' · '}{t('reminders.dueOn', { date: formatDateVI(next.dueDate) })}
                </p>
            )}
            {data.overdue > 0 && (
                <span className="text-sm font-semibold text-danger-600 shrink-0">{t('reminders.overdue')}: {data.overdue}</span>
            )}
        </section>
    )
}
