import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import toast from 'react-hot-toast'
import { SocialLoginButtons } from '@/components/auth/SocialLoginButtons'

vi.mock('react-hot-toast', () => ({ default: vi.fn() }))

describe('SocialLoginButtons', () => {
    beforeEach(() => vi.mocked(toast).mockClear())

    it('hiện 3 nút Google, Apple, Facebook có tên cho trình đọc màn hình', () => {
        render(<SocialLoginButtons label="hoặc tiếp tục với" />)
        for (const name of ['Google', 'Apple', 'Facebook']) {
            expect(screen.getByRole('button', { name: `Tiếp tục với ${name}` })).toBeInTheDocument()
        }
    })

    it('bấm nút chỉ báo "sắp ra mắt", không gửi form', () => {
        const onSubmit = vi.fn((e: { preventDefault: () => void }) => e.preventDefault())
        render(<form onSubmit={onSubmit}><SocialLoginButtons label="hoặc tiếp tục với" /></form>)

        fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục với Apple' }))

        expect(toast).toHaveBeenCalledWith(
            'Đăng nhập với Apple sắp ra mắt',
            expect.objectContaining({ id: 'social-coming-soon' }),
        )
        expect(onSubmit).not.toHaveBeenCalled()
    })
})
