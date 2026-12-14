import { api } from "@/lib/api";
import { translate } from "@/i18n";

export interface AIParseResult {
  type: "INCOME" | "EXPENSE";
  amount: number;
  note: string;
  suggestedCategory: string;
  rawText: string;
  success: boolean;
  errorMessage?: string;
}

export interface AIClassifyResult {
  category: string; // "SKINCARE" | "HOUSECARE" | "FOOD" | "CLOTHES" | "OTHER"
  subcategory: string;
  reasoning: string;
  success: boolean;
  errorMessage?: string;
}

// AI dùng theo gói (Plus/Premium): backend giữ key Gemini của hệ thống,
// client không nhập/gửi key. Dọn key cũ người dùng từng lưu ở bản trước.
if (typeof localStorage !== "undefined") localStorage.removeItem("gemini_api_key");

export const RECEIPT_MAX_BYTES = 5 * 1024 * 1024;

const fileToBase64 = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(new Error(translate("misc.imageReadFailed")));
    reader.readAsDataURL(file);
  });

export interface AiUsage {
  period: string;
  used: number;
  limit: number;
}

export const aiService = {
  /** Lượt AI đã dùng trong tháng (hạn mức theo gói) */
  getUsage: async (): Promise<AiUsage> => (await api.get<AiUsage>("/api/ai/usage")).data,

  /**
   * Gửi text lên backend → backend gọi Gemini (key của hệ thống) → trả về parsed data.
   */
  parseTransaction: async (text: string): Promise<AIParseResult> => {
    const { data } = await api.post<AIParseResult>("/api/ai/parse-transaction", { text });
    return data;
  },

  /**
   * Gửi ảnh hóa đơn/biên lai → AI đọc ra một giao dịch.
   * Cần endpoint backend POST /api/ai/parse-receipt (chưa có — xem DESIGN.md).
   */
  parseReceipt: async (file: File): Promise<AIParseResult> => {
    if (!file.type.startsWith("image/")) throw new Error(translate("misc.imageOnly"));
    if (file.size > RECEIPT_MAX_BYTES) throw new Error(translate("misc.imageTooBig"));
    const imageBase64 = await fileToBase64(file);
    const { data } = await api.post<AIParseResult>("/api/ai/parse-receipt", {
      imageBase64,
      mimeType: file.type,
    });
    return data;
  },

  classifyItem: async (
    name: string,
    brand?: string,
  ): Promise<AIClassifyResult> => {
    const { data } = await api.post<AIClassifyResult>("/api/ai/classify-item", { name, brand });
    return data;
  },
};
