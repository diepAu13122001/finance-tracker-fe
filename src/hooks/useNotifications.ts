import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notificationService } from "@/services/notificationService";
import { useNotificationPrefs } from "@/stores/notificationPrefsStore";
import type { AppNotification } from "@/types/notification";

const KEY = ["notifications"] as const;

/** Thông báo mới hơn mốc đã hiện popup và chưa đọc → cần bật thông báo trình duyệt */
export const pickNewForPopup = (items: AppNotification[], lastPoppedAt: string | null): AppNotification[] =>
  items.filter((n) => !n.isRead && (!lastPoppedAt || n.createdAt > lastPoppedAt));

export const browserNotificationSupported = () => typeof window !== "undefined" && "Notification" in window;

export const useNotifications = (size = 20, unreadOnly = false) => {
  const qc = useQueryClient();
  const { browserEnabled, lastPoppedAt, setLastPoppedAt } = useNotificationPrefs();

  const query = useQuery({
    queryKey: [...KEY, size, unreadOnly],
    queryFn: () => notificationService.list(0, size, unreadOnly),
    refetchInterval: 60 * 1000, // poll mỗi phút
    staleTime: 30 * 1000,
  });

  // Hiện thông báo của hệ điều hành cho tin mới (chỉ khi người dùng đã bật + cấp quyền)
  const items = query.data?.content;
  useEffect(() => {
    if (!items?.length || !browserEnabled || !browserNotificationSupported()) return;
    if (Notification.permission !== "granted") return;
    const fresh = pickNewForPopup(items, lastPoppedAt);
    if (!fresh.length) return;
    // Lần đầu bật: chỉ ghi mốc, không dội hàng loạt tin cũ
    if (lastPoppedAt) {
      fresh.slice(0, 3).forEach((n) => {
        try {
          new Notification(n.title, { body: n.message, tag: n.id });
        } catch {
          /* một số trình duyệt di động không cho tạo trực tiếp */
        }
      });
    }
    setLastPoppedAt(fresh.reduce((max, n) => (n.createdAt > max ? n.createdAt : max), fresh[0].createdAt));
  }, [items, browserEnabled, lastPoppedAt, setLastPoppedAt]);

  const invalidate = () => qc.invalidateQueries({ queryKey: KEY });
  const markAll = useMutation({ mutationFn: notificationService.markAllRead, onSuccess: invalidate });
  const markOne = useMutation({ mutationFn: notificationService.markRead, onSuccess: invalidate });
  const remove = useMutation({ mutationFn: notificationService.delete, onSuccess: invalidate });
  const removeRead = useMutation({ mutationFn: notificationService.deleteRead, onSuccess: invalidate });

  return {
    notifications: query.data?.content ?? [],
    unreadCount: query.data?.unreadCount ?? 0,
    isLoading: query.isLoading,
    hasMore: query.data ? !query.data.last : false,
    markAllRead: () => markAll.mutate(),
    markRead: (id: string) => markOne.mutate(id),
    remove: (id: string) => remove.mutate(id),
    removeRead: () => removeRead.mutate(),
  };
};
