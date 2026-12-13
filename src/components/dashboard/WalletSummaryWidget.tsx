import { useNavigate } from 'react-router-dom'
import { Wallet, ChevronRight, Plus } from 'lucide-react'
import * as Icons from 'lucide-react'
import { DS } from '@/lib/design-system'
import { usePlan } from '@/hooks/usePlan'
import { formatVND } from '@/utils/format'
import { Skeleton } from '@/components/shared/Skeleton'
import { useActiveWallets } from '@/hooks/useWallets'
import { WALLET_TYPE_CONFIG } from '@/types/wallet'
import { useT } from '@/i18n'

const toPascalCase = (s: string) =>
    s.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('')

export const WalletSummaryWidget = () => {
    const navigate = useNavigate()
    const { isPlus } = usePlan()
    const t = useT()
    const { data: wallets, isLoading } = useActiveWallets(isPlus)

    if (!isPlus) return null  // Free user không fetch

    if (isLoading) {
        return (
            <div className={DS.card}>
                <Skeleton className="h-5 w-32 mb-3" />
                <div className="flex gap-2 overflow-x-auto">
                    {[1, 2, 3].map(i => <Skeleton key={i} className="h-20 w-28 flex-shrink-0 rounded-xl" />)}
                </div>
            </div>
        )
    }

    if (!wallets || wallets.length === 0) {
        return (
            <div className={`${DS.card} flex items-center justify-between`}>
                <div className="flex items-center gap-2">
                    <Wallet size={18} className="text-text-muted" />
                    <span className="text-sm text-text-muted">{t('walletWidget.empty')}</span>
                </div>
                <button
                    onClick={() => navigate('/wallets')}
                    className="text-sm text-primary-600 flex items-center gap-1"
                >
                    <Plus size={14} /> {t('common.add')}
                </button>
            </div>
        )
    }

    // Tổng tài sản = NORMAL balance + SAVINGS current + INVESTMENT current - DEBT current
    const totalAssets = wallets.reduce((sum, w) => {
        if (w.type === 'DEBT') return sum - w.currentAmount
        return sum + w.balance
    }, 0)

    return (
        <div className={DS.card}>
            {/* Header */}
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                    <Wallet size={18} className="text-primary-600" />
                    <span className={DS.heading3}>{t('walletWidget.title')}</span>
                </div>
                <div className="flex items-center gap-3">
                    <div className="text-right">
                        <div className="text-xs text-text-muted">{t('walletWidget.netWorth')}</div>
                        <div className={`text-sm font-bold ${totalAssets >= 0 ? 'text-success-600' : 'text-danger-600'}`}>
                            {formatVND(Math.abs(totalAssets))}
                        </div>
                    </div>
                    <button
                        onClick={() => navigate('/wallets')}
                        className="text-primary-600 hover:text-primary-700"
                    >
                        <ChevronRight size={18} />
                    </button>
                </div>
            </div>

            {/* Wallet cards — lưới tự xuống dòng (không cuộn ngang, không bị cắt mép) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {wallets.map(wallet => {
                    const config = WALLET_TYPE_CONFIG[wallet.type]
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    const IconComp = (Icons as any)[toPascalCase(wallet.icon)] || Wallet

                    return (
                        <div
                            key={wallet.id}
                            onClick={() => navigate('/wallets')}
                            className="
                                min-w-0 rounded-2xl p-3
                                border border-surface-border cursor-pointer
                                hover:bg-surface-muted transition-colors
                            "
                            style={{ borderLeftColor: wallet.color, borderLeftWidth: 3 }}
                        >
                            {/* Icon + type badge */}
                            <div className="flex items-center gap-1.5 mb-2">
                                <div
                                    className="w-7 h-7 rounded-lg flex items-center justify-center"
                                    style={{ backgroundColor: wallet.color + '20', color: wallet.color }}
                                >
                                    <IconComp size={14} />
                                </div>
                                {wallet.overLimit && (
                                    <span className="text-xs text-danger-600">⚠</span>
                                )}
                            </div>

                            {/* Name */}
                            <div className="text-xs font-semibold text-text-primary truncate mb-1">
                                {wallet.name}
                            </div>

                            {/* Balance */}
                            {wallet.type === 'NORMAL' && (
                                <div className={`text-xs font-bold ${wallet.balance >= 0 ? 'text-success-600' : 'text-danger-600'
                                    }`}>
                                    {formatVND(wallet.balance)}
                                </div>
                            )}
                            {wallet.type === 'DEBT' && (
                                <div className="text-xs font-bold text-danger-600">
                                    {t('walletWidget.debt', { amount: formatVND(wallet.currentAmount) })}
                                </div>
                            )}
                        </div>
                    )
                })}

                {/* Nút thêm ví */}
                <button
                    onClick={() => navigate('/wallets')}
                    className="
                        min-h-20 rounded-2xl border border-dashed border-surface-border
                        flex flex-col items-center justify-center gap-1
                        text-text-muted hover:text-primary-600 hover:border-primary-500
                        transition-all
                    "
                >
                    <Plus size={18} />
                    <span className="text-xs">{t('walletWidget.addWallet')}</span>
                </button>
            </div>
        </div>
    )
}