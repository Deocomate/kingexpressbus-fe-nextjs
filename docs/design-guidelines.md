# UI/UX & Design Guidelines

Chuẩn thiết kế giao diện (design system), typography, form vocabulary và mobile
contract áp dụng cho **King Express Bus Frontend**.

> **Nguồn sự thật cho giá trị token là `src/app/globals.css`** (khối `@theme inline`
> và `@layer utilities`). Tài liệu này mô tả *vai trò* và *quy tắc sử dụng* token,
> không sao chép toàn bộ bảng giá trị — tránh lặp lại tình trạng tài liệu lệch code.

---

## 1. Tokens & Theme Foundations

Hướng thiết kế (tham chiếu khảo sát UX các nhà xe top SEO Việt Nam, xem
`plans/reports/research-261206-1225-vn-bus-operator-ux-survey.md`): nền xám mát
sáng, chữ navy đậm, vàng thương hiệu chỉ dành cho CTA và điểm nhấn, hero navy
có ảnh, form tìm chuyến nổi lên trên hero.

### 1.1. Color roles

| Nhóm | Token | Vai trò |
|---|---|---|
| Brand | `--color-brand-50` → `--color-brand-900` | Thang vàng/cam. Neo thương hiệu `--color-brand-500: #FFC900` (nền CTA); `brand-600 #F5A300` cho viền focus/hover; `brand-700 #C77A00` cho chữ nhấn và giá |
| Accent | `--color-accent*` | Giữ để tương thích; client mới dùng `brand-*` |
| Surface | `--color-surface` | Nền card / panel (trắng) |
| Surface | `--color-page` | Nền trang xám mát `#F5F7FA` |
| Surface | `--color-panel` | Nền ô phụ, badge, ô tìm kiếm `#EEF1F5` |
| Line | `--color-line`, `--color-line-strong` | Viền phân tách `#E4E8EE` và viền nhấn `#D3D9E2` |
| Text | `--color-ink`, `--color-muted` | Chữ chính navy `#0B1526` và chữ phụ `#5A6578` |
| Contrast | `--color-contrast-700/800/900` (= `--color-navy-*`) | Nền tối cho hero, utility bar header, chip ngày đang chọn |
| Functional | `--color-pickup`, `--color-dropoff` | Điểm đón (xanh) / điểm trả (đỏ) trên lộ trình |
| Functional | `--color-success`, `--color-danger`, `--color-info`, `--color-warn` | Trạng thái và thông báo |

Không dùng `slate-*`/`amber-*` thô trong client — luôn dùng token ở trên
(`text-ink`, `text-muted`, `border-line`, `bg-brand-50`...).

### 1.2. Typography

- `--font-sans`, `--font-display`, `--font-header`: **Be Vietnam Pro** — body, tiêu đề, nhãn, nút.
- `--font-numeric` (utility `font-numeric`): **Manrope** — giờ chạy, giá, ngày
  (kèm `tabular-nums`). `.ksb-price` đã gồm sẵn.
- Thang tiêu đề: `.ksb-heading-xl` (hero), `.ksb-heading-lg` (section),
  `.ksb-heading-md` (khối con); đoạn mở đầu dùng `.ksb-lead`; nhãn nhỏ phía trên
  tiêu đề dùng `.ksb-eyebrow`.

### 1.3. Radius & Elevation

| Token | Giá trị | Dùng cho |
|---|---|---|
| `--radius-control` (`rounded-control`) | 12px | Nút, input, ô tìm kiếm, icon tile |
| `--radius-panel` (`rounded-panel`) | 16px | Card, panel, popover |
| `--radius-hero` (`rounded-hero`) | 24px | Form tìm chuyến, khối hero lớn |
| `rounded-full` | — | Badge, chip, pill nav, avatar, nút tròn |

Bóng đổ: `shadow-xs` (card tĩnh), `shadow-card` (nổi nhẹ), `shadow-lift`
(hover, dialog, form tìm chuyến), `shadow-cta` (nút vàng chính).

---

## 2. Component & Class Vocabulary (`ksb-*`)

Client dùng **duy nhất** tiền tố `ksb-*`. Định nghĩa nằm trong `@layer components`
của `globals.css`; bảng dưới chỉ nêu vai trò.

