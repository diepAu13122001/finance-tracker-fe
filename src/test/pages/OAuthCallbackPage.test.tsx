import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import OAuthCallbackPage from '@/pages/OAuthCallbackPage'
import { authService } from '@/services/authService'
import { useAuthStore } from '@/stores/authStore'

vi.mock('@/services/authService', () => ({
    authService: { exchangeOAuthTicket: vi.fn() },
}))
// Khung trang đăng nhập có hoạt ảnh, không cần cho test
vi.mock('@/components/auth/AuthLayout', () => ({ AuthLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }))

const renderAt = (hash: string) => {
    window.history.replaceState(null, '', `/auth/callback${hash}`)
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    return render(
        <QueryClientProvider client={qc}>
            <MemoryRouter initialEntries={['/auth/callback']}>
                <Routes>
                    <Route path="/auth/callback" element={<OAuthCallbackPage />} />
                    <Route path="/" element={<p>Trang chủ</p>} />
                    <Route path="/login" element={<p>Đăng nhập</p>} />
                </Routes>
            </MemoryRouter>
        </QueryClientProvider>,
    )
}

describe('OAuthCallbackPage', () => {
    beforeEach(() => {
        vi.mocked(authService.exchangeOAuthTicket).mockReset()
        useAuthStore.getState().logout()
    })

    it('có vé → đổi lấy token, lưu đăng nhập, vào trang chủ và xóa vé khỏi thanh địa chỉ', async () => {
        vi.mocked(authService.exchangeOAuthTicket).mockResolvedValue({
            token: 't', refreshToken: 'r', email: 'minh@x.vn', firstName: 'Minh', planId: 'PLUS', message: 'ok',
        })
        renderAt('#ticket=valid_ticket_123')

        expect(await screen.findByText('Trang chủ')).toBeInTheDocument()
        expect(authService.exchangeOAuthTicket).toHaveBeenCalledTimes(1)
        expect(authService.exchangeOAuthTicket).toHaveBeenCalledWith('valid_ticket_123')
        expect(useAuthStore.getState().user).toEqual({ email: 'minh@x.vn', firstName: 'Minh', planId: 'PLUS' })
        expect(useAuthStore.getState().refreshToken).toBe('r')
        expect(window.location.hash).toBe('')
    })

    it('nhà cung cấp báo hủy → hiện lỗi, không gọi backend', async () => {
        renderAt('#error=cancelled')
        expect(await screen.findByRole('alert')).toHaveTextContent('Bạn đã hủy đăng nhập.')
        expect(screen.getByRole('link', { name: 'Quay lại đăng nhập' })).toHaveAttribute('href', '/login')
        expect(authService.exchangeOAuthTicket).not.toHaveBeenCalled()
    })

    it('vé hết hạn → báo hết hạn', async () => {
        vi.mocked(authService.exchangeOAuthTicket).mockRejectedValue(new Error('400'))
        renderAt('#ticket=expired_ticket_1')
        expect(await screen.findByRole('alert')).toHaveTextContent('Phiên đăng nhập đã hết hạn')
        expect(useAuthStore.getState().user).toBeNull()
    })
})
