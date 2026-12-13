import { isValidElement } from 'react'
import { Toaster, ToastBar, type ToastType } from 'react-hot-toast'
import { Sticker, type StickerName } from './Sticker'

// Toast dùng sticker con lười làm icon, theo loại toast.
// Muốn hình khác: toast('...', { icon: <Sticker name="building" size="xs" /> }).
const TYPE_STICKER: Record<ToastType, StickerName> = {
    success: 'thumbs-up',
    error: 'warning',
    loading: 'empty',
    blank: 'face',
    custom: 'face',
}

// Nạp sẵn ảnh để icon có ngay khi toast hiện (toast chỉ sống vài giây)
if (typeof window !== 'undefined') {
    for (const name of new Set([...Object.values(TYPE_STICKER), 'building'])) {
        new Image().src = `/stickers/sloth-${name}.webp`
    }
}

export const AppToaster = () => (
    <Toaster
        position="top-right"
        gutter={10}
        toastOptions={{
            duration: 3000,
            // Màu lấy từ biến theme → tự đúng ở chế độ tối
            style: {
                animation: 'toastEnter 0.3s ease forwards',
                background: 'var(--surface)',
                color: 'var(--text-primary)',
                border: '1px solid var(--surface-border)',
                borderRadius: '20px',
                padding: '10px 16px 10px 10px',
                minHeight: '68px',
                maxWidth: '420px',
                fontSize: '14px',
                fontWeight: 500,
                boxShadow: '0 10px 30px -12px rgb(0 0 0 / 0.35)',
            },
            error: { duration: 4000 },
        }}
    >
        {t => (
            <ToastBar toast={t}>
                {({ message }) => (
                    <>
                        {isValidElement(t.icon)
                            ? t.icon
                            : (
                                <Sticker
                                    name={TYPE_STICKER[t.type]}
                                    size="xs"
                                    className={t.type === 'loading' ? 'motion-safe:animate-pulse' : ''}
                                />
                            )}
                        {message}
                    </>
                )}
            </ToastBar>
        )}
    </Toaster>
)
