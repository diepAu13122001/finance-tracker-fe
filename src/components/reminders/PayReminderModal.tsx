import { useState } from 'react'
import { Modal } from '@/components/shared/Modal'
import { Button } from '@/components/shared/Button'
import { DS } from '@/lib/design-system'
import { useActiveWallets } from '@/hooks/useWallets'
import { usePayReminder } from '@/hooks/useReminders'
import type { Reminder } from '@/types/reminder'
import type { WalletResponse } from '@/types/wallet'
import { formatDateVI, parseSmartVNDInput } from '@/utils/format'
import { useT } from '@/i18n'

interface Props {
    reminder: Reminder | null
    onClose: () => void
}

/** Xác nhận đã trả; tùy chọn ghi luôn giao dịch (chi tiêu, hoặc chuyển tiền nếu gắn ví nợ). */
export const PayReminderModal = ({ reminder, onClose }: Props) => {
    const { data: wallets, isLoading } = useActiveWallets(!!reminder)
    if (!reminder || isLoading) return null
    return <PayForm key={reminder.id} reminder={reminder} wallets={wallets ?? []} onClose={onClose} />
}

const PayForm = ({ reminder, wallets, onClose }: { reminder: Reminder; wallets: WalletResponse[]; onClose: () => void }) => {
    const t = useT()
    const pay = usePayReminder(t('reminders.paid'))
    const linked = wallets.find(w => w.id === reminder.walletId)
    const isDebt = linked?.type === 'DEBT'
    // Nguồn trả: ví thường; nếu nhắc việc gắn ví thường thì chọn sẵn ví đó
    const sources = wallets.filter(w => w.type === 'NORMAL')
    const [createTx, setCreateTx] = useState(!!reminder.amount && reminder.mine)
    const [amount, setAmount] = useState(reminder.amount ? reminder.amount.toLocaleString('vi-VN') : '')
    const [walletId, setWalletId] = useState(linked && !isDebt ? linked.id : '')
    const [error, setError] = useState<string | null>(null)

    const submit = async () => {
        setError(null)
        const value = amount.trim() ? Math.round(parseSmartVNDInput(amount)) : 0
        if (createTx && value <= 0) { setError(t('reminders.payDialog.needAmount')); return }
        if (createTx && !walletId) { setError(t('reminders.payDialog.needWallet')); return }
        await pay.mutateAsync({
            id: reminder.id,
            req: createTx ? { createTransaction: true, amount: value, walletId } : { createTransaction: false },
        })
        onClose()
    }

    return (
        <Modal open title={t('reminders.payDialog.title')} onClose={onClose} width="sm:max-w-sm">
            <div className="flex flex-col gap-4">
                <p className="text-sm text-text-secondary">
                    {t('reminders.payDialog.intro', { name: reminder.title, date: formatDateVI(reminder.dueDate) })}
                </p>
                <label className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg border border-surface-border cursor-pointer hover:bg-surface-muted">
                    <input type="checkbox" checked={createTx} onChange={e => setCreateTx(e.target.checked)} className="w-4 h-4 accent-primary-500" />
                    <span className="text-sm text-text-primary">
                        {isDebt ? t('reminders.payDialog.createTransfer') : t('reminders.payDialog.createTx')}
                    </span>
                </label>
                {createTx && (
                    <>
                        <label className="flex flex-col gap-1.5">
                            <span className={DS.label}>{t('reminders.payDialog.amount')}</span>
                            <input value={amount} onChange={e => setAmount(e.target.value)} inputMode="numeric" className={DS.inputBase} />
                        </label>
                        <label className="flex flex-col gap-1.5">
                            <span className={DS.label}>{t('reminders.payDialog.fromWallet')}</span>
                            <select value={walletId} onChange={e => setWalletId(e.target.value)} className={DS.inputBase}>
                                <option value="">{t('reminders.payDialog.pickWallet')}</option>
                                {sources.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                            </select>
                        </label>
                    </>
                )}
                {error && <p className="text-sm text-danger-600" role="alert">{error}</p>}
                <div className="flex gap-2">
                    <Button variant="ghost" onClick={onClose} className="flex-1">{t('ui.cancel')}</Button>
                    <Button onClick={submit} loading={pay.isPending} className="flex-1">{t('reminders.payDialog.confirm')}</Button>
                </div>
            </div>
        </Modal>
    )
}
