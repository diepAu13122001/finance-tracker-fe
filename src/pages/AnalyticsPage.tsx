import { useState } from 'react'
import { DS } from '@/lib/design-system'
import { DailyBarChart } from '@/components/charts/DailyBarChart'
import { MonthlyTrendChart } from '@/components/charts/MonthlyTrendChart'
import { CategoryPieChart } from '@/components/charts/CategoryPieChart'
import { PlanGate } from '@/components/shared/PlanGate'
import { useCategoryChart } from '@/hooks/useCharts'
import { usePlan } from '@/hooks/usePlan'
import { UpgradePrompt } from '@/components/shared'
import { HouseholdAnalyticsSection } from '@/components/household/HouseholdAnalyticsSection'
import { useT, type MessageKey } from '@/i18n'


const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)
const QUARTERS = [
    { value: 1, startMonth: 1, endMonth: 3 },
    { value: 2, startMonth: 4, endMonth: 6 },
    { value: 3, startMonth: 7, endMonth: 9 },
    { value: 4, startMonth: 10, endMonth: 12 },
]
const CURRENT_YEAR = new Date().getFullYear()
const YEARS = [CURRENT_YEAR, CURRENT_YEAR - 1, CURRENT_YEAR - 2]

type DailyFilterMode = 'month' | 'quarter'
type PieFilterMode = 'month' | 'quarter' | 'year'

const AnalyticsPage = () => {

    const { isPlus, isPremium } = usePlan()
    const t = useT()

    if (!isPlus) {
        return (

            <div className="max-w-3xl mx-auto p-4 sm:p-6">

                <div>
                    <h1 className={DS.heading1}>{t('analytics.title')}</h1>
                    <p className={DS.muted}>{t('analytics.subtitle')}</p>
                </div>
                <div className="mt-6"><UpgradePrompt requiredPlan="PLUS" layout="card" /></div>
            </div>
        )
    }

    return <AnalyticsContent isPremium={isPremium} />
}

