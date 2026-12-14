import { useEffect, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Modal } from '@/components/shared/Modal'
import { Button } from '@/components/shared/Button'
import { Input } from '@/components/shared/Input'
import { DS } from '@/lib/design-system'
import { useActiveWallets } from '@/hooks/useWallets'
import { useCategories } from '@/hooks/useCategories'
import { useCreateReminder, useUpdateReminder } from '@/hooks/useReminders'
import { useFamily } from '@/hooks/useFamily'
import { usePlan } from '@/hooks/usePlan'
import { REMINDER_KINDS, REPEAT_RULES, type Reminder, type ReminderRequest } from '@/types/reminder'
import { parseSmartVNDInput } from '@/utils/format'
import { useT, type Translate } from '@/i18n'

const makeSchema = (t: Translate) => z.object({
    title: z.string().trim().min(1, t('reminders.form.nameRequired')).max(120),
    kind: z.enum(['RENT', 'DEBT', 'BILL', 'SUBSCRIPTION', 'INSURANCE', 'TUITION', 'OTHER']),
    amount: z.string().optional(),
    dueDate: z.string().min(1, t('reminders.form.dueRequired')),
    repeatRule: z.enum(['NONE', 'WEEKLY', 'MONTHLY', 'QUARTERLY', 'YEARLY']),
    remindBeforeDays: z.number().min(0).max(30),
    walletId: z.string().optional(),
    categoryId: z.string().optional(),
    shared: z.boolean().optional(),
    note: z.string().max(500).optional(),
})
type FormData = z.infer<ReturnType<typeof makeSchema>>

interface Props {
    open: boolean
    onClose: () => void
    editing: Reminder | null
}

const todayIso = () => {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const ReminderFormModal = ({ open, onClose, editing }: Props) => {
    const t = useT()
    const schema = useMemo(() => makeSchema(t), [t])
    const { isPlus } = usePlan()
    const { data: wallets = [] } = useActiveWallets(open)
    const { data: categories = [] } = useCategories('EXPENSE')
    const { data: family } = useFamily()
    const create = useCreateReminder(t('reminders.saved'))
    const update = useUpdateReminder(t('reminders.saved'))

    const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<FormData>({
        resolver: zodResolver(schema),
    })

    useEffect(() => {
        if (!open) return
        reset(editing ? {
            title: editing.title,
            kind: editing.kind,
            amount: editing.amount ? editing.amount.toLocaleString('vi-VN') : '',
            dueDate: editing.dueDate,
            repeatRule: editing.repeatRule,
            remindBeforeDays: editing.remindBeforeDays,
            walletId: editing.walletId ?? '',
            categoryId: editing.categoryId ?? '',
            shared: editing.shared,
            note: editing.note ?? '',
        } : {
            title: '', kind: 'RENT', amount: '', dueDate: todayIso(), repeatRule: 'MONTHLY',
            remindBeforeDays: 3, walletId: '', categoryId: '', shared: false, note: '',
        })
    }, [open, editing, reset])

    const onSubmit = async (d: FormData) => {
        const amount = d.amount?.trim() ? Math.round(parseSmartVNDInput(d.amount)) : undefined
        const req: ReminderRequest = {
            title: d.title.trim(),
            kind: d.kind,
            amount: amount && amount > 0 ? amount : undefined,
            dueDate: d.dueDate,
            repeatRule: d.repeatRule,
            remindBeforeDays: d.remindBeforeDays,
            walletId: d.walletId || null,
            categoryId: d.categoryId || null,
            shared: !!d.shared,
            note: d.note?.trim() || undefined,
        }
        if (editing) await update.mutateAsync({ id: editing.id, req })
        else await create.mutateAsync(req)
        onClose()
    }

    const before = watch('remindBeforeDays') ?? 3
    // Danh mục: chỉ hiện gói Plus trở lên (Free không có danh mục tùy chỉnh)
    const flatCategories = categories.flatMap(c => [c, ...(c.children ?? [])])

    return (
        <Modal open={open} title={editing ? t('reminders.form.titleEdit') : t('reminders.form.titleAdd')} onClose={onClose}>
            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
                <Input label={t('reminders.form.name')} placeholder={t('reminders.form.namePh')}
                    error={errors.title?.message} {...register('title')} />

                <div className="grid grid-cols-2 gap-3">
                    <label className="flex flex-col gap-1.5">
                        <span className={DS.label}>{t('reminders.form.kind')}</span>
                        <select className={DS.inputBase} {...register('kind')}>
                            {REMINDER_KINDS.map(k => <option key={k} value={k}>{t(`reminders.kinds.${k}`)}</option>)}
                        </select>
                    </label>
                    <Input label={t('reminders.form.amount')} inputMode="numeric" placeholder="5.000.000" {...register('amount')} />
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <Input label={t('reminders.form.dueDate')} type="date" error={errors.dueDate?.message} {...register('dueDate')} />
                    <label className="flex flex-col gap-1.5">
                        <span className={DS.label}>{t('reminders.form.repeat')}</span>
                        <select className={DS.inputBase} {...register('repeatRule')}>
                            {REPEAT_RULES.map(r => <option key={r} value={r}>{t(`reminders.repeat.${r}`)}</option>)}
                        </select>
                    </label>
                </div>

                <div className="flex flex-col gap-1.5">
                    <label className={DS.label} htmlFor="remind-before">{t('reminders.form.remindBefore')}</label>
                    <input id="remind-before" type="range" min={0} max={14} value={before}
                        onChange={e => setValue('remindBeforeDays', Number(e.target.value))} className="w-full accent-primary-500" />
                    <span className="text-xs font-semibold text-primary-600">
                        {before === 0 ? t('reminders.form.remindSameDay') : t('reminders.form.remindDays', { n: before })}
                    </span>
                </div>

                <label className="flex flex-col gap-1.5">
                    <span className={DS.label}>{t('reminders.form.wallet')}</span>
                    <select className={DS.inputBase} {...register('walletId')}>
                        <option value="">{t('reminders.form.noWallet')}</option>
                        {wallets.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                    </select>
                    <span className="text-xs text-text-muted">{t('reminders.form.walletHint')}</span>
                </label>

                {isPlus && (
                    <label className="flex flex-col gap-1.5">
                        <span className={DS.label}>{t('reminders.form.category')}</span>
                        <select className={DS.inputBase} {...register('categoryId')}>
                            <option value="">{t('reminders.form.noCategory')}</option>
                            {flatCategories.map(c => <option key={c.id} value={c.id}>{c.parentName ? `${c.parentName} › ${c.name}` : c.name}</option>)}
                        </select>
                    </label>
                )}

                {family && (
                    <label className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg border border-surface-border cursor-pointer hover:bg-surface-muted">
                        <input type="checkbox" className="w-4 h-4 accent-primary-500" {...register('shared')} />
                        <span className="text-sm text-text-primary">{t('reminders.form.shared')}</span>
                    </label>
                )}

                <Input label={t('reminders.form.note')} {...register('note')} />

                <div className="flex gap-3">
                    <Button type="button" variant="ghost" onClick={onClose} className="flex-1">{t('ui.cancel')}</Button>
                    <Button type="submit" loading={create.isPending || update.isPending} className="flex-1">{t('reminders.form.save')}</Button>
                </div>
            </form>
        </Modal>
    )
}
