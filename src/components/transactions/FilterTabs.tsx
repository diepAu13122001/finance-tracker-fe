import { DS } from '@/lib/design-system'
import type { FilterType } from '@/services/transactionService'
import { useT, type MessageKey } from '@/i18n'

interface FilterTabsProps {
    active: FilterType
    onChange: (filter: FilterType) => void
    // Hiển thị số lượng nếu có
    counts?: {
        all: number
        income: number
        expense: number
    }
}

const TABS: { key: FilterType; label: MessageKey; activeClass: string }[] = [
    {
        key: 'ALL',
        label: 'filter.all',
        activeClass: 'bg-white text-text-primary shadow-sm',
    },
    {
        key: 'INCOME',
        label: 'filter.income',
        activeClass: 'bg-success-500 text-white shadow-sm',
    },
    {
        key: 'EXPENSE',
        label: 'filter.expense',
        activeClass: 'bg-danger-500 text-white shadow-sm',
    },

    { 
        key: 'TRANSFER', 
        label: 'filter.transfer',
        activeClass: 'bg-amber-400 text-white shadow-sm' 
    },
]

export const FilterTabs = ({ active, onChange, counts }: FilterTabsProps) => {
    const t = useT()
    return (
    <div className="grid grid-cols-4 w-full sm:flex sm:w-fit p-1 bg-text-primary/5 rounded-full gap-1">
        {TABS.map(tab => (
            <button
                className={`
                    px-1 sm:px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap
                    transition-all duration-200  
                    ${active === tab.key
                        ? tab.activeClass
                        : 'text-text-muted hover:text-text-primary'
                    }
                `}
                key={tab.key}
                onClick={() => onChange(tab.key)}
            >
                {t(tab.label)}

                {/* Badge số lượng */}
                {counts && (
                    <span className={`
            text-xs px-1.5 py-0.5 rounded-full
            ${active === tab.key
                            ? 'bg-white/20 text-white'
                            : 'bg-surface-border text-text-muted'
                        }
          `}>
                        {tab.key === 'ALL'
                            ? counts.all
                            : tab.key === 'INCOME'
                                ? counts.income
                                : counts.expense
                        }
                    </span>
                )}
            </button>
        ))}
    </div>
    )
}
