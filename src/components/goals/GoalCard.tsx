import { Pin, PinOff, Pencil, Trash2, ChevronUp, ChevronDown } from 'lucide-react'
import type { GoalResponse } from '@/types/goal'
import { formatCompactVND, formatDateVI } from '@/utils/format'
import { useT } from '@/i18n'
import { GoalChart } from './GoalChart'
import { goalStatusText } from './goalText'

interface GoalCardProps {
    goal: GoalResponse
    onEdit?: (g: GoalResponse) => void
    onDelete?: (g: GoalResponse) => void
    onTogglePin?: (g: GoalResponse) => void
    onMove?: (g: GoalResponse, dir: -1 | 1) => void
    isFirst?: boolean
    isLast?: boolean
    /** compact: thẻ trên trang chủ — không có nút thao tác */
    compact?: boolean
}

const iconBtn = 'p-2 rounded-full text-text-muted hover:bg-surface-muted hover:text-text-primary transition-colors disabled:opacity-30 disabled:pointer-events-none'

export const GoalCard = ({ goal: g, onEdit, onDelete, onTogglePin, onMove, isFirst, isLast, compact = false }: GoalCardProps) => {
    const t = useT()
    const status = goalStatusText(g, t)

    return (
        <article
            aria-label={g.name}
            className={`flex flex-col rounded-3xl bg-surface ${compact ? 'p-4' : 'p-4 sm:p-5 border border-surface-border'}`}
        >
            <div className="flex items-center gap-3 sm:gap-4">
                <GoalChart
                    type={g.chartType}
                    percent={g.progressPercent}
                    color={g.categoryColor}
                    label={t('goals.progressLabel', { name: g.name })}
                    size={compact ? 'sm' : 'md'}
                />

                <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                            <h3 className="line-clamp-2 break-words text-base font-semibold leading-snug text-text-primary">{g.name}</h3>
                            {g.name !== g.categoryName && (
                                <p className="truncate text-xs text-text-muted">
                                    <span className="mr-1 inline-block h-2 w-2 rounded-full align-middle" style={{ backgroundColor: g.categoryColor }} aria-hidden="true" />
                                    {g.categoryName}
                                </p>
                            )}
                        </div>
                        {g.pinned && !compact && (
                            <span className="hidden shrink-0 rounded-full bg-primary-50 px-2 py-0.5 text-xs font-medium text-primary-600 sm:inline-block">
                                {t('goals.pinned')}
                            </span>
                        )}
                    </div>

                    <p className="mt-1.5 text-lg font-bold tabular-nums text-text-primary">
                        {t('goals.of', { current: formatCompactVND(g.currentAmount), target: formatCompactVND(g.targetAmount) })}
                    </p>
                    <p className={`mt-0.5 text-sm ${g.achieved ? 'font-medium text-success-600' : g.daysLeft !== null && g.daysLeft < 0 ? 'text-danger-600' : 'text-text-secondary'}`}>
                        {status.join(' · ')}
                    </p>
                    {!compact && (
                        <p className="mt-1 text-xs text-text-muted">
                            {t('goals.since', { date: formatDateVI(g.startDate) })}
                            {g.deadline ? ` → ${formatDateVI(g.deadline)}` : ''}
                        </p>
                    )}
                </div>
            </div>

            {/* Thao tác: hàng riêng bên dưới để không chen vào chữ trên màn hình hẹp */}
            {!compact && (
                <div className="mt-3 flex items-center justify-between gap-1 border-t border-surface-border pt-2 sm:justify-start">
                    <button type="button" className={iconBtn} onClick={() => onTogglePin?.(g)}
                        aria-label={g.pinned ? t('goals.unpin') : t('goals.pin')} title={g.pinned ? t('goals.unpin') : t('goals.pin')}>
                        {g.pinned ? <PinOff size={16} /> : <Pin size={16} />}
                    </button>
                    <button type="button" className={iconBtn} onClick={() => onEdit?.(g)} aria-label={t('goals.edit')} title={t('goals.edit')}>
                        <Pencil size={16} />
                    </button>
                    <button type="button" className={iconBtn} onClick={() => onDelete?.(g)} aria-label={t('goals.delete')} title={t('goals.delete')}>
                        <Trash2 size={16} />
                    </button>
                    <span className="mx-1 h-5 w-px bg-surface-border" aria-hidden="true" />
                    <button type="button" className={iconBtn} disabled={isFirst} onClick={() => onMove?.(g, -1)}
                        aria-label={t('goals.moveUp', { name: g.name })}>
                        <ChevronUp size={16} />
                    </button>
                    <button type="button" className={iconBtn} disabled={isLast} onClick={() => onMove?.(g, 1)}
                        aria-label={t('goals.moveDown', { name: g.name })}>
                        <ChevronDown size={16} />
                    </button>
                </div>
            )}
        </article>
    )
}
