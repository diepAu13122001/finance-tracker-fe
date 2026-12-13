import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { FlaskConical } from 'lucide-react'
import { Button } from '@/components/shared/Button'
import { Sticker } from '@/components/shared/Sticker'
import { DS } from '@/lib/design-system'
import { simulatedPaymentService } from '@/services/paymentService'
import { notify } from '@/lib/toast'
import { formatVND } from '@/utils/format'
import { useT } from '@/i18n'

/**
 * Trang thanh toán giả lập — backend chỉ trả link tới đây khi chạy local với
 * PAYMENT_SIMULATE=true (server thật luôn dùng payOS). Gói chỉ được kích hoạt
 * sau khi backend xác nhận giao dịch thuộc về người dùng này.
 */
const PaymentSimulatePage = () => {
    const t = useT()
    const navigate = useNavigate()
    const [params] = useSearchParams()
    const orderCode = params.get('orderCode') ?? ''
    const plan = params.get('plan') ?? ''
    const amount = Number(params.get('amount') ?? 0)
    const [busy, setBusy] = useState<'pay' | 'cancel' | null>(null)

    const act = async (kind: 'pay' | 'cancel') => {
        setBusy(kind)
        try {
            if (kind === 'pay') {
                await simulatedPaymentService.confirm(orderCode)
                navigate(`/payment/success?orderCode=${encodeURIComponent(orderCode)}`, { replace: true })
            } else {
                await simulatedPaymentService.cancel(orderCode)
                navigate(`/payment/cancel?orderCode=${encodeURIComponent(orderCode)}`, { replace: true })
            }
        } catch {
            notify.error(t('payment.simFailed'))
            setBusy(null)
        }
    }

    return (
        <div className="flex min-h-[70vh] items-center justify-center p-4">
            <div className={`${DS.card} flex w-full max-w-md flex-col items-center gap-4 text-center`}>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-on">
                    <FlaskConical size={14} aria-hidden="true" /> {t('payment.simBadge')}
                </span>
                <Sticker name="rich" size="md" />
                <h1 className={DS.heading1}>{t('payment.simTitle')}</h1>

                {orderCode ? (
                    <>
                        <dl className="grid w-full grid-cols-2 gap-y-2 rounded-2xl bg-surface-muted p-4 text-left text-sm">
                            <dt className="text-text-muted">{t('payment.simPlan')}</dt>
                            <dd className="text-right font-semibold text-text-primary">{plan}</dd>
                            <dt className="text-text-muted">{t('payment.simAmount')}</dt>
                            <dd className="text-right font-semibold tabular-nums text-text-primary">{formatVND(amount)}</dd>
                            <dt className="text-text-muted">{t('payment.orderCode')}</dt>
                            <dd className="truncate text-right font-mono text-text-primary">{orderCode}</dd>
                        </dl>
                        <p className="text-xs text-text-muted">{t('payment.simNote')}</p>
                        <div className="flex w-full flex-col gap-2">
                            <Button className="w-full" loading={busy === 'pay'} disabled={busy !== null} onClick={() => act('pay')}>
                                {t('payment.simPay')}
                            </Button>
                            <Button variant="ghost" className="w-full" loading={busy === 'cancel'} disabled={busy !== null} onClick={() => act('cancel')}>
                                {t('payment.simCancel')}
                            </Button>
                        </div>
                    </>
                ) : (
                    <p className={DS.muted}>{t('payment.simMissing')}</p>
                )}
            </div>
        </div>
    )
}

export default PaymentSimulatePage
