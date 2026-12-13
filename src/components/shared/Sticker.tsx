// Sticker con lười vàng (màu gốc, không đổi theo theme). File: public/stickers/sloth-<name>.webp
// Hình trang trí: alt="" — nội dung đã có ở chữ đi kèm. Xem DESIGN.md › Thương hiệu & minh họa.

export const STICKERS = [
    'empty',       // nằm võng + đồng hồ cát — chưa có dữ liệu, đang chờ
    'not-found',   // kính lúp + biển 404 — tìm không thấy
    'error',       // máy hỏng 500 — lỗi tải / lỗi hệ thống
    'warning',     // biển cảnh báo — toast lỗi, cảnh báo
    'building',    // mũ bảo hộ — sắp ra mắt
    'face',        // mặt cười + đồng xu — thông báo chung
    'sleeping',    // ngủ đêm — trống, không có gì cần làm
    'money-tree',  // võng dưới cây tiền — thu nhập thụ động, tiết kiệm
    'rich',        // đội vương miện trên đống xu — Premium, nâng cấp
    'growing',     // tưới cây tiền — mục tiêu đang tiến triển
    'trophy',      // cúp + heo đất — đạt mục tiêu, đánh giá
    'thumbs-up',   // giơ ngón cái — toast thành công
    'celebrate',   // tiệc — chúc mừng
    'sad',         // khóc ôm hũ xu — vượt ngân sách, tin buồn
    'confused',    // gãi đầu + dấu hỏi — chưa hiểu / AI không đọc được
    'budgeting',   // hũ xu + máy tính — danh mục, ngân sách
    'saving',      // bỏ xu vào heo đất — để dành
    'welcome',     // thảm WELCOME — chào mừng, đăng ký
    'chill',       // ngồi trên mây — mọi thứ ổn, không có cảnh báo
    'bell',        // chuông — thông báo
    'beach',       // nằm biển + rương vàng — tự do tài chính (FIRE)
    'spending',    // cầm thẻ, tiền bay — chi tiêu
    'broke',       // ví trống — hết tiền, chưa có nguồn tiền
    'app-icon',    // ô vuông bo góc — biểu tượng ứng dụng / favicon
] as const

export type StickerName = (typeof STICKERS)[number]

const SIZES = { xs: 'h-11 w-11', sm: 'h-14 w-14', md: 'h-20 w-20 sm:h-24 sm:w-24', lg: 'h-28 w-28 sm:h-32 sm:w-32' } as const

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
