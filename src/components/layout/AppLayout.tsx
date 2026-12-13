import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { TopBar } from './TopBar'
import { Sidebar } from './Sidebar'
import { BottomNav } from './BottomNav'
import { animations } from '@/lib/animations'
import { useT, type MessageKey } from '@/i18n'

// Pages không có trong BottomNav → hiện back button trên mobile
const HIDDEN_PAGES: Record<string, MessageKey> = {
    '/categories': 'nav.categories',
    '/settings': 'nav.settings',
    '/expenses': 'nav.transactions',
    '/goals': 'nav.goals',
    '/pricing': 'page.pricing',
}

export const AppLayout = () => {
    const location = useLocation()
    const navigate = useNavigate()
    const t = useT()

    const titleKey = HIDDEN_PAGES[location.pathname]
    const hiddenPageTitle = titleKey ? t(titleKey) : ''
    const isHiddenPage = !!hiddenPageTitle

    return (
        <div className="h-screen flex flex-col overflow-hidden">

            {/* TopBar — desktop */}
            <div className="hidden md:block">
                <TopBar />
            </div>

            {/* Mobile header — back button cho hidden pages */}
            <div className="md:hidden">
                {isHiddenPage ? (
                    /* Hidden page: hiện back + title */
                    <div className="
                        h-14 bg-surface border-b border-surface-border
                        flex items-center px-4 gap-3
                        shrink-0
                    ">
                        <button
                            onClick={() => navigate('/')}
                            className="
                                flex items-center gap-1
                                text-primary-600 font-medium text-sm
                                hover:text-primary-700 transition-colors
                            "
                            aria-label={t('page.backHome')}
                        >
                            <ChevronLeft size={20} />
                            <span>{t('nav.home')}</span>
                        </button>
                        <span className="flex-1 text-center font-semibold text-text-primary pr-12">
                            {hiddenPageTitle}
                        </span>
                    </div>
                ) : (
                    /* Main nav pages: hiện TopBar bình thường */
                    <TopBar />
                )}
            </div>

            <div className="flex flex-1 overflow-hidden">

                {/* Sidebar — chỉ hiện trên md+ */}
                <div className="hidden md:flex">
                    <Sidebar />
                </div>

                {/* Page content */}
                <main className="flex-1 overflow-y-auto bg-surface-muted">
                    <div className={animations.fadeIn} key={location.pathname}>
                        <Outlet />
                    </div>
                </main>

            </div>

            {/* BottomNav — chỉ hiện trên mobile + ẩn khi ở hidden pages */}
            {!isHiddenPage && (
                <div className="md:hidden">
                    <BottomNav />
                </div>
            )}

        </div>
    )
}