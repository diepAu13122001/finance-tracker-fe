import toast from "react-hot-toast";
import { translate } from "@/i18n";

// Wrapper với message tiếng Việt chuẩn
export const notify = {
  success: (msg: string) => toast.success(msg),
  error: (msg: string) => toast.error(msg),
  loading: (msg: string) => toast.loading(msg),
  dismiss: (id?: string) => toast.dismiss(id),

  // Dùng cho async action — tự show loading → success/error
  promise: <T>(
    promise: Promise<T>,
    messages: { loading: string; success: string; error: string },
  ) => toast.promise(promise, messages),
};

// Messages chuẩn tái sử dụng — getter để luôn theo ngôn ngữ hiện tại (src/i18n)
export const TOAST_MESSAGES = {
  transaction: {
    get created() { return translate("toast.transactionCreated"); },
    get updated() { return translate("toast.transactionUpdated"); },
    get deleted() { return translate("toast.transactionDeleted"); },
    get error() { return translate("toast.error"); },
  },
  auth: {
    get loggedOut() { return translate("toast.loggedOut"); },
    get sessionExpired() { return translate("toast.sessionExpired"); },
    get profileUpdated() { return translate("toast.profileUpdated"); },
    get passwordChanged() { return translate("toast.passwordChanged"); },
  },
};
