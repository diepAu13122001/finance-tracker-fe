import { useEffect, useRef, useState } from 'react'
import { ImagePlus, Loader2, X } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Modal } from '@/components/shared/Modal'
import { Button } from '@/components/shared/Button'
import { DS } from '@/lib/design-system'
import { priceTrackerService } from '@/services/priceTrackerService'
import { aiService } from '@/services/aiService'
import { useSavePriceRecords } from '@/hooks/usePriceTracker'
import { MAX_SCAN_IMAGES, type PriceRecordRequest, type PriceWatch } from '@/types/priceTracker'
import { draftToRequest, NEW_WATCH as NEW, toDraft, type ScanDraft as Draft } from '@/utils/priceScan'
import { compressImage } from '@/utils/image'
import { notify } from '@/lib/toast'
import { getApiErrorMessage } from '@/utils/errorUtils'
import { useT } from '@/i18n'

interface Props {
    open: boolean
    onClose: () => void
    watches: PriceWatch[]
}

interface Picked { id: string; file: File; preview: string }

/**
 * Bước 1: chọn nhiều ảnh (tối đa 8) → bước 2: AI đọc MỘT lần → bước 3: kiểm tra, sửa, lưu thành dữ liệu.
 * Ảnh chỉ nằm trong trình duyệt để xem trước, không lưu ở server.
 */
