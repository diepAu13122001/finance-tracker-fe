import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/shared/Button'
import { UpgradePrompt } from '@/components/shared'
import { NoGoalsEmptyState, EmptyState } from '@/components/shared/EmptyState'
import { Skeleton } from '@/components/shared/Skeleton'
import { GoalCard } from '@/components/goals/GoalCard'
import { GoalFormModal } from '@/components/goals/GoalFormModal'
import { useDeleteGoal, useGoals, usePinGoal, useReorderGoals } from '@/hooks/useGoals'
import { usePlan } from '@/hooks/usePlan'
import { notify } from '@/lib/toast'
import { DS } from '@/lib/design-system'
import { animations } from '@/lib/animations'
import { GOAL_LIMITS, type GoalResponse } from '@/types/goal'
import { useT } from '@/i18n'

const GoalsPage = () => {
    const { hasLevel } = usePlan()
    const t = useT()

    if (!hasLevel('PLUS')) {
        return (
            <div className="mx-auto max-w-3xl p-4 md:p-6">
                <h1 className={DS.heading1}>{t('goals.title')}</h1>
                <p className={DS.muted}>{t('goals.subtitle')}</p>
                <div className="mt-6"><UpgradePrompt requiredPlan="PLUS" layout="card" /></div>
            </div>
        )
    }
    return <GoalsContent />
}

const GoalsContent = () => {
    const t = useT()
    const { isPremium } = usePlan()
    const { data: goals = [], isLoading, isError, refetch } = useGoals()
    const pinGoal = usePinGoal()
    const deleteGoal = useDeleteGoal()
    const reorder = useReorderGoals()
    const [formOpen, setFormOpen] = useState(false)
    const [editing, setEditing] = useState<GoalResponse | null>(null)

    const pinnedCount = goals.filter(g => g.pinned).length
    const atPlusLimit = !isPremium && goals.length >= GOAL_LIMITS.plusMaxGoals

    const openAdd = () => {
        if (atPlusLimit) {
            notify.error(t('goals.limitPlus', { max: GOAL_LIMITS.plusMaxGoals }))
            return
        }
        setEditing(null)
        setFormOpen(true)
    }

    const togglePin = (g: GoalResponse) => {
        if (!g.pinned && pinnedCount >= GOAL_LIMITS.maxPinned) {
            notify.error(t('goals.pinLimit', { max: GOAL_LIMITS.maxPinned }))
            return
        }
        pinGoal.mutate({ id: g.id, pinned: !g.pinned })
    }

    const remove = (g: GoalResponse) => {
        if (window.confirm(t('goals.deleteConfirm', { name: g.name }))) deleteGoal.mutate(g.id)
    }

    const move = (g: GoalResponse, dir: -1 | 1) => {
        const ids = goals.map(x => x.id)
        const from = ids.indexOf(g.id)
        const to = from + dir
        if (to < 0 || to >= ids.length) return
        ;[ids[from], ids[to]] = [ids[to], ids[from]]
        reorder.mutate(ids)
    }

    return (
        <div className="mx-auto flex max-w-5xl flex-col gap-5 p-4 pb-24 md:p-6 md:pb-6">
            <div className={`flex flex-wrap items-end justify-between gap-3 ${animations.fadeInUp}`}>
                <div className="min-w-0">
                    <h1 className={DS.heading1}>{t('goals.title')}</h1>
                    <p className={DS.muted}>
                        {goals.length > 0
                            ? t('goals.count', { n: goals.length, pinned: pinnedCount, max: GOAL_LIMITS.maxPinned })
                            : t('goals.subtitle')}
                    </p>
                </div>
                <Button leftIcon={<Plus size={16} />} onClick={openAdd}>{t('goals.add')}</Button>
            </div>

            {atPlusLimit && (
                <div className="rounded-3xl bg-surface p-4">
                    <UpgradePrompt requiredPlan="PREMIUM" layout="inline" />
                </div>
            )}

            {isLoading ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {[0, 1].map(i => <Skeleton key={i} className="h-40 rounded-3xl" />)}
                </div>
            ) : isError ? (
                <EmptyState sticker="error" title={t('goals.loadError')} description={t('goals.loadErrorDesc')}
                    action={{ label: t('common.retry'), onClick: () => refetch() }} />
            ) : goals.length === 0 ? (
                <div className="rounded-3xl bg-surface"><NoGoalsEmptyState onAdd={openAdd} /></div>
            ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {goals.map((g, i) => (
                        <GoalCard key={g.id} goal={g}
                            onEdit={x => { setEditing(x); setFormOpen(true) }}
                            onDelete={remove}
                            onTogglePin={togglePin}
                            onMove={move}
                            isFirst={i === 0}
                            isLast={i === goals.length - 1}
                        />
                    ))}
                </div>
            )}

            <GoalFormModal isOpen={formOpen} onClose={() => setFormOpen(false)} editingGoal={editing} pinnedCount={pinnedCount} />
        </div>
    )
}

export default GoalsPage
