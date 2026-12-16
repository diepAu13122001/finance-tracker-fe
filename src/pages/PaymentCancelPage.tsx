import { useNavigate, useSearchParams } from 'react-router-dom'
import { XCircle } from 'lucide-react'
import { Button } from '@/components/shared/Button'
import { DS } from '@/lib/design-system'
import { useT } from '@/i18n'

const PaymentCancelPage = () => {
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const t = useT()

    return (
        <div className="min-h-screen bg-surface-muted flex items-center justify-center p-4">
            <div className={`${DS.card} max-w-md w-full text-center flex flex-col gap-4 items-center`}>
                <XCircle size={64} className="text-danger-500" />
                <h1 className={DS.heading1}>{t('payment.cancelTitle')}</h1>
                <p className={DS.muted}>
                    {t('payment.orderCode')} <strong className="select-all">{searchParams.get('orderCode')}</strong>
                </p>
                <p className={DS.body}>
                    {t('payment.cancelBody')}
                </p>
                <div className="flex gap-3 w-full">
                    <Button variant="ghost" onClick={() => navigate('/')} className="flex-1">
                        {t('payment.home')}
                    </Button>
                    <Button onClick={() => navigate('/pricing')} className="flex-1">
                        {t('payment.retry')}
                    </Button>
                </div>
            </div>
        </div>
    )
}

export default PaymentCancelPage