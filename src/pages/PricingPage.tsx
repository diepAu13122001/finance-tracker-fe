import { useNavigate, useSearchParams } from 'react-router-dom'
import { PlanCard } from '@/components/pricing/PlanCard'
import { FeatureRow } from '@/components/pricing/FeatureRow'
import { DS } from '@/lib/design-system'
import { usePlan } from '@/hooks/usePlan'
import { PLAN_CONFIG, PLAN_LEVELS } from '@/types/plans'
import { ChevronLeft } from 'lucide-react'
import { paymentService } from '@/services/paymentService'
import { notify } from '@/lib/toast'
import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/authStore'
import { useProfile } from '@/hooks/useProfile'
import { useT, type Translate } from '@/i18n'

// ─── Data ─────────────────────────────────────────────────────────────────────

// Dữ liệu gói tạo theo ngôn ngữ hiện tại.
// Plus = người muốn hiểu và kiểm soát chi tiêu; Premium = cả nhà, chi tiêu + đồ dùng + nhắc việc + so giá.
const buildPlanCards = (t: Translate) => [
    {
        planId: 'FREE' as const,
        name: t('pricing.free'),
        price: 0,
        description: t('pricing.plans.FREE.desc'),
        features: [
            t('pricing.plans.FREE.f1'),
            t('pricing.plans.FREE.f2'),
            t('pricing.plans.FREE.f3'),
            t('plan2.freeF5', { n: PLAN_CONFIG.FREE.maxReminders }),
        ],
    },
    {
        planId: 'PLUS' as const,
        name: 'Plus',
        price: PLAN_CONFIG.PLUS.priceVnd,
        description: t('pricing.plans.PLUS.desc'),
        audience: t('plan2.whoPlus'),
        isPopular: true,
        features: [t('plan2.plusF.f1'), t('plan2.plusF.f2'), t('plan2.plusF.f3'), t('plan2.plusF.f4'), t('plan2.plusF.f5'), t('plan2.plusF.f6')],
    },
    {
        planId: 'PREMIUM' as const,
        name: 'Premium',
        price: PLAN_CONFIG.PREMIUM.priceVnd,
        description: t('pricing.plans.PREMIUM.desc'),
        audience: t('plan2.whoPremium'),
        features: [t('plan2.premiumF.f1'), t('plan2.premiumF.f2'), t('plan2.premiumF.f3'), t('plan2.premiumF.f4'), t('plan2.premiumF.f5'), t('plan2.premiumF.f6')],
    },
]

const buildFeatureRows = (t: Translate) => {
    const unlimited = t('pricing.unlimited')
    return [
        { label: t('plan2.rows.billing'), free: '—', plus: t('plan2.rows.once'), premium: t('plan2.rows.once'), highlight: true },
        { label: t('pricing.rows.tx'), free: '50', plus: unlimited, premium: unlimited },
        { label: t('pricing.rows.categories'), free: false, plus: true, premium: true },
        { label: t('pricing.rows.budgets'), free: false, plus: true, premium: true },
        { label: t('pricing.rows.goals'), free: false, plus: true, premium: true },
        { label: t('pricing.rows.csv'), free: false, plus: true, premium: true },
        { label: t('plan2.rows.reminders'), free: String(PLAN_CONFIG.FREE.maxReminders), plus: unlimited, premium: unlimited },
        { label: t('plan2.rows.aiQuota'), free: 0, plus: String(PLAN_CONFIG.PLUS.maxAiMessagesPerMonth), premium: String(PLAN_CONFIG.PREMIUM.maxAiMessagesPerMonth), highlight: true },
        { label: t('pricing.rows.household'), free: false, plus: false, premium: true },
        { label: t('pricing.rows.expiry'), free: false, plus: false, premium: true },
        { label: t('pricing.rows.reviews'), free: false, plus: false, premium: true },
        { label: t('plan2.rows.priceTracking'), free: false, plus: false, premium: true },
        { label: t('plan2.rows.family'), free: false, plus: false, premium: t('plan2.seats', { n: PLAN_CONFIG.PREMIUM.familySeats }), highlight: true },
    ]
}

// ─── Component ────────────────────────────────────────────────────────────────

