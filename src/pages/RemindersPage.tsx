import { useState } from 'react'
import { BellRing, Check, Pencil, Plus, SkipForward, Trash2, Users } from 'lucide-react'
import { Button } from '@/components/shared/Button'
import { DS } from '@/lib/design-system'
import { animations } from '@/lib/animations'
import { Skeleton } from '@/components/shared/Skeleton'
import { Sticker } from '@/components/shared/Sticker'
import { ReminderFormModal } from '@/components/reminders/ReminderFormModal'
import { PayReminderModal } from '@/components/reminders/PayReminderModal'
import { useDeleteReminder, useReminders, useReminderSummary, useSkipReminder } from '@/hooks/useReminders'
import { usePlan } from '@/hooks/usePlan'
import type { Reminder } from '@/types/reminder'
import { formatDateVI, formatVND } from '@/utils/format'
import { useT } from '@/i18n'
import { Link } from 'react-router-dom'

const FREE_LIMIT = 3

const stateTone = (r: Reminder) => {
    switch (r.state) {
        case 'OVERDUE':
        case 'DUE_TODAY': return 'bg-danger-50 text-danger-600'
        case 'DUE_SOON': return 'bg-primary-100 text-primary-700'
        case 'DONE': return 'bg-surface-muted text-text-muted'
        default: return 'bg-surface-muted text-text-secondary'
    }
}

const ReminderRow = ({ r, onEdit, onPay }: { r: Reminder; onEdit: () => void; onPay: () => void }) => {
    const t = useT()
    const skip = useSkipReminder(t('reminders.skipped'))
    const del = useDeleteReminder(t('reminders.deleted'))
    const [confirmDel, setConfirmDel] = useState(false)
    const n = Math.abs(r.daysLeft)

    return (
        <li className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 px-4 py-3">
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                    <span className="font-semibold text-text-primary truncate">{r.title}</span>
                    {r.shared && (
                        <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-primary-50 text-primary-700 shrink-0">
                            <Users size={11} aria-hidden /> {r.mine ? t('reminders.sharedBadge') : t('reminders.byOwner', { name: r.ownerName })}
                        </span>
                    )}
                </div>
                <div className="flex items-center gap-2 flex-wrap mt-1 text-xs">
                    <span className={`px-2 py-0.5 rounded-full font-semibold ${stateTone(r)}`}>{t(`reminders.state.${r.state}`, { n })}</span>
                    <span className="text-text-muted">{t('reminders.dueOn', { date: formatDateVI(r.dueDate) })}</span>
                    <span className="text-text-muted">· {t(`reminders.kinds.${r.kind}`)} · {t(`reminders.repeat.${r.repeatRule}`)}</span>
                </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
            {r.amount != null && <span className="font-bold tabular-nums text-text-primary mr-auto sm:mr-0">{formatVND(r.amount)}</span>}
            {r.active && (
                <div className="flex items-center gap-0.5 ml-auto sm:ml-0">
                    <Button size="sm" onClick={onPay} leftIcon={<Check size={14} />}>{t('reminders.pay')}</Button>
                    {r.repeatRule !== 'NONE' && (
                        <button type="button" onClick={() => skip.mutate(r.id)} aria-label={`${t('reminders.skip')} — ${r.title}`} title={t('reminders.skip')}
                            className="p-2 rounded-lg text-text-muted hover:bg-surface-muted"><SkipForward size={15} /></button>
                    )}
                    {r.mine && (
                        <>
                            <button type="button" onClick={onEdit} aria-label={`${t('reminders.edit')} — ${r.title}`} title={t('reminders.edit')}
                                className="p-2 rounded-lg text-text-muted hover:bg-surface-muted"><Pencil size={15} /></button>
                            <button type="button"
                                onClick={() => { if (!confirmDel) { setConfirmDel(true); setTimeout(() => setConfirmDel(false), 3000); return } del.mutate(r.id) }}
                                aria-label={confirmDel ? t('reminders.deleteConfirm') : `${t('reminders.delete')} — ${r.title}`}
                                title={confirmDel ? t('reminders.deleteConfirm') : t('reminders.delete')}
                                className={`p-2 rounded-lg ${confirmDel ? 'bg-danger-500 text-white' : 'text-text-muted hover:text-danger-600'}`}><Trash2 size={15} /></button>
                        </>
                    )}
                </div>
            )}
            </div>
        </li>
    )
}

