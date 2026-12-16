# DESIGN.md — Bento linh hoạt

Hệ thiết kế của Finance Tracker. Mọi màn hình mới phải theo file này.
Token nằm ở `src/styles/themes.css`; Tailwind ánh xạ qua `tailwind.config.ts`.

## Ý tưởng

Bảng điều khiển dạng **lưới ô (bento)**: nền xám ấm, ô trắng bo tròn lớn, số tiền to và đậm,
và **chỉ một ô màu nhấn** trên mỗi màn hình. Ô nhấn luôn dành cho điều quan trọng nhất
với hành trình tự do tài chính (mặc định: "Quỹ tự do" — tỷ lệ tiết kiệm so với mục tiêu).

Người dùng tự chọn (lưu ở `useAppearance`, `src/stores/appearanceStore.ts`):

- **Theme** (5 bảng màu) — đổi màu nhấn và màu "mực" cho nút/link. Mọi gói.
- **Sáng/Tối** — công tắc `SchemeSwitch` trong menu tài khoản (và Cài đặt › Giao diện). Mọi gói.
- **Ngôn ngữ (VI/EN)** — `LanguageSwitch` trong menu tài khoản, Cài đặt › Giao diện và trang đăng nhập/đăng ký.
  Từ điển ở `src/i18n/vi.ts` (gốc) + `en.ts`; trong component dùng `useT()`. Tiền luôn là VND.
- **Thanh trên cùng** — chỉ có logo · chuông · `AccountMenu` (avatar). Menu tài khoản là popover
  (không phải `role="menu"` vì có công tắc bên trong): ngôn ngữ, chế độ tối, cài đặt, đăng xuất.
  Lần đầu theo cài đặt của hệ điều hành.
- **Thành phần trang chủ** — bật/tắt và sắp xếp. **Chỉ Premium**.

Chỉ có một giao diện đầy đủ (bỏ chế độ Đơn giản/Nâng cao từ 12/2026).

## Bảng màu

Neutral dùng chung cho mọi theme:

| Token | Giá trị | Dùng cho |
|---|---|---|
| `surface-muted` | `#ECEDEA` | Nền trang (canvas), hover nhẹ |
| `surface` | `#FFFFFF` | Ô/thẻ |
| `surface-border` | `#DCDED8` | Viền mảnh |
| `text-primary` | `#151815` | Chữ chính, số tiền |
| `text-secondary` | `#474B45` | Chữ phụ |
| `text-muted` | `#62665F` | Nhãn, chú thích (vẫn đạt AA trên nền canvas) |

Mỗi theme định nghĩa 6 biến:

| Biến | Tailwind | Vai trò |
|---|---|---|
| `--accent` | `bg-accent` | Màu ô nhấn, chip nổi bật. **Không dùng làm màu chữ trên nền trắng.** |
| `--on-accent` | `text-accent-on` | Chữ trên ô nhấn |
| `--ink` | `primary-500/600` | Nền nút chính, link, tab đang chọn |
| `--ink-strong` | `primary-700` | Hover/active của nút chính |
| `--tint` | `primary-50` | Nền badge, vùng chọn nhạt |
| `--tint-strong` | `primary-100` | Nền badge đậm hơn |

| Theme | `data-theme` | Accent | Ink |
|---|---|---|---|
| Chanh (mặc định) | `chanh` | `#C6F36B` | `#1F3D12` |
| Trời | `troi` | `#8FD3FF` | `#0B3A5B` |
| Đào | `dao` | `#FFB4A2` | `#7A2E1D` |
| Oải hương | `oaihuong` | `#D7C4FF` | `#3F2C7A` |
| Nắng | `nang` | `#FFD86B` | `#5C4300` |

Màu trạng thái giữ cố định (không theo theme) để ý nghĩa luôn rõ: `success-*` xanh lá, `danger-*` đỏ.
Thu nhập dùng `text-success-600`, chi tiêu dùng `text-danger-600`.

**Độ tương phản**: test `src/test/styles/themes.test.ts` kiểm tra mọi cặp chữ/nền đạt WCAG AA (4.5:1).
Thêm hoặc sửa theme thì test phải xanh.

## Chữ

- Font: **Plus Jakarta Sans** (400, 500, 700), có tiếng Việt. Fallback `system-ui`.
- Số tiền: `font-bold tabular-nums tracking-tight`. Số chính của ô: `text-3xl` (mobile) / `text-4xl` (desktop).
- Định dạng tiền: `formatVND` → `185.000 ₫`. `formatCompactVND` (`16,2tr`) chỉ dùng cho nhãn biểu đồ/minh họa.
- Viết hoa đầu câu, không viết HOA toàn bộ, không dùng emoji trong UI mới.

## Bố cục & hình khối

- Canvas `bg-surface-muted`, khoảng cách lưới `gap-3` (mobile) / `gap-4` (desktop).
- Ô: `bg-surface rounded-3xl p-5`, không đổ bóng, không gradient. Ô nhấn: `bg-accent text-accent-on`.
- Nút chính: `bg-primary-500 text-white rounded-full`. Nút phụ: viền `border-surface-border rounded-full`.
- Lưới: 1 cột (mobile) → 2 cột (tablet) → 4 cột (desktop); ô có thể chiếm 1, 2 hoặc 4 cột.

## Chế độ tối

- `data-scheme="dark"` trên `<html>`; token tối nằm cuối `src/styles/themes.css` (có test contrast AA).
- Màu success/danger là biến CSS (`--success-*`, `--danger-*`) — **không** dùng mã màu cứng mới.
- `primary-500/600/700` vừa là nền nút (chữ trắng) vừa là màu chữ link → ở chế độ tối,
  `text-primary-*` được đổi sang `var(--accent)` bằng CSS. Không dùng `bg-white`, dùng `bg-surface`.