export const ScanPricesModal = ({ open, onClose, watches }: Props) => {
    const t = useT()
    const qc = useQueryClient()
    const inputRef = useRef<HTMLInputElement>(null)
    const [picked, setPicked] = useState<Picked[]>([])
    const [drafts, setDrafts] = useState<Draft[] | null>(null)
    const [reading, setReading] = useState(false)
    const [dragOver, setDragOver] = useState(false)
    const save = useSavePriceRecords()
    const { data: usage } = useQuery({ queryKey: ['ai-usage'], queryFn: aiService.getUsage, enabled: open })

    // Dọn preview khi đóng
    useEffect(() => {
        if (open) return
        picked.forEach(p => URL.revokeObjectURL(p.preview))
        setPicked([]); setDrafts(null); setReading(false)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open])

    const addFiles = (files: FileList | File[]) => {
        const list = Array.from(files)
        const images = list.filter(f => f.type.startsWith('image/'))
        if (images.length < list.length) notify.error(t('price.upload.notImage'))
        const room = MAX_SCAN_IMAGES - picked.length
        if (images.length > room) notify.error(t('price.upload.tooMany', { n: MAX_SCAN_IMAGES }))
        const next = images.slice(0, Math.max(0, room)).map(file => ({
            id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 7)}`,
            file,
            preview: URL.createObjectURL(file),
        }))
        setPicked(p => [...p, ...next])
    }

    const removePicked = (id: string) => setPicked(p => {
        const hit = p.find(x => x.id === id)
        if (hit) URL.revokeObjectURL(hit.preview)
        return p.filter(x => x.id !== id)
    })

    const read = async () => {
        if (!picked.length) return
        setReading(true)
        try {
            const images = await Promise.all(picked.map(p => compressImage(p.file)))
            const res = await priceTrackerService.scan(images.map(({ imageBase64, mimeType }) => ({ imageBase64, mimeType })))
            setDrafts(res.results.map(toDraft))
            qc.invalidateQueries({ queryKey: ['ai-usage'] })
        } catch (e) {
            notify.error(getApiErrorMessage(e))
        } finally {
            setReading(false)
        }
    }

    const patch = (index: number, change: Partial<Draft>) =>
        setDrafts(ds => ds?.map(d => d.index === index ? { ...d, ...change } : d) ?? null)

    const requests = (drafts ?? []).map(draftToRequest).filter((r): r is PriceRecordRequest => r !== null)

    const saveAll = async () => {
        if (!requests.length) { notify.error(t('price.review.nothing')); return }
        await save.mutateAsync(requests)
        notify.success(t('price.saved', { n: requests.length }))
        onClose()
    }

    const left = usage ? Math.max(0, usage.limit - usage.used) : null

    return (
        <Modal open={open} title={drafts ? t('price.review.title') : t('price.upload.title')} onClose={onClose} width="sm:max-w-2xl">
            {!drafts && (
                <div className="flex flex-col gap-4">
                    <p className={DS.muted}>{t('price.upload.hint', { n: MAX_SCAN_IMAGES })}</p>
                    <div
                        onDragOver={e => { e.preventDefault(); setDragOver(true) }}
                        onDragLeave={() => setDragOver(false)}
                        onDrop={e => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files) }}
                        className={`rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${dragOver ? 'border-primary-500 bg-primary-50' : 'border-surface-border'}`}>
                        <input ref={inputRef} type="file" accept="image/*" multiple hidden
                            onChange={e => { if (e.target.files) addFiles(e.target.files); e.target.value = '' }} />
                        <Button variant="ghost" className="border border-surface-border" leftIcon={<ImagePlus size={16} />}
                            onClick={() => inputRef.current?.click()} disabled={picked.length >= MAX_SCAN_IMAGES}>
                            {t('price.upload.pick')}
                        </Button>
                        <p className="text-xs text-text-muted mt-2">{t('price.upload.drop')} · {picked.length}/{MAX_SCAN_IMAGES}</p>
                    </div>

                    {picked.length > 0 && (
                        <ul className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                            {picked.map(p => (
                                <li key={p.id} className="relative aspect-[9/16] rounded-xl overflow-hidden border border-surface-border bg-surface-muted">
                                    <img src={p.preview} alt="" className="w-full h-full object-cover" />
                                    <button type="button" onClick={() => removePicked(p.id)} aria-label={t('price.upload.remove')}
                                        className="absolute top-1 right-1 grid place-items-center w-6 h-6 rounded-full bg-black/60 text-white">
                                        <X size={12} />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}

                    {left !== null && <p className="text-xs text-text-muted">{t('price.upload.quota', { n: left })}</p>}

                    <Button onClick={read} disabled={!picked.length || reading} loading={reading}
                        leftIcon={reading ? <Loader2 size={16} className="animate-spin" /> : undefined}>
                        {reading ? t('price.upload.reading') : t('price.upload.read', { n: picked.length })}
                    </Button>
                </div>
            )}

            {drafts && (
                <div className="flex flex-col gap-4">
                    <p className={DS.muted}>{t('price.review.desc')}</p>
                    <ul className="flex flex-col gap-3">
                        {drafts.map(d => (
                            <li key={d.index} className={`rounded-2xl border p-3 flex gap-3 ${d.include ? 'border-primary-200' : 'border-surface-border opacity-80'}`}>
                                {picked[d.index] && (
                                    <img src={picked[d.index].preview} alt="" className="w-14 h-24 object-cover rounded-lg border border-surface-border shrink-0 hidden sm:block" />
                                )}
                                <div className="flex-1 min-w-0 flex flex-col gap-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-semibold text-text-muted">{t('price.review.image', { n: d.index + 1 })}</span>
                                        <label className="flex items-center gap-1.5 text-xs text-text-secondary cursor-pointer">
                                            <input type="checkbox" checked={d.include} onChange={e => patch(d.index, { include: e.target.checked })} className="w-4 h-4 accent-primary-500" />
                                            {t('price.review.include')}
                                        </label>
                                    </div>
                                    {d.failed && <p className="text-xs text-danger-600">{t('price.review.failed')}{d.error ? ` — ${d.error}` : ''}</p>}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                        <label className="flex flex-col gap-1">
                                            <span className="text-xs text-text-muted">{t('price.review.watch')}</span>
                                            <select value={d.watchId} onChange={e => patch(d.index, { watchId: e.target.value })} className={DS.inputBase}>
                                                <option value={NEW}>{t('price.review.newWatch')}</option>
                                                {watches.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                                            </select>
                                        </label>
                                        <label className="flex flex-col gap-1">
                                            <span className="text-xs text-text-muted">{t('price.review.name')}</span>
                                            <input value={d.name} disabled={!!d.watchId} onChange={e => patch(d.index, { name: e.target.value })} className={DS.inputBase} />
                                        </label>
                                        <label className="flex flex-col gap-1">
                                            <span className="text-xs text-text-muted">{t('price.review.price')}</span>
                                            <input value={d.price} inputMode="numeric" onChange={e => patch(d.index, { price: e.target.value })} className={DS.inputBase} />
                                        </label>
                                        <label className="flex flex-col gap-1">
                                            <span className="text-xs text-text-muted">{t('price.review.store')}</span>
                                            <input value={d.store} onChange={e => patch(d.index, { store: e.target.value })} className={DS.inputBase} />
                                        </label>
                                        <label className="flex flex-col gap-1">
                                            <span className="text-xs text-text-muted">{t('price.review.date')}</span>
                                            <input type="date" value={d.observedAt} onChange={e => patch(d.index, { observedAt: e.target.value })} className={DS.inputBase} />
                                        </label>
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ul>
                    <div className="flex gap-2">
                        <Button variant="ghost" onClick={() => setDrafts(null)} className="flex-1">{t('price.review.back')}</Button>
                        <Button onClick={saveAll} loading={save.isPending} disabled={!requests.length} className="flex-1">
                            {t('price.review.save', { n: requests.length })}
                        </Button>
                    </div>
                </div>
            )}
        </Modal>
    )
}
