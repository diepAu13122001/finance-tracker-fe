import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Tùy chọn thông báo trên thiết bị này: bật thông báo trình duyệt
 * và id thông báo mới nhất đã bật popup (để không hiện lại cái cũ).
 * Không chứa dữ liệu nhạy cảm.
 */
interface NotificationPrefsState {
  browserEnabled: boolean;
  lastPoppedAt: string | null;
  setBrowserEnabled: (v: boolean) => void;
  setLastPoppedAt: (iso: string) => void;
}

export const useNotificationPrefs = create<NotificationPrefsState>()(
  persist(
    (set) => ({
      browserEnabled: false,
      lastPoppedAt: null,
      setBrowserEnabled: (browserEnabled) => set({ browserEnabled }),
      setLastPoppedAt: (lastPoppedAt) => set({ lastPoppedAt }),
    }),
    { name: "notification-prefs" },
  ),
);
