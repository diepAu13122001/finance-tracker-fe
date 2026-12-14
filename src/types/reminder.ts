export type ReminderKind = "RENT" | "DEBT" | "BILL" | "SUBSCRIPTION" | "INSURANCE" | "TUITION" | "OTHER";
export type RepeatRule = "NONE" | "WEEKLY" | "MONTHLY" | "QUARTERLY" | "YEARLY";
export type ReminderState = "OVERDUE" | "DUE_TODAY" | "DUE_SOON" | "UPCOMING" | "DONE";

export interface Reminder {
  id: string;
  title: string;
  kind: ReminderKind;
  amount: number | null;
  dueDate: string;
  repeatRule: RepeatRule;
  remindBeforeDays: number;
  walletId: string | null;
  categoryId: string | null;
  shared: boolean;
  note: string | null;
  active: boolean;
  lastPaidAt: string | null;
  daysLeft: number;
  state: ReminderState;
  mine: boolean;
  ownerName: string;
}

export interface ReminderRequest {
  title: string;
  kind: ReminderKind;
  amount?: number;
  dueDate: string;
  repeatRule: RepeatRule;
  remindBeforeDays: number;
  walletId?: string | null;
  categoryId?: string | null;
  shared?: boolean;
  note?: string;
}

export interface ReminderPayRequest {
  createTransaction: boolean;
  amount?: number;
  walletId?: string;
  paidDate?: string;
}

export interface ReminderSummary {
  overdue: number;
  dueIn7Days: number;
  amountDueNext30Days: number;
  next: Reminder | null;
}

export const REMINDER_KINDS: ReminderKind[] = ["RENT", "DEBT", "BILL", "SUBSCRIPTION", "INSURANCE", "TUITION", "OTHER"];
export const REPEAT_RULES: RepeatRule[] = ["NONE", "WEEKLY", "MONTHLY", "QUARTERLY", "YEARLY"];
