import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { BrandLogo, BRAND_NAME } from '@/components/shared/BrandLogo'
import { LanguageSwitch } from '@/components/shared/LanguageSwitch'
import { useT, type MessageKey } from '@/i18n'

// Khung chung cho Đăng nhập / Đăng ký (xem DESIGN.md):
// trái là form trên nền trắng, phải là ô accent có minh họa Bento trôi nhẹ.
// Animation chỉ chạy khi người dùng không bật "giảm chuyển động" (motion-safe:).

const SLIDES: { title: MessageKey; text: MessageKey }[] = [
    { title: 'auth.slides.s1Title', text: 'auth.slides.s1Text' },
    { title: 'auth.slides.s2Title', text: 'auth.slides.s2Text' },
    { title: 'auth.slides.s3Title', text: 'auth.slides.s3Text' },
]
const SLIDE_MS = 5000

/** Hiện dần từ dưới lên; `delay` (ms) để các phần xuất hiện lần lượt. */
export const Reveal = ({ delay = 0, className = '', children }: {
    delay?: number
    className?: string
    children: ReactNode
}) => (
    <div
        className={`motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3 duration-500 fill-mode-both ${className}`}
        style={{ animationDelay: `${delay}ms` }}
    >
        {children}
    </div>
)

const floatStyle = (delayS: number): CSSProperties => ({ animationDelay: `${delayS}s` })

/** Minh họa trang trí, không mang thông tin (aria-hidden). */
const BentoIllustration = ({ compact = false }: { compact?: boolean }) => {
    const t = useT()
    return (
    <div aria-hidden="true" className={`relative mx-auto ${compact ? 'h-28 w-full max-w-xs' : 'h-80 w-full max-w-md xl:h-96 xl:max-w-lg'}`}>
        {/* Thẻ chính: còn lại tháng này */}
        <div
            className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2
                ${compact ? 'w-44 p-3' : 'w-64 p-5 xl:w-72'} rounded-3xl bg-surface shadow-xl shadow-black/10`}
        >
            <div className="motion-safe:animate-float" style={floatStyle(0)}>
                <p className="text-xs text-text-muted">{t('overview.remaining')}</p>
                <p className={`${compact ? 'text-xl' : 'text-3xl'} font-bold tracking-tight text-text-primary`}>16,2tr</p>
                <div className="mt-2 h-2 rounded-full bg-surface-muted">
                    <div className="h-2 w-1/3 rounded-full bg-primary-500" />
                </div>
                {!compact && (
                    <div className="mt-3 flex justify-between text-xs text-text-muted">
                        <span>{t('overview.income')} <b className="text-success-600">17,5tr</b></span>
                        <span>{t('overview.expense')} <b className="text-danger-600">1,3tr</b></span>
                    </div>
                )}
            </div>
        </div>

        {/* Vòng tiết kiệm */}
        <div
            className={`absolute ${compact ? 'right-0 top-0 p-2' : 'right-2 top-0 p-3'}
                rounded-2xl bg-surface shadow-lg shadow-black/10 motion-safe:animate-float`}
            style={floatStyle(1.2)}
        >
            <div className="flex items-center gap-2">
                <svg viewBox="0 0 36 36" className={compact ? 'h-8 w-8' : 'h-11 w-11'}>
                    <circle cx="18" cy="18" r="15" fill="none" strokeWidth="5" className="stroke-surface-muted" />
                    <circle
                        cx="18" cy="18" r="15" fill="none" strokeWidth="5" strokeLinecap="round"
                        strokeDasharray="94.2" strokeDashoffset="28" transform="rotate(-90 18 18)"
                        className="stroke-primary-500"
                    />
                </svg>
                {!compact && (
                    <div>
                        <p className="text-[11px] text-text-muted">{t('overview.freedomFund')}</p>
                        <p className="text-sm font-bold text-text-primary">70%</p>
                    </div>
                )}
            </div>
        </div>

        {/* Nhắc đồ dùng gia đình */}
        <div
            className={`absolute ${compact ? 'bottom-0 left-0 px-2.5 py-1.5 text-[11px]' : 'bottom-2 left-0 px-4 py-2.5 text-sm'}
                flex items-center gap-2 rounded-full bg-surface font-medium text-text-primary
                shadow-lg shadow-black/10 motion-safe:animate-float`}
            style={floatStyle(2.4)}
        >
            <span>🍚</span> {t('auth.illusRice')}
        </div>

        {/* Đồng xu */}
        {!compact && (
            <div
                className="absolute left-6 top-6 grid h-12 w-12 place-items-center rounded-full
                    bg-surface text-lg font-bold text-primary-700 shadow-lg shadow-black/10 motion-safe:animate-float"
                style={floatStyle(3.2)}
            >
                ₫
            </div>
        )}
    </div>
    )
}

const SlideCaptions = () => {
    const [index, setIndex] = useState(0)

    useEffect(() => {
        const id = window.setInterval(() => setIndex(i => (i + 1) % SLIDES.length), SLIDE_MS)
        return () => window.clearInterval(id)
    }, [index]) // bấm chấm → đếm lại từ đầu

    const slide = SLIDES[index]
    const t = useT()
    return (
        <div className="flex flex-col items-center gap-5 text-center">
            <div key={index} className="min-h-24 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 duration-500">
                <h2 className="text-2xl font-bold tracking-tight text-accent-on">{t(slide.title)}</h2>
                <p className="mt-2 text-sm text-accent-on/80">{t(slide.text)}</p>
            </div>
            <div className="flex gap-1.5" role="group" aria-label={t('auth.slides.group')}>
                {SLIDES.map((s, i) => (
                    <button
                        key={s.title}
                        type="button"
                        onClick={() => setIndex(i)}
                        aria-label={t('auth.slides.goTo', { n: i + 1 })}
                        aria-current={i === index}
                        className={`h-2 rounded-full bg-accent-on transition-all duration-300
                            ${i === index ? 'w-6' : 'w-2 opacity-30 hover:opacity-60'}`}
                    />
                ))}
            </div>
        </div>
    )
}

interface AuthLayoutProps {
    children: ReactNode
}

export const AuthLayout = ({ children }: AuthLayoutProps) => (
    <div className="min-h-dvh bg-surface-muted p-3 sm:p-4 lg:grid lg:grid-cols-2 lg:gap-4">
        <main className="flex min-h-[calc(100dvh-1.5rem)] flex-col rounded-3xl bg-surface px-5 py-6 sm:min-h-[calc(100dvh-2rem)] sm:px-10 sm:py-8">
            <div className="flex items-center justify-between gap-3">
                <Link to="/" aria-label={BRAND_NAME} className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
                    <BrandLogo size="md" />
                </Link>
                <LanguageSwitch />
            </div>

            {/* Mobile/tablet: dải accent nhỏ thay cho ô minh họa bên phải */}
            <div className="mt-5 rounded-3xl bg-accent px-4 py-5 lg:hidden motion-safe:animate-in motion-safe:fade-in duration-700">
                <BentoIllustration compact />
            </div>

            <div className="flex flex-1 items-center justify-center py-8">
                <div className="w-full max-w-sm">{children}</div>
            </div>

            <p className="text-center text-xs text-text-muted">© {new Date().getFullYear()} {BRAND_NAME}</p>
        </main>

        <aside className="hidden lg:flex flex-col justify-center gap-10 overflow-hidden rounded-3xl bg-accent p-10 motion-safe:animate-in motion-safe:fade-in duration-700">
            <BentoIllustration />
            <SlideCaptions />
        </aside>
    </div>
)
