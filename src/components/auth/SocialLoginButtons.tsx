import type { ReactNode } from 'react'
import toast from 'react-hot-toast'
import { translate, useT } from '@/i18n'
import { Sticker } from '@/components/shared/Sticker'

// Đăng nhập bằng mạng xã hội — backend chưa có, tạm báo "sắp ra mắt".
// Khi làm OAuth: thay onClick bằng chuyển hướng tới endpoint của backend.

export type SocialProvider = 'google' | 'apple' | 'facebook'

const GoogleLogo = () => (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
)

const AppleLogo = () => (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor">
        <path d="M16.37 12.73c-.02-2.3 1.88-3.4 1.96-3.46-1.07-1.56-2.73-1.77-3.32-1.8-1.41-.14-2.76.83-3.47.83-.72 0-1.82-.81-2.99-.79-1.54.02-2.96.9-3.75 2.27-1.6 2.78-.41 6.89 1.15 9.14.76 1.1 1.67 2.34 2.86 2.3 1.15-.05 1.58-.74 2.97-.74 1.38 0 1.77.74 2.98.72 1.23-.02 2.01-1.12 2.76-2.23.87-1.28 1.23-2.52 1.25-2.58-.03-.01-2.39-.92-2.4-3.66zM14.1 5.98c.63-.77 1.06-1.83.94-2.89-.91.04-2.01.61-2.67 1.37-.58.67-1.1 1.76-.96 2.8 1.02.08 2.06-.52 2.69-1.28z" />
    </svg>
)

const FacebookLogo = () => (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path fill="#1877F2" d="M24 12.07C24 5.41 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.8-4.7 4.54-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.5c-1.5 0-1.96.93-1.96 1.89v2.26h3.32l-.53 3.5h-2.8V24C19.62 23.1 24 18.1 24 12.07" />
    </svg>
)

const PROVIDERS: { id: SocialProvider; name: string; logo: ReactNode }[] = [
    { id: 'google', name: 'Google', logo: <GoogleLogo /> },
    { id: 'apple', name: 'Apple', logo: <AppleLogo /> },
    { id: 'facebook', name: 'Facebook', logo: <FacebookLogo /> },
]

const showSocialComingSoon = (name: string) =>
    toast(translate('auth.socialComingSoon', { name }), { icon: <Sticker name="building" size="xs" />, id: 'social-coming-soon' })

interface SocialLoginButtonsProps {
    /** Chữ trên dải phân cách, ví dụ "hoặc đăng nhập với" */
    label: string
}

export const SocialLoginButtons = ({ label }: SocialLoginButtonsProps) => {
    const t = useT()
    return (
    <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3 text-xs text-text-muted">
            <span className="h-px flex-1 bg-surface-border" />
            {label}
            <span className="h-px flex-1 bg-surface-border" />
        </div>
        <div className="grid grid-cols-3 gap-2">
            {PROVIDERS.map(p => (
                <button
                    key={p.id}
                    type="button"
                    onClick={() => showSocialComingSoon(p.name)}
                    aria-label={t('auth.socialContinue', { name: p.name })}
                    title={t('auth.socialContinue', { name: p.name })}
                    className="min-h-11 inline-flex items-center justify-center gap-2 rounded-full
                        border border-surface-border bg-surface text-sm font-medium text-text-primary
                        transition hover:bg-surface-muted hover:-translate-y-0.5 active:scale-95
                        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                >
                    {p.logo}
                    <span className="hidden sm:inline">{p.name}</span>
                </button>
            ))}
        </div>
    </div>
    )
}
