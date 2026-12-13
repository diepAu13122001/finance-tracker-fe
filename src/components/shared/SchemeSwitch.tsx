import { Moon, Sun } from 'lucide-react'
import { useAppearance } from '@/stores/appearanceStore'
import { useT } from '@/i18n'

/** Công tắc sáng/tối (role="switch"): bật = tối. */
export const SchemeSwitch = ({ className = '' }: { className?: string }) => {
    const isDark = useAppearance(s => s.scheme === 'dark')
    const toggle = useAppearance(s => s.toggleScheme)
    const t = useT()

    return (
        <button
            type="button"
            role="switch"
            aria-checked={isDark}
            aria-label={t('scheme.dark')}
            title={isDark ? t('scheme.toLight') : t('scheme.toDark')}
            onClick={toggle}
            className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full
                bg-text-primary/10 transition-colors duration-300
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${className}`}
        >
            {/* Biểu tượng nền hai bên */}
            <Sun size={14} aria-hidden="true" className="absolute left-2 text-text-muted" />
            <Moon size={14} aria-hidden="true" className="absolute right-2 text-text-muted" />
            {/* Núm trượt */}
            <span
                aria-hidden="true"
                className={`relative z-10 grid h-6 w-6 place-items-center rounded-full bg-surface shadow
                    transition-transform duration-300 ease-out
                    ${isDark ? 'translate-x-7' : 'translate-x-1'}`}
            >
                {isDark
                    ? <Moon size={13} className="text-text-primary" />
                    : <Sun size={13} className="text-text-primary" />}
            </span>
        </button>
    )
}
