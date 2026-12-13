/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import { THEMES } from '@/stores/appearanceStore'

// Đọc token từ themes.css và kiểm tra WCAG AA (4.5:1) cho mọi cặp chữ/nền thực sự dùng trong UI.
// Đọc bằng fs vì vitest (css: false) trả chuỗi rỗng cho import '?raw'.
const css = readFileSync(resolve(process.cwd(), 'src/styles/themes.css'), 'utf-8')

const block = (selector: string) => {
    const start = css.indexOf(selector)
    if (start < 0) throw new Error(`Không tìm thấy ${selector}`)
    const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start))
    return Object.fromEntries(
        [...body.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map(m => [m[1], m[2]]),
    ) as Record<string, string>
}

const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map(i => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const contrast = (a: string, b: string) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
    return (hi + 0.05) / (lo + 0.05)
}

const neutral = block(':root {')
const WHITE = '#ffffff'

describe('themes.css', () => {
    it('neutral text đạt AA trên surface và canvas', () => {
        for (const text of ['text-primary', 'text-secondary', 'text-muted']) {
            for (const bg of ['surface', 'surface-muted']) {
                expect(contrast(neutral[text], neutral[bg]), `${text} / ${bg}`).toBeGreaterThanOrEqual(4.5)
            }
        }
    })

    it.each(THEMES.map(t => t.id))('theme %s đạt AA', (id: string) => {
        const t = block(`[data-theme="${id}"]`)
        const pairs: [string, string, string][] = [
            ['on-accent / accent', t['on-accent'], t.accent],
            ['white / ink (nút chính)', WHITE, t.ink],
            ['white / ink-strong (hover)', WHITE, t['ink-strong']],
            ['ink / surface (link)', t.ink, neutral.surface],
            ['ink / surface-muted', t.ink, neutral['surface-muted']],
            ['ink-strong / tint (badge)', t['ink-strong'], t.tint],
            ['ink-strong / tint-strong', t['ink-strong'], t['tint-strong']],
            ['text-primary / accent', neutral['text-primary'], t.accent],
        ]
        for (const [name, fg, bg] of pairs) {
            expect(fg && bg, `${id}: thiếu biến cho ${name}`).toBeTruthy()
            expect(contrast(fg, bg), `${id}: ${name}`).toBeGreaterThanOrEqual(4.5)
        }
    })

    describe('chế độ tối', () => {
        const dark = block('[data-scheme="dark"] {')
        const light = block(':root {\n  color-scheme')

        it('chữ và màu trạng thái đạt AA trên nền tối', () => {
            for (const text of ['text-primary', 'text-secondary', 'text-muted', 'danger-600', 'success-600']) {
                for (const bg of ['surface', 'surface-muted']) {
                    expect(contrast(dark[text], dark[bg]), `${text} / ${bg}`).toBeGreaterThanOrEqual(4.5)
                }
            }
            expect(contrast(dark['danger-600'], dark['danger-50']), 'lỗi trên nền lỗi').toBeGreaterThanOrEqual(4.5)
            expect(contrast(dark['success-600'], dark['success-50']), 'thành công trên nền xanh').toBeGreaterThanOrEqual(4.5)
            expect(contrast(WHITE, dark['danger-500']), 'chữ trắng trên nút đỏ').toBeGreaterThanOrEqual(4.5)
        })

        it('màu trạng thái chế độ sáng vẫn đạt AA', () => {
            expect(contrast(light['danger-600'], WHITE)).toBeGreaterThanOrEqual(4.5)
            expect(contrast(light['success-600'], WHITE)).toBeGreaterThanOrEqual(4.5)
            expect(contrast(WHITE, light['danger-500'])).toBeGreaterThanOrEqual(4.5)
        })

        it.each(THEMES.map(t => t.id))('theme %s tối đạt AA', (id: string) => {
            const t = { ...block(`[data-theme="${id}"]`), ...block(`[data-scheme="dark"][data-theme="${id}"]`) }
            const pairs: [string, string, string][] = [
                ['white / ink (nút chính)', WHITE, t.ink],
                ['white / ink-strong (hover)', WHITE, t['ink-strong']],
                ['accent / surface (link)', t.accent, dark.surface],
                ['accent / surface-muted', t.accent, dark['surface-muted']],
            ]
            for (const [name, fg, bg] of pairs) {
                expect(contrast(fg, bg), `${id}: ${name}`).toBeGreaterThanOrEqual(4.5)
            }
        })
    })
})
