import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AccountMenu } from '@/components/layout/AccountMenu'
import { useAuthStore } from '@/stores/authStore'
import { useLocale } from '@/i18n'

const renderMenu = () =>
    render(
        <QueryClientProvider client={new QueryClient()}>
            <MemoryRouter>
                <div>
                    <AccountMenu />
                    <p>bên ngoài</p>
                </div>
            </MemoryRouter>
        </QueryClientProvider>,
    )

const trigger = () => screen.getByRole('button', { name: /Minh/ })

describe('AccountMenu (phương án A)', () => {
    beforeEach(() => {
        useLocale.getState().setLocale('vi')
        useAuthStore.setState({ user: { email: 'minh@example.com', firstName: 'Minh', planId: 'PREMIUM' } })
    })

    it('đóng sẵn; bấm avatar mở menu có ngôn ngữ, chế độ tối, cài đặt, đăng xuất', () => {
        renderMenu()
        expect(trigger()).toHaveAttribute('aria-expanded', 'false')
        expect(screen.queryByRole('group', { name: 'Tài khoản' })).not.toBeInTheDocument()

        fireEvent.click(trigger())

        expect(trigger()).toHaveAttribute('aria-expanded', 'true')
        expect(screen.getByRole('radiogroup', { name: 'Ngôn ngữ' })).toBeInTheDocument()
        expect(screen.getByRole('switch', { name: 'Chế độ tối' })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Cài đặt' })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Đăng xuất' })).toBeInTheDocument()
        expect(screen.getByText('💎 Premium')).toBeInTheDocument()
    })

    it('Esc đóng menu và trả focus về avatar', () => {
        renderMenu()
        fireEvent.click(trigger())
        fireEvent.keyDown(document, { key: 'Escape' })
        expect(screen.queryByRole('group', { name: 'Tài khoản' })).not.toBeInTheDocument()
        expect(trigger()).toHaveFocus()
    })

    it('bấm ra ngoài thì đóng, bấm bên trong thì không', () => {
        renderMenu()
        fireEvent.click(trigger())
        fireEvent.pointerDown(screen.getByRole('radiogroup', { name: 'Ngôn ngữ' }))
        expect(screen.getByRole('group', { name: 'Tài khoản' })).toBeInTheDocument()

        fireEvent.pointerDown(screen.getByText('bên ngoài'))
        expect(screen.queryByRole('group', { name: 'Tài khoản' })).not.toBeInTheDocument()
    })

    it('đổi sang English ngay trong menu, menu vẫn mở và đổi chữ', () => {
        renderMenu()
        fireEvent.click(trigger())
        fireEvent.click(screen.getByRole('radio', { name: 'English' }))

        expect(useLocale.getState().locale).toBe('en')
        expect(screen.getByRole('group', { name: 'Account' })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Log out' })).toBeInTheDocument()
    })
})
