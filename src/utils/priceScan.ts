import type { PriceRecordRequest, ScannedPrice } from "@/types/priceTracker";
import { parseSmartVNDInput } from "./format";

/** Một dòng kết quả có thể sửa trước khi lưu */
export interface ScanDraft {
    index: number
    include: boolean
    failed: boolean
    error: string | null
    name: string
    price: string
    store: string
    url: string
    observedAt: string
    /** id sản phẩm đang theo dõi, hoặc "" = sản phẩm mới */
    watchId: string
}

/** watchId rỗng = tạo sản phẩm mới */
export const NEW_WATCH = ''

export const toDraft = (r: ScannedPrice): ScanDraft => ({
    index: r.index,
    include: r.success && !!r.price,
    failed: !r.success,
    error: r.errorMessage,
    name: r.name ?? '',
    price: r.price ? r.price.toLocaleString('vi-VN') : '',
    store: r.store ?? '',
    url: r.url ?? '',
    observedAt: r.observedAt ?? '',
    watchId: r.matchedWatchId ?? NEW_WATCH,
})

/** Dòng đủ dữ liệu → request lưu; thiếu tên/giá → null */
export const draftToRequest = (d: ScanDraft): PriceRecordRequest | null => {
    const price = d.price.trim() ? Math.round(parseSmartVNDInput(d.price)) : 0
    if (!d.include || price <= 0) return null
    if (!d.watchId && !d.name.trim()) return null
    return {
        watchId: d.watchId || undefined,
        newWatchName: d.watchId ? undefined : d.name.trim(),
        price,
        store: d.store.trim() || undefined,
        url: d.url.trim() || undefined,
        observedAt: d.observedAt || undefined,
        source: 'SCREENSHOT',
    }
}

