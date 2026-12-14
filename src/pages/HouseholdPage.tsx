import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, ChevronDown, ChevronRight, FolderCog, Plus, Search, X } from 'lucide-react'
import { Button } from '@/components/shared/Button'
import { DS } from '@/lib/design-system'
import { HouseholdItemRow } from '@/components/household/HouseholdItemRow'
import { AddItemModal } from '@/components/household/AddItemModal'
import { ReviewModal } from '@/components/household/ReviewModal'
import { GroupManagerModal } from '@/components/household/GroupManagerModal'
import { StarRating } from '@/components/household/StarRating'
import { animations } from '@/lib/animations'
import { useHouseholdGroups, useHouseholdList, useTopRatedItems } from '@/hooks/useHousehold'
import { useFamily } from '@/hooks/useFamily'
import { Skeleton } from '@/components/shared/Skeleton'
import {
    EXPIRY_WINDOWS, HOUSEHOLD_SORTS, ITEM_STATUS_CONFIG,
    type ExpiryWindow, type HouseholdItemResponse, type HouseholdSort, type ItemStatus,
} from '@/types/household'
import { groupHouseholdItems } from '@/utils/household'
import { UpgradePrompt } from '@/components/shared'
import { usePlan } from '@/hooks/usePlan'
import { Sticker } from '@/components/shared/Sticker'
import { useT } from '@/i18n'

type HouseholdTab = 'ITEMS' | 'TOP_RATED'

const HouseholdPage = () => {
    const { isPremium } = usePlan()
    const t = useT()
    if (!isPremium) {
        return (
            <div className="max-w-3xl mx-auto p-4 sm:p-6">
                <h1 className={DS.heading1}>{t('household.title')}</h1>
                <p className={DS.muted}>{t('household.subtitle')}</p>
                <div className="mt-6"><UpgradePrompt requiredPlan="PREMIUM" layout="card" /></div>
            </div>
        )
    }
    return <HouseholdContent />
}

/** Gõ xong 300ms mới tìm — đỡ gọi API mỗi phím */
const useDebounced = <T,>(value: T, ms = 300) => {
    const [v, setV] = useState(value)
    useEffect(() => {
        const id = setTimeout(() => setV(value), ms)
        return () => clearTimeout(id)
    }, [value, ms])
    return v
}

const chip = (active: boolean) =>
    `px-3 py-1.5 rounded-full text-xs font-medium border transition-colors whitespace-nowrap
    ${active ? 'bg-primary-500 border-primary-500 text-white' : 'bg-surface border-surface-border text-text-secondary hover:bg-surface-muted'}`

