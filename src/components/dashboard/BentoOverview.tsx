import { useNavigate } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { useTransactionSummary, useTransactions } from '@/hooks/useTransactions'
import { formatVND } from '@/utils/format'
import { useT } from '@/i18n'

/** Mục tiêu tỷ lệ tiết kiệm mặc định cho "Quỹ tự do" (sau này cho người dùng tự đặt). */
export const SAVINGS_GOAL_PERCENT = 20

const tile = 'rounded-3xl bg-surface p-4 sm:p-5 flex flex-col gap-1 min-w-0'
const label = 'text-xs sm:text-sm text-text-muted'
const skeleton = 'h-9 w-32 rounded-lg bg-surface-muted animate-pulse'

const isToday = (d: string) => new Date(d).toDateString() === new Date().toDateString()

/**
 * Lưới ô tổng quan (Bento) — xem DESIGN.md.
 * Đúng MỘT ô màu nhấn: "Quỹ tự do".
 */
export const BentoOverview = () => {
    const navigate = useNavigate()
    const t = useT()

    const now = new Date()
    const { data: summary, isLoading } = useTransactionSummary({
        year: now.getFullYear(),
        month: now.getMonth() + 1,
    })
    const { data: recent } = useTransactions(0, 'EXPENSE')

    const money = formatVND

    const income = summary?.totalIncome ?? 0
    const expense = summary?.totalExpense ?? 0
    const remaining = summary?.balance ?? 0
    const spentRatio = income > 0 ? Math.min(100, Math.round((expense / income) * 100)) : 0
    const savingsRate = income > 0 ? Math.round((remaining / income) * 100) : 0
    const goalRatio = Math.max(0, Math.min(100, Math.round((savingsRate / SAVINGS_GOAL_PERCENT) * 100)))

    const spentToday = (recent?.content ?? [])
        .filter(t => isToday(t.transactionDate))
        .reduce((s, t) => s + t.amount, 0)

    return (
        <section aria-label={t('overview.aria')} className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">

            {/* Còn lại tháng này */}
            <div className={`${tile} col-span-2`}>
                <span className={label}>{t('overview.remaining')}</span>
                {isLoading ? <div className={skeleton} /> : (
                    <span className={`text-[1.75rem] leading-tight sm:text-3xl md:text-4xl font-bold tracking-tight tabular-nums break-words
                        ${remaining < 0 ? 'text-danger-600' : 'text-text-primary'}`}>
                        {money(remaining)}
                    </span>
                )}
                <div className="mt-3 h-2 rounded-full bg-surface-muted overflow-hidden" aria-hidden="true">
                    <div className="h-full rounded-full bg-primary-500 transition-all" style={{ width: `${spentRatio}%` }} />
                </div>
                <div className="mt-1 flex flex-wrap justify-between gap-x-4 text-xs sm:text-sm text-text-secondary">
                    <span>{t('overview.income')} <span className="font-medium text-success-600 tabular-nums">{money(income)}</span></span>
                    <span>{t('overview.expense')} <span className="font-medium text-danger-600 tabular-nums">{money(expense)}</span> · {t('overview.ofIncome', { p: spentRatio })}</span>
                </div>
            </div>

            {/* Quỹ tự do — ô màu nhấn duy nhất */}
            <div className="rounded-3xl bg-accent text-accent-on p-4 sm:p-5 flex flex-col gap-1 min-w-0">
                <span className="text-xs sm:text-sm font-medium">{t('overview.freedomFund')}</span>
                <span className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight tabular-nums">
                    {isLoading ? '—' : `${savingsRate}%`}
                </span>
                <span className="text-xs sm:text-sm leading-snug">{t('overview.savedOfIncome', { goal: SAVINGS_GOAL_PERCENT })}</span>
                <div className="mt-auto pt-3">
                    <div className="h-2 rounded-full bg-accent-on/15 overflow-hidden"
                        role="progressbar" aria-label={t('overview.goalProgress')}
                        aria-valuenow={goalRatio} aria-valuemin={0} aria-valuemax={100}>
                        <div className="h-full rounded-full bg-accent-on" style={{ width: `${goalRatio}%` }} />
                    </div>
                </div>
            </div>

            {/* Chi hôm nay */}
            <div className={tile}>
                <span className={label}>{t('overview.spentToday')}</span>
                <span className="text-xl sm:text-3xl md:text-4xl font-bold tracking-tight tabular-nums break-words text-text-primary">
                    {money(spentToday)}
                </span>
                <button
                    type="button"
                    onClick={() => navigate('/expenses')}
                    className="mt-auto pt-3 inline-flex items-center gap-1 self-start whitespace-nowrap text-xs sm:text-sm font-medium text-primary-600 hover:underline"
                >
                    {t('overview.viewTransactions')} <ArrowUpRight size={14} aria-hidden="true" />
                </button>
            </div>

        </section>
    )
}
