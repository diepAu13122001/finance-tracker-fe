import { useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/shared/Button'
import { DS } from '@/lib/design-system'
import { useQueryClient } from '@tanstack/react-query'
import { refreshSession } from '@/lib/api'
import { useT } from '@/i18n'

const PaymentSuccessPage = () => {
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const t = useT()
    const queryClient = useQueryClient()
    // Gói mới đã kích hoạt ở backend → xin token mới (mang gói mới) để các API Plus/Premium
    // chạy ngay, không cần đăng nhập lại; rồi tải lại toàn bộ dữ liệu.
    useEffect(() => {
        refreshSession().finally(() => queryClient.invalidateQueries())
    }, [queryClient])

    return (
        <div className="min-h-screen bg-surface-muted flex items-center justify-center p-4">
            <div className={`${DS.card} max-w-md w-full text-center flex flex-col gap-4 items-center`}>
                <CheckCircle2 size={64} className="text-success-500" />
                <h1 className={DS.heading1}>{t('payment.successTitle')}</h1>
                <p className={DS.muted}>
                    {t('payment.orderCode')} <strong className="select-all">{searchParams.get('orderCode')}</strong>
                </p>
                <p className={DS.body}>
                    {t('payment.successBody')}
                </p>
                <Button onClick={() => navigate('/')} className="w-full">
                    {t('payment.home')}
                </Button>
            </div>
        </div>
    )
}

export default PaymentSuccessPage