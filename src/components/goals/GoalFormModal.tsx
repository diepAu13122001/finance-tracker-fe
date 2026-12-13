import { useEffect, useMemo, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/shared/Button'
import { DS } from '@/lib/design-system'
import { animations } from '@/lib/animations'
import { useCategories } from '@/hooks/useCategories'
import { useCreateGoal, useUpdateGoal } from '@/hooks/useGoals'
import { GOAL_CHART_TYPES, GOAL_LIMITS, type GoalResponse } from '@/types/goal'
import type { CategoryResponse } from '@/types/category'
import { parseSmartVNDInput, formatVND } from '@/utils/format'
import { makeGoalSchema, todayISO, type GoalFormData } from './goalForm'
import { getErrorMessage } from '@/utils/errorUtils'
import { useT } from '@/i18n'
import { GoalChart } from './GoalChart'

/** Làm phẳng cây danh mục: gốc + con ("Cha › Con"). */
const flattenCategories = (tree: CategoryResponse[]) =>
    tree.flatMap(root => [
        { id: root.id, label: root.name, type: root.type },
        ...(root.children ?? []).map(c => ({ id: c.id, label: `${root.name} › ${c.name}`, type: c.type })),
    ])

interface GoalFormModalProps {
    isOpen: boolean
    onClose: () => void
    editingGoal: GoalResponse | null
    pinnedCount: number
}

export const GoalFormModal = ({ isOpen, onClose, editingGoal, pinnedCount }: GoalFormModalProps) => {
    const t = useT()
    const navigate = useNavigate()
    const schema = useMemo(() => makeGoalSchema(t), [t])
    const { data: tree = [] } = useCategories()
    const options = useMemo(() => flattenCategories(tree), [tree])
    const createGoal = useCreateGoal()
    const updateGoal = useUpdateGoal()
    const [serverError, setServerError] = useState<string | null>(null)
    const isEdit = editingGoal !== null

    const { register, handleSubmit, reset, control, setValue, formState: { errors, isSubmitting } } =
        useForm<GoalFormData>({ resolver: zodResolver(schema) })

    useEffect(() => {
        if (!isOpen) return
        reset({
            categoryId: editingGoal?.categoryId ?? '',
            name: editingGoal?.name ?? '',
            target: editingGoal ? editingGoal.targetAmount.toLocaleString('vi-VN') : '',
            startDate: editingGoal?.startDate ?? todayISO(),
            deadline: editingGoal?.deadline ?? '',
            chartType: editingGoal?.chartType ?? 'RING',
            pinned: editingGoal?.pinned ?? pinnedCount < GOAL_LIMITS.maxPinned,
        })
    }, [isOpen, editingGoal, reset, pinnedCount])

    // Đóng hộp thì xóa lỗi cũ để lần mở sau không còn hiện
    const close = () => {
        setServerError(null)
        onClose()
    }

    // Giá trị đang nhập — dùng cho phần xem trước (số tiền, biểu đồ theo màu danh mục)
    const [chartType, pinned, target, categoryId] = useWatch({ control, name: ['chartType', 'pinned', 'target', 'categoryId'] })
    const targetPreview = parseSmartVNDInput(target || '')
    const categoryColor = tree.flatMap(c => [c, ...(c.children ?? [])]).find(c => c.id === categoryId)?.color ?? '#82b01e'

    // Không cho bật ghim khi đã đủ (trừ khi mục tiêu đang sửa vốn đã ghim)
    const pinBlocked = !pinned && !(editingGoal?.pinned) && pinnedCount >= GOAL_LIMITS.maxPinned

    const onSubmit = async (d: GoalFormData) => {
        setServerError(null)
        const request = {
            name: d.name.trim() || undefined,
            categoryId: d.categoryId,
            targetAmount: Math.round(parseSmartVNDInput(d.target)),
            startDate: d.startDate,
            deadline: d.deadline || null,
            chartType: d.chartType,
            pinned: d.pinned,
        }
        try {
            if (isEdit && editingGoal) await updateGoal.mutateAsync({ id: editingGoal.id, request })
            else await createGoal.mutateAsync(request)
            close()
        } catch (err: unknown) {
            setServerError(getErrorMessage(err, t('ui.error')))
        }
    }

    if (!isOpen) return null

    return (
        <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 sm:p-4"
            onClick={e => { if (e.target === e.currentTarget) close() }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="goal-form-title"
                className={`${DS.card} w-full sm:max-w-lg rounded-b-none sm:rounded-3xl max-h-[92vh] overflow-y-auto ${animations.slideInBottom}`}
            >
                <div className="mb-5 flex items-center justify-between">
                    <h2 id="goal-form-title" className={DS.heading2}>
                        {isEdit ? t('goals.formTitleEdit') : t('goals.formTitleAdd')}
                    </h2>
                    <button type="button" onClick={close} aria-label={t('ui.close')}
                        className="rounded-full p-1.5 text-text-muted hover:bg-surface-muted">
                        <X size={20} />
                    </button>
                </div>

                {serverError && (
                    <div role="alert" className="mb-4 rounded-2xl border border-danger-500 bg-danger-50 px-4 py-3 text-sm text-danger-600">
                        {serverError}
                    </div>
                )}

                {options.length === 0 ? (
                    <div className="flex flex-col items-start gap-3">
                        <p className="text-sm text-text-secondary">{t('goals.noCategories')}</p>
                        <Button type="button" onClick={() => navigate('/categories')}>{t('goals.createCategory')}</Button>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
                        <div>
                            <label htmlFor="goal-category" className={DS.label}>{t('goals.category')}</label>
                            <select id="goal-category" {...register('categoryId')} className={`${DS.inputBase} mt-1`}
                                aria-invalid={!!errors.categoryId}>
                                <option value="">{t('goals.selectCategory')}</option>
                                {(['INCOME', 'EXPENSE'] as const).map(type => {
                                    const group = options.filter(o => o.type === type)
                                    if (!group.length) return null
                                    return (
                                        <optgroup key={type} label={type === 'INCOME' ? t('category.income') : t('category.expense')}>
                                            {group.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
                                        </optgroup>
                                    )
                                })}
                            </select>
                            {errors.categoryId
                                ? <p className="mt-1 text-xs text-danger-600">{errors.categoryId.message}</p>
                                : <p className="mt-1 text-xs text-text-muted">{t('goals.categoryHint')}</p>}
                        </div>

                        <div>
                            <label htmlFor="goal-name" className={DS.label}>{t('goals.name')}</label>
                            <input id="goal-name" {...register('name')} placeholder={t('goals.namePlaceholder')}
                                className={`${DS.inputBase} mt-1`} maxLength={60} />
                            {errors.name && <p className="mt-1 text-xs text-danger-600">{errors.name.message}</p>}
                        </div>

                        <div>
                            <label htmlFor="goal-target" className={DS.label}>{t('goals.target')}</label>
                            <input id="goal-target" {...register('target')} inputMode="decimal"
                                placeholder={t('goals.targetPlaceholder')} className={`${DS.inputBase} mt-1`}
                                aria-invalid={!!errors.target} />
                            {errors.target
                                ? <p className="mt-1 text-xs text-danger-600">{errors.target.message}</p>
                                : targetPreview > 0 && <p className="mt-1 text-xs text-text-muted">= {formatVND(Math.round(targetPreview))}</p>}
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label htmlFor="goal-start" className={DS.label}>{t('goals.startDate')}</label>
                                <input id="goal-start" type="date" {...register('startDate')} className={`${DS.inputBase} mt-1`} />
                            </div>
                            <div>
                                <label htmlFor="goal-deadline" className={DS.label}>{t('goals.deadline')}</label>
                                <input id="goal-deadline" type="date" {...register('deadline')} className={`${DS.inputBase} mt-1`}
                                    aria-invalid={!!errors.deadline} />
                            </div>
                            {errors.deadline && <p className="col-span-2 -mt-2 text-xs text-danger-600">{errors.deadline.message}</p>}
                        </div>

                        <fieldset>
                            <legend className={DS.label}>{t('goals.chartType')}</legend>
                            <div className="mt-2 grid grid-cols-2 gap-3">
                                {GOAL_CHART_TYPES.map(type => (
                                    <button
                                        key={type}
                                        type="button"
                                        aria-pressed={chartType === type}
                                        onClick={() => setValue('chartType', type)}
                                        className={`flex flex-col items-center gap-2 rounded-2xl border-2 p-3 transition-colors ${chartType === type
                                            ? 'border-primary-500 bg-primary-50'
                                            : 'border-surface-border hover:border-text-muted'}`}
                                    >
                                        <GoalChart type={type} percent={60} color={categoryColor} size="sm"
                                            label={t(`goals.chart.${type}`)} />
                                        <span className="text-sm font-medium text-text-primary">{t(`goals.chart.${type}`)}</span>
                                    </button>
                                ))}
                            </div>
                        </fieldset>

                        <label className={`flex items-start gap-3 rounded-2xl bg-surface-muted p-3 ${pinBlocked ? 'opacity-60' : 'cursor-pointer'}`}>
                            <input type="checkbox" {...register('pinned')} disabled={pinBlocked}
                                className="mt-0.5 h-4 w-4 accent-primary-500" />
                            <span>
                                <span className="block text-sm font-medium text-text-primary">{t('goals.pinOnHome')}</span>
                                {pinBlocked && (
                                    <span className="block text-xs text-text-muted">{t('goals.pinLimit', { max: GOAL_LIMITS.maxPinned })}</span>
                                )}
                            </span>
                        </label>

                        <div className="mt-1 flex gap-3">
                            <Button type="button" variant="ghost" className="flex-1" onClick={close}>{t('ui.cancel')}</Button>
                            <Button type="submit" className="flex-1" loading={isSubmitting}>
                                {isEdit ? t('ui.update') : t('goals.add')}
                            </Button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    )
}
