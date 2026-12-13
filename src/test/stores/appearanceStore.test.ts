import { describe, it, expect, beforeEach } from 'vitest'
import { useAppearance } from '@/stores/appearanceStore'

describe('appearanceStore', () => {
    beforeEach(() => {
        useAppearance.setState({ theme: 'chanh', scheme: 'light' })
    })

    it('ghi theme và chế độ sáng/tối lên <html>', () => {
        expect(document.documentElement.dataset.theme).toBe('chanh')
        expect(document.documentElement.dataset.scheme).toBe('light')
    })

    it('đổi theme và bật tối thì cập nhật <html>', () => {
        useAppearance.getState().setTheme('troi')
        useAppearance.getState().toggleScheme()
        expect(document.documentElement.dataset.theme).toBe('troi')
        expect(document.documentElement.dataset.scheme).toBe('dark')
        useAppearance.getState().toggleScheme()
        expect(document.documentElement.dataset.scheme).toBe('light')
    })

    it('bỏ qua giá trị không hợp lệ', () => {
        // @ts-expect-error — kiểm tra dữ liệu xấu (vd. localStorage bị sửa tay)
        useAppearance.getState().setTheme('<script>')
        // @ts-expect-error — scheme không hợp lệ
        useAppearance.getState().setScheme('blue')
        expect(useAppearance.getState().theme).toBe('chanh')
        expect(useAppearance.getState().scheme).toBe('light')
    })
})
