import type { PriceWatch } from '@/types/priceTracker'
import { useT } from '@/i18n'

const TONE: Record<PriceWatch['verdict'], string> = {
    BEST: 'bg-success-50 text-success-600',
    GOOD: 'bg-primary-100 text-primary-700',
    HIGH: 'bg-danger-50 text-danger-600',
    NO_DATA: 'bg-surface-muted text-text-muted',
}

/** Giá gần nhất so với đáy 90 ngày */
export const VerdictBadge = ({ watch }: { watch: Pick<PriceWatch, 'verdict' | 'aboveMinPercent'> }) => {
    const t = useT()
    return (
        <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${TONE[watch.verdict]}`}>
            {t(`price.verdict.${watch.verdict}`, { pct: Math.round(watch.aboveMinPercent ?? 0) })}
        </span>
    )
}
