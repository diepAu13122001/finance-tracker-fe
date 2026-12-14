import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X, Sparkles, Plus } from 'lucide-react'
import { Button } from '@/components/shared/Button'
import { Input } from '@/components/shared/Input'
import { DS } from '@/lib/design-system'
import { animations } from '@/lib/animations'
import { useCreateGroup, useCreateHouseholdItem, useHouseholdGroups, useUpdateHouseholdItem } from '@/hooks/useHousehold'
import { GROUP_COLORS } from '@/types/household'
import { findGroupForCategory } from '@/utils/household'
import type { HouseholdItemResponse, ItemCategory } from '@/types/household'
import { getErrorMessage } from '@/utils/errorUtils'
import { aiService } from '@/services/aiService'
import { notify } from '@/lib/toast'
import { useT, translateTo, type Translate } from '@/i18n'

// Schema tạo theo ngôn ngữ hiện tại để câu báo lỗi đổi theo
const makeSchema = (t: Translate) => z.object({
    name: z.string().min(1, t('ui.nameRequired')).max(200, t('itemForm.nameMax')),
    brand: z.string().optional(),
    category: z.enum(['SKINCARE', 'HOUSECARE', 'FOOD', 'CLOTHES', 'OTHER']),
    groupId: z.string().optional(),
    price: z.string().optional(),
    purchaseDate: z.string().optional(),
    expiryDate: z.string().optional(),
    quantity: z.string().optional(),
    unit: z.string().optional(),
    notifyBeforeDays: z.number().min(1).max(90).optional(),
    notes: z.string().optional(),
    linkToTransaction: z.boolean().optional(),
})

type FormData = z.infer<ReturnType<typeof makeSchema>>

interface AddItemModalProps {
    isOpen: boolean
    onClose: () => void
    editingItem: HouseholdItemResponse | null
    /** Thêm mới vào sẵn một nhóm (bấm "Thêm vào nhóm") */
    defaultGroupId?: string | null
}

const CATEGORY_KEYS: ItemCategory[] = ['SKINCARE', 'HOUSECARE', 'FOOD', 'CLOTHES', 'OTHER']
// Tên loại theo cả hai ngôn ngữ — để khớp nhóm người dùng đặt tên tiếng Việt hay tiếng Anh
const categoryLabels = (locale: 'vi' | 'en') =>
    Object.fromEntries(CATEGORY_KEYS.map(c => [c, translateTo(locale, `itemCategories.${c}`)])) as Record<ItemCategory, string>