const PricingPage = () => {
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const { plan } = usePlan()
    const [upgrading, setUpgrading] = useState<'PLUS' | 'PREMIUM' | null>(null)
    const t = useT()
    const planCards = useMemo(() => buildPlanCards(t), [t])
    const featureRows = useMemo(() => buildFeatureRows(t), [t])
    const loggedIn = useAuthStore(s => !!s.token)
    // Báo giá theo tài khoản: đã có Plus → Premium chỉ còn phần chênh lệch; đã sở hữu → không cho mua lại
    const { data: quotes } = useQuery({ queryKey: ['payment-quotes'], queryFn: paymentService.getQuotes, enabled: loggedIn, staleTime: 60 * 1000 })
    const { data: profile } = useProfile(loggedIn)

    // /pricing?required=PREMIUM — hiện banner khi bị redirect từ PlanGate
    const requiredPlan = searchParams.get('required')

    // Tuần 4: thay bằng PayOS payment flow
    const handleUpgrade = async (planId: 'PLUS' | 'PREMIUM') => {

        try {
            const { checkoutUrl } = await paymentService.createPaymentLink(planId)
            // Redirect cứng — PayOS host trang thanh toán ngoài app
            window.location.assign(checkoutUrl)
        } catch {
            notify.error(t('pricing.linkFailed'))
            setUpgrading(null)
        }

    }

    return (
        <div className="min-h-screen bg-surface-muted">
            <div className="max-w-5xl mx-auto px-4 py-12 flex flex-col gap-12">

                {/* Header */}
                <div className="flex items-center gap-3 mb-4">
                    <button
                        onClick={() => navigate(-1)}
                        className="flex items-center gap-1.5 text-sm text-text-muted hover:text-text-primary transition-colors"
                    >
                        <ChevronLeft size={18} />
                        {t('pricing.back')}
                    </button>
                </div>
                <div className="text-center flex flex-col gap-3">
                    <h1 className={`${DS.heading1} text-3xl`}>{t('pricing.title')}</h1>
                    <p className={DS.muted}>
                        {t('pricing.subtitle')}
                    </p>
                </div>



                {/* Banner khi bị redirect từ PlanGate */}
                {requiredPlan && (
                    <div className="bg-primary-50 border border-primary-100 rounded-2xl px-5 py-4 text-center">
                        <p className="text-sm text-primary-700 font-medium">
                            {t('pricing.requires')}{' '}
                            <strong>{requiredPlan === 'PREMIUM' ? 'Premium' : 'Plus'}</strong>
                        </p>
                    </div>
                )}

                {/* Plan cards — 3 cột */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {planCards.map((card) => {
                        const quote = quotes?.find(q => q.planId === card.planId)
                        const viaFamily = card.planId === 'PREMIUM' && profile?.planSource === 'FAMILY'
                        const ownedNote = quote?.alreadyOwned ? t('plan2.owned') : viaFamily ? t('plan2.coveredByFamily') : undefined
                        return (
                        <PlanCard
                            key={card.planId}
                            {...card}
                            payPrice={quote && !quote.alreadyOwned ? quote.priceVnd : undefined}
                            ownedNote={ownedNote}
                            isCurrentPlan={plan === card.planId}
                            isIncluded={PLAN_LEVELS[card.planId] < PLAN_LEVELS[plan]}
                            onUpgrade={() => {
                                if (upgrading) return  // ← thêm guard này
                                if (card.planId !== 'FREE') { setUpgrading(card.planId); handleUpgrade(card.planId) }
                            }}
                        />
                        )
                    })}
                </div>

                {/* Bảng so sánh chi tiết */}
                <div className={`${DS.card} flex flex-col gap-1`}>
                    <h2 className={`${DS.heading2} mb-4`}>{t('pricing.compare')}</h2>

                    {/* Header bảng */}
                    <div className="grid grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))] sm:grid-cols-4 gap-1.5 sm:gap-2 px-2 sm:px-4 py-2 mb-2">
                        <span className={DS.label}>{t('pricing.feature')}</span>
                        <span className={`${DS.label} text-center`}>{t('pricing.free')}</span>
                        <span className={`${DS.label} text-center text-primary-600`}>Plus</span>
                        <span className={`${DS.label} text-center text-primary-600`}>Premium</span>
                    </div>

                    {/* Các hàng tính năng */}
                    {featureRows.map((row, index) => (
                        <FeatureRow key={index} {...row} />
                    ))}
                </div>

                {/* FAQ ngắn */}
                <div className="flex flex-col gap-4">
                    <h2 className={DS.heading2}>{t('pricing.faq')}</h2>

                    {[
                        { q: t('plan2.faq.q1'), a: t('plan2.faq.a1') },
                        { q: t('plan2.faq.q2'), a: t('plan2.faq.a2') },
                        { q: t('plan2.faq.q3'), a: t('plan2.faq.a3') },
                        { q: t('plan2.faq.q4'), a: t('plan2.faq.a4') },
                        { q: t('pricing.q3'), a: t('pricing.a3') },
                    ].map((item, index) => (
                        <div key={index} className={DS.card}>
                            <p className={`${DS.heading3} mb-1`}>{item.q}</p>
                            <p className={DS.muted}>{item.a}</p>
                        </div>
                    ))}
                </div>

            </div>
        </div>
    )
}

export default PricingPage