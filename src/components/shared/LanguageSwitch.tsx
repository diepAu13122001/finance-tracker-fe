import { LOCALES, useLocale, useT } from '@/i18n'

/** Nút đổi ngôn ngữ VI/EN (radiogroup hai lựa chọn). */
export const LanguageSwitch = ({ className = '' }: { className?: string }) => {
    const locale = useLocale(s => s.locale)
    const setLocale = useLocale(s => s.setLocale)
    const t = useT()

    return (
        <div
            role="radiogroup"
            aria-label={t('language.label')}
            className={`inline-flex shrink-0 rounded-full bg-text-primary/10 p-1 ${className}`}
        >
            {LOCALES.map(l => {
                const active = l.id === locale
                return (
                    <button
                        key={l.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        aria-label={l.label}
                        title={active ? l.label : t('language.switchTo', { name: l.label })}
                        onClick={() => setLocale(l.id)}
                        className={`min-h-6 rounded-full px-2 text-xs font-bold transition-colors duration-200
                            focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500
                            ${active ? 'bg-surface text-text-primary shadow' : 'text-text-muted hover:text-text-primary'}`}
                    >
                        {l.short}
                    </button>
                )
            })}
        </div>
    )
}
