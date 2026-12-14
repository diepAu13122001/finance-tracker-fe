import { useState } from 'react'
import { Modal } from '@/components/shared/Modal'
import { Button } from '@/components/shared/Button'
import { DS } from '@/lib/design-system'
import { useSavePriceRecords } from '@/hooks/usePriceTracker'
import type { PriceWatch } from '@/types/priceTracker'
import { parseSmartVNDInput } from '@/utils/format'
import { useT } from '@/i18n'

interface Props { open: boolean; onClose: () => void; watches: PriceWatch[] }

export const ManualPriceModal = ({ open, onClose, watches }: Props) =>
    open ? <ManualPriceForm onClose={onClose} watches={watches} /> : null

const ManualPriceForm = ({ onClose, watches }: Omit<Props, 'open'>) => {
    const t = useT()
    const save = useSavePriceRecords(t('price.saved', { n: 1 }))
    const [watchId, setWatchId] = useState(watches[0]?.id ?? '')
    const [name, setName] = useState('')
    const [price, setPrice] = useState('')
    const [store, setStore] = useState('')
    const [date, setDate] = useState('')

    const value = price.trim() ? Math.round(parseSmartVNDInput(price)) : 0
    const valid = value > 0 && (!!watchId || !!name.trim())

    const submit = async () => {
        if (!valid) return
        await save.mutateAsync([{
            watchId: watchId || undefined,
            newWatchName: watchId ? undefined : name.trim(),
            price: value,
            store: store.trim() || undefined,
            observedAt: date || undefined,
            source: 'MANUAL',
        }])
        onClose()
    }

    return (
        <Modal open title={t('price.manual.title')} onClose={onClose} width="sm:max-w-sm">
            <form className="flex flex-col gap-3" onSubmit={e => { e.preventDefault(); submit() }}>
                <label className="flex flex-col gap-1.5">
                    <span className={DS.label}>{t('price.manual.product')}</span>
                    <select value={watchId} onChange={e => setWatchId(e.target.value)} className={DS.inputBase}>
                        {watches.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                        <option value="">{t('price.review.newWatch')}</option>
                    </select>
                </label>
                {!watchId && (
                    <label className="flex flex-col gap-1.5">
                        <span className={DS.label}>{t('price.manual.newProduct')}</span>
                        <input value={name} onChange={e => setName(e.target.value)} maxLength={200} className={DS.inputBase} />
                    </label>
                )}
                <label className="flex flex-col gap-1.5">
                    <span className={DS.label}>{t('price.review.price')}</span>
                    <input value={price} onChange={e => setPrice(e.target.value)} inputMode="numeric" placeholder="189.000" className={DS.inputBase} />
                </label>
                <label className="flex flex-col gap-1.5">
                    <span className={DS.label}>{t('price.review.store')}</span>
                    <input value={store} onChange={e => setStore(e.target.value)} className={DS.inputBase} />
                </label>
                <label className="flex flex-col gap-1.5">
                    <span className={DS.label}>{t('price.review.date')}</span>
                    <input type="date" value={date} onChange={e => setDate(e.target.value)} className={DS.inputBase} />
                </label>
                <Button type="submit" disabled={!valid} loading={save.isPending}>{t('price.manual.save')}</Button>
            </form>
        </Modal>
    )
}
