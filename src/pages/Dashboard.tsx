import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { DS } from '@/lib/design-system'
import { Button } from '@/components/shared/Button'
import { SummaryCards } from '@/components/dashboard/SummaryCards'
import { TransactionList } from '@/components/transactions/TransactionList'
import { AddTransactionModal } from '@/components/transactions/AddTransactionModal'
import { CreditAlertBanner } from '@/components/dashboard/CreditAlertBanner'
import { BentoOverview } from '@/components/dashboard/BentoOverview'
import { HouseholdTile } from '@/components/dashboard/HouseholdTile'
import { RemindersTile } from '@/components/dashboard/RemindersTile'
import { AIQuickEntry } from '@/components/dashboard/AIQuickEntry'
import { WalletSummaryWidget } from '@/components/dashboard/WalletSummaryWidget'
import { TopSpendingWidget } from '@/components/dashboard/TopSpendingWidget'
import { Plus, Tag, Settings, ArrowLeftRight } from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'
import { useDashboardLayout } from '@/stores/dashboardLayoutStore'
import { resolveDashboardLayout, type DashboardWidgetId } from '@/lib/dashboardWidgets'
import { usePlan } from '@/hooks/usePlan'
import { animations } from '@/lib/animations'
import type { AIParseResult } from '@/services/aiService'
import type { TransactionType } from '@/types/transaction'
import { useT, type MessageKey } from '@/i18n'
import { PinnedGoals } from '@/components/goals/PinnedGoals'

const QUICK_LINKS: { to: string; label: MessageKey; icon: typeof Tag }[] = [
    { to: '/expenses', label: 'nav.transactions', icon: ArrowLeftRight },
    { to: '/categories', label: 'nav.categories', icon: Tag },
    { to: '/settings', label: 'nav.settings', icon: Settings },
]

type Prefill = { type: TransactionType; amount: number; note?: string }

const Dashboard = () => {
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [prefill, setPrefill] = useState<Prefill | null>(null)
    const user = useAuthStore(s => s.user)
    const navigate = useNavigate()
    const { hasLevel } = usePlan()
    const t = useT()
    const order = useDashboardLayout(s => s.order)
    const hidden = useDashboardLayout(s => s.hidden)

    const widgets = resolveDashboardLayout({ order, hidden }, hasLevel)

    const openAdd = (data: Prefill | null = null) => {
        setPrefill(data)
        setIsModalOpen(true)
    }

    const handleParsed = (r: AIParseResult) =>
        openAdd({ type: r.type, amount: r.amount, note: r.note || undefined })

    const render: Record<DashboardWidgetId, () => ReactNode> = {
        quickEntry: () => <AIQuickEntry onParsed={handleParsed} />,
        creditAlert: () => <CreditAlertBanner />,
        overview: () => <BentoOverview />,
        reminders: () => <RemindersTile />,
        household: () => <HouseholdTile />,
        quickLinks: () => (
            <nav aria-label={t('dashboard.quickLinks')} className="grid grid-cols-3 gap-2">
                {QUICK_LINKS.map(({ to, label, icon: Icon }) => (
                    <button
                        key={to}
                        type="button"
                        onClick={() => navigate(to)}
                        className="flex items-center justify-center gap-2 rounded-full bg-surface py-2.5 text-sm font-medium text-text-secondary hover:text-text-primary transition-colors"
                    >
                        <Icon size={15} aria-hidden="true" /> {t(label)}
                    </button>
                ))}
            </nav>
        ),
        periodAnalytics: () => (
            <section aria-label={t('dashboard.periodAnalytics')} className="rounded-3xl bg-surface p-4 md:p-5">
                <h2 className={`${DS.heading2} mb-3`}>{t('dashboard.periodAnalytics')}</h2>
                <SummaryCards />
            </section>
        ),
        wallets: () => <WalletSummaryWidget />,
        topSpending: () => <TopSpendingWidget />,
        recent: () => (
            <section aria-label={t('dashboard.recent')} className={`flex flex-col gap-3 ${animations.fadeIn}`}>
                <h2 className={DS.heading2}>{t('dashboard.recent')}</h2>
                <TransactionList />
            </section>
        ),
    }

    return (
        <div className="relative max-w-6xl mx-auto p-4 md:p-6 pb-24 md:pb-6 flex flex-col gap-4 md:gap-6">

            {/* Header */}
            <div className={`flex flex-wrap items-end justify-between gap-3 ${animations.fadeInUp}`}>
                <div className="min-w-0">
                    <p className="text-sm text-text-muted">{t('dashboard.hello', { name: user?.firstName ?? '' })}</p>
                    <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-text-primary">
                        {t('dashboard.title')}
                    </h1>
                </div>
                <div className="hidden md:block">
                    <Button leftIcon={<Plus size={16} />} onClick={() => openAdd()}>
                        {t('dashboard.addTransaction')}
                    </Button>
                </div>
            </div>

            {/* Mục tiêu đã ghim — luôn ở đầu trang chủ */}
            <PinnedGoals />

            {/* Thành phần theo bố cục (Premium tự sắp xếp ở Cài đặt > Giao diện).
                "empty:hidden": widget tự ẩn (vd. không có cảnh báo) không để lại khoảng trống. */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 md:gap-6 items-start">
                {widgets.map(w => (
                    <div
                        key={w.id}
                        data-widget={w.id}
                        className={`min-w-0 empty:hidden ${w.span === 'full' ? 'xl:col-span-2' : ''} ${w.id === 'quickLinks' ? 'md:hidden' : ''}`}
                    >
                        {render[w.id]()}
                    </div>
                ))}
            </div>

            {/* FAB mobile */}
            <button
                onClick={() => openAdd()}
                className="fixed bottom-20 right-4 z-40 md:hidden w-14 h-14 rounded-full bg-primary-500 text-white flex items-center justify-center hover:bg-primary-700 active:scale-95 transition-all duration-150"
                aria-label={t('dashboard.addTransaction')}
            >
                <Plus size={24} />
            </button>

            <AddTransactionModal
                isOpen={isModalOpen}
                onClose={() => { setIsModalOpen(false); setPrefill(null) }}
                onSuccess={() => { window.scrollTo({ top: 0, behavior: 'smooth' }) }}
                prefill={prefill}
            />
        </div>
    )
}

export default Dashboard
