// Biểu đồ "con lười leo cây": con lười leo dần từ gốc lên ngọn theo %, đạt 100% thì
// ngồi trên ngọn cầm cúp. Hình con lười giữ màu gốc (xem DESIGN.md › Thương hiệu & minh họa).

interface SlothClimbProps {
    percent: number
    color: string        // màu tán lá = màu danh mục
    height?: number
    label: string
}

const MILESTONES = [25, 50, 75]

export const SlothClimb = ({ percent, color, height = 140, label }: SlothClimbProps) => {
    const p = Math.max(0, Math.min(100, Math.round(percent)))
    const done = p >= 100
    const width = Math.round(height * 0.72)
    const sloth = Math.round(height * 0.3)
    // Thân cây chiếm từ 92% (gốc) đến 30% (dưới tán) chiều cao
    const trunkTop = 0.3
    const trunkBottom = 0.92
    const y = trunkBottom - (trunkBottom - trunkTop) * (p / 100)

    return (
        <div
            role="progressbar"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={p}
            className="relative shrink-0"
            style={{ width, height }}
        >
            <svg width={width} height={height} viewBox="0 0 72 100" preserveAspectRatio="none" aria-hidden="true">
                {/* Mặt đất */}
                <ellipse cx="36" cy="95" rx="30" ry="4" className="fill-surface-muted" />
                {/* Thân cây */}
                <rect x="31" y="26" width="10" height="68" rx="4" fill="#9a6b45" />
                {/* Vạch mốc 25/50/75 */}
                {MILESTONES.map(m => {
                    const my = (trunkBottom - (trunkBottom - trunkTop) * (m / 100)) * 100
                    return <line key={m} x1="27" x2="45" y1={my} y2={my} strokeWidth="1.2" strokeDasharray="2 2"
                        className={p >= m ? 'stroke-text-secondary' : 'stroke-surface-border'} />
                })}
                {/* Tán lá: nhạt khi chưa đạt, đậm khi đạt */}
                <g fill={color} opacity={done ? 1 : 0.35 + 0.5 * (p / 100)}>
                    <circle cx="36" cy="18" r="16" />
                    <circle cx="20" cy="26" r="11" />
                    <circle cx="52" cy="26" r="11" />
                </g>
            </svg>
            <img
                src={`/stickers/sloth-${done ? 'trophy' : 'face'}.webp`}
                alt=""
                aria-hidden="true"
                draggable={false}
                className="absolute left-1/2 select-none object-contain motion-safe:transition-[top] motion-safe:duration-700"
                style={{
                    width: sloth,
                    height: sloth,
                    top: done ? 0 : `calc(${y * 100}% - ${sloth / 2}px)`,
                    transform: 'translateX(-30%)',
                }}
            />
            <span className="absolute bottom-0 right-0 rounded-full bg-surface px-1.5 text-xs font-bold tabular-nums text-text-primary shadow-sm">
                {p}%
            </span>
        </div>
    )
}
