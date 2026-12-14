import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { SocialLoginButtons } from '@/components/auth/SocialLoginButtons'
import { authService } from '@/services/authService'

vi.mock('@/services/authService', () => ({
    authService: {
        getOAuthProviders: vi.fn(),
        oauthStartUrl: vi.fn((p: string) => `http://api.test/api/auth/oauth/${p}/start`),
    },
}))

const wrap = (ui: ReactNode) => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>)
}

describe('SocialLoginButtons', () => {
    const assign = vi.fn()
    const original = window.location

    beforeEach(() => {
        assign.mockClear()
        Object.defineProperty(window, 'location', { configurable: true, value: { ...original, assign } })
    })
    afterEach(() => {
        Object.defineProperty(window, 'location', { configurable: true, value: original })
    })

    it('chỉ hiện nút của nhà cung cấp backend đã bật, theo thứ tự Google, Apple, Facebook', async () => {
        vi.mocked(authService.getOAuthProviders).mockResolvedValue(['facebook', 'google'])
        wrap(<SocialLoginButtons label="hoặc tiếp tục với" />)

        expect(await screen.findByRole('button', { name: 'Tiếp tục với Google' })).toBeInTheDocument()
        const names = screen.getAllByRole('button').map(b => b.getAttribute('aria-label'))
        expect(names).toEqual(['Tiếp tục với Google', 'Tiếp tục với Facebook'])
        expect(screen.queryByRole('button', { name: 'Tiếp tục với Apple' })).not.toBeInTheDocument()
    })

    it('không có nhà cung cấp nào → không hiện gì (kể cả dải phân cách)', async () => {
        vi.mocked(authService.getOAuthProviders).mockResolvedValue([])
        const { container } = wrap(<SocialLoginButtons label="hoặc tiếp tục với" />)
        await vi.waitFor(() => expect(authService.getOAuthProviders).toHaveBeenCalled())
        expect(container).toBeEmptyDOMElement()
    })

    it('bấm nút chuyển cả trang tới backend, không gửi form, khóa các nút khác', async () => {
        vi.mocked(authService.getOAuthProviders).mockResolvedValue(['google', 'apple'])
        const onSubmit = vi.fn((e: { preventDefault: () => void }) => e.preventDefault())
        wrap(<form onSubmit={onSubmit}><SocialLoginButtons label="hoặc tiếp tục với" /></form>)

        fireEvent.click(await screen.findByRole('button', { name: 'Tiếp tục với Apple' }))

        expect(assign).toHaveBeenCalledWith('http://api.test/api/auth/oauth/apple/start')
        expect(onSubmit).not.toHaveBeenCalled()
        expect(screen.getByRole('button', { name: 'Tiếp tục với Google' })).toBeDisabled()
        expect(screen.getByRole('button', { name: 'Đang chuyển tới Apple…' })).toBeDisabled()
    })
})
