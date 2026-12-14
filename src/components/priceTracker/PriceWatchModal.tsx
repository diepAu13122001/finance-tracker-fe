import { useState } from 'react'
import { ExternalLink, Pencil, Trash2 } from 'lucide-react'
import { Modal } from '@/components/shared/Modal'
import { Button } from '@/components/shared/Button'
import { DS } from '@/lib/design-system'
import { priceTrackerService } from '@/services/priceTrackerService'
import { useDeletePriceRecord, useDeleteWatch, usePriceWatch, useUpdateWatch } from '@/hooks/usePriceTracker'
import type { PriceCheck, PriceWatch } from '@/types/priceTracker'
import { formatDateVI, formatVND, parseSmartVNDInput } from '@/utils/format'
import { getApiErrorMessage } from '@/utils/errorUtils'
import { notify } from '@/lib/toast'
import { VerdictBadge } from './VerdictBadge'
import { useT } from '@/i18n'

interface Props {
    watchId: string | null
    onClose: () => void
}

/** Chi tiết một sản phẩm: lịch sử giá, kiểm tra giá đang thấy, sửa, xóa. */
export const PriceWatchModal = ({ watchId, onClose }: Props) =>
    watchId ? <PriceWatchDetail key={watchId} watchId={watchId} onClose={onClose} /> : null

