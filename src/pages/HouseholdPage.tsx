import { useState } from 'react'
import { Plus, Star, Package } from 'lucide-react'
import { Button } from '@/components/shared/Button'
import { DS } from '@/lib/design-system'
import { PlanGate } from '@/components/shared/PlanGate'
import { HouseholdItemCard } from '@/components/household/HouseholdItemCard'
import { AddItemModal } from '@/components/household/AddItemModal'
import { ReviewModal } from '@/components/household/ReviewModal'
import { animations } from '@/lib/animations'
import { useHouseholdItems, useTopRatedItems } from '@/hooks/useHousehold'
import { Skeleton } from '@/components/shared/Skeleton'
import { ITEM_CATEGORY_CONFIG, ITEM_STATUS_CONFIG } from '@/types/household'
import type { HouseholdItemResponse, ItemCategory, ItemStatus } from '@/types/household'
import { UpgradePrompt } from '@/components/shared'
import { usePlan } from '@/hooks/usePlan'
import { Sticker } from '@/components/shared/Sticker'
import { useT } from '@/i18n'

type HouseholdTab = 'ITEMS' | 'TOP_RATED'

const HouseholdPage = () => {
    const [tab, setTab] = useState<HouseholdTab>('ITEMS')
    const [statusFilter, setStatus] = useState<ItemStatus | undefined>(undefined)
    const [catFilter, setCat] = useState<ItemCategory | undefined>(undefined)
    const [modalOpen, setModalOpen] = useState(false)
    const [editing, setEditing] = useState<HouseholdItemResponse | null>(null)
    const [reviewItem, setReviewItem] = useState<HouseholdItemResponse | null>(null)

    const { isPremium } = usePlan()
    // Chưa đủ gói → không gọi API (tránh 403 + thử lại vô ích)
    const { data, isLoading } = useHouseholdItems(0, 50, statusFilter, catFilter, isPremium)
    const { data: topRated, isLoading: loadingTop } = useTopRatedItems(undefined, isPremium)

    const items = data?.content ?? []
    const expiringCount = items.filter(i => i.expiringSoon || i.expired).length
    const t = useT()

    if (!isPremium) {
        return (

            <div className="max-w-3xl mx-auto p-4 sm:p-6">

                <div>
                    <h1 className={DS.heading1}>{t('household.title')}</h1>
                    <p className={DS.muted}>{t('household.subtitle')}</p>
                </div>
                <div className="mt-6"><UpgradePrompt requiredPlan="PREMIUM" layout="card" /></div>
            </div>
        )
    }

    return (
        <div className="max-w-3xl mx-auto p-4 sm:p-6 flex flex-col gap-6">
            <PlanGate requires="PREMIUM">

                <div className={`flex items-start justify-between gap-3 ${animations.fadeInUp}`}>
                    <div className="min-w-0">
                        <h1 className={DS.heading1}>{t('household.title')}</h1>
                        <p className={DS.muted}>{t('household.subtitle')}</p>
                    </div>
                    <Button className="shrink-0 whitespace-nowrap" leftIcon={<Plus size={16} />} onClick={() => { setEditing(null); setModalOpen(true) }}>
                        {t('household.add')}
                    </Button>
                </div>

                {/* Alert hết hạn */}
                {expiringCount > 0 && (
                    <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200">
                        <span className="text-amber-600">⏰</span>
                        <p className="text-sm text-amber-700">
                            <strong>{t('household.expiring', { n: expiringCount })}</strong>{t('household.expiringRest')}
                        </p>
                    </div>
                )}

                {/* Tabs */}
                <div className="flex gap-1 p-1 bg-surface-muted rounded-xl">
                    {[
                        { key: 'ITEMS' as const, label: t('household.tabItems'), icon: Package },
                        { key: 'TOP_RATED' as const, label: t('household.tabTop'), icon: Star },
                    ].map(tb => (
                        <button key={tb.key} onClick={() => setTab(tb.key)}
                            className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-all
                            ${tab === tb.key ? 'bg-white text-text-primary shadow-sm' : 'text-text-secondary'}`}>
                            {tb.label}
                        </button>
                    ))}
                </div>

                {/* ── Tab: ITEMS ── */}
                {tab === 'ITEMS' && (
                    <>
                        {/* Filters */}
                        <div className="flex flex-wrap gap-2">
                            {/* Status filter */}
                            <div className="flex gap-1 p-1 bg-surface-muted rounded-lg text-xs">
                                <button onClick={() => setStatus(undefined)}
                                    className={`px-2 py-1 rounded-md transition-colors
                                    ${!statusFilter ? 'bg-white shadow-sm text-text-primary' : 'text-text-muted'}`}>
                                    {t('household.all')}
                                </button>
                                {(Object.keys(ITEM_STATUS_CONFIG) as ItemStatus[]).map(s => (
                                    <button key={s} onClick={() => setStatus(s === statusFilter ? undefined : s)}
                                        className={`px-2 py-1 rounded-md transition-colors
                                        ${statusFilter === s ? 'bg-white shadow-sm text-text-primary' : 'text-text-muted'}`}>
                                        {t(`itemStatus.${s}`)}
                                    </button>
                                ))}
                            </div>

                            {/* Category filter */}
                            <div className="flex gap-1 flex-wrap">
                                {(Object.keys(ITEM_CATEGORY_CONFIG) as ItemCategory[]).map(cat => {
                                    const cfg = ITEM_CATEGORY_CONFIG[cat]
                                    return (
                                        <button key={cat} onClick={() => setCat(cat === catFilter ? undefined : cat)}
                                            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all border
                                            ${catFilter === cat
                                                    ? 'bg-primary-50 border-primary-300 text-primary-700'
                                                    : 'bg-surface border-surface-border text-text-muted'
                                                }`}>
                                            {cfg.emoji} {t(`itemCategories.${cat}`)}
                                        </button>
                                    )
                                })}
                            </div>
                        </div>

                        {isLoading && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-36 rounded-xl" />)}
                            </div>
                        )}

                        {!isLoading && items.length === 0 && (
                            <div className={`${DS.card} text-center py-12`}>
                                <Sticker name="empty" size="lg" className="mx-auto mb-3" />
                                <p className={DS.heading3}>{t('household.empty')}</p>
                                <p className={`${DS.muted} mt-2 mb-4`}>
                                    {t('household.emptyDesc')}
                                </p>
                                <Button leftIcon={<Plus size={16} />}
                                    onClick={() => setModalOpen(true)}>
                                    {t('household.addFirst')}
                                </Button>
                            </div>
                        )}

                        {!isLoading && items.length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {items.map(item => (
                                    <HouseholdItemCard
                                        key={item.id}
                                        item={item}
                                        onEdit={() => { setEditing(item); setModalOpen(true) }}
                                        onReview={() => setReviewItem(item)}
                                    />
                                ))}
                            </div>
                        )}
                    </>
                )}

                {/* ── Tab: TOP RATED ── */}
                {tab === 'TOP_RATED' && (
                    <div className="flex flex-col gap-3">
                        {loadingTop && <Skeleton className="h-64 rounded-xl" />}
                        {!loadingTop && (!topRated || topRated.length === 0) && (
                            <div className={`${DS.card} text-center py-10`}>
                                <Sticker name="trophy" size="lg" className="mx-auto mb-2" />
                                <p className={DS.heading3}>{t('household.noReviews')}</p>
                                <p className={`${DS.muted} mt-1`}>
                                    {t('household.noReviewsDesc')}
                                </p>
                            </div>
                        )}
                        {!loadingTop && topRated && topRated.map((item, i) => (
                            <div key={String(item.itemId)} className={`${DS.card} flex items-center gap-3`}>
                                <span className="text-lg font-bold text-text-muted w-6">{i + 1}</span>
                                <div className="flex-1 min-w-0">
                                    <div className="font-semibold text-text-primary truncate">{item.name}</div>
                                    {item.brand && <div className="text-xs text-text-muted">{item.brand}</div>}
                                </div>
                                <div className="flex items-center gap-1 flex-shrink-0">
                                    <Star size={14} fill="#f59e0b" color="#f59e0b" />
                                    <span className="font-bold text-amber-600">{Number(item.avgRating).toFixed(1)}</span>
                                    <span className="text-xs text-text-muted">({item.reviewCount})</span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* FAB mobile */}
                <button onClick={() => { setEditing(null); setModalOpen(true) }}
                    aria-label={t('household.addAria')}
                    className="fixed bottom-20 right-4 z-40 md:hidden w-14 h-14 rounded-full bg-primary-500 text-white flex items-center justify-center shadow-lg hover:bg-primary-600 active:scale-95 transition-all">
                    <Plus size={24} />
                </button>

                <AddItemModal
                    isOpen={modalOpen}
                    onClose={() => setModalOpen(false)}
                    editingItem={editing}
                />
                <ReviewModal
                    item={reviewItem}
                    onClose={() => setReviewItem(null)}
                />
            </PlanGate>
        </div>
    )
}

export default HouseholdPage