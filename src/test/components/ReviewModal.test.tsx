import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import type { HouseholdItemResponse } from '@/types/household'
import { useLocale } from '@/i18n'

const saveAsync = vi.fn().mockResolvedValue(undefined)
const deleteAsync = vi.fn().mockResolvedValue(undefined)
vi.mock('@/hooks/useHousehold', () => ({
    useSaveReview: () => ({ mutateAsync: saveAsync, isPending: false }),
    useDeleteReview: () => ({ mutateAsync: deleteAsync, isPending: false }),
}))

const { ReviewModal } = await import('@/components/household/ReviewModal')

const base: HouseholdItemResponse = {
    id: 'i1', name: 'Dầu ăn', brand: null, category: 'FOOD', aiCategory: null, price: null, purchaseDate: null,
    expiryDate: null, quantity: null, unit: null, status: 'FINISHED', notifyBeforeDays: 7, notes: null,
    createdAt: '2026-12-01T00:00:00', daysUntilExpiry: null, expiringSoon: false, expired: false,
}
const reviewed: HouseholdItemResponse = {
    ...base,
    myReview: { id: 'r1', rating: 4, reviewText: 'Chiên không khét', wouldBuyAgain: true, reviewedAt: '2026-12-02T00:00:00', updatedAt: null, reviewerName: 'Minh', mine: true },
}

describe('ReviewModal — xem lại và sửa đánh giá', () => {
    beforeEach(() => { useLocale.getState().setLocale('vi'); saveAsync.mockClear(); deleteAsync.mockClear() })

    it('mở lại thấy đánh giá đã lưu (sao, ghi chú, có mua lại)', () => {
        render(<ReviewModal item={reviewed} onClose={() => {}} />)
        expect(screen.getByRole('dialog', { name: 'Sửa đánh giá' })).toBeInTheDocument()
        expect(screen.getByDisplayValue('Chiên không khét')).toBeInTheDocument()
        expect(screen.getByRole('button', { name: '4 sao' })).toHaveAttribute('aria-pressed', 'true')
        expect(screen.getByRole('button', { name: 'Có, sẽ mua lại' })).toHaveAttribute('aria-pressed', 'true')
    })

    it('sửa ghi chú rồi lưu → gửi nội dung mới', async () => {
        const onClose = vi.fn()
        render(<ReviewModal item={reviewed} onClose={onClose} />)
        fireEvent.change(screen.getByDisplayValue('Chiên không khét'), { target: { value: 'Hơi đắt' } })
        fireEvent.click(screen.getByRole('button', { name: '2 sao' }))
        fireEvent.click(screen.getByRole('button', { name: 'Lưu đánh giá' }))
        await waitFor(() => expect(saveAsync).toHaveBeenCalledWith({ id: 'i1', req: { rating: 2, reviewText: 'Hơi đắt', wouldBuyAgain: true } }))
        expect(onClose).toHaveBeenCalled()
    })

    it('xóa cần bấm hai lần', async () => {
        render(<ReviewModal item={reviewed} onClose={() => {}} />)
        fireEvent.click(screen.getByRole('button', { name: 'Xóa đánh giá' }))
        expect(deleteAsync).not.toHaveBeenCalled()
        fireEvent.click(screen.getByRole('button', { name: 'Bấm lần nữa để xóa' }))
        await waitFor(() => expect(deleteAsync).toHaveBeenCalledWith('i1'))
    })

    it('chưa có đánh giá → hộp viết mới, không có nút xóa', () => {
        render(<ReviewModal item={base} onClose={() => {}} />)
        expect(screen.getByRole('dialog', { name: 'Đánh giá sản phẩm' })).toBeInTheDocument()
        expect(screen.queryByRole('button', { name: 'Xóa đánh giá' })).toBeNull()
    })
})
