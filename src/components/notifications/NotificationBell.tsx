import { useEffect, useRef, useState } from 'react'
import { Bell } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useNotifications } from '@/hooks/useNotifications'
import { NotificationList } from './NotificationList'
import { useT } from '@/i18n'

/** Chuông trên thanh trên cùng: mở popover 8 tin gần nhất thay vì chỉ "đánh dấu đã đọc" như trước */
export const NotificationBell = () => {
    const t = useT()
    const { notifications, unreadCount, markAllRead, markRead, remove } = useNotifications(8)
    const [open, setOpen] = useState(false)
    const ref = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (!open) return
        const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false) }
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
        document.addEventListener('mousedown', onDown)
        document.addEventListener('keydown', onKey)
        return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
    }, [open])

    return (
        <div className="relative" ref={ref}>
            <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} aria-haspopup="dialog"
                aria-label={unreadCount > 0 ? t('notif.bell', { n: unreadCount }) : t('notif.bellNone')}
                className="relative grid h-10 w-10 place-items-center rounded-full hover:bg-surface-muted text-text-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
                <Bell size={18} />
                {unreadCount > 0 && (
                    <span className="absolute top-0.5 right-0.5 min-w-4 h-4 px-1 bg-danger-500 text-white text-xs rounded-full flex items-center justify-center font-bold leading-none">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </button>
            {open && (
                <div role="dialog" aria-label={t('notif.title')}
                    className="fixed left-2 right-2 top-14 sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[380px] bg-surface border border-surface-border rounded-3xl overflow-hidden z-50 shadow-lg">
                    <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-surface-border">
                        <span className="font-semibold text-text-primary">{t('notif.title')}</span>
                        {unreadCount > 0 && (
                            <button type="button" onClick={markAllRead} className="text-xs font-medium text-primary-600 hover:underline">{t('notif.markAll')}</button>
                        )}
                    </div>
                    <div className="max-h-[60vh] overflow-y-auto">
                        {notifications.length === 0 ? (
                            <p className="px-4 py-8 text-center text-sm text-text-muted">{t('notif.empty')}</p>
                        ) : (
                            <NotificationList items={notifications} onRead={markRead} onDelete={remove} onNavigate={() => setOpen(false)} />
                        )}
                    </div>
                    <Link to="/notifications" onClick={() => setOpen(false)}
                        className="block text-center text-sm font-medium text-primary-600 py-3 border-t border-surface-border hover:bg-surface-muted">
                        {t('notif.viewAll')}
                    </Link>
                </div>
            )}
        </div>
    )
}
