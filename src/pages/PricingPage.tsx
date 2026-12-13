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
import { useT, type Translate } from '@/i18n'

// ─── Data ─────────────────────────────────────────────────────────────────────

// Dữ liệu gói tạo theo ngôn ngữ hiện tại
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
            t('pricing.plans.FREE.f4'),
        ],
    },
    {
        planId: 'PLUS' as const,
        name: 'Plus',
        price: PLAN_CONFIG.PLUS.priceVnd,
        description: t('pricing.plans.PLUS.desc'),
        isPopular: true,
        features: [
            t('pricing.plans.PLUS.f1'),
            t('pricing.plans.PLUS.f2'),
            t('pricing.plans.PLUS.f3'),
            t('pricing.plans.PLUS.f4'),
            t('pricing.plans.PLUS.f5'),
            t('pricing.plans.PLUS.f6'),
        ],
    },
    {
        planId: 'PREMIUM' as const,
        name: 'Premium',
        price: PLAN_CONFIG.PREMIUM.priceVnd,
        description: t('pricing.plans.PREMIUM.desc'),
        features: [
            t('pricing.plans.PREMIUM.f1'),
            t('pricing.plans.PREMIUM.f2'),
            t('pricing.plans.PREMIUM.f3'),
            t('pricing.plans.PREMIUM.f4'),
            t('pricing.plans.PREMIUM.f5'),
            t('pricing.plans.PREMIUM.f6'),
        ],
    },
]

const buildFeatureRows = (t: Translate) => {
    const unlimited = t('pricing.unlimited')
    return [
        { label: t('pricing.rows.tx'), free: '50', plus: unlimited, premium: unlimited, highlight: true },
        { label: t('pricing.rows.categories'), free: false, plus: true, premium: true },
        { label: t('pricing.rows.goals'), free: false, plus: true, premium: true },
        { label: t('pricing.rows.budgets'), free: true, plus: true, premium: true },
        { label: t('pricing.rows.csv'), free: false, plus: true, premium: true },
        { label: t('pricing.rows.dark'), free: false, plus: true, premium: true },
        { label: t('pricing.rows.ai'), free: 0, plus: t('pricing.aiMsgs'), premium: unlimited, highlight: true },
        { label: t('pricing.rows.aiCat'), free: false, plus: false, premium: true },
        { label: t('pricing.rows.household'), free: false, plus: false, premium: true },
        { label: t('pricing.rows.expiry'), free: false, plus: false, premium: true },
        { label: t('pricing.rows.reviews'), free: false, plus: false, premium: true },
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
                    <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-4 text-center">
                        <p className="text-sm text-amber-700 font-medium">
                            {t('pricing.requires')}{' '}
                            <strong>{requiredPlan === 'PREMIUM' ? '💎 Premium' : '⭐ Plus'}</strong>
                        </p>
                    </div>
                )}

                {/* Plan cards — 3 cột */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {planCards.map((card) => (
                        <PlanCard
                            key={card.planId}
                            {...card}
                            isCurrentPlan={plan === card.planId}
                            isIncluded={PLAN_LEVELS[card.planId] < PLAN_LEVELS[plan]}
                            onUpgrade={() => {
                                if (upgrading) return  // ← thêm guard này
                                if (card.planId !== 'FREE') handleUpgrade(card.planId)
                            }}
                        />
                    ))}
                </div>

                {/* Bảng so sánh chi tiết */}
                <div className={`${DS.card} flex flex-col gap-1`}>
                    <h2 className={`${DS.heading2} mb-4`}>{t('pricing.compare')}</h2>

                    {/* Header bảng */}
                    <div className="grid grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))] sm:grid-cols-4 gap-1.5 sm:gap-2 px-2 sm:px-4 py-2 mb-2">
                        <span className={DS.label}>{t('pricing.feature')}</span>
                        <span className={`${DS.label} text-center`}>{t('pricing.free')}</span>
                        <span className={`${DS.label} text-center text-primary-600`}>Plus</span>
                        <span className={`${DS.label} text-center text-amber-600`}>Premium</span>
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
                        { q: t('pricing.q1'), a: t('pricing.a1') },
                        { q: t('pricing.q2'), a: t('pricing.a2') },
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