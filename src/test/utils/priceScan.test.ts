import { describe, it, expect } from 'vitest'
import { draftToRequest, toDraft } from '@/utils/priceScan'
import type { ScannedPrice } from '@/types/priceTracker'

const scanned = (extra: Partial<ScannedPrice> = {}): ScannedPrice => ({
    index: 0, success: true, name: 'Nước giặt OMO 3.6kg', price: 189000, originalPrice: null, store: 'Shopee',
    url: null, observedAt: '2026-12-10', matchedWatchId: null, matchedWatchName: null, errorMessage: null, ...extra,
})

describe('toDraft', () => {
    it('đọc thành công → chọn lưu sẵn, ghép sản phẩm khớp', () => {
        const d = toDraft(scanned({ matchedWatchId: 'w1' }))
        expect(d.include).toBe(true)
        expect(d.watchId).toBe('w1')
        expect(d.price).toBe((189000).toLocaleString('vi-VN'))
    })

    it('đọc lỗi → không chọn lưu, giữ thông báo lỗi', () => {
        const d = toDraft(scanned({ success: false, price: null, errorMessage: 'mờ' }))
        expect(d.include).toBe(false)
        expect(d.failed).toBe(true)
        expect(d.error).toBe('mờ')
    })
})

describe('draftToRequest', () => {
    it('sản phẩm mới → newWatchName, giá parse từ chuỗi có dấu chấm', () => {
        const r = draftToRequest({ ...toDraft(scanned()), price: '199.000' })
        expect(r).toMatchObject({ newWatchName: 'Nước giặt OMO 3.6kg', price: 199000, source: 'SCREENSHOT', store: 'Shopee' })
        expect(r?.watchId).toBeUndefined()
    })

    it('ghép vào sản phẩm có sẵn → watchId, không gửi tên mới', () => {
        const r = draftToRequest(toDraft(scanned({ matchedWatchId: 'w1' })))
        expect(r).toMatchObject({ watchId: 'w1' })
        expect(r?.newWatchName).toBeUndefined()
    })

    it('bỏ dòng không chọn, thiếu giá hoặc thiếu tên', () => {
        expect(draftToRequest({ ...toDraft(scanned()), include: false })).toBeNull()
        expect(draftToRequest({ ...toDraft(scanned()), price: '' })).toBeNull()
        expect(draftToRequest({ ...toDraft(scanned()), name: '  ' })).toBeNull()
    })

    it('gõ tắt "175k" được hiểu là 175.000', () => {
        expect(draftToRequest({ ...toDraft(scanned()), price: '175k' })?.price).toBe(175000)
    })
})
