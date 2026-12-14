export type PriceVerdict = "BEST" | "GOOD" | "HIGH" | "NO_DATA";

export interface PriceRecord {
  id: string;
  watchId: string;
  price: number;
  store: string | null;
  url: string | null;
  observedAt: string;
  source: "MANUAL" | "SCREENSHOT";
  note: string | null;
  addedBy: string | null;
}

export interface PriceWatch {
  id: string;
  name: string;
  unit: string | null;
  targetPrice: number | null;
  notes: string | null;
  latestPrice: number | null;
  latestStore: string | null;
  latestObservedAt: string | null;
  min90: number | null;
  min90Store: string | null;
  min90At: string | null;
  max90: number | null;
  avg90: number | null;
  count90: number;
  totalRecords: number;
  verdict: PriceVerdict;
  aboveMinPercent: number | null;
  targetReached: boolean;
  records?: PriceRecord[];
}

export interface ScannedPrice {
  index: number;
  success: boolean;
  name: string | null;
  price: number | null;
  originalPrice: number | null;
  store: string | null;
  url: string | null;
  observedAt: string | null;
  matchedWatchId: string | null;
  matchedWatchName: string | null;
  errorMessage: string | null;
}

export interface PriceScanResponse {
  results: ScannedPrice[];
  aiUnitsUsed: number;
}

export interface PriceRecordRequest {
  watchId?: string;
  newWatchName?: string;
  price: number;
  store?: string;
  url?: string;
  observedAt?: string;
  source?: "MANUAL" | "SCREENSHOT";
  note?: string;
}

export interface PriceWatchRequest {
  name: string;
  unit?: string;
  targetPrice?: number;
  notes?: string;
}

export interface PriceCheck {
  price: number;
  min90: number | null;
  min90Store: string | null;
  avg90: number | null;
  verdict: PriceVerdict;
  aboveMinPercent: number | null;
  message: string;
}

/** Tối đa ảnh mỗi lần quét (khớp backend) */
export const MAX_SCAN_IMAGES = 8;
