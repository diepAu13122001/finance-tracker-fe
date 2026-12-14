import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, Loader2 } from 'lucide-react'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { authService } from '@/services/authService'
import { useAuthStore } from '@/stores/authStore'
import { parseOAuthHash } from '@/utils/oauth'
import { useT, type MessageKey } from '@/i18n'

/**
 * Backend chuyển về đây sau khi đăng nhập mạng xã hội:
 * #ticket=… → đổi vé lấy token rồi vào app; #error=… → báo lỗi.
 * Vé nằm trong fragment (#) nên không bị gửi lên server hay ghi vào log; xóa khỏi thanh địa chỉ ngay.
 */
const OAuthCallbackPage = () => {
    const t = useT()
    const navigate = useNavigate()
    const queryClient = useQueryClient()
    const setAuth = useAuthStore(s => s.setAuth)
    // Đọc một lần lúc mở trang
    const [result] = useState(() => parseOAuthHash(window.location.hash))

    useEffect(() => {
        if (window.location.hash) {
            window.history.replaceState(null, '', window.location.pathname + window.location.search)
        }
    }, [])

    const ticket = result.kind === 'ticket' ? result.ticket : null
    // Vé chỉ dùng được một lần: không thử lại, giữ kết quả trong cache (StrictMode gắn 2 lần vẫn chỉ gọi 1 lần)
    const exchange = useQuery({
        queryKey: ['oauth-exchange', ticket],
        queryFn: () => authService.exchangeOAuthTicket(ticket!),
        enabled: ticket !== null,
        retry: false,
        staleTime: Infinity,
        gcTime: Infinity,
        refetchOnWindowFocus: false,
    })

    useEffect(() => {
        const r = exchange.data
        if (!r) return
        queryClient.clear()
        setAuth({ email: r.email, firstName: r.firstName, planId: r.planId }, r.token, r.refreshToken ?? null)
        navigate('/', { replace: true })
    }, [exchange.data, navigate, queryClient, setAuth])

    const errorCode = result.kind === 'error' ? result.code
        : result.kind === 'none' || exchange.isError ? 'expired'
            : null

    return (
        <AuthLayout>
            {errorCode ? (
                <div className="flex flex-col gap-4" role="alert">
                    <div className="flex items-center gap-2 text-danger-600">
                        <AlertCircle size={22} aria-hidden="true" />
                        <h1 className="text-2xl font-bold tracking-tight text-text-primary">{t('oauth.failedTitle')}</h1>
                    </div>
                    <p className="text-sm text-text-muted">{t(`oauth.errors.${errorCode}` as MessageKey)}</p>
                    <Link
                        to="/login"
                        className="w-fit min-h-11 inline-flex items-center rounded-full bg-primary-600 px-5 text-sm font-semibold text-white hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                    >
                        {t('oauth.backToLogin')}
                    </Link>
                </div>
            ) : (
                <div className="flex items-center gap-3 text-text-muted" role="status" aria-live="polite">
                    <Loader2 size={22} className="animate-spin" aria-hidden="true" />
                    <span>{t('oauth.signingIn')}</span>
                </div>
            )}
        </AuthLayout>
    )
}

export default OAuthCallbackPage
