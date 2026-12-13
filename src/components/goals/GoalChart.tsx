import type { GoalChartType } from '@/types/goal'
import { GoalRing } from './GoalRing'
import { SlothClimb } from './SlothClimb'

interface GoalChartProps {
    type: GoalChartType
    percent: number
    color: string
    label: string
    size?: 'sm' | 'md'
}

/** Chọn biểu đồ theo kiểu người dùng đã chọn cho mục tiêu. */
export const GoalChart = ({ type, percent, color, label, size = 'md' }: GoalChartProps) =>
    type === 'SLOTH'
        ? <SlothClimb percent={percent} color={color} label={label} height={size === 'sm' ? 112 : 140} />
        : <GoalRing percent={percent} color={color} label={label} size={size === 'sm' ? 96 : 112} />
