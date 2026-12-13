import { useState, useMemo } from 'react'
import { Plus, ChevronDown, ChevronRight, Search, X } from 'lucide-react'
import { Button } from '@/components/shared/Button'
import { DS } from '@/lib/design-system'
import { useCategories } from '@/hooks/useCategories'
import { CategoryCard } from '@/components/categories/CategoryCard'
import { CategoryFormModal } from '@/components/categories/CategoryFormModal'
import { CategoryTransactionsDrawer } from '@/components/categories/CategoryTransactionsDrawer'
import { animations } from '@/lib/animations'
import type { CategoryResponse } from '@/types/category'
import type { TransactionType } from '@/types/transaction'
import { usePlan } from '@/hooks/usePlan'
import { UpgradePrompt } from '@/components/shared'
import { Sticker } from '@/components/shared/Sticker'
import { useT } from '@/i18n'

const CategoriesPage = () => {
    const { isPlus } = usePlan()
    const t = useT()

    if (!isPlus) {
        return (
            <div className="max-w-3xl mx-auto p-4 sm:p-6">
                <h1 className={DS.heading1}>{t('categoriesPage.title')}</h1>
                <p className={DS.muted}>{t('categoriesPage.lockedSubtitle')}</p>
                <div className="mt-6"><UpgradePrompt requiredPlan="PLUS" layout="card" /></div>
            </div>
        )
    }
    return <CategoriesContent />
}

