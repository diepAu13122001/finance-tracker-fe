import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ChevronLeft, Star, Pencil, CheckCircle, RefreshCw, Trash2 } from 'lucide-react'
import { DS } from '@/lib/design-system'
import { Button } from '@/components/shared/Button'
import { animations } from '@/lib/animations'
import { useHouseholdItem, useUpdateItemStatus, useDeleteHouseholdItem } from '@/hooks/useHousehold'
import { AddItemModal } from '@/components/household/AddItemModal'
import { ReviewModal } from '@/components/household/ReviewModal'
import { formatDateVI, formatVND } from '@/utils/format'
import { Skeleton } from '@/components/shared/Skeleton'
import { ITEM_CATEGORY_CONFIG, ITEM_STATUS_CONFIG } from '@/types/household'
import type { ItemStatus } from '@/types/household'
import { useRestockPrediction } from '@/hooks/useHousehold'
import { Sticker } from '@/components/shared/Sticker'
import { useT } from '@/i18n'


const HouseholdItemDetailPage = () => {
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()
    const t = useT()

    const [editOpen, setEditOpen] = useState(false)
    const [reviewOpen, setReviewOpen] = useState(false)
    const [confirmDel, setConfirmDel] = useState(false)

    const { data: item, isLoading } = useHouseholdItem(id ?? '', !!id)
    const updateStatus = useUpdateItemStatus()
    const deleteMutation = useDeleteHouseholdItem()
    const { data: restock } = useRestockPrediction(id ?? '', !!id)

    const handleStatusChange = async (newStatus: ItemStatus) => {
        if (!item) return
        await updateStatus.mutateAsync({ id: item.id, status: newStatus })
        if (newStatus === 'FINISHED') setReviewOpen(true)
    }

    const handleDelete = async () => {
        if (!item) return
        if (!confirmDel) { setConfirmDel(true); setTimeout(() => setConfirmDel(false), 3000); return }
        await deleteMutation.mutateAsync(item.id)
        navigate('/household')
    }

    if (isLoading) {
        return (
            <div className="max-w-2xl mx-auto p-4 sm:p-6 flex flex-col gap-4">
                <Skeleton className="h-8 w-48" />
                <Skeleton className="h-48 rounded-xl" />
                <Skeleton className="h-32 rounded-xl" />
            </div>
        )
    }

    if (!item) return (
        <div className="max-w-2xl mx-auto p-4 sm:p-6 text-center py-20">
            <Sticker name="not-found" size="lg" className="mx-auto mb-3" />
            <p className={DS.heading3}>{t('household.notFound')}</p>
            <button onClick={() => navigate('/household')} className="mt-4 text-primary-600 hover:underline">
                {t('household.back')}
            </button>
        </div>
    )

    const catConfig = ITEM_CATEGORY_CONFIG[item.category]
    const statusConfig = ITEM_STATUS_CONFIG[item.status]

    return (
        <div className={`max-w-2xl mx-auto p-4 sm:p-6 flex flex-col gap-5 ${animations.fadeIn}`}>

            {/* Back button */}
            <button
                onClick={() => navigate('/household')}
                className="flex items-center gap-1.5 text-sm text-text-muted hover:text-primary-600 transition-colors w-fit"
            >
                <ChevronLeft size={18} /> {t('household.title')}
            </button>

            {/* Hero card */}
            <div className={DS.card}>
                <div className="flex items-start gap-4">
                    {/* Category emoji — large */}
                    <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl flex-shrink-0 bg-surface-muted">
                        {catConfig.emoji}
                    </div>

                    <div className="flex-1 min-w-0">
                        <h1 className={`${DS.heading1} leading-tight`}>{item.name}</h1>
                        {item.brand && (
                            <p className="text-sm text-text-muted mt-0.5">{item.brand}</p>
                        )}

                        {/* Status + expiry badges */}
                        <div className="flex flex-wrap gap-2 mt-3">
                            <span
                                className="text-xs px-2.5 py-1 rounded-full font-semibold"
                                style={{ backgroundColor: statusConfig.color + '18', color: statusConfig.color }}
                            >
                                {t(`itemStatus.${item.status}`)}
                            </span>

                            {item.expired && (
                                <span className="text-xs px-2.5 py-1 rounded-full bg-danger-100 text-danger-700 font-bold">
                                    {t('household.overdue')}
                                </span>
                            )}
                            {item.expiringSoon && !item.expired && item.daysUntilExpiry !== null && (
                                <span className="text-xs px-2.5 py-1 rounded-full bg-amber-100 text-amber-700 font-bold">
                                    {t('household.daysLeft', { n: item.daysUntilExpiry })}
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Edit */}
                    <button onClick={() => setEditOpen(true)} aria-label={t('household.edit')}
                        className="p-2 rounded-lg hover:bg-surface-muted text-text-muted">
                        <Pencil size={16} />
                    </button>
                </div>
            </div>

            {/* Info grid */}
            <div className={`${DS.card} grid grid-cols-2 gap-4`}>
                {[
                    { label: t('household.category'), value: t(`itemCategories.${item.category}`) },
                    { label: t('household.price'), value: item.price ? formatVND(item.price) : '—' },
                    { label: t('household.quantity'), value: item.quantity ? `${item.quantity} ${item.unit ?? ''}`.trim() : '—' },
                    { label: t('household.purchaseDate'), value: item.purchaseDate ? formatDateVI(item.purchaseDate) : '—' },
                    {
                        label: t('household.expiryDate'),
                        value: item.expiryDate
                            ? `${formatDateVI(item.expiryDate)} ${item.daysUntilExpiry !== null
                                ? (item.daysUntilExpiry >= 0
                                    ? t('household.daysLeftShort', { n: item.daysUntilExpiry })
                                    : t('household.daysOverShort', { n: Math.abs(item.daysUntilExpiry) }))
                                : ''}`.trim()
                            : '—',
                    },
                    { label: t('household.remindBefore'), value: t('household.days', { n: item.notifyBeforeDays }) },
                ].map(row => (
                    <div key={row.label}>
                        <p className="text-xs text-text-muted">{row.label}</p>
                        <p className="text-sm font-semibold text-text-primary mt-0.5">{row.value}</p>
                    </div>
                ))}

                {item.notes && (
                    <div className="col-span-2 border-t border-surface-border pt-3 mt-1">
                        <p className="text-xs text-text-muted">{t('household.notes')}</p>
                        <p className="text-sm text-text-primary mt-0.5 whitespace-pre-wrap">{item.notes}</p>
                    </div>
                )}
            </div>

            {restock && (
                <div className={DS.card}>
                    <h3 className={`${DS.heading3} mb-2`}>{t('household.restockTitle')}</h3>
                    {restock.hasEnoughData ? (
                        <div className="flex flex-col gap-2">
                            <p className="text-sm text-text-primary">{restock.explanation}</p>
                            <div className="flex items-center gap-4 text-sm">
                                <span className="text-text-muted">
                                    {t('household.remaining')}{' '}
                                    <span className="font-semibold text-primary-600">
                                        {t('household.days', { n: restock.estimatedDaysLeft ?? '—' })}
                                    </span>
                                </span>
                                {restock.predictedRunOutDate && (
                                    <span className="text-text-muted">
                                        {t('household.runOut')}{' '}
                                        <span className="font-semibold text-text-primary">
                                            {formatDateVI(restock.predictedRunOutDate)}
                                        </span>
                                    </span>
                                )}
                            </div>
                        </div>
                    ) : (
                        <p className="text-sm text-text-muted">{restock.explanation}</p>
                    )}
                </div>
            )}

            {/* Action buttons */}
            <div className={DS.card}>
                <h3 className={`${DS.heading3} mb-3`}>{t('household.statusTitle')}</h3>
                <div className="grid grid-cols-2 gap-2">
                    {item.status !== 'IN_USE' && (
                        <Button variant="ghost" onClick={() => handleStatusChange('IN_USE')}
                            className="!justify-start gap-2">
                            {t('household.usingAgain')}
                        </Button>
                    )}
                    {item.status === 'IN_USE' && (
                        <>
                            <Button variant="ghost" onClick={() => handleStatusChange('FINISHED')}
                                className="!justify-start gap-2">
                                <CheckCircle size={15} /> {t('household.finishedReview')}
                            </Button>
                            <Button variant="ghost" onClick={() => handleStatusChange('NEED_RESTOCK')}
                                className="!justify-start gap-2">
                                <RefreshCw size={15} /> {t('itemStatus.NEED_RESTOCK')}
                            </Button>
                        </>
                    )}
                </div>
            </div>

            {/* Review CTA */}
            <button
                onClick={() => setReviewOpen(true)}
                className="flex items-center gap-2 px-4 py-3 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 transition-colors text-amber-700 text-sm font-medium"
            >
                <Star size={16} fill="#f59e0b" color="#f59e0b" />
                {t('household.reviewThis')}
            </button>

            {/* Delete */}
            <div className={`${DS.card} border-danger-200`}>
                <p className={`${DS.muted} mb-3`}>{t('household.danger')}</p>
                <button
                    onClick={handleDelete}
                    disabled={deleteMutation.isPending}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all
                        ${confirmDel
                            ? 'bg-danger-500 text-white scale-105'
                            : 'border border-danger-200 text-danger-600 hover:bg-danger-50'
                        }`}
                >
                    <Trash2 size={14} />
                    {confirmDel ? t('household.deleteItemConfirm') : t('household.deleteItem')}
                </button>
            </div>

            {/* Hộp sửa và hộp đánh giá — trước đây có state mở nhưng chưa render nên bấm nút không có gì xảy ra */}
            <AddItemModal
                isOpen={editOpen}
                onClose={() => setEditOpen(false)}
                editingItem={item}
            />
            <ReviewModal
                item={reviewOpen ? item : null}
                onClose={() => setReviewOpen(false)}
            />

        </div>
    )
}

export default HouseholdItemDetailPage