const RemindersPage = () => {
    const t = useT()
    const { isPlus } = usePlan()
    const [showDone, setShowDone] = useState(false)
    const [formOpen, setFormOpen] = useState(false)
    const [editing, setEditing] = useState<Reminder | null>(null)
    const [paying, setPaying] = useState<Reminder | null>(null)
    const { data: reminders = [], isLoading } = useReminders(showDone)
    const { data: summary } = useReminderSummary()

    const ownActive = reminders.filter(r => r.mine && r.active).length
    const atFreeLimit = !isPlus && ownActive >= FREE_LIMIT
    const openCreate = () => { setEditing(null); setFormOpen(true) }

    return (
        <div className="max-w-3xl mx-auto p-4 sm:p-6 flex flex-col gap-5">
            <div className={`flex items-start justify-between gap-3 ${animations.fadeInUp}`}>
                <div className="min-w-0">
                    <h1 className={DS.heading1}>{t('reminders.title')}</h1>
                    <p className={DS.muted}>{t('reminders.subtitle')}</p>
                </div>
                <Button className="shrink-0" leftIcon={<Plus size={16} />} onClick={openCreate} disabled={atFreeLimit}>
                    <span className="hidden sm:inline">{t('reminders.add')}</span>
                    <span className="sm:hidden">{t('household.add')}</span>
                </Button>
            </div>

            {summary && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="bg-accent text-accent-on rounded-3xl p-5">
                        <p className="text-sm font-medium opacity-80">{t('reminders.next30')}</p>
                        <p className="text-3xl font-bold tabular-nums tracking-tight mt-1">{formatVND(summary.amountDueNext30Days)}</p>
                    </div>
                    <div className={DS.card}>
                        <p className="text-sm text-text-muted">{t('reminders.overdue')}</p>
                        <p className={`text-3xl font-bold tabular-nums mt-1 ${summary.overdue > 0 ? 'text-danger-600' : 'text-text-primary'}`}>{summary.overdue}</p>
                    </div>
                    <div className={DS.card}>
                        <p className="text-sm text-text-muted">{t('reminders.dueIn7')}</p>
                        <p className="text-3xl font-bold tabular-nums mt-1 text-text-primary">{summary.dueIn7Days}</p>
                    </div>
                </div>
            )}

            {atFreeLimit && (
                <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-primary-50 border border-primary-100">
                    <p className="text-sm text-primary-700 flex-1">{t('reminders.freeLimit', { n: FREE_LIMIT })}</p>
                    <Link to="/pricing" className="text-sm font-semibold text-primary-700 underline underline-offset-2 shrink-0">{t('upgrade.short')}</Link>
                </div>
            )}

            <label className="flex items-center gap-2 text-sm text-text-secondary w-fit cursor-pointer">
                <input type="checkbox" checked={showDone} onChange={e => setShowDone(e.target.checked)} className="w-4 h-4 accent-primary-500" />
                {t('reminders.showDone')}
            </label>

            {isLoading && <Skeleton className="h-48 rounded-3xl" />}

            {!isLoading && reminders.length === 0 && (
                <div className={`${DS.card} text-center py-12`}>
                    <Sticker name="empty" size="lg" className="mx-auto mb-3" />
                    <p className={DS.heading3}>{t('reminders.empty')}</p>
                    <p className={`${DS.muted} mt-2 mb-4`}>{t('reminders.emptyDesc')}</p>
                    <Button leftIcon={<BellRing size={16} />} onClick={openCreate}>{t('reminders.add')}</Button>
                </div>
            )}

            {!isLoading && reminders.length > 0 && (
                <ul className="bg-surface rounded-3xl border border-surface-border divide-y divide-surface-border">
                    {reminders.map(r => (
                        <ReminderRow key={r.id} r={r} onEdit={() => { setEditing(r); setFormOpen(true) }} onPay={() => setPaying(r)} />
                    ))}
                </ul>
            )}

            <ReminderFormModal open={formOpen} onClose={() => setFormOpen(false)} editing={editing} />
            <PayReminderModal reminder={paying} onClose={() => setPaying(null)} />
        </div>
    )
}

export default RemindersPage