const PriceWatchDetail = ({ watchId, onClose }: { watchId: string; onClose: () => void }) => {
    const t = useT()
    const { data: watch } = usePriceWatch(watchId)
    const delRecord = useDeletePriceRecord(t('price.deleted'))
    const delWatch = useDeleteWatch(t('price.deleted'))
    const update = useUpdateWatch(t('ui.updated'))
    const [checkInput, setCheckInput] = useState('')
    const [check, setCheck] = useState<PriceCheck | null>(null)
    const [editing, setEditing] = useState(false)
    const [form, setForm] = useState({ name: '', unit: '', target: '', notes: '' })
    const [confirmDel, setConfirmDel] = useState(false)

    const startEdit = (w: PriceWatch) => {
        setForm({ name: w.name, unit: w.unit ?? '', target: w.targetPrice ? w.targetPrice.toLocaleString('vi-VN') : '', notes: w.notes ?? '' })
        setEditing(true)
    }

    const runCheck = async () => {
        const price = Math.round(parseSmartVNDInput(checkInput))
        if (!price || price <= 0) return
        try { setCheck(await priceTrackerService.check(watchId, price)) } catch (e) { notify.error(getApiErrorMessage(e)) }
    }

    const saveEdit = async () => {
        if (!form.name.trim()) return
        const target = form.target.trim() ? Math.round(parseSmartVNDInput(form.target)) : undefined
        await update.mutateAsync({ id: watchId, req: { name: form.name.trim(), unit: form.unit.trim() || undefined, targetPrice: target, notes: form.notes.trim() || undefined } })
        setEditing(false)
    }

    const remove = async () => {
        if (!confirmDel) { setConfirmDel(true); return }
        await delWatch.mutateAsync(watchId)
        onClose()
    }

    return (
        <Modal open title={watch?.name ?? t('price.title')} onClose={onClose} width="sm:max-w-lg">
            {!watch && <p className={DS.muted}>{t('ui.loading')}</p>}
            {watch && !editing && (
                <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-2 flex-wrap">
                        <VerdictBadge watch={watch} />
                        {watch.unit && <span className="text-xs text-text-muted">{watch.unit}</span>}
                        {watch.targetPrice != null && (
                            <span className="text-xs text-text-muted">{t('price.target')}: {formatVND(watch.targetPrice)}</span>
                        )}
                    </div>
                    <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {[
                            [t('price.latest'), watch.latestPrice],
                            [t('price.min90'), watch.min90],
                            [t('price.avg90'), watch.avg90],
                            [t('price.max90'), watch.max90],
                        ].map(([label, v]) => (
                            <div key={String(label)} className="rounded-2xl bg-surface-muted p-3">
                                <dt className="text-xs text-text-muted">{label}</dt>
                                <dd className="font-bold tabular-nums text-text-primary mt-0.5">{v != null ? formatVND(Number(v)) : '—'}</dd>
                            </div>
                        ))}
                    </dl>

                    <form className="rounded-2xl border border-surface-border p-3 flex flex-col gap-2" onSubmit={e => { e.preventDefault(); runCheck() }}>
                        <label htmlFor="price-check" className={DS.label}>{t('price.check.title')}</label>
                        <div className="flex gap-2">
                            <input id="price-check" value={checkInput} onChange={e => setCheckInput(e.target.value)} inputMode="numeric"
                                placeholder={t('price.check.ph')} className={`${DS.inputBase} min-w-0`} />
                            <Button type="submit" className="shrink-0">{t('price.check.button')}</Button>
                        </div>
                        {check && <p className="text-sm text-text-primary" role="status">{check.message}</p>}
                    </form>

                    <div>
                        <h3 className={`${DS.heading3} mb-2`}>{t('price.history')}</h3>
                        <ul className="divide-y divide-surface-border rounded-2xl border border-surface-border">
                            {(watch.records ?? []).map(r => (
                                <li key={r.id} className="flex items-center gap-3 px-3 py-2.5">
                                    <div className="flex-1 min-w-0">
                                        <p className="font-semibold tabular-nums text-text-primary">{formatVND(r.price)}</p>
                                        <p className="text-xs text-text-muted truncate">
                                            {formatDateVI(r.observedAt)}{r.store ? ` · ${r.store}` : ''} · {r.source === 'SCREENSHOT' ? t('price.sourceShot') : t('price.sourceManual')}
                                            {r.addedBy ? ` · ${r.addedBy}` : ''}
                                        </p>
                                    </div>
                                    {r.url && (
                                        <a href={r.url} target="_blank" rel="noopener noreferrer nofollow" aria-label={r.store ?? r.url}
                                            className="p-1.5 rounded-lg text-text-muted hover:bg-surface-muted"><ExternalLink size={14} /></a>
                                    )}
                                    <button type="button" onClick={() => delRecord.mutate(r.id)} aria-label={t('price.deleteRecord')} title={t('price.deleteRecord')}
                                        className="p-1.5 rounded-lg text-text-muted hover:text-danger-600"><Trash2 size={14} /></button>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="flex gap-2">
                        <Button variant="ghost" className="border border-surface-border" leftIcon={<Pencil size={14} />} onClick={() => startEdit(watch)}>{t('price.editWatch')}</Button>
                        <button type="button" onClick={remove}
                            className={`ml-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-colors
                                ${confirmDel ? 'bg-danger-500 text-white' : 'border border-surface-border text-danger-600 hover:bg-danger-50'}`}>
                            <Trash2 size={14} /> {confirmDel ? t('price.deleteWatchConfirm') : t('price.deleteWatch')}
                        </button>
                    </div>
                </div>
            )}
            {watch && editing && (
                <form className="flex flex-col gap-3" onSubmit={e => { e.preventDefault(); saveEdit() }}>
                    {([
                        ['name', t('price.form.name')],
                        ['unit', t('price.form.unit')],
                        ['target', t('price.form.target')],
                        ['notes', t('price.form.notes')],
                    ] as const).map(([key, label]) => (
                        <label key={key} className="flex flex-col gap-1.5">
                            <span className={DS.label}>{label}</span>
                            <input value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                                inputMode={key === 'target' ? 'numeric' : undefined} className={DS.inputBase} />
                        </label>
                    ))}
                    <div className="flex gap-2">
                        <Button type="button" variant="ghost" onClick={() => setEditing(false)} className="flex-1">{t('ui.cancel')}</Button>
                        <Button type="submit" loading={update.isPending} className="flex-1">{t('price.form.save')}</Button>
                    </div>
                </form>
            )}
        </Modal>
    )
}
