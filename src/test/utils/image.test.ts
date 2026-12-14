import { describe, it, expect } from 'vitest'
import { fitWithin, stripDataUrl } from '@/utils/image'

describe('fitWithin', () => {
    it('ảnh dọc điện thoại 1170x2532 → cạnh dài 1600, giữ tỉ lệ', () => {
        expect(fitWithin(1170, 2532, 1600)).toEqual({ width: 739, height: 1600 })
    })
    it('ảnh nhỏ giữ nguyên, không phóng to', () => {
        expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 })
    })
})

describe('stripDataUrl', () => {
    it('bỏ tiền tố data URL', () => {
        expect(stripDataUrl('data:image/jpeg;base64,QUJD')).toBe('QUJD')
    })
})
