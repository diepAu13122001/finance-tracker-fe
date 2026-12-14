import { useState } from 'react'
import { useNotificationPrefs } from '@/stores/notificationPrefsStore'
import { browserNotificationSupported } from '@/hooks/useNotifications'
import { DS } from '@/lib/design-system'
import { useT } from '@/i18n'

/** Bật/tắt thông báo của trình duyệt trên thiết bị này (xin quyền khi bật lần đầu) */
export const BrowserNotificationToggle = () => {
    const t = useT()
    const { browserEnabled, setBrowserEnabled } = useNotificationPrefs()
    const supported = browserNotificationSupported()
    const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(
        supported ? Notification.permission : 'unsupported')

    const toggle = async () => {
        if (!supported) return
        if (browserEnabled) { setBrowserEnabled(false); return }
        const p = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission
        setPermission(p)
        setBrowserEnabled(p === 'granted')
    }

    const on = browserEnabled && permission === 'granted'
    return (
        <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
                <p className={DS.heading3}>{t('notif.browser')}</p>
                <p className={`${DS.muted} mt-0.5`}>
                    {!supported ? t('notif.browserUnsupported') : permission === 'denied' ? t('notif.browserDenied') : t('notif.browserDesc')}
                </p>
            </div>
            <button type="button" role="switch" aria-checked={on} aria-label={t('notif.browser')} onClick={toggle}
                disabled={!supported || permission === 'denied'}
                className={`relative w-11 h-6 rounded-full transition-colors shrink-0 disabled:opacity-40 ${on ? 'bg-primary-500' : 'bg-surface-border'}`}>
                <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-surface transition-transform ${on ? 'translate-x-5' : ''}`} />
            </button>
        </div>
    )
}
