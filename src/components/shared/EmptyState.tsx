import { useT } from '@/i18n'
import { DS } from '@/lib/design-system'
import { Button } from './Button'
import type { LucideIcon } from 'lucide-react'
import { Sticker, type StickerName } from './Sticker'

// ─── Types ────────────────────────────────────────────────────────────────────

interface EmptyStateProps {
    sticker?: StickerName  // hình con lười, mặc định 'empty'
    title: string
    description: string
    action?: {
        label: string
        onClick: () => void
        icon?: LucideIcon
    }
    secondaryAction?: {
        label: string
        onClick: () => void
    }
}

// ─── Component ────────────────────────────────────────────────────────────────

export const EmptyState = ({
    sticker = 'empty',
    title,
    description,
    action,
    secondaryAction,
}: EmptyStateProps) => (
    <div className="flex flex-col items-center justify-center text-center gap-4 py-16 px-6">
        <Sticker name={sticker} size="lg" className="motion-safe:animate-float" />

        <div className="flex flex-col gap-1.5 max-w-xs">
            <h3 className={DS.heading3}>{title}</h3>
            <p className={DS.muted}>{description}</p>
        </div>

        {action && (
            <div className="flex flex-col items-center gap-2 mt-2">
                <Button
                    variant="primary"
                    leftIcon={action.icon ? <action.icon size={16} /> : undefined}
                    onClick={action.onClick}
                >
                    {action.label}
                </Button>

                {secondaryAction && (
                    <button
                        onClick={secondaryAction.onClick}
                        className={`${DS.muted} text-sm hover:text-text-secondary underline underline-offset-2`}
                    >
                        {secondaryAction.label}
                    </button>
                )}
            </div>
        )}
    </div>
)

// ─── Preset Empty States ──────────────────────────────────────────────────────
// Dùng sẵn ở nhiều chỗ — không cần truyền props lặp lại

export const NoTransactionsEmptyState = ({
    onAdd,
    filter,
}: {
    onAdd: () => void
    filter: 'ALL' | 'INCOME' | 'EXPENSE' | 'TRANSFER'
}) => {
    const t = useT()
    const configs = {
        ALL: {
            sticker: 'empty' as const,
            title: t('empty.allTitle'),
            description: t('empty.allDesc'),
            actionLabel: t('empty.allAction'),
        },
        INCOME: {
            sticker: 'money-tree' as const,
            title: t('empty.incomeTitle'),
            description: t('empty.incomeDesc'),
            actionLabel: t('empty.incomeAction'),
        },
        EXPENSE: {
            sticker: 'sleeping' as const,
            title: t('empty.expenseTitle'),
            description: t('empty.expenseDesc'),
            actionLabel: t('empty.expenseAction'),
        },
        TRANSFER: {
            sticker: 'face' as const,
            title: t('empty.transferTitle'),
            description: t('empty.transferDesc'),
            actionLabel: t('empty.transferAction'),
        },
    }

    const c = configs[filter]

    return (
        <EmptyState
            sticker={c.sticker}
            title={c.title}
            description={c.description}
            action={{ label: c.actionLabel, onClick: onAdd }}
        />
    )
}

export const NoDataChartEmptyState = () => {
    const t = useT()
    return (
        <EmptyState
            sticker="sleeping"
            title={t('misc.noChartData')}
            description={t('misc.noChartDataDesc')}
        />
    )
}

export const NoGoalsEmptyState = ({ onAdd }: { onAdd: () => void }) => {
    const t = useT()
    return (
        <EmptyState
            sticker="growing"
            title={t('misc.noGoals')}
            description={t('misc.noGoalsDesc')}
            action={{ label: t('misc.firstGoal'), onClick: onAdd }}
        />
    )
}