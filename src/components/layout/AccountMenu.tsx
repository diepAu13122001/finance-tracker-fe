import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { BellRing, ChevronDown, Languages, LogOut, Moon, Settings, Tag, Users } from 'lucide-react'
import { DS } from '@/lib/design-system'
import { usePlan } from '@/hooks/usePlan'
import { useAuthStore } from '@/stores/authStore'
import { notify, TOAST_MESSAGES } from '@/lib/toast'
import { LanguageSwitch } from '@/components/shared/LanguageSwitch'
import { SchemeSwitch } from '@/components/shared/SchemeSwitch'
import { useT } from '@/i18n'

const PlanBadge = () => {
    const { isFree, isPremium } = usePlan()
    const config = isFree
        ? { label: 'Free', className: `${DS.badge} bg-surface-border text-text-muted` }
        : isPremium
            ? { label: 'Premium', className: `${DS.badge} ${DS.badgePremium}` }
            : { label: 'Plus', className: `${DS.badge} ${DS.badgePrimary}` }
    return <span className={config.className}>{config.label}</span>
}

const row = 'flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm text-text-primary'
const rowButton = `${row} transition-colors hover:bg-surface-muted
    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500`

/**
 * Menu tài khoản trên thanh trên cùng (phương án A): ngôn ngữ, chế độ tối, cài đặt, đăng xuất.
 * Có công tắc và nhóm chọn bên trong nên dùng popover (disclosure), không dùng role="menu".
 * Esc / bấm ra ngoài để đóng; đóng bằng Esc thì trả focus về nút avatar.
 */
export const AccountMenu = () => {
    const [open, setOpen] = useState(false)
    const rootRef = useRef<HTMLDivElement>(null)
    const triggerRef = useRef<HTMLButtonElement>(null)
    const panelRef = useRef<HTMLDivElement>(null)
    const panelId = useId()
    const navigate = useNavigate()
    const queryClient = useQueryClient()
    const user = useAuthStore(s => s.user)
    const logout = useAuthStore(s => s.logout)
    const t = useT()

    const name = user?.firstName ?? ''
    const initial = (name.trim()[0] ?? user?.email?.[0] ?? '?').toUpperCase()

    useEffect(() => {
        if (!open) return
        // Đưa focus vào phần tử đầu tiên trong menu
        panelRef.current?.querySelector<HTMLElement>('button, a')?.focus()

        const onPointer = (e: PointerEvent) => {
            if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
        }
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setOpen(false)
                triggerRef.current?.focus()
            }
        }
        document.addEventListener('pointerdown', onPointer)
        document.addEventListener('keydown', onKey)
        return () => {
            document.removeEventListener('pointerdown', onPointer)
            document.removeEventListener('keydown', onKey)
        }
    }, [open])

    const go = (path: string) => {
        setOpen(false)
        navigate(path)
    }
    const goSettings = () => go('/settings')

    const handleLogout = () => {
        setOpen(false)
        logout(queryClient)
        notify.success(TOAST_MESSAGES.auth.loggedOut)
        navigate('/login')
    }

    return (
        <div ref={rootRef} className="relative">
            <button
                ref={triggerRef}
                type="button"
                onClick={() => setOpen(o => !o)}
                aria-expanded={open}
                aria-controls={panelId}
                aria-label={t('account.open', { name })}
                className="flex items-center gap-2 rounded-full p-1 pr-1.5 transition-colors hover:bg-surface-muted
                    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
                <span aria-hidden="true" className="grid h-8 w-8 place-items-center rounded-full bg-primary-100 text-sm font-bold text-primary-700">
                    {initial}
                </span>
                <span className="hidden max-w-32 truncate text-sm font-medium text-text-secondary sm:block">{name}</span>
                <ChevronDown size={14} aria-hidden="true"
                    className={`text-text-muted transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
            </button>

            {open && (
                <div
                    ref={panelRef}
                    id={panelId}
                    role="group"
                    aria-label={t('account.title')}
                    className="absolute right-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-surface-border
                        bg-surface p-2 shadow-xl animate-in fade-in slide-in-from-top-1 duration-150"
                >
                    {/* Ai đang đăng nhập + gói */}
                    <div className="flex items-center gap-3 px-3 py-2">
                        <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary-100 font-bold text-primary-700">
                            {initial}
                        </span>
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold text-text-primary">{name}</p>
                            <p className="truncate text-xs text-text-muted">{user?.email}</p>
                        </div>
                        <PlanBadge />
                    </div>

                    <div className="my-1 h-px bg-surface-border" />

                    <div className={row}>
                        <Languages size={18} aria-hidden="true" className="text-text-muted" />
                        <span className="flex-1">{t('language.label')}</span>
                        <LanguageSwitch />
                    </div>
                    <div className={row}>
                        <Moon size={18} aria-hidden="true" className="text-text-muted" />
                        <span className="flex-1">{t('scheme.dark')}</span>
                        <SchemeSwitch />
                    </div>

                    <div className="my-1 h-px bg-surface-border" />

                    {/* Trang mới — trên điện thoại không có trong thanh dưới nên đặt ở đây */}
                    <button type="button" onClick={() => go('/reminders')} className={rowButton}>
                        <BellRing size={18} aria-hidden="true" className="text-text-muted" />
                        {t('nav2.reminders')}
                    </button>
                    <button type="button" onClick={() => go('/price-tracker')} className={rowButton}>
                        <Tag size={18} aria-hidden="true" className="text-text-muted" />
                        {t('nav2.priceTracker')}
                    </button>
                    <button type="button" onClick={() => go('/family')} className={rowButton}>
                        <Users size={18} aria-hidden="true" className="text-text-muted" />
                        {t('nav2.family')}
                    </button>

                    <div className="my-1 h-px bg-surface-border" />

                    <button type="button" onClick={goSettings} className={rowButton}>
                        <Settings size={18} aria-hidden="true" className="text-text-muted" />
                        {t('topbar.settings')}
                    </button>
                    <button type="button" onClick={handleLogout} className={`${rowButton} hover:text-danger-600`}>
                        <LogOut size={18} aria-hidden="true" className="text-text-muted" />
                        {t('topbar.logout')}
                    </button>
                </div>
            )}
        </div>
    )
}
