import { useState } from 'react'
import { Star } from 'lucide-react'
import { useT } from '@/i18n'

interface StarRatingProps {
    value: number
    onChange?: (v: number) => void
    size?: number
}

/** Hiển thị hoặc chọn số sao (1–5). Không truyền onChange = chỉ hiển thị. */
export const StarRating = ({ value, onChange, size = 16 }: StarRatingProps) => {
    const [hovered, setHovered] = useState(0)
    const t = useT()
    const shown = hovered || value

    if (!onChange) {
        return (
            <span className="inline-flex items-center gap-0.5" aria-label={t('review.star', { n: value })} role="img">
                {[1, 2, 3, 4, 5].map(s => (
                    <Star key={s} size={size} fill={s <= value ? 'currentColor' : 'none'}
                        className={s <= value ? 'text-primary-500' : 'text-surface-border'} />
                ))}
            </span>
        )
    }

    return (
        <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map(s => (
                <button key={s} type="button"
                    onMouseEnter={() => setHovered(s)}
                    onMouseLeave={() => setHovered(0)}
                    onClick={() => onChange(s)}
                    aria-label={t('review.star', { n: s })}
                    aria-pressed={value === s}
                    className="transition-transform hover:scale-110 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
                    <Star size={size} fill={s <= shown ? 'currentColor' : 'none'}
                        className={s <= shown ? 'text-primary-500' : 'text-surface-border'} />
                </button>
            ))}
        </div>
    )
}
