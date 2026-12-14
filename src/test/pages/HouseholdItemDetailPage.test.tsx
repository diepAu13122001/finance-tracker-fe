import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import type { HouseholdItemResponse } from '@/types/household'
import { useLocale } from '@/i18n'

const item: HouseholdItemResponse = {
    id: 'item-1',
    name: 'Kem chống nắng',
    brand: null,
    category: 'SKINCARE',
    aiCategory: null,
    price: 250000,
    purchaseDate: '2026-11-01',
    expiryDate: null,
    quantity: 1,
    unit: 'tuýp',
    status: 'IN_USE',
    notifyBeforeDays: 7,
    notes: null,
    createdAt: '2026-11-01T00:00:00',
    daysUntilExpiry: null,
    expiringSoon: false,
    expired: false,
}

const mutateAsync = vi.fn().mockResolvedValue(undefined)

vi.mock('@/hooks/useHousehold', () => ({
    useHouseholdItem: () => ({ data: item, isLoading: false }),
    useUpdateItemStatus: () => ({ mutateAsync, isPending: false }),
    useDeleteHouseholdItem: () => ({ mutateAsync: vi.fn(), isPending: false }),
    useRestockPrediction: () => ({ data: undefined }),
    useItemReviews: () => ({ data: [] }),
}))

// Thay hai hộp thật bằng bản giả để chỉ kiểm tra trang có mở/đóng chúng không
vi.mock('@/components/household/AddItemModal', () => ({
    AddItemModal: ({ isOpen, editingItem, onClose }: { isOpen: boolean; editingItem: HouseholdItemResponse | null; onClose: () => void }) =>
        isOpen ? <div role="dialog" aria-label="hộp sửa">{editingItem?.name}<button onClick={onClose}>đóng sửa</button></div> : null,
}))
vi.mock('@/components/household/ReviewModal', () => ({
    ReviewModal: ({ item: reviewed, onClose }: { item: HouseholdItemResponse | null; onClose: () => void }) =>
        reviewed ? <div role="dialog" aria-label="hộp đánh giá">{reviewed.name}<button onClick={onClose}>đóng đánh giá</button></div> : null,
}))

const { default: HouseholdItemDetailPage } = await import('@/pages/HouseholdItemDetailPage')

const renderPage = () =>
    render(
        <MemoryRouter initialEntries={['/household/item-1']}>
            <Routes>
                <Route path="/household/:id" element={<HouseholdItemDetailPage />} />
            </Routes>
        </MemoryRouter>,
    )

describe('HouseholdItemDetailPage — các nút mở hộp', () => {
    beforeEach(() => {
        useLocale.getState().setLocale('vi')
        mutateAsync.mockClear()
    })

    it('bấm Sửa mở hộp sửa với đúng sản phẩm, đóng được', () => {
        renderPage()
        expect(screen.queryByRole('dialog')).toBeNull()
        fireEvent.click(screen.getByRole('button', { name: 'Sửa' }))
        const dialog = screen.getByRole('dialog', { name: 'hộp sửa' })
        expect(dialog).toHaveTextContent('Kem chống nắng')
        fireEvent.click(screen.getByText('đóng sửa'))
        expect(screen.queryByRole('dialog')).toBeNull()
    })

    it('bấm "Đánh giá sản phẩm này" mở hộp đánh giá', () => {
        renderPage()
        fireEvent.click(screen.getByRole('button', { name: /Đánh giá sản phẩm này/ }))
        expect(screen.getByRole('dialog', { name: 'hộp đánh giá' })).toHaveTextContent('Kem chống nắng')
        fireEvent.click(screen.getByText('đóng đánh giá'))
        expect(screen.queryByRole('dialog')).toBeNull()
    })

    it('bấm "Đã hết — Đánh giá" đổi trạng thái rồi mở hộp đánh giá', async () => {
        renderPage()
        fireEvent.click(screen.getByRole('button', { name: /Đã hết — Đánh giá/ }))
        expect(mutateAsync).toHaveBeenCalledWith({ id: 'item-1', status: 'FINISHED' })
        await waitFor(() => expect(screen.getByRole('dialog', { name: 'hộp đánh giá' })).toBeInTheDocument())
    })
})
