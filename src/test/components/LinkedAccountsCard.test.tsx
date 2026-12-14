import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { LinkedAccountsCard } from '@/components/settings/LinkedAccountsCard'
import { userService } from '@/services/userService'

vi.mock('@/services/userService', () => ({
    userService: { getLinkedAccounts: vi.fn(), unlinkAccount: vi.fn() },
}))
vi.mock('@/lib/toast', () => ({ notify: { success: vi.fn(), error: vi.fn() } }))

const wrap = () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    return render(<QueryClientProvider client={qc}><LinkedAccountsCard /></QueryClientProvider>)
}
const google = { provider: 'google' as const, email: 'minh@x.vn', linkedAt: '2026-11-02T09:00:00' }

describe('LinkedAccountsCard', () => {
    beforeEach(() => vi.clearAllMocks())

    it('chưa có mật khẩu và chỉ còn 1 liên kết → không cho gỡ', async () => {
        vi.mocked(userService.getLinkedAccounts).mockResolvedValue({ hasPassword: false, availableProviders: ['google', 'apple'], identities: [google] })
        wrap()
        expect(await screen.findByRole('button', { name: 'Gỡ liên kết' })).toBeDisabled()
        expect(screen.getAllByText('Đặt mật khẩu trước khi gỡ cách đăng nhập cuối cùng').length).toBeGreaterThan(0)
        expect(screen.getByText('Chưa liên kết')).toBeInTheDocument() // Apple
    })

    it('có mật khẩu → bấm 2 lần mới gỡ', async () => {
        vi.mocked(userService.getLinkedAccounts).mockResolvedValue({ hasPassword: true, availableProviders: ['google'], identities: [google] })
        vi.mocked(userService.unlinkAccount).mockResolvedValue({ hasPassword: true, availableProviders: ['google'], identities: [] })
        wrap()
        fireEvent.click(await screen.findByRole('button', { name: 'Gỡ liên kết' }))
        expect(userService.unlinkAccount).not.toHaveBeenCalled()
        fireEvent.click(screen.getByRole('button', { name: 'Bấm lần nữa để gỡ' }))
        await vi.waitFor(() => expect(userService.unlinkAccount).toHaveBeenCalledWith('google', expect.anything()))
        expect(await screen.findByText('Chưa liên kết')).toBeInTheDocument()
    })
})
