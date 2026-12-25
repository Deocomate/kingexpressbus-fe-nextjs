# UI/UX & Design Guidelines

Chuẩn thiết kế giao diện (design system), typography, form vocabulary và mobile
contract áp dụng cho **King Express Bus Frontend**.

> **Nguồn sự thật cho giá trị token là `src/app/globals.css`** (khối `@theme inline`
> và `@layer utilities`). Tài liệu này mô tả *vai trò* và *quy tắc sử dụng* token,
> không sao chép toàn bộ bảng giá trị — tránh lặp lại tình trạng tài liệu lệch code.

---

## 1. Hướng thiết kế và token

Ý tưởng: **biển báo đường và tờ vé xe**, không phải các thẻ của ứng dụng. Trang là
mặt giấy trắng, thông tin xếp thành hàng, ngăn bằng đường kẻ.

Quy tắc cho mọi trang khách hàng:

- **Không đặt khung trong khung.** Nhóm nội dung bằng đường kẻ và khoảng trống.
  Chỉ ô nhập, menu nổi và hộp thoại có viền kín.
- **Chữ tối thiểu.** Tiêu đề viết thường, không nhãn nhỏ phía trên, không khẩu hiệu.
  Chi tiết phụ đưa vào `InfoTip` (rê chuột, chạm, bàn phím đều mở được).
- **Không giấu điều quan trọng.** Giá, hạn thanh toán, điều kiện đổi/hủy, lỗi form và
  trạng thái chỗ luôn nằm sẵn trên trang.
- Không số liệu, đánh giá hay cam kết không có nguồn.
- Không để nút nổi đè lên giá hoặc nút đặt vé ở bất kỳ cỡ màn hình nào (320 đến 1440px).
- Trên điện thoại, thanh tìm chuyến nằm ở màn hình đầu, trước mọi ảnh.
- Đầu trang máy tính có hai hàng: hàng trắng (logo, số gọi, tài khoản) cuộn đi, hàng menu chàm
  cao 48px ở lại. Phần tử dính khác đặt `lg:top-16`; trên điện thoại header cao 56px, dùng `top-14`.
- Thanh cuộn mảnh cho mọi vùng cuộn, đã đặt chung trong `globals.css`.
- Không gradient trang trí, blur, bóng đổ (trừ menu nổi), viên thuốc, ô icon.

### 1.1. Màu

| Token | Vai trò |
|---|---|
| `brand-50` → `brand-500` (`#FFC61A`) | Vàng xe, chỉ làm mảng phẳng: đầu trang, mục đang chọn, gạch chân. Chữ trên vàng là `ink`, không dùng vàng làm màu chữ |
| `brand-600` → `brand-900` (`#261D73`) | Chàm: nút, giá, liên kết, viền focus |
| `contrast-*` | Chàm đậm cho thanh trên cùng và chân trang |
| `dropoff` / `danger` (`#CF2E26`) | Chỉ cho chỏm cột km, điểm trả và lỗi |
| `page` / `panel` / `line` | Nền trắng, nền ảnh chờ tải, đường kẻ |
| `ink` / `muted` | Chữ chính / chữ phụ |

Không dùng `slate-*`, `amber-*`, `emerald-*`... thô trong client.

### 1.2. Chữ

- **Barlow** cho nội dung, **Barlow Condensed** cho tiêu đề, giờ, giá (gốc là chữ biển
  báo giao thông). Chỉ có hiệu lực trong `.client-ui`, admin giữ font riêng.
- `.ksb-heading-xl/lg/md/sm`, `.ksb-time`, `.ksb-price`. Cỡ chữ nền 17px, không dưới 14px.
- Bo góc 3px cho mọi thứ (`rounded-control`, `rounded-panel`), 4px cho hộp thoại.

---

## 2. Thành phần

| Class | Vai trò |
|---|---|
| `.ksb-container`, `.ksb-section(-compact)` | Khung ngang và nhịp dọc |
| `.ksb-btn-primary/secondary/ghost/dark`, `.ksb-link` | Nút và liên kết (đã gồm padding) |
| `.ksb-facts` | `dl > div > dt + dd`: bảng thông tin hai cột có đường kẻ |
| `.ksb-note`, `.ksb-alert-box` | Ghi chú gạch vàng / báo lỗi gạch đỏ |
| `.ksb-tab(--active)`, `.ksb-scroll-row` | Bộ lọc nhanh, thẻ chuyển; cuộn ngang trên mobile |
| `.ksb-trip-row` | Một chuyến xe là một hàng |
| `.ksb-choice(--selected)`, `.ksb-stop-line`, `.ksb-radio` | Chọn điểm đón/trả trên một đường tuyến |
| `.ksb-prose` | HTML từ CMS |

