import { DS } from '@/lib/design-system'
import type { SummaryParams } from '@/services/transactionService'
import { useT } from '@/i18n'

interface PeriodSelectorProps {
    params: SummaryParams
    onChange: (params: SummaryParams) => void
}

const CURRENT_YEAR = new Date().getFullYear()
const YEARS = [CURRENT_YEAR, CURRENT_YEAR - 1, CURRENT_YEAR - 2]
const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]

type ViewMode = 'month' | 'quarter' | 'year'

export const PeriodSelector = ({ params, onChange }: PeriodSelectorProps) => {
    const currentYear = new Date().getFullYear()
    const currentMonth = new Date().getMonth() + 1
    const t = useT()

    // Xác định mode hiện tại
    const mode: ViewMode = params.quarter
        ? 'quarter'
        : params.month
            ? 'month'
            : 'year'

    const selectedYear = params.year ?? currentYear

    return (
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">

            {/* Tab chọn mode */}
            <div className="col-span-2 flex p-1 bg-surface-muted rounded-lg sm:w-fit">
                {([
                    { key: 'month', label: t('period.month') },
                    { key: 'quarter', label: t('period.quarter') },
                    { key: 'year', label: t('period.year') },
                ] as { key: ViewMode; label: string }[]).map(tab => (
                    <button
                        key={tab.key}
                        onClick={() => {
                            if (tab.key === 'month') {
                                onChange({ year: selectedYear, month: currentMonth })
                            } else if (tab.key === 'quarter') {
                                const q = Math.ceil(currentMonth / 3)
                                onChange({ year: selectedYear, quarter: q })
                            } else {
                                onChange({ year: selectedYear })
                            }
                        }}
                        className={`
              flex-1 sm:flex-none px-3 py-1 rounded-md text-sm font-medium transition-colors
              ${mode === tab.key
                                ? 'bg-surface text-text-primary shadow-sm'
                                : 'text-text-muted hover:text-text-primary'
                            }
            `}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Chọn năm */}
            <select
                value={selectedYear}
                onChange={e => onChange({ ...params, year: Number(e.target.value) })}
                className={DS.selectBase + ' w-full sm:w-28'}
            >
                {YEARS.map(y => (
                    <option key={y} value={y}>{y}</option>
                ))}
            </select>

            {/* Chọn tháng — chỉ hiện khi mode = month */}
            {mode === 'month' && (
                <select
                    value={params.month ?? currentMonth}
                    onChange={e => onChange({ year: selectedYear, month: Number(e.target.value) })}
                    className={DS.selectBase + ' w-full sm:w-28'}
                >
                    {MONTHS.map(m => (
                        <option key={m} value={m}>{t('period.monthN', { n: m })}</option>
                    ))}
                </select>
            )}

            {/* Chọn quý — chỉ hiện khi mode = quarter */}
            {mode === 'quarter' && (
                <select
                    value={params.quarter ?? 1}
                    onChange={e => onChange({ year: selectedYear, quarter: Number(e.target.value) })}
                    className={DS.selectBase + ' w-full sm:w-24'}
                >
                    {[1, 2, 3, 4].map(q => (
                        <option key={q} value={q}>{t('period.quarterN', { n: q })}</option>
                    ))}
                </select>
            )}

        </div>
    )
}