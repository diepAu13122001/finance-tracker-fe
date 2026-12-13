// Biểu đồ vòng tròn %: vòng nền + cung tiến độ màu danh mục, số % ở giữa.

interface GoalRingProps {
    percent: number
    color: string
    size?: number
    label: string        // tên đọc cho trình đọc màn hình
}

export const GoalRing = ({ percent, color, size = 112, label }: GoalRingProps) => {
    const p = Math.max(0, Math.min(100, Math.round(percent)))
    const stroke = Math.max(8, Math.round(size * 0.1))
    const r = (size - stroke) / 2
    const c = 2 * Math.PI * r

    return (
        <div
            role="progressbar"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={p}
            className="relative inline-flex shrink-0 items-center justify-center"
            style={{ width: size, height: size }}
        >
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke}
                    className="stroke-surface-muted" />
                <circle
                    cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke}
                    stroke={color} strokeLinecap="round"
                    strokeDasharray={c} strokeDashoffset={c * (1 - p / 100)}
                    className="motion-safe:transition-[stroke-dashoffset] motion-safe:duration-700"
                />
            </svg>
            <span className="absolute font-bold tabular-nums text-text-primary"
                style={{ fontSize: Math.round(size * 0.22) }}>
                {p}%
            </span>
        </div>
    )
}