export const AddItemModal = ({ isOpen, onClose, editingItem, defaultGroupId = null }: AddItemModalProps) => {
    const isEdit = editingItem !== null
    const [serverError, setServerError] = useState<string | null>(null)
    const [aiLoading, setAiLoading] = useState(false)
    const t = useT()
    const schema = useMemo(() => makeSchema(t), [t])

    const createMutation = useCreateHouseholdItem()
    const updateMutation = useUpdateHouseholdItem()
    const { data: groups = [] } = useHouseholdGroups(isOpen)
    const createGroup = useCreateGroup()
    const [newGroupOpen, setNewGroupOpen] = useState(false)
    const [newGroupName, setNewGroupName] = useState('')

    const { register, handleSubmit, watch, setValue, reset, formState: { errors, isSubmitting } } =
        useForm<FormData>({
            resolver: zodResolver(schema),
            defaultValues: { category: 'OTHER', notifyBeforeDays: 7 },
        })

    useEffect(() => {
        if (!isOpen) return
        if (editingItem) {
            reset({
                name: editingItem.name,
                brand: editingItem.brand ?? '',
                category: editingItem.category,
                groupId: editingItem.groupId ?? '',
                price: editingItem.price?.toLocaleString('vi-VN') ?? '',
                purchaseDate: editingItem.purchaseDate ?? '',
                expiryDate: editingItem.expiryDate ?? '',
                quantity: editingItem.quantity?.toString() ?? '',
                unit: editingItem.unit ?? '',
                notifyBeforeDays: editingItem.notifyBeforeDays,
                notes: editingItem.notes ?? '',
            })
        } else {
            reset({ category: 'OTHER', groupId: defaultGroupId ?? '', notifyBeforeDays: 7, linkToTransaction: false })
        }
        setServerError(null)
        setNewGroupOpen(false)
        setNewGroupName('')
    }, [isOpen, editingItem, reset, defaultGroupId])

    const handleCreateGroup = async () => {
        const name = newGroupName.trim()
        if (!name) return
        const g = await createGroup.mutateAsync({ name, color: GROUP_COLORS[groups.length % GROUP_COLORS.length] })
        setValue('groupId', g.id)
        setNewGroupOpen(false)
        setNewGroupName('')
    }

    // AI auto-suggest category khi gõ tên sản phẩm
    const handleAISuggest = async () => {
        const name = watch('name')
        const brand = watch('brand')
        if (!name?.trim()) { notify.error(t('itemForm.aiNeedName')); return }
        // Key Gemini nằm ở server (gói Premium) — không cần key trong trình duyệt nữa

        setAiLoading(true)
        try {
            // Gọi endpoint /api/ai/classify-item thay vì /api/ai/parse-transaction
            const result = await aiService.classifyItem(name, brand)

            if (result.success && result.category) {
                const category = result.category as ItemCategory
                setValue('category', category)
                // Có nhóm trùng tên loại AI đoán → tự chọn nhóm đó
                const match = findGroupForCategory(category, groups, [categoryLabels('vi'), categoryLabels('en')])
                if (match) {
                    setValue('groupId', match.id)
                    notify.success(t('groups.aiPicked', { name: match.name }))
                } else {
                    notify.success(t('groups.aiNoGroup', { category: t(`itemCategories.${category}`) }))
                }
            } else {
                notify.error(result.errorMessage ?? t('itemForm.aiFailed'))
            }
        } catch (e: unknown) {
            notify.error(getErrorMessage(e, t('ui.error')))
        } finally {
            setAiLoading(false)
        }
    }

    const onSubmit = async (data: FormData) => {
        setServerError(null)
        const payload = {
            name: data.name.trim(),
            brand: data.brand || undefined,
            category: data.category,
            groupId: data.groupId || null,
            price: data.price ? parseInt(data.price.replace(/\./g, '')) : undefined,
            purchaseDate: data.purchaseDate || undefined,
            expiryDate: data.expiryDate || undefined,
            quantity: data.quantity ? parseFloat(data.quantity) : undefined,
            unit: data.unit || undefined,
            notifyBeforeDays: data.notifyBeforeDays,
            notes: data.notes || undefined,
            linkToTransaction: data.linkToTransaction,

        }
        try {
            if (isEdit && editingItem) {
                await updateMutation.mutateAsync({ id: editingItem.id, req: payload })
            } else {
                await createMutation.mutateAsync(payload)
            }
            onClose()
        } catch (err) {
            setServerError(getErrorMessage(err, t('ui.error')))
        }
    }

    if (!isOpen) return null

    const selectedGroup = watch('groupId')

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={e => { if (e.target === e.currentTarget) onClose() }}>
            <div className={`${DS.card} w-full sm:max-w-md max-h-[90vh] overflow-y-auto ${animations.slideInBottom}`}>

                <div className="flex items-center justify-between mb-5">
                    <h2 className={DS.heading2}>{isEdit ? t('itemForm.titleEdit') : t('itemForm.titleAdd')}</h2>
                    <button type="button" onClick={onClose} aria-label={t('ui.close')} className="p-1 rounded-lg hover:bg-surface-muted text-text-muted">
                        <X size={20} />
                    </button>
                </div>

                {serverError && (
                    <div className="bg-danger-50 border border-danger-500 rounded-lg px-4 py-3 mb-4">
                        <p className="text-sm text-danger-600">{serverError}</p>
                    </div>
                )}

                <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>

                    {/* Tên + AI suggest */}
                    <div className="flex gap-2 items-end">
                        <div className="flex-1">
                            <Input label={t('itemForm.name')}
                                placeholder={t('itemForm.namePlaceholder')}
                                error={errors.name?.message}
                                {...register('name')} />
                        </div>
                        <button type="button" onClick={handleAISuggest}
                            disabled={aiLoading}
                            title={t('itemForm.aiClassify')}
                            aria-label={t('itemForm.aiClassify')}
                            className="mb-0.5 p-2 rounded-lg bg-primary-50 text-primary-600 hover:bg-primary-100 disabled:opacity-40 transition-colors">
                            <Sparkles size={16} className={aiLoading ? 'animate-spin' : ''} />
                        </button>
                    </div>

                    <Input label={t('itemForm.brand')} placeholder={t('itemForm.brandPlaceholder')}
                        {...register('brand')} />

                    {/* Nhóm do người dùng tự đặt (thay cho loại cố định) */}
                    <div>
                        <span className={DS.label}>{t('groups.field')}</span>
                        <div className="flex flex-wrap gap-1.5 mt-2" role="radiogroup" aria-label={t('groups.field')}>
                            {[{ id: '', name: t('groups.none'), color: null as string | null }, ...groups.map(g => ({ id: g.id, name: g.name, color: g.color as string | null }))].map(g => {
                                const selected = (selectedGroup ?? '') === g.id
                                return (
                                    <button key={g.id || 'none'} type="button" role="radio" aria-checked={selected}
                                        onClick={() => setValue('groupId', g.id)}
                                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium transition-colors
                                            ${selected ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-surface-border text-text-secondary hover:bg-surface-muted'}`}>
                                        {g.color && <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: g.color }} aria-hidden />}
                                        {g.name}
                                    </button>
                                )
                            })}
                            {!newGroupOpen && (
                                <button type="button" onClick={() => setNewGroupOpen(true)}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-dashed border-surface-border text-xs text-text-muted hover:text-primary-600">
                                    <Plus size={12} /> {t('groups.newGroup')}
                                </button>
                            )}
                        </div>
                        {newGroupOpen && (
                            <div className="flex gap-2 mt-2">
                                <input value={newGroupName} maxLength={60} autoFocus
                                    onChange={e => setNewGroupName(e.target.value)}
                                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleCreateGroup() } }}
                                    placeholder={t('groups.namePh')} aria-label={t('groups.name')}
                                    className={`${DS.inputBase} min-w-0`} />
                                <Button type="button" size="sm" loading={createGroup.isPending}
                                    disabled={!newGroupName.trim()} onClick={handleCreateGroup} className="shrink-0">
                                    {t('groups.createAndPick')}
                                </Button>
                            </div>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <Input label={t('itemForm.price')} type="text" placeholder="150.000"
                            {...register('price')} />
                        <div className="flex gap-2">
                            <div className="flex-1">
                                <Input label={t('itemForm.quantity')} type="number" step="0.1" min="0"
                                    placeholder="500" {...register('quantity')} />
                            </div>
                            <div className="w-20">
                                <Input label={t('itemForm.unit')} placeholder="ml" {...register('unit')} />
                            </div>
                        </div>
                    </div>

                    {!isEdit && (
                        <label className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg border border-surface-border cursor-pointer hover:bg-surface-muted">
                            <input
                                type="checkbox"
                                className="w-4 h-4 accent-primary-500"
                                {...register('linkToTransaction')}
                            />
                            <span className="text-sm text-text-primary">
                                {t('itemForm.linkTx')}
                            </span>
                        </label>
                    )}



                    <div className="grid grid-cols-2 gap-3">
                        <Input label={t('itemForm.purchaseDate')} type="date" {...register('purchaseDate')} />
                        <Input label={t('itemForm.expiryDate')} type="date" {...register('expiryDate')} />
                    </div>

                    {watch('expiryDate') && (
                        <div className="flex flex-col gap-1.5">
                            <label className={DS.label}>{t('itemForm.remindBefore')}</label>
                            <input type="range" min={1} max={30}
                                value={watch('notifyBeforeDays') ?? 7}
                                onChange={e => setValue('notifyBeforeDays', parseInt(e.target.value))}
                                className="w-full" />
                            <div className="flex justify-between text-xs text-text-muted">
                                <span>{t('itemForm.oneDay')}</span>
                                <span className="font-semibold text-primary-600">
                                    {t('itemForm.remindDays', { n: watch('notifyBeforeDays') ?? 7 })}
                                </span>
                                <span>{t('itemForm.thirtyDays')}</span>
                            </div>
                        </div>
                    )}

                    <Input label={t('itemForm.notes')} placeholder={t('itemForm.notesPlaceholder')}
                        {...register('notes')} />

                    <div className="flex gap-3 mt-2">
                        <Button type="button" variant="ghost" onClick={onClose} className="flex-1">{t('ui.cancel')}</Button>
                        <Button type="submit"
                            loading={isSubmitting || createMutation.isPending || updateMutation.isPending}
                            className="flex-1">
                            {isEdit ? t('ui.update') : t('itemForm.add')}
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    )
}
