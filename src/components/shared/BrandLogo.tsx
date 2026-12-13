// Logo "lazier's FIRE" — FIRE = Financial Independence, Retire Early (tự do tài chính).
// Con lười giữ màu gốc ở mọi theme (không đổi màu như bộ sticker); chữ đổi theo theme.

export const BRAND_NAME = "lazier's FIRE"

interface BrandLogoProps {
    /** Ẩn chữ, chỉ hiện con lười (vd. thanh trên cùng trên điện thoại) */
    markOnly?: boolean
    /** Chỉ hiện chữ trên màn từ sm trở lên */
    wordmarkFromSm?: boolean
    size?: 'sm' | 'md'
    className?: string
}

export const BrandLogo = ({ markOnly = false, wordmarkFromSm = false, size = 'sm', className = '' }: BrandLogoProps) => {
    const markH = size === 'md' ? 'h-12' : 'h-9'
    const text = size === 'md' ? 'text-lg' : 'text-[15px]'
    return (
        <span className={`inline-flex items-center gap-2 ${className}`}>
            <img
                src="/brand/lazier-mark.png"
                alt={markOnly ? BRAND_NAME : ''}
                className={`${markH} w-auto shrink-0 select-none`}
                draggable={false}
            />
            {!markOnly && (
                <span
                    className={`${wordmarkFromSm ? 'hidden sm:flex' : 'flex'} flex-col text-left ${text} leading-[0.95] tracking-tight text-[color:var(--brand-ink)]`}
                >
                    <span className="font-medium">lazier&apos;s</span>
                    <span className="font-extrabold">FIRE</span>
                </span>
            )}
        </span>
    )
}