| Component (`src/components/client/`) | Dùng cho |
|---|---|
| `ui/PageHero` | Đầu trang vàng: `title, description, image, breadcrumbs, aside, size`; `children` là thanh tìm chuyến |
| `ui/KmStone`, `route/RouteBoard` | Cột km và bảng tuyến |
| `travel/TravelArt` | Cảnh du lịch trong khung cột km, mỗi điểm đến một hình. Chỉ dùng ở "Đến nơi nhớ thử" (trang chủ) và cạnh mã vé khi đặt xong; không đặt lên ảnh, không lặp trong danh sách. Quy tắc vẽ ghi ở đầu tệp |
| `photos/PhotoRow`, `PhotoMosaic`, `DestinationGrid` | Ảnh phong cảnh. Khóa ảnh và ảnh bìa khai báo ở `utils/place-covers.js`, tác giả và giấy phép ở `data/place-photos.json` (hiện ở `/nguon-anh`), chú thích ở `client.photos.items`. Ảnh được phục vụ bằng các cỡ WebP tạo sẵn qua `photos/Photo`, không qua bộ thu nhỏ của Next.js. Thêm ảnh thì đặt tệp JPG, chạy `node scripts/photos/make-sizes.mjs` và điền đủ các nơi trên; chỉ ghi tên địa điểm khi trang gốc xác nhận. Ảnh quản trị viên tự đặt luôn được giữ |
| `ui/InfoTip` | `<InfoTip label>chi tiết phụ</InfoTip>` |
| `ui/FaqList`, `ui/Disclosure` | Hỏi đáp, danh sách mở tại chỗ |
| `ui/MediaCard`, `ui/Filmstrip` | Hàng khách sạn/tour, dải ảnh |
| `search/SearchBar` | Tìm chuyến. Nút đổi chiều có ô riêng, không đè lên ô nhập. `collapsible`: trên điện thoại thu thành một dòng |
| `search/TripBrowser` + `utils/trip-filters.js` | Danh sách chuyến kèm bộ lọc tức thì, lưu trên URL. Máy tính: cột bên trái luôn hiện; điện thoại: thanh dính + bảng trượt lên |
| `ui/PhotoStack`, `ui/PhotoPile` | Chồng ảnh: thumbnail bấm được và trình xem vuốt từng tấm. Không tự chạy; vuốt, bấm hai bên, nút và phím mũi tên đều dùng được |
| `home/VietnamMap` + `utils/vietnam-map.js` | Bản đồ Việt Nam ở trang chủ. Tự lấy các điểm có link và tọa độ. Nền xám nhạt, Việt Nam chia theo 34 tỉnh thành, tỉnh có điểm của nhà xe tô đậm hơn; nhãn thẳng một cột, thành phố mới cần thêm độ cao trong `CITIES`; chỉ gọi là văn phòng khi có trong `OFFICES`. Luôn giữ Hoàng Sa, Trường Sa |
| `booking/StopMap` + `utils/stop-map.js` | Bản đồ theo điểm đón/trả |

### 2.1. Bản đồ điểm đón/trả

Điểm có link Google Maps và tọa độ (ba ô trong admin, mục Điểm đón/trả) thì ghim đúng
tọa độ và mở đúng link đó. Điểm chưa có thì bản đồ tra theo chữ: `VERIFIED` trong
`utils/stop-map.js` giữ câu tra đã xem bằng mắt cho từng tên điểm. Thêm hoặc đổi tên
điểm trong admin thì mở trang đặt vé xem ghim; nếu lệch, thêm một dòng vào bảng đó.
Điểm chưa có trong bảng được ghi "Vị trí gần đúng".

---

## 3. Khung trang

```jsx
<main>
  <PageHero title="Tiêu đề trang" image={IMAGE} breadcrumbs={[...]} />
  <section className="ksb-section">
    <div className="ksb-container">
      <SectionHeader title="..." action={<Link className="ksb-link">...</Link>} />
      {/* hàng có đường kẻ, không phải lưới thẻ */}
    </div>
  </section>
</main>
```

Footer đã có dải kêu gọi đặt vé, tự ẩn trên trang đặt vé/đặt phòng/đặt tour
(`layout/footer-cta-gate.jsx`), không thêm dải riêng ở cuối trang. Chỉ thêm
`.ksb-page-has-action-bar` khi trang có action bar sticky.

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
- Drawer đặt trong header tự khai báo `h-dvh` (không dựa vào `inset-0`), và drawer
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
| Tone & palette | Vàng `#FFC61A` làm mảng phẳng, chàm cho chữ và nút, nền trắng | Navy và vàng: nút hành động navy, vàng chỉ để nhấn (menu đang chọn, biểu đồ, avatar), sidebar navy `#07162B` |
| Mật độ điều khiển | Control 48px, touch target ≥ 44px, bo góc 3px | Control 32–40px, bo góc 8/12/16px, tối ưu bảng dữ liệu |
| Calendar | `tone="client"`, bottom sheet trên mobile | `tone="admin"`, popover gọn |
| Typography | `Barlow` cho chữ, `Barlow Condensed` cho tiêu đề, giờ, giá | Heading `Be Vietnam Pro`, số liệu `Manrope` |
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
