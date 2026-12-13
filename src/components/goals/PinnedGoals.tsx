import { useNavigate } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { useGoals } from '@/hooks/useGoals'
import { usePlan } from '@/hooks/usePlan'
import { Sticker } from '@/components/shared/Sticker'
import { DS } from '@/lib/design-system'
import { useT } from '@/i18n'
import { GoalCard } from './GoalCard'

/**
 * Dải mục tiêu đã ghim — luôn nằm trên cùng trang chủ (tối đa 3).
 * Gói Free (chưa có Mục tiêu) không hiện gì; Plus+ chưa ghim → lời mời đặt mục tiêu.
 */
export const PinnedGoals = () => {
    const t = useT()
    const navigate = useNavigate()
    const { hasLevel } = usePlan()
    const { data: goals, isLoading, isError } = useGoals()

    if (!hasLevel('PLUS') || isLoading || isError || !goals) return null

    const pinned = goals.filter(g => g.pinned)

    return (
        <section aria-labelledby="pinned-goals-title" className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
                <h2 id="pinned-goals-title" className={DS.heading2}>{t('goals.homeTitle')}</h2>
                <button type="button" onClick={() => navigate('/goals')}
                    className="inline-flex items-center gap-0.5 rounded-full px-2 py-1 text-sm font-medium text-primary-600 hover:bg-primary-50">
                    {t('goals.manage')} <ChevronRight size={16} aria-hidden="true" />
                </button>
            </div>

            {pinned.length === 0 ? (
                <div className="flex items-center gap-4 rounded-3xl bg-surface p-4">
                    <Sticker name="growing" size="sm" />
                    <p className="flex-1 text-sm text-text-secondary">{t('goals.homeEmpty')}</p>
                    <button type="button" onClick={() => navigate('/goals')}
                        className="shrink-0 rounded-full bg-primary-500 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700">
                        {t('goals.homeEmptyCta')}
                    </button>
                </div>
            ) : (
                <div className={`grid grid-cols-1 gap-3 ${pinned.length > 1 ? 'md:grid-cols-2' : ''} ${pinned.length > 2 ? 'xl:grid-cols-3' : ''}`}>
                    {pinned.map(g => <GoalCard key={g.id} goal={g} compact />)}
                </div>
            )}
        </section>
    )
}
