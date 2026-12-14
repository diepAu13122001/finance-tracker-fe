import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { DS } from '@/lib/design-system'
import { notify } from '@/lib/toast'
import { OAUTH_PROVIDERS } from '@/components/auth/oauthProviders'
import { userService } from '@/services/userService'
import type { OAuthProvider } from '@/services/authService'
import { formatDateVI } from '@/utils/format'
import { getErrorMessage } from '@/utils/errorUtils'
import { useT } from '@/i18n'

const LINKED_ACCOUNTS_KEY = ['user', 'identities'] as const

/** Tài khoản Google / Apple / Facebook đã gắn với tài khoản này; gỡ cần bấm 2 lần. */
export const LinkedAccountsCard = () => {
    const t = useT()
    const queryClient = useQueryClient()
    const [armed, setArmed] = useState<OAuthProvider | null>(null)
    const { data } = useQuery({ queryKey: LINKED_ACCOUNTS_KEY, queryFn: userService.getLinkedAccounts })

    const unlink = useMutation({
        mutationFn: userService.unlinkAccount,
        onSuccess: (res, provider) => {
            queryClient.setQueryData(LINKED_ACCOUNTS_KEY, res)
            setArmed(null)
            notify.success(t('oauth.linked.unlinked', { name: OAUTH_PROVIDERS.find(p => p.id === provider)?.name ?? provider }))
        },
        onError: (err) => { setArmed(null); notify.error(getErrorMessage(err, t('oauth.errors.unknown'))) },
    })

    if (!data) return null
    const linked = new Map(data.identities.map(i => [i.provider, i]))
    // Hiện nhà cung cấp đang bật + nhà cung cấp đã liên kết (kể cả khi sau này bị tắt)
    const shown = OAUTH_PROVIDERS.filter(p => data.availableProviders.includes(p.id) || linked.has(p.id))
    const isLastMethod = !data.hasPassword && data.identities.length <= 1

    return (
        <div className={DS.card}>
            <h2 className={`${DS.heading2} mb-1`}>{t('oauth.linked.title')}</h2>
            <p className={`${DS.muted} mb-4`}>{t('oauth.linked.desc')}</p>
            {shown.length === 0 ? (
                <p className="text-sm text-text-muted">{t('oauth.linked.none')}</p>
            ) : (
                <ul className="flex flex-col divide-y divide-surface-border">
                    {shown.map(p => {
                        const item = linked.get(p.id)
                        const blocked = item !== undefined && isLastMethod
                        return (
                            <li key={p.id} className="flex items-center gap-3 py-3">
                                <span className="h-9 w-9 rounded-full border border-surface-border flex items-center justify-center shrink-0">{p.logo}</span>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-semibold text-text-primary">{p.name}</p>
                                    <p className="text-xs text-text-muted truncate">
                                        {item
                                            ? `${item.email ?? ''}${item.email ? ' · ' : ''}${t('oauth.linked.linkedAt', { date: formatDateVI(item.linkedAt) })}`
                                            : t('oauth.linked.notLinked')}
                                    </p>
                                </div>
                                {item && (
                                    <button
                                        type="button"
                                        disabled={blocked || unlink.isPending}
                                        title={blocked ? t('oauth.linked.lastMethod') : undefined}
                                        onClick={() => (armed === p.id ? unlink.mutate(p.id) : setArmed(p.id))}
                                        onBlur={() => setArmed(a => (a === p.id ? null : a))}
                                        className={`min-h-9 rounded-full border px-3 text-xs font-medium transition disabled:opacity-50
                                            focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500
                                            ${armed === p.id
                                                ? 'border-danger-500 bg-danger-50 text-danger-700'
                                                : 'border-surface-border text-text-secondary hover:bg-surface-muted'}`}
                                    >
                                        {armed === p.id ? t('oauth.linked.unlinkConfirm') : t('oauth.linked.unlink')}
                                    </button>
                                )}
                            </li>
                        )
                    })}
                </ul>
            )}
            {isLastMethod && data.identities.length === 1 && (
                <p className="mt-3 text-xs text-text-muted">{t('oauth.linked.lastMethod')}</p>
            )}
        </div>
    )
}
