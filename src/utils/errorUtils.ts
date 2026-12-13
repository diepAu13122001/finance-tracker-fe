import { translate } from "@/i18n";
export const getErrorMessage = (error: unknown, fallback: string): string => {
  if (
    error &&
    typeof error === "object" &&
    "response" in error &&
    error.response &&
    typeof error.response === "object" &&
    "data" in error.response &&
    error.response.data &&
    typeof error.response.data === "object" &&
    "message" in error.response.data
  ) {
    return String(error.response.data.message);
  }
  return fallback;
};

export const getErrorCode = (error: unknown): string | null => {
  if (
    error &&
    typeof error === "object" &&
    "response" in error &&
    error.response &&
    typeof error.response === "object" &&
    "data" in error.response &&
    error.response.data &&
    typeof error.response.data === "object" &&
    "error" in error.response.data
  ) {
    return String(error.response.data.error);
  }
  return null;
};


export const getApiErrorMessage = (
  error: unknown,
  fallback = translate("toast.error")
): string => {
  return getErrorMessage(error, fallback);
};