// Tách riêng để mọi hook luôn được gọi theo cùng thứ tự (không nằm sau return sớm ở trên)
const AnalyticsContent = ({ isPremium }: { isPremium: boolean }) => {
    const now = new Date()
    const t = useT()
    const monthLabel = (m: number) => t(`monthNames.m${m}` as MessageKey)
    const quarterLabel = (q: typeof QUARTERS[number]) => t('analytics.quarterRange', {
        n: q.value,
        from: t(`monthShort.m${q.startMonth}` as MessageKey),
        to: t(`monthShort.m${q.endMonth}` as MessageKey),
    })

    // ── Daily chart filters ──────────────────────────────────────────────────
    const [dailyMode, setDailyMode] = useState<DailyFilterMode>('month')
    const [dailyYear, setDailyYear] = useState(now.getFullYear())
    const [dailyMonth, setDailyMonth] = useState(now.getMonth() + 1)
    const [dailyQuarter, setDailyQuarter] = useState(Math.ceil((now.getMonth() + 1) / 3))

    // ── Monthly trend filters ────────────────────────────────────────────────
    const [trendYear, setTrendYear] = useState(now.getFullYear())

    // ── Pie chart filters ────────────────────────────────────────────────────
    const [pieMode, setPieMode] = useState<PieFilterMode>('month')  // 👈 THÊM
    const [pieYear, setPieYear] = useState(now.getFullYear())
    const [pieMonth, setPieMonth] = useState(now.getMonth() + 1)
    const [pieQuarter, setPieQuarter] = useState(Math.ceil((now.getMonth() + 1) / 3))
    const [pieType, setPieType] = useState<'EXPENSE' | 'INCOME'>('EXPENSE')

    // Build params cho pie chart theo mode
    const pieCategoryParams = (() => {
        const base = { type: pieType, year: pieYear } as const
        if (pieMode === 'month') return { ...base, month: pieMonth }
        if (pieMode === 'quarter') {
            const q = QUARTERS.find(q => q.value === pieQuarter)!
            return { ...base, startMonth: q.startMonth, endMonth: q.endMonth }
        }
        return base // year mode — no month/startMonth/endMonth
    })()

    const { data: categoryChartData, isLoading: isLoadingPie } =
        useCategoryChart(pieCategoryParams)

    const quarterToMonths = (q: number) => ({
        startMonth: (q - 1) * 3 + 1,
        endMonth: q * 3,
    })

    const dailyChartParams = dailyMode === 'month'
        ? { year: dailyYear, month: dailyMonth }
        : { year: dailyYear, ...quarterToMonths(dailyQuarter) }

    return (
        <div className="max-w-3xl mx-auto p-4 sm:p-6 flex flex-col gap-6">

            <div>
                <h1 className={DS.heading1}>{t('analytics.title')}</h1>
                <p className={DS.muted}>{t('analytics.subtitle')}</p>
            </div>

            <PlanGate
                requires="PREMIUM"
                fallback={isPremium ? null : <UpgradePrompt requiredPlan="PREMIUM" layout="card" />}
            >
                <HouseholdAnalyticsSection />
            </PlanGate>

            {/* ── Chart 1: Daily ──────────────────────────────────────── */}
            <div className="flex flex-col gap-3">
                <div>
                    <h2 className={DS.heading2}>{t('analytics.dailyTitle')}</h2>
                    <p className={DS.muted}>{t('analytics.dailyDesc')}</p>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
                    <div className="col-span-2 flex p-1 bg-surface-muted rounded-lg sm:w-fit">
                        {([{ key: 'month', label: t('analytics.byMonth') }, { key: 'quarter', label: t('analytics.byQuarter') }] as { key: DailyFilterMode; label: string }[]).map(tab => (
                            <button key={tab.key} onClick={() => setDailyMode(tab.key)}
                                className={`flex-1 sm:flex-none whitespace-nowrap px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${dailyMode === tab.key ? 'bg-surface text-text-primary shadow-sm' : 'text-text-muted hover:text-text-primary'}`}>
                                {tab.label}
                            </button>
                        ))}
                    </div>
                    <select aria-label={t('analytics.selectYear')} value={dailyYear} onChange={e => setDailyYear(Number(e.target.value))} className={`${DS.selectBase} w-full sm:w-24`}>
                        {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                    </select>
                    {dailyMode === 'month' && (
                        <select aria-label={t('analytics.selectMonth')} value={dailyMonth} onChange={e => setDailyMonth(Number(e.target.value))} className={`${DS.selectBase} w-full sm:w-28`}>
                            {MONTHS.map(m => <option key={m} value={m}>{monthLabel(m)}</option>)}
                        </select>
                    )}
                    {dailyMode === 'quarter' && (
                        <select aria-label={t('analytics.selectQuarter')} value={dailyQuarter} onChange={e => setDailyQuarter(Number(e.target.value))} className={`${DS.selectBase} w-full sm:w-40`}>
                            {QUARTERS.map(q => <option key={q.value} value={q.value}>{quarterLabel(q)}</option>)}
                        </select>
                    )}
                </div>
                <DailyBarChart {...dailyChartParams} />
            </div>

            {/* ── Chart 2: Monthly trend ──────────────────────────────── */}
            <div className="flex flex-col gap-3">
                <div>
                    <h2 className={DS.heading2}>{t('analytics.trendTitle')}</h2>
                    <p className={DS.muted}>{t('analytics.trendDesc')}</p>
                </div>
                <div className="flex items-center gap-2">
                    <span className={DS.label}>{t('analytics.yearLabel')}</span>
                    <select aria-label={t('analytics.selectYear')} value={trendYear} onChange={e => setTrendYear(Number(e.target.value))} className={`${DS.selectBase} w-24`}>
                        {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                    </select>
                </div>
                <MonthlyTrendChart year={trendYear} />
            </div>

            {/* ── Chart 3: Pie chart ──────────────────────────────────── */}
            <div className="flex flex-col gap-3">
                <div>
                    <h2 className={DS.heading2}>{t('analytics.pieTitle')}</h2>
                    <p className={DS.muted}>{t('analytics.pieDesc')}</p>
                </div>

                {/* Filter row 1: type */}
                <div className="flex flex-wrap items-center gap-2">

                    {/* EXPENSE/INCOME toggle */}
                    <div className="flex p-1 bg-surface-muted rounded-lg">
                        {([{ key: 'EXPENSE', label: t('txItem.expense') }, { key: 'INCOME', label: t('txItem.income') }] as { key: 'EXPENSE' | 'INCOME'; label: string }[]).map(tab => (
                            <button key={tab.key} onClick={() => setPieType(tab.key)}
                                className={`flex-1 sm:flex-none whitespace-nowrap px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${pieType === tab.key ? 'bg-surface text-text-primary shadow-sm' : 'text-text-muted hover:text-text-primary'}`}>
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
                    {/* Month/Quarter/Year mode */}
                    <div className="col-span-2 flex p-1 bg-surface-muted rounded-lg sm:w-fit">
                        {([
                            { key: 'month', label: t('period.month') },
                            { key: 'quarter', label: t('period.quarter') },
                            { key: 'year', label: t('period.year') },
                        ] as { key: PieFilterMode; label: string }[]).map(tab => (
                            <button key={tab.key} onClick={() => setPieMode(tab.key)}
                                className={`flex-1 sm:flex-none whitespace-nowrap px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${pieMode === tab.key ? 'bg-surface text-text-primary shadow-sm' : 'text-text-muted hover:text-text-primary'}`}>
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Năm */}
                    <select aria-label={t('analytics.selectYear')} value={pieYear} onChange={e => setPieYear(Number(e.target.value))} className={`${DS.selectBase} w-full sm:w-24`}>
                        {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                    </select>

                    {/* Tháng — chỉ hiện khi mode = month */}
                    {pieMode === 'month' && (
                        <select aria-label={t('analytics.selectMonth')} value={pieMonth} onChange={e => setPieMonth(Number(e.target.value))} className={`${DS.selectBase} w-full sm:w-28`}>
                            {MONTHS.map(m => <option key={m} value={m}>{monthLabel(m)}</option>)}
                        </select>
                    )}

                    {/* Quý — chỉ hiện khi mode = quarter */}
                    {pieMode === 'quarter' && (
                        <select aria-label={t('analytics.selectQuarter')} value={pieQuarter} onChange={e => setPieQuarter(Number(e.target.value))} className={`${DS.selectBase} w-full sm:w-40`}>
                            {QUARTERS.map(q => <option key={q.value} value={q.value}>{quarterLabel(q)}</option>)}
                        </select>
                    )}
                </div>

                <CategoryPieChart
                    data={categoryChartData ?? []}
                    title={
                        pieType === 'EXPENSE'
                            ? t('analytics.pieExpense')
                            : t('analytics.pieIncome')
                    }
                    isLoading={isLoadingPie}
                />
            </div>

        </div>
    )
}

export default AnalyticsPage
