// Sticker con lười vàng (màu gốc, không đổi theo theme). File: public/stickers/sloth-<name>.webp
// Hình trang trí: alt="" — nội dung đã có ở chữ đi kèm. Xem DESIGN.md › Thương hiệu & minh họa.

export const STICKERS = [
    'empty',       // nằm võng + đồng hồ cát — chưa có dữ liệu
    'not-found',   // kính lúp + biển 404 — tìm không thấy
    'error',       // máy hỏng 500 — lỗi tải / lỗi hệ thống
    'warning',     // biển cảnh báo — toast lỗi, cảnh báo
    'building',    // mũ bảo hộ — sắp ra mắt
    'face',        // mặt cười + đồng xu — thông báo chung
    'sleeping',    // ngủ đêm — trống, không có gì cần làm
    'money-tree',  // cây tiền — thu nhập, tiết kiệm
    'rich',        // nằm trên đống xu — Premium, nâng cấp
    'growing',     // tưới cây — mục tiêu
    'trophy',      // cúp + heo đất — đạt mục tiêu, đánh giá
    'thumbs-up',   // giơ ngón cái — toast thành công
    'celebrate',   // tiệc — chúc mừng
] as const

export type StickerName = (typeof STICKERS)[number]

const SIZES = { xs: 'h-11 w-11', sm: 'h-14 w-14', md: 'h-24 w-24', lg: 'h-32 w-32' } as const

interface StickerProps {
    name: StickerName
    size?: keyof typeof SIZES
    className?: string
}

export const Sticker = ({ name, size = 'md', className = '' }: StickerProps) => (
    <img
        src={`/stickers/sloth-${name}.webp`}
        alt=""
        aria-hidden="true"
        draggable={false}
        loading={size === 'xs' ? 'eager' : 'lazy'}
        decoding="async"
        className={`${SIZES[size]} shrink-0 select-none object-contain ${className}`}
    />
)
