# UI/UX & Design Guidelines

Chuẩn thiết kế giao diện (design system), typography, form vocabulary và mobile
contract áp dụng cho **King Express Bus Frontend**.

> **Nguồn sự thật cho giá trị token là `src/app/globals.css`** (khối `@theme inline`
> và `@layer utilities`). Tài liệu này mô tả *vai trò* và *quy tắc sử dụng* token,
> không sao chép toàn bộ bảng giá trị — tránh lặp lại tình trạng tài liệu lệch code.

---

## 1. Tokens & Theme Foundations

### 1.1. Color roles

| Nhóm | Token | Vai trò |
|---|---|---|
| Brand | `--color-brand-50` → `--color-brand-900` | Thang vàng/cam. Neo thương hiệu là `--color-brand-500: #FFC900`; `--color-brand-600: #FF9B00` dùng cho hover và viền focus |
| Accent | `--color-accent*` | Vàng chanh `#FFE100` cho điểm nhấn phụ |
| Surface | `--color-surface` | Nền card / panel |
| Surface | `--color-page` | Nền trang (kem `#FFFDF7`, không phải trắng hay xám lạnh) |
| Surface | `--color-panel` | Nền ô phụ / nền input mặc định |
| Line | `--color-line`, `--color-line-strong` | Viền phân tách và viền nhấn (tông kem, không phải slate) |
| Text | `--color-ink`, `--color-muted` | Chữ chính và chữ phụ |
| Contrast | `--color-contrast-800/900`, `--color-navy-*` | Nền tối cho hero và footer |
| Functional | `--color-pickup` (`#10B981`), `--color-dropoff` (`#EF4444`) | Điểm đón (xanh) và điểm trả (đỏ) trên sơ đồ lộ trình |
| Functional | `--color-info`, `--color-warn` | Trạng thái thông báo |

Không có token `danger`/`success` riêng — dùng `--color-dropoff` / `--color-pickup`
cho ngữ nghĩa lỗi/thành công, hoặc utility Tailwind (`text-rose-600`) cho thông báo
lỗi form.

### 1.2. Typography

- `--font-sans` và `--font-display`: **Be Vietnam Pro** — dùng cho toàn bộ body,
  tiêu đề, nhãn và nút.
- `--font-header`: **Manrope** — dành cho số liệu và bảng dữ liệu.
- Cả hai font nạp qua `@fontsource` với đầy đủ subset tiếng Việt.

### 1.3. Radius & Elevation

- `--radius-sm` / `--radius-DEFAULT` / `--radius-control` / `--radius-panel`: **2px**.
  Hệ thống góc bo sắc nét — không dùng góc bo mềm.
- `--shadow-card`: `0 8px 24px -12px rgba(4, 17, 31, 0.20)` — bóng đổ sâu, khuếch tán.
- `--shadow-soft`: `none`.

---

## 2. Component & Class Vocabulary (`ksb-*`)

Client dùng **duy nhất** tiền tố `ksb-*`. Không thêm `kx-*` hay bất kỳ tiền tố song song nào.

| Class | Định nghĩa thực tế |
|---|---|
| `.ksb-container` | `mx-auto w-full max-w-7xl px-4` |
| `.ksb-section` | `py-8 md:py-10 lg:py-12` |
| `.ksb-section-compact` | `py-5` |
| `.ksb-section-hero` | `py-10 md:py-12 lg:py-14` |
| `.ksb-section-label` | `text-[0.78rem] font-extrabold tracking-wide text-brand-800` |
| `.ksb-panel` / `.ksb-surface` | `rounded-panel border border-line bg-surface` |
| `.ksb-panel-strong` | Như `.ksb-panel` + `border-line-strong` |
| `.ksb-card` | Panel có transition và `hover:border-brand-600/50` |
| `.ksb-btn-primary` | `min-h-[44px]` + `bg-brand-500 text-ink hover:bg-brand-600` |
| `.ksb-btn-secondary` | `min-h-[44px]` + viền `brand-600/30`, nền surface, chữ `brand-800` |
| `.ksb-price` | `text-brand-700` + `font-variant-numeric: tabular-nums` |
| `.ksb-form-control` | `min-h-[46px]`, nền `panel`, viền `line-strong`, focus ring `rgba(255,155,0,0.24)` |
| `.ksb-badge` | Chip nhỏ nền `panel`, viền `line` |

---

## 3. Page Shell Recipe

```jsx
<main className="bg-page text-ink ksb-page-has-action-bar">
  {/* 1. Hero (tùy chọn) */}
  <section className="ksb-section-hero">
    <div className="ksb-container">
      <p className="ksb-section-label text-brand-300">Nhãn mục</p>
      <h1 className="font-display text-3xl font-extrabold md:text-5xl">
        Tiêu đề trang
      </h1>
    </div>
  </section>

  {/* 2. Nội dung chính */}
  <section className="ksb-container ksb-section">
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="ksb-panel p-5 md:p-6">...</div>
      <aside className="space-y-4">...</aside>
    </div>
  </section>
</main>
```

Chỉ thêm `.ksb-page-has-action-bar` khi trang thực sự có action bar sticky.

---

## 4. Form Vocabulary & Controls

