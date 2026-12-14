import { useState } from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { DS } from '@/lib/design-system'
import { Button } from '@/components/shared/Button'
import { Modal } from '@/components/shared/Modal'
import {
    useCreateGroup, useDeleteGroup, useHouseholdGroups, useReorderGroups, useUpdateGroup,
} from '@/hooks/useHousehold'
import { GROUP_COLORS, type HouseholdGroup } from '@/types/household'
import { useT } from '@/i18n'

interface Props {
    open: boolean
    onClose: () => void
}

const ColorPicker = ({ value, onChange }: { value: string; onChange: (c: string) => void }) => {
    const t = useT()
    return (
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={t('groups.color')}>
            {GROUP_COLORS.map(c => (
                <button key={c} type="button" role="radio" aria-checked={value === c}
                    aria-label={t('groups.pickColor', { color: c })}
                    onClick={() => onChange(c)}
                    className={`w-6 h-6 rounded-full border-2 transition-transform ${value === c ? 'border-text-primary scale-110' : 'border-transparent'}`}
                    style={{ backgroundColor: c }} />
            ))}
        </div>
    )
}

const GroupRow = ({ group, isFirst, isLast, onMove }: {
    group: HouseholdGroup; isFirst: boolean; isLast: boolean; onMove: (dir: -1 | 1) => void
}) => {
    const t = useT()
    const [name, setName] = useState(group.name)
    const [confirmDel, setConfirmDel] = useState(false)
    const update = useUpdateGroup()
    const remove = useDeleteGroup()

    const save = (patch: { name?: string; color?: string }) => {
        const next = { name: (patch.name ?? name).trim(), color: patch.color ?? group.color }
        if (!next.name || (next.name === group.name && next.color === group.color)) return
        update.mutate({ id: group.id, req: next })
    }

    return (
        <li className="flex flex-col gap-2 p-3 rounded-2xl border border-surface-border">
            <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: group.color }} aria-hidden />
                <input value={name} maxLength={60}
                    onChange={e => setName(e.target.value)}
                    onBlur={() => save({ name })}
                    onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }}
                    aria-label={t('groups.name')}
                    className={`${DS.inputBase} min-w-0`} />
                <span className="text-xs text-text-muted shrink-0 tabular-nums">{group.itemCount}</span>
                <button type="button" disabled={isFirst} onClick={() => onMove(-1)} aria-label={t('groups.up')}
                    className="p-1.5 rounded-lg text-text-muted hover:bg-surface-muted disabled:opacity-30"><ArrowUp size={14} /></button>
                <button type="button" disabled={isLast} onClick={() => onMove(1)} aria-label={t('groups.down')}
                    className="p-1.5 rounded-lg text-text-muted hover:bg-surface-muted disabled:opacity-30"><ArrowDown size={14} /></button>
                <button type="button"
                    onClick={() => { if (!confirmDel) { setConfirmDel(true); setTimeout(() => setConfirmDel(false), 3000); return } remove.mutate(group.id) }}
                    aria-label={confirmDel ? t('groups.deleteConfirm') : t('groups.delete')}
                    title={confirmDel ? t('groups.deleteConfirm') : t('groups.delete')}
                    className={`p-1.5 rounded-lg transition-colors ${confirmDel ? 'bg-danger-500 text-white' : 'text-text-muted hover:text-danger-600'}`}>
                    <Trash2 size={14} />
                </button>
            </div>
            <ColorPicker value={group.color} onChange={c => save({ color: c })} />
        </li>
    )
}

/** Quản lý nhóm đồ dùng: thêm, đổi tên/màu, sắp xếp, xóa. */
export const GroupManagerModal = ({ open, onClose }: Props) => {
    const t = useT()
    const { data: groups = [] } = useHouseholdGroups(open)
    const create = useCreateGroup()
    const reorder = useReorderGroups()
    const [newName, setNewName] = useState('')
    const [newColor, setNewColor] = useState(GROUP_COLORS[0])

    const ordered = [...groups].sort((a, b) => a.sortOrder - b.sortOrder)

    const move = (index: number, dir: -1 | 1) => {
        const ids = ordered.map(g => g.id)
        const j = index + dir
        if (j < 0 || j >= ids.length) return
        ;[ids[index], ids[j]] = [ids[j], ids[index]]
        reorder.mutate(ids)
    }

    const add = async () => {
        const name = newName.trim()
        if (!name) return
        await create.mutateAsync({ name, color: newColor })
        setNewName('')
        setNewColor(GROUP_COLORS[(ordered.length + 1) % GROUP_COLORS.length])
    }

    return (
        <Modal open={open} title={t('groups.title')} onClose={onClose}>
            <p className={`${DS.muted} mb-4`}>{t('groups.desc')}</p>
            {ordered.length === 0 && <p className={`${DS.muted} mb-3`}>{t('groups.empty')}</p>}
            <ul className="flex flex-col gap-2 mb-4">
                {ordered.map((g, i) => (
                    <GroupRow key={`${g.id}-${g.name}-${g.color}`} group={g}
                        isFirst={i === 0} isLast={i === ordered.length - 1}
                        onMove={dir => move(i, dir)} />
                ))}
            </ul>
            <form className="flex flex-col gap-2 p-3 rounded-2xl bg-surface-muted"
                onSubmit={e => { e.preventDefault(); add() }}>
                <label className={DS.label} htmlFor="new-group-name">{t('groups.add')}</label>
                <div className="flex gap-2">
                    <input id="new-group-name" value={newName} maxLength={60}
                        onChange={e => setNewName(e.target.value)}
                        placeholder={t('groups.namePh')} className={`${DS.inputBase} min-w-0`} />
                    <Button type="submit" disabled={!newName.trim()} loading={create.isPending}
                        leftIcon={<Plus size={14} />} className="shrink-0">
                        {t('groups.createAndPick')}
                    </Button>
                </div>
                <ColorPicker value={newColor} onChange={setNewColor} />
            </form>
        </Modal>
    )
}
