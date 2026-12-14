import { useNavigate } from 'react-router-dom'
import { AlertTriangle, BellRing, CalendarClock, Package, Tag, Users, X } from 'lucide-react'
import type { AppNotification } from '@/types/notification'
import { relativeTime } from '@/utils/relativeTime'
import { useT } from '@/i18n'

const ICONS: Record<string, typeof BellRing> = {
    ITEM_EXPIRING: Package,
    ITEM_RESTOCK: Package,
    SUBSCRIPTION_EXPIRING: AlertTriangle,
    REMINDER_DUE: CalendarClock,
    REMINDER_OVERDUE: CalendarClock,
    FAMILY: Users,
    PRICE: Tag,
}

interface Props {
    items: AppNotification[]
    onRead: (id: string) => void
    onDelete: (id: string) => void
    /** gọi sau khi bấm mở một thông báo (ví dụ đóng popover) */
    onNavigate?: () => void
}

/** Danh sách thông báo: bấm để mở trang liên quan + đánh dấu đã đọc */
export const NotificationList = ({ items, onRead, onDelete, onNavigate }: Props) => {
    const t = useT()
    const navigate = useNavigate()

    return (
        <ul className="divide-y divide-surface-border">
            {items.map(n => {
                const Icon = ICONS[n.type] ?? BellRing
                const urgent = n.type === 'REMINDER_OVERDUE' || n.type === 'SUBSCRIPTION_EXPIRING'
                return (
                    <li key={n.id} className={`flex items-start gap-3 px-4 py-3 ${n.isRead ? '' : 'bg-primary-50/60'}`}>
                        <span className={`grid place-items-center w-8 h-8 rounded-full shrink-0 ${urgent ? 'bg-danger-50 text-danger-600' : 'bg-surface-muted text-text-secondary'}`} aria-hidden>
                            <Icon size={15} />
                        </span>
                        <button type="button" className="flex-1 min-w-0 text-left rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                            onClick={() => {
                                if (!n.isRead) onRead(n.id)
                                // Chỉ điều hướng nội bộ (link do backend tạo, luôn bắt đầu bằng "/")
                                if (n.link && n.link.startsWith('/') && !n.link.startsWith('//')) navigate(n.link)
                                onNavigate?.()
                            }}>
                            <p className={`text-sm ${n.isRead ? 'text-text-secondary' : 'font-semibold text-text-primary'}`}>{n.title}</p>
                            <p className="text-xs text-text-muted mt-0.5 line-clamp-2">{n.message}</p>
                            <p className="text-xs text-text-muted mt-1">{relativeTime(n.createdAt, t)}</p>
                        </button>
                        {!n.isRead && <span className="mt-2 w-2 h-2 rounded-full bg-primary-500 shrink-0" aria-label={t('notif.markRead')} />}
                        <button type="button" onClick={() => onDelete(n.id)} aria-label={t('notif.delete')} title={t('notif.delete')}
                            className="p-1 rounded-lg text-text-muted hover:bg-surface-muted shrink-0">
                            <X size={14} />
                        </button>
                    </li>
                )
            })}
        </ul>
    )
}