Bộ primitive tại `src/components/client/form/` và `src/components/client/date-picker.jsx`:

1. **`Field`** — `<Field label htmlFor error hint required>`
   Đóng gói label, dấu bắt buộc `*`, hint, và thông báo lỗi với `role="alert"`.
   **Mọi control có thể sinh lỗi validation phải nằm trong `Field`** — kể cả
   `NumberStepper`; nếu không, `errors.*` sẽ được gán nhưng không bao giờ hiển thị.
2. **`TextInput`, `SelectInput`, `TextareaInput`**
   Kế thừa `.ksb-form-control`, hỗ trợ `forwardRef`, tự gắn `aria-invalid` khi có lỗi.
3. **`ClientDatePicker` / `ClientDateRangePicker`**
   Dựng trên `react-day-picker` với `tone="client"`.
   Desktop (`md+`) mở dạng Popover; mobile mở dạng bottom sheet qua `ResponsiveDateSurface`.
   Trigger (`DateFieldShell`) **bắt buộc là `forwardRef` và spread props còn lại**
   xuống `<button>` — Radix `PopoverTrigger asChild` cần ref thật để neo vị trí và
   để `DismissableLayer` phân biệt click trong/ngoài.
4. **`NumberStepper`**
   Nút bấm ≥ 44×44px. `max` chỉ chặn tại thời điểm bấm, nên khi trần thay đổi
   (đổi loại phòng, đổi số phòng) phải clamp lại state — xem `hotel-booking-form.jsx`.

### 4.1. Ngày và múi giờ

Dùng `todayIso()` trong `src/utils/client-format.js` cho mọi giá trị "hôm nay"
render trong SSR (giá trị mặc định, cận `min`). Hàm này chốt theo múi giờ
`Asia/Ho_Chi_Minh` nên server và client luôn ra cùng kết quả. **Không** dùng
`toIsoDate(new Date())` cho mục đích này — nó đọc giờ local của host và gây
hydration mismatch khi server chạy UTC.

---

## 5. Mobile Contract & Responsive Invariants

### 5.1. Z-Index Scale

Thang duy nhất, khai báo tại `@theme inline` trong `globals.css` và phơi ra dưới
dạng utility cùng tên:

| Utility | Token | Giá trị | Dùng cho |
|---|---|---|---|
| `.z-elevated` | `--z-index-elevated` | `10` | Element nổi trong mặt phẳng trang |
| `.z-search` | `--z-index-search` | `20` | Search bar và dropdown gợi ý |
| `.z-header` | `--z-index-header` | `40` | Header cố định |
| `.z-header-menu` | `--z-index-header-menu` | `45` | Mega menu của header |
| `.z-action-bar` | `--z-index-action-bar` | `55` | Action bar sticky trên mobile |
| `.z-drawer` | `--z-index-drawer` | `60` | Drawer và backdrop |
| `.z-modal` | `--z-index-modal` | `70` | Dialog / bottom sheet / date sheet |
| `.z-popover` | `--z-index-popover` | `75` | Popover Radix |
| `.z-alert` | `--z-index-alert` | `80` | Toast và alert |

Không tồn tại `z-nav`, `z-toast` hay `z-admin`. Không đặt `z-index` bằng số thô
trong JSX — luôn dùng utility ở trên.

### 5.2. Safe-Area & Viewport

- Viewport khai báo `viewportFit: "cover"` tại root layout.
- Thanh sticky dưới đáy dùng `.ksb-safe-bottom`
  (`padding-bottom: max(0.75rem, env(safe-area-inset-bottom))`).
- Trang có action bar sticky thêm `.ksb-page-has-action-bar` (`padding-bottom: 6.5rem`).
- Overlay và drawer dùng `100dvh`, không dùng `100vh`.

### 5.3. Overlay & Scroll Lock

- Mọi modal, drawer, bottom sheet khóa cuộn qua `useBodyScrollLock(open)`.
- Hook bù chiều rộng scrollbar và khôi phục `scrollY` khi đóng.
- **Hook không re-entrant.** Chỉ đúng một component trong cây được gọi nó cho một
  overlay. Nếu cả component cha và component sheet cùng gọi với chung một state,
  cha sẽ chụp lại style đã bị khóa làm "trạng thái gốc" và khóa vĩnh viễn body sau
  khi đóng.
- Đóng bằng phím `Escape` và trả focus về nút kích hoạt là trách nhiệm của chính
  component overlay, không phải của component cha.

---

## 6. Visual Identity: Admin vs Client

| Đặc tính | Client (`/(client)`) | Admin (`/quan-tri`) |
|---|---|---|
| Tone & palette | Brand yellow `#FFC900`, nền kem `#FFFDF7` | Slate/zinc trung tính, sidebar tối |
| Mật độ điều khiển | Control 46px, touch target ≥ 44px | Control 32–36px, tối ưu bảng dữ liệu |
| Calendar | `tone="client"`, bottom sheet trên mobile | `tone="admin"`, popover gọn |
| Typography | `Be Vietnam Pro` cho cả display và sans | Heading `Be Vietnam Pro`, số liệu `Manrope` |
| Tiền & ngày | `formatMoney(amount, locale)`, `formatIsoDate(iso)` | Định dạng ISO chi tiết |
