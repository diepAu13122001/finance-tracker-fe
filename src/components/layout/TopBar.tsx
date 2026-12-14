import { useNavigate } from 'react-router-dom'
import { NotificationBell } from '@/components/notifications/NotificationBell'
import { BrandLogo } from '@/components/shared/BrandLogo'
import { AccountMenu } from './AccountMenu'
import { useT } from '@/i18n'

// Thanh trên cùng: logo · chuông · menu tài khoản (ngôn ngữ, chế độ tối, cài đặt, đăng xuất).
export const TopBar = () => {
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
                <NotificationBell />

                <AccountMenu />
            </div>

        </header>
    )
}
