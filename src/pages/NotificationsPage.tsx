import { useState } from 'react'
import { DS } from '@/lib/design-system'
import { animations } from '@/lib/animations'
import { Sticker } from '@/components/shared/Sticker'
import { Button } from '@/components/shared/Button'
import { NotificationList } from '@/components/notifications/NotificationList'
import { BrowserNotificationToggle } from '@/components/notifications/BrowserNotificationToggle'
import { useNotifications } from '@/hooks/useNotifications'
import { useT } from '@/i18n'

const NotificationsPage = () => {
    const t = useT()
    const [unreadOnly, setUnreadOnly] = useState(false)
    const [size, setSize] = useState(30)
    const { notifications, unreadCount, isLoading, hasMore, markAllRead, markRead, remove, removeRead } = useNotifications(size, unreadOnly)

    return (
        <div className="max-w-3xl mx-auto p-4 sm:p-6 flex flex-col gap-5">
            <div className={`flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${animations.fadeInUp}`}>
                <div>
                    <h1 className={DS.heading1}>{t('notif.title')}</h1>
                </div>
                <div className="flex gap-2 flex-wrap">
                    <Button variant="ghost" className="border border-surface-border" onClick={markAllRead} disabled={unreadCount === 0}>{t('notif.markAll')}</Button>
                    <Button variant="ghost" className="border border-surface-border" onClick={removeRead}>{t('notif.deleteRead')}</Button>
                </div>
            </div>

            <div className={DS.card}><BrowserNotificationToggle /></div>

            <label className="flex items-center gap-2 text-sm text-text-secondary w-fit cursor-pointer">
                <input type="checkbox" checked={unreadOnly} onChange={e => setUnreadOnly(e.target.checked)} className="w-4 h-4 accent-primary-500" />
                {t('notif.unreadOnly')}
            </label>

            {!isLoading && notifications.length === 0 ? (
                <div className={`${DS.card} text-center py-12`}>
                    <Sticker name="empty" size="lg" className="mx-auto mb-3" />
                    <p className={DS.heading3}>{t('notif.empty')}</p>
                    <p className={`${DS.muted} mt-2`}>{t('notif.emptyDesc')}</p>
                </div>
            ) : (
                <div className="bg-surface rounded-3xl border border-surface-border overflow-hidden">
                    <NotificationList items={notifications} onRead={markRead} onDelete={remove} />
                </div>
            )}
            {hasMore && (
                <Button variant="ghost" className="border border-surface-border self-center" onClick={() => setSize(s => s + 30)}>{t('notif.loadMore')}</Button>
            )}
        </div>
    )
}

export default NotificationsPage
