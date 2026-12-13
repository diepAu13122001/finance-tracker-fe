import type { TransactionType } from "./transaction";

/** Dạng biểu đồ tiến trình: vòng tròn % hoặc con lười leo cây. */
export type GoalChartType = "RING" | "SLOTH";

export const GOAL_CHART_TYPES: GoalChartType[] = ["RING", "SLOTH"];

/** Giới hạn — backend kiểm tra lại (GoalService). */
export const GOAL_LIMITS = { plusMaxGoals: 5, maxPinned: 3 } as const;

export interface GoalResponse {
  id: string;
  name: string;
  categoryId: string;
  categoryName: string;
  categoryIcon: string;
  categoryColor: string;
  categoryType: TransactionType;
  targetAmount: number;
  currentAmount: number;
  remainingAmount: number;
  progressPercent: number;
  achieved: boolean;
  startDate: string;
  deadline: string | null;
  daysLeft: number | null;
  monthlyRequired: number | null;
  chartType: GoalChartType;
  pinned: boolean;
  sortOrder: number;
}

export interface GoalRequest {
  name?: string;
  categoryId: string;
  targetAmount: number;
  startDate?: string | null;
  deadline?: string | null;
  chartType?: GoalChartType;
  pinned?: boolean;
}
