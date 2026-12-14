import { NavLink } from 'react-router-dom'
// import { DS } from '@/lib/design-system'
import { LockedBadge } from '@/components/shared/LockedBadge'
import { usePlan } from '@/hooks/usePlan'
import { useT, type MessageKey } from '@/i18n'
import {
    LayoutDashboard,
    ArrowLeftRight,
    BarChart2,
    Target,
    Bot,
    ShoppingBag,
    Settings,
    Tag,
    ScanLine,
    type LucideIcon,
    Wallet,
    BellRing,
    Users,
} from 'lucide-react'

// ─── Nav item config ──────────────────────────────────────────────────────────

interface NavItem {
    labelKey: MessageKey
    href: string
    icon: LucideIcon
    requiredPlan?: 'PLUS' | 'PREMIUM'
}

const NAV_ITEMS: NavItem[] = [
    { labelKey: 'nav.dashboard', href: '/', icon: LayoutDashboard },
    { labelKey: 'nav.transactions', href: '/expenses', icon: ArrowLeftRight },
    { labelKey: 'nav.categories', href: '/categories', icon: Tag, requiredPlan: 'PLUS' },
    { labelKey: 'nav.analytics', href: '/analytics', icon: BarChart2, requiredPlan: 'PLUS' },
    { labelKey: 'nav.wallets', href: '/wallets', icon: Wallet },
    { labelKey: 'nav.goals', href: '/goals', icon: Target, requiredPlan: 'PLUS' },
    { labelKey: 'nav.ai', href: '/ai', icon: Bot, requiredPlan: 'PLUS' },
    { labelKey: 'nav2.reminders', href: '/reminders', icon: BellRing },
    { labelKey: 'nav.household', href: '/household', icon: ShoppingBag, requiredPlan: 'PREMIUM' },
    { labelKey: 'nav2.priceTracker', href: '/price-tracker', icon: ScanLine, requiredPlan: 'PREMIUM' },
    { labelKey: 'nav2.family', href: '/family', icon: Users },
    { labelKey: 'nav.settings', href: '/settings', icon: Settings },

]

// ─── Component ────────────────────────────────────────────────────────────────

export const Sidebar = () => {
    const { hasLevel } = usePlan()
    const t = useT()

    return (
        <aside className="w-16 lg:w-56 bg-surface border-r border-surface-border flex flex-col py-4 shrink-0">
            <nav aria-label={t('nav.main')} className="flex flex-col gap-1 px-2">
                {NAV_ITEMS.map(item => {
                    const Icon = item.icon
                    const label = t(item.labelKey)
                    const isLocked = item.requiredPlan
                        ? !hasLevel(item.requiredPlan)
                        : false

                    return (
                        <NavLink
                            key={item.href}
                            to={item.href}
                            end={item.href === '/'}
                            aria-label={label}
                            title={label}
                            className={({ isActive }) => `
                flex items-center justify-center lg:justify-between px-3 py-2.5 rounded-full
                text-sm font-medium transition-colors
                ${isActive
                                    ? 'bg-primary-50 text-primary-600'
                                    : 'text-text-secondary hover:bg-surface-muted hover:text-text-primary'
                                }
              `}
                        >
                            <div className="flex items-center gap-3">
                                <Icon size={18} />
                                <span className="hidden lg:inline">{label}</span>
                            </div>

                            {/* Badge khóa nếu chưa đủ plan */}
                            {item.requiredPlan && isLocked && (
                                <span className="hidden lg:inline-flex">
                                    <LockedBadge requiredPlan={item.requiredPlan} />
                                </span>
                            )}
                        </NavLink>
                    )
                })}
            </nav>
        </aside>
    )
}