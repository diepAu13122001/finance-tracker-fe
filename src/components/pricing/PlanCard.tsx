import { DS } from '@/lib/design-system'
import { Check } from 'lucide-react'
import { LockedBadge } from '@/components/shared/LockedBadge'
import type { PlanId } from '@/types/plans'
import { useT } from '@/i18n'
import { formatVND } from '@/utils/format'

// ─── Types ────────────────────────────────────────────────────────────────────

interface PlanCardProps {
    planId: PlanId
    name: string
    price: number       // giá trọn đời (trả một lần), 0 = miễn phí
    /** Giá thực trả nếu khác giá niêm yết (nâng cấp Plus → Premium chỉ trả chênh lệch) */
    payPrice?: number
    /** Đã sở hữu gói (tự mua) hoặc đang có Premium nhờ gia đình */
    ownedNote?: string
    /** Dòng nhỏ dưới giá: người dùng gói này là ai */
    audience?: string
    description: string
    features: string[]     // danh sách tính năng nổi bật
    isCurrentPlan: boolean
    /** Gói thấp hơn gói đang dùng → không cho "nâng cấp" xuống */
    isIncluded?: boolean
    isPopular?: boolean
    onUpgrade: () => void
}

// ─── Component ────────────────────────────────────────────────────────────────

export const PlanCard = ({
    planId,
    name,
    price,
    description,
    features,
    isCurrentPlan,
    isIncluded = false,
    isPopular = false,
    payPrice,
    ownedNote,
    audience,
    onUpgrade,
}: PlanCardProps) => {
    const discounted = payPrice != null && payPrice < price
    const isPremium = planId === 'PREMIUM'
    const t = useT()

    return (
        <div className={`
      relative flex flex-col rounded-2xl border p-6 gap-5
      ${isPopular
                ? 'border-primary-500 bg-surface'
                : 'border-surface-border bg-surface'
            }
    `}>

            {/* Badge "Phổ biến" */}
            {isPopular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className={`${DS.badge} bg-primary-500 text-white px-3`}>
                        {t('pricing.popular')}
                    </span>
                </div>
            )}

            {/* Header */}
            <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                    <h3 className={DS.heading2}>{name}</h3>
                    {planId !== 'FREE' && (
                        <LockedBadge requiredPlan={planId as Exclude<PlanId, 'FREE'>} />
                    )}
                </div>
                <p className={DS.muted}>{description}</p>
                {audience && <p className="text-xs text-text-secondary">{audience}</p>}
            </div>

            {/* Giá */}
            <div className="flex items-baseline gap-1">
                {price === 0 ? (
                    <span className="text-3xl font-bold text-text-primary">{t('pricing.free')}</span>
                ) : (
                    <div className="flex flex-col gap-0.5">
                        <div className="flex items-baseline gap-2 flex-wrap">
                            <span className="text-3xl font-bold tabular-nums tracking-tight text-text-primary">
                                {formatVND(discounted ? payPrice! : price)}
                            </span>
                            {discounted && <span className="text-sm text-text-muted line-through tabular-nums">{formatVND(price)}</span>}
                            <span className={DS.muted}>{t('plan2.lifetime')}</span>
                        </div>
                        <span className="text-xs text-text-muted">{discounted ? t('plan2.upgradeNote') : t('plan2.payOnce')}</span>
                    </div>
                )}
            </div>

            {/* Tính năng nổi bật */}
            <ul className="flex flex-col gap-2 flex-1">
                {features.map((feature, index) => (
                    <li key={index} className="flex items-start gap-2">
                        <Check
                            size={16}
                            className={`shrink-0 mt-0.5 ${isPremium ? 'text-primary-600' : 'text-success-600'}`}
                        />
                        <span className={DS.body}>{feature}</span>
                    </li>
                ))}
            </ul>

            {/* CTA Button */}
            {ownedNote ? (
                <div className="text-center py-2 rounded-full bg-surface-muted">
                    <span className={`${DS.label} text-text-muted`}>{ownedNote}</span>
                </div>
            ) : isCurrentPlan ? (
                <div className="text-center py-2 rounded-lg bg-surface-muted">
                    <span className={`${DS.label} text-text-muted`}>{t('pricing.current')}</span>
                </div>
            ) : isIncluded ? (
                <div className="text-center py-2 rounded-lg bg-surface-muted">
                    <span className={`${DS.label} text-text-muted`}>{t('pricing.included')}</span>
                </div>
            ) : (
                <button
                    onClick={onUpgrade}
                    className={isPremium ? DS.btnPremium : DS.btnPrimary}
                >
                    {price === 0 ? t('pricing.startFree') : discounted ? t('plan2.upgradeFor', { amount: formatVND(payPrice!) }) : t('pricing.upgradeTo', { name })}
                </button>
            )}

        </div>
    )
}