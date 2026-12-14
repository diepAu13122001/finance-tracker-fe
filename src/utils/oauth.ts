/** Kết quả backend gửi về trong fragment URL sau khi đăng nhập mạng xã hội */
export type OAuthCallbackResult =
  | { kind: "ticket"; ticket: string }
  | { kind: "error"; code: string }
  | { kind: "none" };

const KNOWN_ERRORS = new Set([
  "cancelled", "invalid_state", "provider_error", "no_email", "email_unverified", "disabled", "already_linked", "expired",
]);

/** Đọc "#ticket=…" hoặc "#error=…". Mã lỗi lạ quy về "unknown" để không hiện chữ tùy ý lên giao diện. */
export const parseOAuthHash = (hash: string): OAuthCallbackResult => {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const ticket = params.get("ticket");
  if (ticket && /^[\w-]{8,128}$/.test(ticket)) return { kind: "ticket", ticket };
  const error = params.get("error");
  if (error !== null) return { kind: "error", code: KNOWN_ERRORS.has(error) ? error : "unknown" };
  return { kind: "none" };
};
