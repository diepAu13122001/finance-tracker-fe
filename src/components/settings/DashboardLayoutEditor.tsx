import { ArrowDown, ArrowUp, RotateCcw } from 'lucide-react'
import { useT } from '@/i18n'
import { useDashboardLayout } from '@/stores/dashboardLayoutStore'
import { usePlan } from '@/hooks/usePlan'
import { UpgradePrompt } from '@/components/shared/UpgradePrompt'

const arrowBtn = `grid h-9 w-9 place-items-center rounded-full text-text-secondary transition
    hover:bg-surface-muted hover:text-text-primary active:scale-95 disabled:opacity-30 disabled:pointer-events-none
    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500`

/** Bật/tắt và sắp xếp thành phần trang chủ — chỉ Premium. */
export const DashboardLayoutEditor = () => {
    const { hasLevel } = usePlan()
    const { order, hidden, toggle, move, reset } = useDashboardLayout()
    const t = useT()

    if (!hasLevel('PREMIUM')) {
        return (
            <UpgradePrompt
                requiredPlan="PREMIUM"
                layout="inline"
                title={t('layoutEditor.upgradeTitle')}
                description={t('layoutEditor.upgradeDesc')}
            />
        )
    }

    return (
        <div className="flex flex-col gap-3">
            <ol className="flex flex-col gap-2" aria-label={t('layoutEditor.order')}>
                {order.map((id, index) => {
                    const name = t(`widgets.${id}.label`)
                    const visible = !hidden.includes(id)
                    return (
                        <li
                            key={id}
                            className={`flex items-center gap-2 rounded-2xl border border-surface-border px-3 py-2 transition-opacity duration-200
                                ${visible ? '' : 'opacity-60'}`}
                        >
                            <span className="w-5 shrink-0 text-center text-xs font-medium text-text-muted tabular-nums">{index + 1}</span>
                            <div className="min-w-0 flex-1">
                                <p className="text-sm font-medium text-text-primary">{name}</p>
                                <p className="text-xs text-text-muted">{t(`widgets.${id}.desc`)}</p>
                            </div>
                            <button type="button" onClick={() => move(id, -1)} disabled={index === 0}
                                aria-label={t('layoutEditor.moveUp', { name })} className={arrowBtn}>
                                <ArrowUp size={16} />
                            </button>
                            <button type="button" onClick={() => move(id, 1)} disabled={index === order.length - 1}
                                aria-label={t('layoutEditor.moveDown', { name })} className={arrowBtn}>
                                <ArrowDown size={16} />
                            </button>
                            <button
                                type="button"
                                role="switch"
                                aria-checked={visible}
                                aria-label={t('layoutEditor.show', { name })}
                                onClick={() => toggle(id)}
                                className={`relative ml-1 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200
                                    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500
                                    ${visible ? 'bg-primary-500' : 'bg-text-primary/15'}`}
                            >
                                <span aria-hidden="true" className={`h-5 w-5 rounded-full bg-surface shadow transition-transform duration-200
                                    ${visible ? 'translate-x-[22px]' : 'translate-x-0.5'}`} />
                            </button>
                        </li>
                    )
                })}
            </ol>
            <button
                type="button"
                onClick={reset}
                className="inline-flex items-center gap-1.5 self-start rounded-full px-3 py-1.5 text-sm font-medium text-text-secondary hover:bg-surface-muted hover:text-text-primary"
            >
                <RotateCcw size={14} aria-hidden="true" /> {t('layoutEditor.reset')}
            </button>
        </div>
    )
}
