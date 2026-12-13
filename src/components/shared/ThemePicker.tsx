import { Check } from 'lucide-react'
import { THEMES, useAppearance } from '@/stores/appearanceStore'
import { useT } from '@/i18n'

/**
 * Chọn 1 trong 5 bảng màu. Mỗi ô mẫu tự đặt data-theme của nó,
 * nên màu xem trước lấy thẳng từ themes.css — không lặp mã màu ở đây.
 */
export const ThemePicker = () => {
    const theme = useAppearance(s => s.theme)
    const setTheme = useAppearance(s => s.setTheme)
    const tr = useT()

    return (
        <div role="radiogroup" aria-label={tr('themes.palette')} className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {THEMES.map(t => {
                const active = theme === t.id
                return (
                    <button
                        key={t.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setTheme(t.id)}
                        data-theme={t.id}
                        className={`flex flex-col gap-2 rounded-2xl border bg-surface p-2 text-left transition-colors
                            focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500
                            ${active ? 'border-primary-500' : 'border-surface-border hover:border-text-muted'}`}
                    >
                        <span className="relative flex h-14 overflow-hidden rounded-xl">
                            <span className="flex-[2] bg-accent" />
                            <span className="flex-1 bg-primary-500" />
                            {active && (
                                <span className="absolute left-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-surface text-primary-600">
                                    <Check size={14} aria-hidden="true" />
                                </span>
                            )}
                        </span>
                        <span className="px-1 text-sm font-medium text-text-primary">{tr(`themes.${t.id}`)}</span>
                    </button>
                )
            })}
        </div>
    )
}
