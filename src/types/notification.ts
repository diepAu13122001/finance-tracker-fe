export type NotificationType =
  | "ITEM_EXPIRING"
  | "ITEM_RESTOCK"
  | "SUBSCRIPTION_EXPIRING"
  | "REMINDER_DUE"
  | "REMINDER_OVERDUE"
  | "FAMILY"
  | "PRICE"
  | string;

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  relatedId: string;
  link: string;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationPage {
  content: AppNotification[];
  totalElements: number;
  last: boolean;
  unreadCount: number;
}