// Tách riêng để các hook luôn được gọi cùng thứ tự (trước đây gọi sau lệnh return sớm
// → React báo lỗi khi gói thay đổi lúc đang mở trang).
const CategoriesContent = () => {
    const t = useT()
    const [filterType, setFilterType] = useState<TransactionType | 'ALL'>('ALL')
    const [searchQuery, setSearchQuery] = useState('')   // ── FIX LỖI #5 ──
    const [modalOpen, setModalOpen] = useState(false)
    const [editing, setEditing] = useState<CategoryResponse | null>(null)
    const [drawerCategory, setDrawerCategory] = useState<CategoryResponse | null>(null)
    const [expanded, setExpanded] = useState<Record<string, boolean>>({})
    const [presetParent, setPresetParent] = useState<CategoryResponse | null>(null)

    const typeParam = filterType === 'ALL' ? undefined : filterType
    const { data: categories, isLoading } = useCategories(typeParam)

    // ── FIX LỖI #5: filter tree theo search query ──
    // Logic: nếu root match → giữ root + tất cả children
    //        nếu child match → giữ root đó + chỉ child match
    //        match dùng lowercase + bỏ dấu để tiện gõ
    const filteredCategories = useMemo(() => {
        if (!categories) return []
        const q = searchQuery.trim().toLowerCase()
        if (!q) return categories

        const normalize = (s: string) =>
            s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        const matches = (s: string) => normalize(s).includes(normalize(q))

        return categories
            .map(root => {
                const rootMatches = matches(root.name)
                const matchedChildren = (root.children ?? []).filter(c => matches(c.name))

                if (rootMatches) return root                       // giữ nguyên cả tree
                if (matchedChildren.length > 0) {
                    return { ...root, children: matchedChildren }   // chỉ giữ con match
                }
                return null
            })
            .filter((c): c is CategoryResponse => c !== null)
    }, [categories, searchQuery])

    const toggleExpand = (id: string) =>
        setExpanded(prev => ({ ...prev, [id]: !prev[id] }))

    const openCreate = (parent: CategoryResponse | null = null) => {
        setEditing(null); setPresetParent(parent); setModalOpen(true)
    }
    const openEdit = (cat: CategoryResponse) => {
        setEditing(cat); setPresetParent(null); setModalOpen(true)
    }

    return (
        <div className="max-w-3xl mx-auto p-4 sm:p-6 flex flex-col gap-6">
            <div className={`flex items-center justify-between ${animations.fadeInUp}`}>
                <div>
                    <h1 className={DS.heading1}>{t('categoriesPage.title')}</h1>
                    <p className={DS.muted}>{t('categoriesPage.subtitle')}</p>
                </div>
                <div className="hidden md:block">
                    <Button leftIcon={<Plus size={16} />} onClick={() => openCreate(null)}>
                        {t('categoriesPage.addRoot')}
                    </Button>
                </div>
            </div>

            {/* ── FIX LỖI #5: Search bar ── */}
            <div className="relative">
                <Search
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
                />
                <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder={t('categoriesPage.search')}
                    aria-label={t('categoriesPage.search')}
                    className={`${DS.inputBase} pl-9 pr-9`}
                />
                {searchQuery && (
                    <button
                        onClick={() => setSearchQuery('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
                        aria-label={t('categoriesPage.clearSearch')}
                    >
                        <X size={14} />
                    </button>
                )}
            </div>

            {/* Filter type tabs */}
            <div className="flex gap-1 p-1 bg-surface-muted rounded-lg w-fit">
                {([
                    { key: 'ALL', label: t('categoriesPage.all') },
                    { key: 'EXPENSE', label: t('txItem.expense') },
                    { key: 'INCOME', label: t('txItem.income') },
                ] as { key: TransactionType | 'ALL'; label: string }[]).map(tab => (
                    <button key={tab.key} onClick={() => setFilterType(tab.key)}
                        className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all
                            ${filterType === tab.key
                                ? 'bg-white text-text-primary shadow-sm'
                                : 'text-text-secondary hover:text-text-primary'}`}>
                        {tab.label}
                    </button>
                ))}
            </div>

            {isLoading && <div className="text-center py-12 text-text-muted">{t('ui.loading')}</div>}

            {/* Empty: không có category */}
            {!isLoading && (!categories || categories.length === 0) && (
                <div className={`${DS.card} text-center py-12`}>
                    <Sticker name="empty" size="lg" className="mx-auto mb-3" />
                    <p className={DS.heading3}>{t('categoriesPage.empty')}</p>
                    <p className={`${DS.muted} mt-2 mb-4`}>{t('categoriesPage.emptyDesc')}</p>
                    <Button leftIcon={<Plus size={16} />} onClick={() => openCreate(null)}>
                        {t('categoriesPage.createRoot')}
                    </Button>
                </div>
            )}

            {/* Empty: có data nhưng filter không khớp */}
            {!isLoading && categories && categories.length > 0 && filteredCategories.length === 0 && (
                <div className={`${DS.card} text-center py-12`}>
                    <Sticker name="not-found" size="lg" className="mx-auto mb-3" />
                    <p className={DS.heading3}>{t('categoriesPage.notFound')}</p>
                    <p className={`${DS.muted} mt-2`}>
                        {t('categoriesPage.noMatch')} "<strong>{searchQuery}</strong>"
                    </p>
                </div>
            )}

            {/* Tree */}
            {!isLoading && filteredCategories.length > 0 && (
                <div className="flex flex-col gap-3">
                    {filteredCategories.map(root => {
                        // Khi đang search → auto expand để thấy kết quả
                        const isExpanded = searchQuery.trim()
                            ? true
                            : (expanded[root.id] ?? true)
                        const hasChildren = (root.children?.length ?? 0) > 0

                        return (
                            <div key={root.id} className="flex flex-col gap-2">
                                <div className="flex items-center gap-1 sm:gap-2">
                                    {hasChildren && (
                                        <button onClick={() => toggleExpand(root.id)}
                                            aria-expanded={isExpanded}
                                            aria-label={isExpanded ? t('categoriesPage.collapse') : t('categoriesPage.expand')}
                                            className="flex-shrink-0 p-1 rounded text-text-muted hover:bg-surface-muted">
                                            {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                                        </button>
                                    )}
                                    {!hasChildren && <div className="w-6 flex-shrink-0" />}
                                    <div className="flex-1 min-w-0">
                                        <CategoryCard category={root}
                                            onEdit={() => openEdit(root)}
                                            onClick={() => setDrawerCategory(root)} />
                                    </div>
                                </div>

                                {hasChildren && isExpanded && (
                                    <div className="ml-3 pl-4 sm:ml-4 sm:pl-10 border-l-2 border-surface-border flex flex-col gap-2">
                                        {root.children!.map(child => (
                                            <CategoryCard key={child.id} category={child}
                                                onEdit={() => openEdit(child)}
                                                onClick={() => setDrawerCategory(child)} />
                                        ))}
                                        {!searchQuery && (
                                            <button onClick={() => openCreate(root)}
                                                className="flex items-center gap-2 px-3 py-2 rounded-lg
                                                    border border-dashed border-surface-border
                                                    text-sm text-text-muted hover:text-primary-600
                                                    hover:border-primary-300 transition-colors">
                                                <Plus size={14} />
                                                {t('categoriesPage.addChildTo', { name: root.name })}
                                            </button>
                                        )}
                                    </div>
                                )}

                                {!hasChildren && !searchQuery && (
                                    <div className="pl-7 sm:pl-14">
                                        <button onClick={() => openCreate(root)}
                                            className="flex items-center gap-2 px-3 py-2 rounded-lg
                                                border border-dashed border-surface-border
                                                text-sm text-text-muted hover:text-primary-600
                                                hover:border-primary-300 transition-colors">
                                            <Plus size={14} /> {t('categoriesPage.addChild')}
                                        </button>
                                    </div>
                                )}
                            </div>
                        )
                    })}
                </div>
            )}

            <button onClick={() => openCreate(null)}
                className="fixed bottom-20 right-4 z-40 md:hidden w-14 h-14 rounded-full
                    bg-primary-500 text-white flex items-center justify-center
                    shadow-lg hover:bg-primary-600 active:scale-95 transition-all">
                <Plus size={24} />
            </button>

            <CategoryFormModal
                isOpen={modalOpen}
                onClose={() => { setModalOpen(false); setPresetParent(null) }}
                editingCategory={editing}
                defaultType={filterType === 'ALL' ? 'EXPENSE' : filterType}
                presetParent={presetParent}
            />

            <CategoryTransactionsDrawer
                category={drawerCategory}
                onClose={() => setDrawerCategory(null)}
            />
        </div>
    )
}

export default CategoriesPage