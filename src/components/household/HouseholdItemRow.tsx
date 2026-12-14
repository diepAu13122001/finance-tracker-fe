import { CheckCircle, Pencil, RefreshCw, RotateCcw, Star } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { formatVND } from '@/utils/format'
import { useUpdateItemStatus } from '@/hooks/useHousehold'
import type { HouseholdItemResponse, ItemStatus } from '@/types/household'
import { StarRating } from './StarRating'
import { useT } from '@/i18n'

interface Props {
    item: HouseholdItemResponse
    onEdit: () => void
    onReview: () => void
}

/** Nhãn hạn dùng: đỏ khi quá hạn/hôm nay, đậm khi sắp hết hạn, nhạt khi còn xa */
const ExpiryBadge = ({ item }: { item: HouseholdItemResponse }) => {
    const t = useT()
    const d = item.daysUntilExpiry
    if (d === null) return null
    if (item.expired || d < 0) {
        return <span className="text-xs px-2 py-0.5 rounded-full bg-danger-50 text-danger-600 font-semibold">{t('hh.expiredAgo', { n: Math.abs(d) })}</span>
    }
    if (d === 0) {
        return <span className="text-xs px-2 py-0.5 rounded-full bg-danger-50 text-danger-600 font-semibold">{t('hh.expiresToday')}</span>
    }
    if (item.expiringSoon) {
        return <span className="text-xs px-2 py-0.5 rounded-full bg-primary-100 text-primary-700 font-semibold">{t('hh.expiresIn', { n: d })}</span>
    }
    return <span className="text-xs text-text-muted">{t('hh.expiresIn', { n: d })}</span>
}

/** Một dòng đồ dùng trong danh sách (thay cho thẻ dạng lưới) */
export const HouseholdItemRow = ({ item, onEdit, onReview }: Props) => {
    const t = useT()
    const navigate = useNavigate()
    const updateStatus = useUpdateItemStatus()

    const changeStatus = async (status: ItemStatus) => {
        await updateStatus.mutateAsync({ id: item.id, status })
        if (status === 'FINISHED') onReview()
    }

    const statusTone = item.status === 'NEED_RESTOCK'
        ? 'bg-primary-100 text-primary-700'
        : item.status === 'FINISHED' ? 'bg-surface-muted text-text-muted' : 'bg-success-50 text-success-600'

    return (
        <li className="flex items-center gap-3 px-3 sm:px-4 py-3 hover:bg-surface-muted/60 transition-colors">
            <button type="button" onClick={() => navigate(`/household/${item.id}`)}
                className="flex-1 min-w-0 text-left rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
                <div className="flex items-center gap-2 min-w-0">
                    <span className={`font-semibold truncate ${item.status === 'FINISHED' ? 'text-text-muted line-through' : 'text-text-primary'}`}>
                        {item.name}
                    </span>
                    {item.brand && <span className="text-xs text-text-muted truncate hidden sm:inline">{item.brand}</span>}
                </div>
                <div className="flex items-center gap-2 flex-wrap mt-1">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusTone}`}>{t(`itemStatus.${item.status}`)}</span>
                    <ExpiryBadge item={item} />
                    {item.price != null && <span className="text-xs text-text-muted tabular-nums">{formatVND(item.price)}</span>}
                    {item.myReview && <StarRating value={item.myReview.rating} size={12} />}
                    {item.addedBy && item.addedByMe === false && (
                        <span className="text-xs text-text-muted">{t('hh.addedBy', { name: item.addedBy })}</span>
                    )}
                </div>
            </button>

            <div className="flex items-center gap-0.5 shrink-0">
                {item.status === 'IN_USE' ? (
                    <>
                        <button type="button" onClick={() => changeStatus('FINISHED')}
                            aria-label={`${t('household.markFinished')} — ${item.name}`} title={t('household.markFinished')}
                            className="p-2 rounded-lg text-text-muted hover:bg-success-50 hover:text-success-600">
                            <CheckCircle size={16} />
                        </button>
                        <button type="button" onClick={() => changeStatus('NEED_RESTOCK')}
                            aria-label={`${t('household.markRestock')} — ${item.name}`} title={t('household.markRestock')}
                            className="p-2 rounded-lg text-text-muted hover:bg-primary-50 hover:text-primary-600">
                            <RefreshCw size={16} />
                        </button>
                    </>
                ) : (
                    <button type="button" onClick={() => changeStatus('IN_USE')}
                        aria-label={`${t('itemStatus.IN_USE')} — ${item.name}`} title={t('itemStatus.IN_USE')}
                        className="p-2 rounded-lg text-text-muted hover:bg-primary-50 hover:text-primary-600">
                        <RotateCcw size={16} />
                    </button>
                )}
                <button type="button" onClick={onReview}
                    aria-label={`${item.myReview ? t('reviewEdit.edit') : t('reviewEdit.write')} — ${item.name}`}
                    title={item.myReview ? t('reviewEdit.edit') : t('reviewEdit.write')}
                    className="p-2 rounded-lg text-text-muted hover:bg-primary-50 hover:text-primary-600 hidden sm:block">
                    <Star size={16} />
                </button>
                <button type="button" onClick={onEdit}
                    aria-label={`${t('household.edit')} — ${item.name}`} title={t('household.edit')}
                    className="p-2 rounded-lg text-text-muted hover:bg-surface-muted">
                    <Pencil size={16} />
                </button>
            </div>
        </li>
    )
}
