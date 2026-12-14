import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { useT } from '@/i18n'
import { authService, type OAuthProvider } from '@/services/authService'
import { OAUTH_PROVIDERS } from '@/components/auth/oauthProviders'

// Đăng nhập bằng Google / Apple / Facebook. Chỉ hiện nút của nhà cung cấp mà backend đã cấu hình.
// Bấm nút → chuyển cả trang tới backend → trang của nhà cung cấp → backend → /auth/callback.

const OAUTH_PROVIDERS_KEY = ['auth', 'oauth-providers'] as const

interface SocialLoginButtonsProps {
    /** Chữ trên dải phân cách, ví dụ "hoặc đăng nhập với" */
    label: string
}

export const SocialLoginButtons = ({ label }: SocialLoginButtonsProps) => {
    const t = useT()
    const [pending, setPending] = useState<OAuthProvider | null>(null)
    const { data: enabled } = useQuery({
        queryKey: OAUTH_PROVIDERS_KEY,
        queryFn: authService.getOAuthProviders,
        staleTime: 5 * 60 * 1000,
        retry: false,
    })

    const providers = OAUTH_PROVIDERS.filter(p => enabled?.includes(p.id))
    if (providers.length === 0) return null

    const go = (id: OAuthProvider) => {
        setPending(id)
        window.location.assign(authService.oauthStartUrl(id))
    }

    return (
    <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3 text-xs text-text-muted">
            <span className="h-px flex-1 bg-surface-border" />
            {label}
            <span className="h-px flex-1 bg-surface-border" />
        </div>
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${providers.length}, minmax(0, 1fr))` }}>
            {providers.map(p => (
                <button
                    key={p.id}
                    type="button"
                    onClick={() => go(p.id)}
                    disabled={pending !== null}
                    aria-busy={pending === p.id}
                    aria-label={pending === p.id ? t('oauth.redirecting', { name: p.name }) : t('oauth.continueWith', { name: p.name })}
                    title={t('oauth.continueWith', { name: p.name })}
                    className="min-h-11 inline-flex items-center justify-center gap-2 rounded-full
                        border border-surface-border bg-surface text-sm font-medium text-text-primary
                        transition hover:bg-surface-muted hover:-translate-y-0.5 active:scale-95
                        disabled:opacity-60 disabled:hover:translate-y-0
                        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                >
                    {pending === p.id ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : p.logo}
                    <span className={providers.length > 2 ? 'hidden sm:inline' : ''}>{p.name}</span>
                </button>
            ))}
        </div>
    </div>
    )
}