## Trang chủ: thành phần (widget)

Danh sách và gói tối thiểu ở `src/lib/dashboardWidgets.ts`; `resolveDashboardLayout()` quyết định phần nào hiện:

- Free/Plus: luôn bố cục mặc định, **chỉ hiện phần gói đó được dùng** — không có ô khóa trên trang chủ
  (lời mời nâng cấp để ở trang Bảng giá/Cài đặt).
- Premium: bật/tắt + đổi thứ tự ở Cài đặt › Giao diện (`DashboardLayoutEditor`), lưu ở `localStorage "dashboard-layout"`.
- Widget `half` (Nguồn tiền, Chi nhiều nhất) đứng cạnh nhau từ `xl`; đứng lẻ thì chiếm cả hàng.
- Thêm widget mới: thêm vào `DASHBOARD_WIDGETS` + `render` trong `Dashboard.tsx`; bản lưu cũ tự thêm widget mới vào cuối.

**Nhập nhanh bằng AI** (`AIQuickEntry`, gói Plus): gõ, nói (Web Speech API, `vi-VN`) hoặc gửi ảnh hóa đơn (≤ 5MB).
Kết quả AI chỉ **điền sẵn** form Thêm giao dịch (`prefill`), người dùng xác nhận rồi mới lưu.
Ảnh cần endpoint backend `POST /api/ai/parse-receipt` `{ imageBase64, mimeType, geminiApiKey }` (chưa có).

## Responsive (đã kiểm bằng Playwright ở 375 / 768 / 1024 / 1440)

- Sidebar: chỉ icon ở `md`, đầy đủ ở `lg+`. Mobile dùng BottomNav.
- Lưới 3 cột số liệu chỉ từ `lg`; 2 cột widget chỉ từ `xl`. Dưới đó xếp dọc.
- Mọi phần tử `flex-1` chứa chữ phải có `min-w-0` (nếu không sẽ tràn ngang).
- Nút chỉ hiện khi hover phải thêm `[@media(hover:none)]:opacity-100` cho màn cảm ứng.
- Vùng bấm tối thiểu 32px trên mobile.

## Trang Đăng nhập / Đăng ký

- Dùng `components/auth/AuthLayout`: form trên nền trắng bên trái, ô `bg-accent` có minh họa Bento bên phải
  (chỉ từ `lg`; dưới đó là dải accent nhỏ ở đầu trang).
- Animation: `Reveal` (hiện dần lần lượt) và `animate-float` (trôi nhẹ), luôn đặt sau `motion-safe:`.
- `SocialLoginButtons` (Google/Apple/Facebook) hiện chỉ báo "sắp ra mắt"; khi có OAuth ở backend thì sửa `onClick` tại đó.

## Thương hiệu & minh họa (sticker con lười)

- Tên: **lazier's FIRE** (FIRE = Financial Independence, Retire Early). Logo: `BrandLogo` (`components/shared`),
  hình ở `public/brand/` — con lười **giữ màu gốc** ở mọi theme; chữ logo dùng `--brand-ink` (theo theme khi sáng, chữ sáng khi tối).
- `lazier-mark.png` hiện được cắt tạm từ ảnh tham khảo (137×119) → cần bản PNG/SVG nền trong suốt ≥ 512px để nét trên màn retina.
- Sticker: **một bộ màu gốc** (~24 tư thế), không làm 5 bản màu. Màu theme nằm ở ô nền phía sau sticker, không ở sticker.
- Mỗi màn hình **tối đa một sticker lớn** (giống quy tắc một ô accent). Chỗ đặt:
  trạng thái trống, trang lỗi 404/500, chào mừng/onboarding, đạt mục tiêu (Quỹ tự do), ô Tủ đồ nhà trống, chúc mừng sau khi lưu.
- File: WebP nền trong suốt, 512×512, ≤ 40KB, tên theo **mục đích** (`empty-transactions.webp`, `error-404.webp`, `goal-reached.webp`),
  không theo số thứ tự trong bảng; `alt=""` khi chỉ để trang trí.

## Bôi đen & sao chép

Nội dung app không cho bôi đen/sao chép (`src/index.css`); ô nhập liệu vẫn bình thường.
Mã cần sao chép (mã mời, mã đơn hàng) dùng class `select-all` hoặc `select-text`.

## Xung đột class Tailwind

Tailwind **không** ưu tiên class viết sau trong `className`. Vì vậy:

- Không ghép `DS.inputBase + ' w-28'` (đã có `w-full`) → dùng `DS.selectBase + ' w-28'`.
- Không ghép `DS.card` với padding khác (`p-2`) → viết class riêng.
- Component nhận `className` để ẩn/hiện thì không đặt `display` trong class gốc (xem `SchemeSwitch`/`className`).

## Chạy frontend không cần backend

`npm run dev:mock` → http://localhost:5174, mật khẩu bất kỳ. Tài khoản mặc định là **Premium**;
email bắt đầu bằng `free` → gói Free, `plus` → gói Plus (để xem giao diện từng gói).
Dữ liệu giả ở `src/mocks/mockAdapter.ts` (chỉ nạp khi `VITE_MOCK_API=true`, không có trong bản build).

## Không làm

- Không dùng màu Tailwind cứng (`bg-blue-500`, `text-slate-400`…) trong code mới — dùng token.
- Không đặt chữ màu `accent` trên nền trắng (không đủ tương phản).
- Không gradient, không shadow đậm, không quá một ô nhấn mỗi màn hình.