const HouseholdContent = () => {
    const t = useT()
    const [tab, setTab] = useState<HouseholdTab>('ITEMS')
    const [status, setStatus] = useState<ItemStatus | undefined>(undefined)
    const [groupId, setGroupId] = useState<string>('')
    const [expiry, setExpiry] = useState<ExpiryWindow>('ALL')
    const [sort, setSort] = useState<HouseholdSort>('SMART')
    const [search, setSearch] = useState('')
    const q = useDebounced(search)
    const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})

    const [modalOpen, setModalOpen] = useState(false)
    const [editing, setEditing] = useState<HouseholdItemResponse | null>(null)
    const [presetGroup, setPresetGroup] = useState<string | null>(null)
    const [reviewItem, setReviewItem] = useState<HouseholdItemResponse | null>(null)
    const [groupsOpen, setGroupsOpen] = useState(false)

    const { data, isLoading } = useHouseholdList({ status, groupId: groupId || undefined, expiry, sort, q })
    const { data: groups = [] } = useHouseholdGroups()
    const { data: family } = useFamily()
    // Banner "cần chú ý": đếm trên toàn bộ kho, không phụ thuộc bộ lọc đang chọn
    const { data: allData } = useHouseholdList({ sort: 'SMART' })
    const { data: topRated, isLoading: loadingTop } = useTopRatedItems(undefined, tab === 'TOP_RATED')

    const items = useMemo(() => data?.content ?? [], [data])
    const filtering = !!status || !!groupId || expiry !== 'ALL' || !!q.trim()
    const sections = useMemo(() => groupHouseholdItems(items, groups, !filtering), [items, groups, filtering])
    const attention = (allData?.content ?? []).filter(i => i.status !== 'FINISHED' && (i.expired || i.expiringSoon))
    const attentionCount = attention.length
    const hasExpired = attention.some(i => i.expired)

    const clearFilters = () => { setStatus(undefined); setGroupId(''); setExpiry('ALL'); setSearch('') }
    const openCreate = (group: string | null = null) => { setEditing(null); setPresetGroup(group); setModalOpen(true) }
    const openEdit = (item: HouseholdItemResponse) => { setEditing(item); setModalOpen(true) }

    return (
        <div className="max-w-3xl mx-auto p-4 sm:p-6 flex flex-col gap-5">
            <div className={`flex items-start justify-between gap-3 ${animations.fadeInUp}`}>
                <div className="min-w-0">
                    <h1 className={DS.heading1}>{t('household.title')}</h1>
                    <p className={DS.muted}>{family ? t('hh.sharedSubtitle') : t('household.subtitle')}</p>
                </div>
                <div className="flex gap-2 shrink-0">
                    <Button variant="ghost" className="border border-surface-border" leftIcon={<FolderCog size={16} />} onClick={() => setGroupsOpen(true)}>
                        <span className="hidden sm:inline">{t('hh.manageGroups')}</span>
                        <span className="sm:hidden sr-only">{t('hh.manageGroups')}</span>
                    </Button>
                    <Button className="hidden md:inline-flex whitespace-nowrap" leftIcon={<Plus size={16} />} onClick={() => openCreate(null)}>
                        {t('household.add')}
                    </Button>
                </div>
            </div>

            {attentionCount > 0 && expiry === 'ALL' && (
                <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-danger-50 border border-danger-200">
                    <AlertTriangle size={16} className="text-danger-600 shrink-0" aria-hidden />
                    <p className="text-sm text-danger-700 flex-1 min-w-0">{t('hh.attentionBanner', { n: attentionCount })}</p>
                    <button type="button" onClick={() => { setTab('ITEMS'); setExpiry(hasExpired ? 'EXPIRED' : 'D30'); setSort('EXPIRY') }}
                        className="text-sm font-semibold text-danger-700 underline underline-offset-2 shrink-0">
                        {t('hh.attentionShow')}
                    </button>
                </div>
            )}

            <div className="flex gap-1 p-1 bg-surface rounded-full border border-surface-border w-fit" role="tablist">
                {([['ITEMS', t('hh.tabItems')], ['TOP_RATED', t('hh.tabTop')]] as const).map(([key, label]) => (
                    <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
                        className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors
                            ${tab === key ? 'bg-primary-500 text-white' : 'text-text-secondary hover:text-text-primary'}`}>
                        {label}
                    </button>
                ))}
            </div>

            {tab === 'ITEMS' && (
                <>
                    {/* Bộ lọc */}
                    <div className={`${DS.card} flex flex-col gap-3`}>
                        <div className="relative">
                            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
                            <input type="search" value={search} onChange={e => setSearch(e.target.value)}
                                placeholder={t('hh.search')} aria-label={t('hh.search')}
                                className={`${DS.inputBase} pl-9 pr-9`} />
                            {search && (
                                <button type="button" onClick={() => setSearch('')} aria-label={t('hh.clearSearch')}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary">
                                    <X size={14} />
                                </button>
                            )}
                        </div>

                        <div>
                            <p className="text-xs font-medium text-text-muted mb-1.5">{t('hh.expiryLabel')}</p>
                            <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
                                {EXPIRY_WINDOWS.map(w => (
                                    <button key={w} type="button" aria-pressed={expiry === w} onClick={() => setExpiry(w)} className={chip(expiry === w)}>
                                        {t(`hh.expiry.${w}`)}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <select value={status ?? ''} onChange={e => setStatus((e.target.value || undefined) as ItemStatus | undefined)}
                                aria-label={t('hh.statusAll')} className={DS.inputBase}>
                                <option value="">{t('hh.statusAll')}</option>
                                {(Object.keys(ITEM_STATUS_CONFIG) as ItemStatus[]).map(s => (
                                    <option key={s} value={s}>{t(`itemStatus.${s}`)}</option>
                                ))}
                            </select>
                            <select value={groupId} onChange={e => setGroupId(e.target.value)}
                                aria-label={t('groups.field')} className={DS.inputBase}>
                                <option value="">{t('hh.groupAll')}</option>
                                {[...groups].sort((a, b) => a.sortOrder - b.sortOrder).map(g => (
                                    <option key={g.id} value={g.id}>{g.name}</option>
                                ))}
                                <option value="NONE">{t('hh.groupNone')}</option>
                            </select>
                            <select value={sort} onChange={e => setSort(e.target.value as HouseholdSort)}
                                aria-label={t('hh.sortLabel')} className={DS.inputBase}>
                                {HOUSEHOLD_SORTS.map(s => <option key={s} value={s}>{t('hh.sortLabel')}: {t(`hh.sort.${s}`)}</option>)}
                            </select>
                        </div>
                    </div>

                    {isLoading && (
                        <div className="flex flex-col gap-3">
                            {[1, 2, 3].map(i => <Skeleton key={i} className="h-28 rounded-3xl" />)}
                        </div>
                    )}

                    {!isLoading && items.length === 0 && !filtering && groups.length === 0 && (
                        <div className={`${DS.card} text-center py-12`}>
                            <Sticker name="empty" size="lg" className="mx-auto mb-3" />
                            <p className={DS.heading3}>{t('household.empty')}</p>
                            <p className={`${DS.muted} mt-2 mb-4`}>{t('household.emptyDesc')}</p>
                            <Button leftIcon={<Plus size={16} />} onClick={() => openCreate(null)}>{t('household.addFirst')}</Button>
                        </div>
                    )}

                    {!isLoading && items.length === 0 && filtering && (
                        <div className={`${DS.card} text-center py-10`}>
                            <p className={DS.heading3}>{t('hh.noMatch')}</p>
                            <button type="button" onClick={clearFilters} className="mt-3 text-sm font-medium text-primary-600 hover:underline">
                                {t('hh.clearFilters')}
                            </button>
                        </div>
                    )}

                    {!isLoading && sections.length > 0 && (
                        <div className="flex flex-col gap-3">
                            {sections.map(section => {
                                const key = section.id ?? 'none'
                                const isCollapsed = !q.trim() && (collapsed[key] ?? false)
                                const name = section.name ?? t('hh.groupNone')
                                return (
                                    <section key={key} className="bg-surface rounded-3xl border border-surface-border overflow-hidden" aria-label={name}>
                                        <button type="button" onClick={() => setCollapsed(p => ({ ...p, [key]: !isCollapsed }))}
                                            aria-expanded={!isCollapsed}
                                            aria-label={`${name} — ${isCollapsed ? t('hh.expand') : t('hh.collapse')}`}
                                            className="w-full flex items-center gap-2 px-4 py-3 text-left hover:bg-surface-muted/60">
                                            {isCollapsed ? <ChevronRight size={16} className="text-text-muted" /> : <ChevronDown size={16} className="text-text-muted" />}
                                            <span className="w-3 h-3 rounded-full shrink-0 border border-surface-border"
                                                style={{ backgroundColor: section.color ?? 'transparent' }} aria-hidden />
                                            <span className="font-semibold text-text-primary truncate">{name}</span>
                                            <span className="text-xs text-text-muted shrink-0">{t('hh.itemsCount', { n: section.items.length })}</span>
                                            {section.attention > 0 && (
                                                <span className="ml-auto text-xs px-2 py-0.5 rounded-full bg-danger-50 text-danger-600 font-semibold shrink-0">
                                                    {t('hh.attentionCount', { n: section.attention })}
                                                </span>
                                            )}
                                        </button>
                                        {!isCollapsed && (
                                            <>
                                                {section.items.length > 0 ? (
                                                    <ul className="divide-y divide-surface-border border-t border-surface-border">
                                                        {section.items.map(item => (
                                                            <HouseholdItemRow key={item.id} item={item}
                                                                onEdit={() => openEdit(item)}
                                                                onReview={() => setReviewItem(item)} />
                                                        ))}
                                                    </ul>
                                                ) : (
                                                    <p className="px-4 py-3 text-sm text-text-muted border-t border-surface-border">{t('hh.emptyGroup')}</p>
                                                )}
                                                {!filtering && (
                                                    <button type="button" onClick={() => openCreate(section.id)}
                                                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-text-muted hover:text-primary-600 hover:bg-surface-muted/60 border-t border-dashed border-surface-border">
                                                        <Plus size={14} /> {t('hh.addToGroup', { name })}
                                                    </button>
                                                )}
                                            </>
                                        )}
                                    </section>
                                )
                            })}
                            {data && data.totalElements > items.length && (
                                <p className="text-xs text-text-muted text-center">{t('hh.loadedAll', { n: items.length })}</p>
                            )}
                        </div>
                    )}
                </>
            )}

            {tab === 'TOP_RATED' && (
                <div className="flex flex-col gap-3">
                    {loadingTop && <Skeleton className="h-64 rounded-3xl" />}
                    {!loadingTop && (!topRated || topRated.length === 0) && (
                        <div className={`${DS.card} text-center py-10`}>
                            <Sticker name="trophy" size="lg" className="mx-auto mb-2" />
                            <p className={DS.heading3}>{t('household.noReviews')}</p>
                            <p className={`${DS.muted} mt-1`}>{t('household.noReviewsDesc')}</p>
                        </div>
                    )}
                    {!loadingTop && topRated && topRated.length > 0 && (
                        <ol className="bg-surface rounded-3xl border border-surface-border divide-y divide-surface-border">
                            {topRated.map((item, i) => (
                                <li key={String(item.itemId)} className="flex items-center gap-3 px-4 py-3">
                                    <span className="text-sm font-bold text-text-muted w-6 tabular-nums">{i + 1}</span>
                                    <div className="flex-1 min-w-0">
                                        <div className="font-semibold text-text-primary truncate">{item.name}</div>
                                        {item.brand && <div className="text-xs text-text-muted">{item.brand}</div>}
                                    </div>
                                    <StarRating value={Math.round(Number(item.avgRating))} size={14} />
                                    <span className="text-sm font-bold text-text-primary tabular-nums">{Number(item.avgRating).toFixed(1)}</span>
                                    <span className="text-xs text-text-muted">({item.reviewCount})</span>
                                </li>
                            ))}
                        </ol>
                    )}
                </div>
            )}

            <button onClick={() => openCreate(null)} aria-label={t('household.addAria')}
                className="fixed bottom-20 right-4 z-40 md:hidden w-14 h-14 rounded-full bg-primary-500 text-white flex items-center justify-center hover:bg-primary-600 active:scale-95 transition-all">
                <Plus size={24} />
            </button>

            <AddItemModal isOpen={modalOpen} onClose={() => setModalOpen(false)} editingItem={editing} defaultGroupId={presetGroup} />
            <ReviewModal item={reviewItem} onClose={() => setReviewItem(null)} />
            <GroupManagerModal open={groupsOpen} onClose={() => setGroupsOpen(false)} />
        </div>
    )
}

export default HouseholdPage
