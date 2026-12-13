import { describe, it, expect, afterEach, beforeAll, vi } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import toast from 'react-hot-toast'
import { NoTransactionsEmptyState } from '@/components/shared/EmptyState'
import { AppToaster } from '@/components/shared/AppToaster'
import { STICKERS } from '@/components/shared/Sticker'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

const stickerSrcs = (root: HTMLElement) =>
    Array.from(root.querySelectorAll('img')).map(i => i.getAttribute('src'))

describe('Sticker con lười', () => {
    // jsdom không có matchMedia (react-hot-toast dùng để kiểm tra giảm chuyển động)
    beforeAll(() => {
        window.matchMedia ??= vi.fn().mockReturnValue({
            matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn(),
        }) as unknown as typeof window.matchMedia
    })
    afterEach(() => toast.remove())

    it('mọi sticker khai báo đều có file trong public/stickers', () => {
        for (const name of STICKERS) {
            expect(existsSync(resolve(__dirname, `../../../public/stickers/sloth-${name}.webp`)), name).toBe(true)
        }
    })

    it('thông báo trống hiện hình con lười theo bộ lọc (ảnh trang trí, alt rỗng)', () => {
        const { container } = render(<NoTransactionsEmptyState filter="INCOME" onAdd={() => {}} />)
        expect(stickerSrcs(container)).toEqual(['/stickers/sloth-money-tree.webp'])
        expect(container.querySelector('img')?.getAttribute('alt')).toBe('')
    })

    it('toast thành công / lỗi dùng sticker tương ứng', async () => {
        render(<AppToaster />)
        await act(async () => { toast.success('Đã lưu') })
        await act(async () => { toast.error('Hỏng rồi') })
        const srcs = stickerSrcs(document.body)
        expect(screen.getByText('Đã lưu')).toBeInTheDocument()
        expect(srcs).toContain('/stickers/sloth-thumbs-up.webp')
        expect(srcs).toContain('/stickers/sloth-warning.webp')
    })
})
