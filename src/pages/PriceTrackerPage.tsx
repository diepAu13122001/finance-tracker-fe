import { useMemo, useState } from 'react'
import { Camera, PenLine, Search, Target } from 'lucide-react'
import { Button } from '@/components/shared/Button'
import { DS } from '@/lib/design-system'
import { animations } from '@/lib/animations'
import { Skeleton } from '@/components/shared/Skeleton'
import { Sticker } from '@/components/shared/Sticker'
import { UpgradePrompt } from '@/components/shared'
import { ScanPricesModal } from '@/components/priceTracker/ScanPricesModal'
import { PriceWatchModal } from '@/components/priceTracker/PriceWatchModal'
import { ManualPriceModal } from '@/components/priceTracker/ManualPriceModal'
import { VerdictBadge } from '@/components/priceTracker/VerdictBadge'
import { usePriceWatches } from '@/hooks/usePriceTracker'
import { usePlan } from '@/hooks/usePlan'
import { formatDateVI, formatVND } from '@/utils/format'
import { normalizeName } from '@/utils/household'
import { useT } from '@/i18n'

const PriceTrackerPage = () => {
    const t = useT()
    const { isPremium } = usePlan()
    if (!isPremium) {
        return (
            <div className="max-w-3xl mx-auto p-4 sm:p-6">
                <h1 className={DS.heading1}>{t('price.title')}</h1>
                <p className={DS.muted}>{t('price.subtitle')}</p>
                <div className="mt-6"><UpgradePrompt requiredPlan="PREMIUM" layout="card" /></div>
            </div>
        )
    }
    return <PriceTrackerContent />
}

const PriceTrackerContent = () => {
    const t = useT()
    const { data: watches = [], isLoading } = usePriceWatches()
    const [scanOpen, setScanOpen] = useState(false)
    const [manualOpen, setManualOpen] = useState(false)
    const [selected, setSelected] = useState<string | null>(null)
    const [q, setQ] = useState('')

    const shown = useMemo(() => {
        const n = normalizeName(q)
        return n ? watches.filter(w => normalizeName(w.name).includes(n)) : watches
    }, [watches, q])

    return (
        <div className="max-w-3xl mx-auto p-4 sm:p-6 flex flex-col gap-5">
            <div className={`flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${animations.fadeInUp}`}>
                <div className="min-w-0">
                    <h1 className={DS.heading1}>{t('price.title')}</h1>
                    <p className={DS.muted}>{t('price.subtitle')}</p>
                </div>
                <div className="flex gap-2 shrink-0">
                    <Button variant="ghost" className="border border-surface-border" leftIcon={<PenLine size={16} />} onClick={() => setManualOpen(true)}>
                        {t('price.addManual')}
                    </Button>
                    <Button leftIcon={<Camera size={16} />} onClick={() => setScanOpen(true)}>{t('price.scan')}</Button>
                </div>
            </div>

            {watches.length > 4 && (
                <div className="relative">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
                    <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={t('price.search')} aria-label={t('price.search')}
                        className={`${DS.inputBase} pl-9`} />
                </div>
            )}

            {isLoading && <Skeleton className="h-48 rounded-3xl" />}

            {!isLoading && watches.length === 0 && (
                <div className={`${DS.card} text-center py-12`}>
                    <Sticker name="empty" size="lg" className="mx-auto mb-3" />
                    <p className={DS.heading3}>{t('price.empty')}</p>
                    <p className={`${DS.muted} mt-2 mb-4 max-w-md mx-auto`}>{t('price.emptyDesc')}</p>
                    <Button leftIcon={<Camera size={16} />} onClick={() => setScanOpen(true)}>{t('price.scan')}</Button>
                </div>
            )}

            {!isLoading && shown.length > 0 && (
                <ul className="bg-surface rounded-3xl border border-surface-border divide-y divide-surface-border">
                    {shown.map(w => (
                        <li key={w.id}>
                            <button type="button" onClick={() => setSelected(w.id)}
                                className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-surface-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500">
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 min-w-0">
                                        <span className="font-semibold text-text-primary truncate">{w.name}</span>
                                        {w.targetReached && (
                                            <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-success-50 text-success-600 shrink-0">
                                                <Target size={11} aria-hidden /> {t('price.targetReached')}
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-2 flex-wrap mt-1 text-xs text-text-muted">
                                        <VerdictBadge watch={w} />
                                        {w.min90 != null && (
                                            <span>{t('price.min90')}: <strong className="text-text-secondary tabular-nums">{formatVND(w.min90)}</strong>{w.min90Store ? ` ${t('price.at', { store: w.min90Store })}` : ''}</span>
                                        )}
                                        <span>· {t('price.records', { n: w.totalRecords })}</span>
                                    </div>
                                </div>
                                <div className="text-right shrink-0">
                                    <p className="font-bold tabular-nums text-text-primary">{w.latestPrice != null ? formatVND(w.latestPrice) : '—'}</p>
                                    {w.latestObservedAt && <p className="text-xs text-text-muted">{formatDateVI(w.latestObservedAt)}</p>}
                                </div>
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            <ScanPricesModal open={scanOpen} onClose={() => setScanOpen(false)} watches={watches} />
            <ManualPriceModal open={manualOpen} onClose={() => setManualOpen(false)} watches={watches} />
            <PriceWatchModal watchId={selected} onClose={() => setSelected(null)} />
        </div>
    )
}

export default PriceTrackerPage