| Class | Vai trò |
|---|---|
| `.ksb-container` | Khung nội dung `max-w-7xl`, padding ngang `4/6/8` theo breakpoint |
| `.ksb-section` / `-compact` / `-hero` | Nhịp dọc của section (`py-12 → py-20` cho section chuẩn) |
| `.ksb-eyebrow`, `.ksb-heading-*`, `.ksb-lead`, `.ksb-link` | Thang chữ (xem 1.2) |
| `.ksb-panel` / `.ksb-surface` / `.ksb-panel-strong` | Khối nền trắng, viền `line`, `rounded-panel` |
| `.ksb-card` | Panel có hover nhấc lên (`-translate-y-0.5` + `shadow-lift`) — dùng cho thẻ bấm được |
| `.ksb-btn-primary` / `-primary-sm` | CTA vàng, `min-h-[44px]`, `shadow-cta` |
| `.ksb-btn-secondary` | Nút viền trung tính trên nền sáng |
| `.ksb-btn-dark` | Nút nền navy (áp dụng bộ lọc, hành động phụ mạnh) |
| `.ksb-btn-ghost` | Nút trong suốt trên nền tối (hero) |
| `.ksb-badge`, `.ksb-chip` / `.ksb-chip-active` | Nhãn tròn và chip lọc |
| `.ksb-icon-tile` / `--dark` | Ô icon 44px nền `brand-100` (hoặc trên nền tối) |
| `.ksb-price` | Giá: `font-numeric` + `text-brand-700` |
| `.ksb-form-control` | Input 48px, viền `line-strong`, focus ring vàng |
| `.ksb-search-field` / `--active` | Ô trong form tìm chuyến (điểm đi/đến, ngày) |
| `.ksb-nav-link` / `--active`, `.ksb-menu-panel`, `.ksb-menu-item` | Điều hướng header dạng pill và dropdown |
| `.ksb-prose` | Nội dung HTML từ CMS (bài viết, mô tả khách sạn/tour) |
| `.ksb-route-card`, `.ksb-trip-row` | Thẻ tuyến và hàng chuyến — selector được e2e dùng, không đổi tên |

### 2.1. React primitives (`src/components/client/ui/`)

| Component | Dùng cho |
|---|---|
| `PageHero` (+ `HeroChip`) | Hero navy có ảnh, breadcrumb, eyebrow, mô tả, chip số liệu và slot `children` (form tìm kiếm) |
| `Breadcrumbs` | Đường dẫn `items=[{label, href}]`, `tone="dark"` trên hero |
| `SectionHeader` | Eyebrow + tiêu đề + mô tả + `action` bên phải |
| `IconFeature` | Icon + tiêu đề + mô tả; `variant="card" \| "glass" \| "plain"` |
| `MediaCard` | Thẻ ảnh cho danh sách khách sạn/tour (`badge`, `meta`, `footer`, `ctaLabel`) |
| `FeedbackEmpty` / `FeedbackError` / `FeedbackLoading` | Trạng thái rỗng / lỗi / đang tải thống nhất (`feedback-state.jsx`) |
| `Reveal` | Hiệu ứng xuất hiện khi cuộn |

Thẻ tuyến: `RouteTile` (lưới dọc, trang chủ) và `RouteListCard` (danh sách ngang,
trang tuyến đường) trong `src/components/client/route/route-card.jsx`.

---

## 3. Page Shell Recipe

```jsx
<main className="bg-page text-ink">
  <PageHero
    eyebrow="Nhãn mục"
    title="Tiêu đề trang"
    description="Một câu mô tả."
    breadcrumbs={[{ label: "Trang chủ", href: "/vi" }, { label: "Tuyến đường" }]}
  >
    <SearchBar locale={locale} provinces={provinces} />
  </PageHero>

  <section className="ksb-section">
    <div className="ksb-container">
      <SectionHeader eyebrow="..." title="..." action={<Link className="ksb-link">...</Link>} />
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">...</div>
    </div>
  </section>
</main>
```

Footer đã có dải CTA vàng (hotline + đặt vé), tự ẩn trên trang đặt vé/đặt phòng/đặt tour
(`layout/footer-cta-gate.jsx`) — không thêm section CTA riêng ở
cuối trang. Chỉ thêm `.ksb-page-has-action-bar` khi trang có action bar sticky.

---

## 4. Form Vocabulary & Controls

