import { useNavigate } from 'react-router-dom'
import { Package } from 'lucide-react'
import { useHouseholdItems } from '@/hooks/useHousehold'
import { usePlan } from '@/hooks/usePlan'
import { useT } from '@/i18n'

/** Ô "Tủ đồ nhà" trên trang chủ — chỉ Premium (gói khác không thấy ô này). */
export const HouseholdTile = () => {
    const navigate = useNavigate()
    const t = useT()
    const canUse = usePlan().hasLevel('PREMIUM')
    const { data } = useHouseholdItems(0, 50, undefined, undefined, canUse)

    if (!canUse) return null

    const items = data?.content ?? []
    const alerts = items.filter(i => i.status === 'NEED_RESTOCK' || i.expiringSoon || i.expired)

    return (
        <section aria-label={t('householdTile.title')} className="rounded-3xl bg-surface p-5 flex flex-col gap-3 min-w-0">
            <div className="flex items-center justify-between gap-3">
                <button
                    type="button"
                    onClick={() => navigate('/household')}
                    className="flex items-center gap-2 text-base font-bold text-text-primary hover:underline"
                >
                    <Package size={18} aria-hidden="true" /> {t('householdTile.title')}
                </button>
                <span className={`text-sm font-medium ${alerts.length ? 'text-danger-600' : 'text-success-600'}`}>
                    {alerts.length ? t('householdTile.needAttention', { n: alerts.length }) : t('householdTile.allGood')}
                </span>
            </div>

            <div className="flex flex-wrap gap-2">
                {(alerts.length ? alerts : items).slice(0, 8).map(i => (
                    <button
                        key={i.id}
                        type="button"
                        onClick={() => navigate(`/household/${i.id}`)}
                        className={`rounded-full border px-3 py-1.5 text-sm transition-colors hover:bg-surface-muted
                            ${i.status === 'NEED_RESTOCK' || i.expired
                                ? 'border-danger-500 text-danger-600'
                                : i.expiringSoon ? 'border-text-muted text-text-primary' : 'border-surface-border text-text-secondary'}`}
                    >
                        {i.name}
                        <span className="ml-1 text-text-muted">
                            {i.status === 'NEED_RESTOCK' ? t('householdTile.needBuy')
                                : i.expired ? t('householdTile.expired')
                                    : i.daysUntilExpiry !== null ? t('householdTile.daysLeft', { n: i.daysUntilExpiry }) : ''}
                        </span>
                    </button>
                ))}
                {items.length === 0 && (
                    <button type="button" onClick={() => navigate('/household')}
                        className="text-sm font-medium text-primary-600 hover:underline">
                        {t('householdTile.addFirst')}
                    </button>
                )}
            </div>
        </section>
    )
}
