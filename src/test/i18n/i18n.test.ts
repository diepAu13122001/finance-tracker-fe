import { describe, it, expect, beforeEach } from 'vitest'
import { translate, translateTo, useLocale } from '@/i18n'
import { vi } from '@/i18n/vi'
import { en } from '@/i18n/en'
import { TOAST_MESSAGES } from '@/lib/toast'
import { formatRelativeDateVI } from '@/utils/format'

const leaves = (o: object, p = ''): string[] =>
    Object.entries(o).flatMap(([k, v]) => (typeof v === 'string' ? [`${p}${k}`] : leaves(v as object, `${p}${k}.`)))

describe('i18n', () => {
    beforeEach(() => useLocale.getState().setLocale('vi'))

    it('tiếng Anh có đủ khóa như tiếng Việt và không để trống', () => {
        expect(leaves(en).sort()).toEqual(leaves(vi).sort())
        for (const key of leaves(en)) {
            expect(translateTo('en', key as never).trim(), key).not.toBe('')
        }
    })

    it('tham số {name} được thay giống nhau ở hai ngôn ngữ', () => {
        const params = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join()
        for (const key of leaves(vi)) {
            expect(params(translateTo('en', key as never)), key).toBe(params(translateTo('vi', key as never)))
        }
        expect(translateTo('en', 'dashboard.hello', { name: 'Minh' })).toBe('Hi, Minh')
        expect(translateTo('vi', 'dashboard.hello', { name: 'Minh' })).toBe('Xin chào, Minh')
    })

    it('đổi ngôn ngữ cập nhật <html lang>, toast và ngày tương đối', () => {
        expect(TOAST_MESSAGES.auth.loggedOut).toBe('Đã đăng xuất')
        useLocale.getState().setLocale('en')
        expect(document.documentElement.lang).toBe('en')
        expect(translate('nav.settings')).toBe('Settings')
        expect(TOAST_MESSAGES.auth.loggedOut).toBe('Logged out')
        expect(formatRelativeDateVI(new Date().toISOString())).toBe('Today')
    })

    it('bỏ qua ngôn ngữ không hợp lệ', () => {
        // @ts-expect-error — giá trị xấu (vd. localStorage bị sửa tay)
        useLocale.getState().setLocale('fr')
        expect(useLocale.getState().locale).toBe('vi')
    })
})
