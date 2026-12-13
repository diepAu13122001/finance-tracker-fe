import { useMemo, useState } from 'react'
import { useTransactions } from '@/hooks/useTransactions'
import { TransactionItem } from './TransactionItem'
import { AddTransactionModal } from './AddTransactionModal'
import { FilterTabs } from './FilterTabs'
import { DS } from '@/lib/design-system'
import { Button } from '@/components/shared/Button'
import { formatRelativeDateVI } from '@/utils/format'
import type { TransactionResponse, FilterType, TransactionType } from '@/services/transactionService'
import { TransactionItemSkeleton, Skeleton } from '@/components/shared/Skeleton'
import { NoTransactionsEmptyState } from '../shared/EmptyState'

import { Sticker } from '@/components/shared/Sticker'
import { useT } from '@/i18n'

// ─── Helper: group by date ────────────────────────────────────────────────────

const groupByDate = (transactions: TransactionResponse[]) =>
    transactions.reduce<Record<string, TransactionResponse[]>>(
        (groups, t) => ({
            ...groups,
            [t.transactionDate]: [...(groups[t.transactionDate] ?? []), t],
        }),
        {}
    )

// ─── Types ────────────────────────────────────────────────────────────────────

interface TransactionListProps {
    activeFilter?: FilterType
    onFilterChange?: (f: FilterType) => void
    /** Text search — debounced ở ExpensesPage, truyền thẳng vào API */
    searchQuery?: string
}

type EditTransactionData = {
    id: string
    type: TransactionType
    amount: number
    note: string | null
    transactionDate: string
    categoryId: string | null
    walletId: string | null
}

// ─── Component ────────────────────────────────────────────────────────────────

export const TransactionList = ({
    activeFilter: externalFilter,
    onFilterChange: externalOnChange,
    searchQuery = '',  // 👈 THÊM
}: TransactionListProps = {}) => {

    const [page, setPage] = useState(0)
    const t = useT() // cũng làm DayHeader vẽ lại "Hôm nay/Today" khi đổi ngôn ngữ
    const [internalFilter, setInternal] = useState<FilterType>('ALL')
    const [editData, setEditData] = useState<EditTransactionData | null>(null)
    const [isModalOpen, setIsModal] = useState(false)

    const filter = externalFilter ?? internalFilter

    // 👇 THÊM: pass searchQuery vào hook → hook pass vào service → gửi lên API
    const { data, isLoading, error, refetch } = useTransactions(
        page, filter, undefined, searchQuery || undefined
    )

    const handleFilterChange = (newFilter: FilterType) => {
        if (externalOnChange) externalOnChange(newFilter)
        else setInternal(newFilter)
        setPage(0)
    }

    const grouped = useMemo(
        () => groupByDate(data?.content ?? []),
        [data?.content]
    )
    const dates = useMemo(
        () => Object.keys(grouped).sort((a, b) => b.localeCompare(a)),
        [grouped]
    )

    // ── Loading ───────────────────────────────────────────────────────────────

    if (isLoading) {
        return (
            <div className="flex flex-col gap-3">
                <Skeleton className="h-9 w-64 rounded-lg" />
                <div className={`${DS.card} flex flex-col gap-1`}>
                    {Array.from({ length: 6 }).map((_, i) => (
                        <TransactionItemSkeleton key={i} />
                    ))}
                </div>
            </div>
        )
    }

    // ── Error ─────────────────────────────────────────────────────────────────

    if (error) {
        return (
            <div className={`${DS.card} flex flex-col items-center gap-2 text-center`}>
                <Sticker name="error" size="lg" />
                <p className="text-danger-600 text-sm">{t('txList.loadError')}</p>
                <Button variant="ghost" size="sm" onClick={() => refetch()}>{t('common.retry')}</Button>
            </div>
        )
    }

    return (
        <>
            <div className="flex flex-col gap-3">

                <FilterTabs active={filter} onChange={handleFilterChange} />

                {/* Empty state — phân biệt 2 trường hợp: search không có kết quả vs chưa có giao dịch */}
                {dates.length === 0 ? (
                    <div className={DS.card}>
                        {searchQuery ? (
                            /* Empty state khi search không tìm thấy */
                            <div className="flex flex-col items-center py-12 gap-3 text-center">
                                <Sticker name="not-found" size="lg" />
                                <div>
                                    <p className={DS.heading3}>{t('txList.notFound')}</p>
                                    <p className={`${DS.muted} mt-1`}>
                                        {t('txList.noMatch')} "<strong>{searchQuery}</strong>"
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <NoTransactionsEmptyState
                                onAdd={() => setIsModal(true)}
                                filter={filter}
                            />
                        )}
                    </div>
                ) : (
                    <div className="bg-surface rounded-3xl border border-surface-border p-2 sm:p-4 flex flex-col gap-1">
                        {/* Không ghép vào DS.card: p-2 sẽ xung đột với p-5 có sẵn trong DS.card */}
                        {dates.map(date => (
                            <div key={date}>
                                <DayHeader date={date} transactions={grouped[date]} />
                                {grouped[date].map(transaction => (
                                    <TransactionItem
                                        key={transaction.id}
                                        transaction={transaction}
                                        onEdit={(t) => {
                                            setEditData({
                                                id: t.id,
                                                type: t.type,
                                                amount: t.amount,
                                                note: t.note,
                                                transactionDate: t.transactionDate,
                                                categoryId: t.category?.id ?? null,
                                                walletId: t.wallet?.id ?? null,
                                            })
                                            setIsModal(true)
                                        }}
                                    />
                                ))}
                            </div>
                        ))}

                        {(data?.totalPages ?? 0) > 1 && (
                            <div className="flex items-center justify-between px-4 py-3 border-t border-surface-border mt-2">
                                <span className={DS.muted}>
                                    {t('txList.count', { shown: data?.content.length ?? 0, total: data?.totalElements ?? 0 })}
                                    {searchQuery && t('txList.matching', { q: searchQuery })}
                                </span>
                                <div className="flex gap-2">
                                    {!data?.first && (
                                        <Button variant="ghost" size="sm" onClick={() => setPage(p => p - 1)}>
                                            {t('common.prev')}
                                        </Button>
                                    )}
                                    {!data?.last && (
                                        <Button variant="ghost" size="sm" onClick={() => setPage(p => p + 1)}>
                                            {t('common.next')}
                                        </Button>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            <AddTransactionModal
                isOpen={isModalOpen}
                onClose={() => { setIsModal(false); setEditData(null) }}
                onSuccess={() => { }}
                editData={editData}
                defaultType={editData?.type ?? (filter === 'INCOME' ? 'INCOME' : 'EXPENSE')}
            />
        </>
    )
}

// ─── DayHeader ────────────────────────────────────────────────────────────────

const DayHeader = ({
    date,
    transactions,
}: {
    date: string
    transactions: TransactionResponse[]
}) => (
    <div className="flex items-center justify-between px-2 sm:px-4 py-2">
        <span className="text-xs font-medium text-text-muted">
            {formatRelativeDateVI(date)}
        </span>
    </div>
)