Bộ primitive tại `src/components/client/forms/` (`field`, `text-input`, `select-input`,
`textarea`, `number-stepper`, `phone-country-input`, `date-picker`, `date-picker-sheet`):

1. **`Field`** — `<Field label htmlFor error hint required>`
   Đóng gói label, dấu bắt buộc `*`, hint, và thông báo lỗi với `role="alert"`.
   **Mọi control có thể sinh lỗi validation phải nằm trong `Field`** — kể cả
   `NumberStepper`; nếu không, `errors.*` sẽ được gán nhưng không bao giờ hiển thị.
2. **`TextInput`, `SelectInput`, `TextareaInput`**
   Kế thừa `.ksb-form-control`, hỗ trợ `forwardRef`, tự gắn `aria-invalid` khi có lỗi.
3. **`ClientDatePicker` / `ClientDateRangePicker`**
   Dựng trên `react-day-picker` với `tone="client"`.
   Desktop (`md+`) mở dạng Popover; mobile mở dạng bottom sheet qua `ResponsiveDateSurface`.
   Trigger luôn nằm dưới cùng một `Popover`/`PopoverTrigger` ở cả hai chế độ để
   React không remount nút khi kiểm tra viewport đổi sau khi mount.
   `variant="search"` dùng kiểu `.ksb-search-field` cho form tìm chuyến.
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
- Header client có `backdrop-filter` nên là containing block của phần tử `fixed` bên trong:
  overlay/drawer đặt trong header phải tự khai báo `h-dvh` (không dựa vào `inset-0`), và drawer
  ẩn ngoài màn hình phải nằm trong wrapper `overflow-hidden` để không làm trang cuộn ngang.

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
| Tone & palette | Navy + brand yellow `#FFC900` cho CTA, nền xám mát `#F5F7FA` | Cùng palette: nút hành động navy, vàng chỉ để nhấn (menu đang chọn, biểu đồ, avatar), sidebar navy `#07162B` |
| Mật độ điều khiển | Control 48px, touch target ≥ 44px, bo góc 12–24px | Control 32–40px, bo góc 8/12/16px, tối ưu bảng dữ liệu |
| Calendar | `tone="client"`, bottom sheet trên mobile | `tone="admin"`, popover gọn |
| Typography | `Be Vietnam Pro` cho chữ, `Manrope` (`font-numeric`) cho giờ/giá | Heading `Be Vietnam Pro`, số liệu `Manrope` |
| Tiền & ngày | `formatMoney(amount, locale)`, `formatIsoDate(iso)` | Định dạng ISO chi tiết |

### 6.1. Admin tokens & khung

- Token nằm trong `src/app/(admin)/admin.css` (`--color-admin-*`, `--radius-admin-*`).
  Khối `.admin-shell` lặp lại giá trị dưới dạng CSS var runtime cho Recharts —
  sửa token thì sửa cả hai khối.
- `admin-primary` / `admin-accent` là **màu hành động** (nền + chữ trắng) nên là
  navy. Vàng thương hiệu nằm ở `admin-brand` (+ `-soft`, `-ink`) và không bao giờ
  đặt dưới chữ trắng.
- Khung: `AdminSidebar` (nhóm Vận hành / Danh mục / Hệ thống, chỉ báo vàng ở mục
  đang chọn, link Xem website), `AdminTopbar` (tiêu đề trang từ `PageHeader`,
  avatar), nội dung trong `max-w-[1600px]`.
- Màn hình: `PageHeader` (tiêu đề + mô tả + actions, `filters` trong card riêng),
  `AdminCard` (card trắng, tiêu đề + mô tả + actions trên đường kẻ), `Tabs` dạng
  segmented (tab đang chọn nền navy).
- Không dùng `slate-*`/`gray-*` thô trong admin — dùng `admin-bg`,
  `admin-surface-hover`, `admin-border`.
- Mọi control trong form admin cao 40px (`h-10`): `Input`, `SelectTrigger`,
  `OptionsCombobox`, `AdminDatePicker`, `<select>` native. Không ghi đè `h-8`
  trong form; `border` luôn kèm màu token (`border` trơn ở Tailwind v4 là màu chữ).
- Mobile: `TabsList` cuộn ngang trên một hàng (không `flex-wrap`); ô bảng không
  xuống dòng dưới `md` để bảng cuộn ngang thay vì vỡ chữ.
