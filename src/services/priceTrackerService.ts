import { api } from "@/lib/api";
import type {
  PriceCheck,
  PriceRecordRequest,
  PriceScanResponse,
  PriceWatch,
  PriceWatchRequest,
} from "@/types/priceTracker";

export interface ScanImage {
  imageBase64: string;
  mimeType: string;
}

export const priceTrackerService = {
  list: async (): Promise<PriceWatch[]> => (await api.get<PriceWatch[]>("/api/price-tracker")).data,
  get: async (id: string): Promise<PriceWatch> => (await api.get<PriceWatch>(`/api/price-tracker/${id}`)).data,
  create: async (req: PriceWatchRequest): Promise<PriceWatch> =>
    (await api.post<PriceWatch>("/api/price-tracker", req)).data,
  update: async (id: string, req: PriceWatchRequest): Promise<PriceWatch> =>
    (await api.put<PriceWatch>(`/api/price-tracker/${id}`, req)).data,
  delete: async (id: string): Promise<void> => {
    await api.delete(`/api/price-tracker/${id}`);
  },
  /** AI đọc nhiều ảnh một lần — CHƯA lưu; ảnh không được lưu ở server */
  scan: async (images: ScanImage[]): Promise<PriceScanResponse> =>
    (await api.post<PriceScanResponse>("/api/price-tracker/scan", { images }, { timeout: 120_000 })).data,
  saveRecords: async (records: PriceRecordRequest[]): Promise<PriceWatch[]> =>
    (await api.post<PriceWatch[]>("/api/price-tracker/records", { records })).data,
  deleteRecord: async (recordId: string): Promise<void> => {
    await api.delete(`/api/price-tracker/records/${recordId}`);
  },
  check: async (id: string, price: number): Promise<PriceCheck> =>
    (await api.get<PriceCheck>(`/api/price-tracker/${id}/check`, { params: { price } })).data,
};
