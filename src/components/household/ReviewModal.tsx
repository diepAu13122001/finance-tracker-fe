import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { DS } from '@/lib/design-system'
import { Button } from '@/components/shared/Button'
import { Modal } from '@/components/shared/Modal'
import { StarRating } from './StarRating'
import { useSaveReview, useDeleteReview } from '@/hooks/useHousehold'
import type { HouseholdItemResponse } from '@/types/household'
import { formatDateVI } from '@/utils/format'
import { useT, type MessageKey } from '@/i18n'

interface ReviewModalProps {
    item: HouseholdItemResponse | null   // null = đóng
    onClose: () => void
}

/**
 * Viết hoặc sửa đánh giá của chính mình. Mở lại sẽ thấy đánh giá đã lưu (sao, ghi chú, có mua lại không)
 * và sửa / xóa được — trước đây lưu xong là không xem lại được.
 */
export const ReviewModal = ({ item, onClose }: ReviewModalProps) =>
    // key: mỗi món / mỗi lần sửa có state mới, điền sẵn đánh giá cũ
    item ? <ReviewForm key={`${item.id}-${item.myReview?.updatedAt ?? item.myReview?.id ?? 'new'}`} item={item} onClose={onClose} /> : null

const ReviewForm = ({ item, onClose }: { item: HouseholdItemResponse; onClose: () => void }) => {
    const existing = item.myReview ?? null
    const [rating, setRating] = useState(existing?.rating ?? 0)
    const [reviewText, setReviewText] = useState(existing?.reviewText ?? '')
    const [wouldBuyAgain, setWouldBuy] = useState<boolean | undefined>(existing?.wouldBuyAgain ?? undefined)
    const [confirmDel, setConfirmDel] = useState(false)
    const saveReview = useSaveReview()
    const deleteReview = useDeleteReview()
    const t = useT()

    const handleSubmit = async () => {
        if (rating === 0) return
        await saveReview.mutateAsync({
            id: item.id,
            req: { rating, reviewText: reviewText.trim() || undefined, wouldBuyAgain },
        })
        onClose()
    }

    const handleDelete = async () => {
        if (!confirmDel) { setConfirmDel(true); return }
        await deleteReview.mutateAsync(item.id)
        onClose()
    }

    return (
        <Modal open title={existing ? t('reviewEdit.editTitle') : t('review.title')} onClose={onClose} width="sm:max-w-sm">
            <div className="flex flex-col gap-4">
                {existing ? (
                    <div>
                        <p className="text-sm text-text-secondary">{t('reviewEdit.editIntro', { name: item.name })}</p>
                        <p className="text-xs text-text-muted mt-0.5">
                            {t('reviewEdit.reviewedOn', { date: formatDateVI(existing.reviewedAt) })}
                            {existing.updatedAt && ` · ${t('reviewEdit.editedOn', { date: formatDateVI(existing.updatedAt) })}`}
                        </p>
                    </div>
                ) : (
                    <p className="text-sm text-text-muted">
                        {t('review.intro1')} <strong className="text-text-primary">{item.name}</strong>.{' '}
                        {t('review.intro2')}
                    </p>
                )}

                <div className="flex flex-col gap-2 items-center">
                    <StarRating value={rating} onChange={setRating} size={32} />
                    <span className="text-xs text-text-muted">
                        {rating === 0 ? t('review.pick') : t(`reviewEdit.r${rating}` as MessageKey)}
                    </span>
                </div>

                <textarea
                    value={reviewText}
                    onChange={e => setReviewText(e.target.value)}
                    placeholder={t('review.notePh')}
                    aria-label={t('review.notePh')}
                    maxLength={1000}
                    className={`${DS.inputBase} resize-none h-24`}
                    rows={3}
                />

                <fieldset>
                    <legend className={DS.label}>{t('review.buyAgain')}</legend>
                    <div className="flex gap-2 mt-2">
                        {[
                            { val: true, label: t('reviewEdit.yes') },
                            { val: false, label: t('reviewEdit.no') },
                        ].map(opt => (
                            <button key={String(opt.val)} type="button"
                                onClick={() => setWouldBuy(wouldBuyAgain === opt.val ? undefined : opt.val)}
                                aria-pressed={wouldBuyAgain === opt.val}
                                className={`flex-1 py-2 rounded-full border text-sm font-medium transition-colors
                                    ${wouldBuyAgain === opt.val
                                        ? 'border-primary-500 bg-primary-50 text-primary-700'
                                        : 'border-surface-border text-text-secondary hover:bg-surface-muted'}`}>
                                {opt.label}
                            </button>
                        ))}
                    </div>
                </fieldset>

                <div className="flex gap-2">
                    {existing && (
                        <button type="button" onClick={handleDelete}
                            aria-label={confirmDel ? t('reviewEdit.deleteConfirm') : t('reviewEdit.delete')}
                            title={confirmDel ? t('reviewEdit.deleteConfirm') : t('reviewEdit.delete')}
                            className={`shrink-0 grid place-items-center w-10 h-10 rounded-full transition-colors
                                ${confirmDel ? 'bg-danger-500 text-white' : 'border border-surface-border text-text-muted hover:text-danger-600'}`}>
                            <Trash2 size={16} />
                        </button>
                    )}
                    <Button variant="ghost" onClick={onClose} className="flex-1">
                        {existing ? t('reviewEdit.cancel') : t('review.skip')}
                    </Button>
                    <Button disabled={rating === 0} loading={saveReview.isPending} onClick={handleSubmit} className="flex-1">
                        {t('review.save')}
                    </Button>
                </div>
            </div>
        </Modal>
    )
}
