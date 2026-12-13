import { useNavigate } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { useNotifications } from '@/hooks/useNotifications'
import { BrandLogo } from '@/components/shared/BrandLogo'
import { AccountMenu } from './AccountMenu'
import { useT } from '@/i18n'

// Thanh trên cùng: logo · chuông · menu tài khoản (ngôn ngữ, chế độ tối, cài đặt, đăng xuất).
export const TopBar = () => {
    const { unreadCount, markAllRead } = useNotifications()
    const navigate = useNavigate()
    const t = useT()

    return (
        <header className="h-14 bg-surface border-b border-surface-border flex items-center justify-between px-4 shrink-0">

            {/* Logo */}
            <button
                type="button"
                onClick={() => navigate('/')}
                aria-label={t('topbar.home')}
                className="shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
                <BrandLogo wordmarkFromSm />
            </button>

            <div className="flex items-center gap-1 sm:gap-2">
                <button
                    type="button"
                    onClick={markAllRead}
                    aria-label={t('topbar.notifications')}
                    className="relative grid h-10 w-10 place-items-center rounded-full hover:bg-surface-muted text-text-muted transition-colors
                        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                >
                    <Bell size={18} />
                    {unreadCount > 0 && (
                        <span className="absolute top-0.5 right-0.5 w-4 h-4 bg-danger-500 text-white
            text-xs rounded-full flex items-center justify-center font-bold leading-none">
                            {unreadCount > 9 ? '9+' : unreadCount}
                        </span>
                    )}
                </button>

                <AccountMenu />
            </div>

        </header>
    )
}
