# Code Standards & Engineering Best Practices

Quy chuẩn lập trình và nguyên tắc kiến trúc áp dụng cho **kingexpressbus-fe-nextjs**.

---

## 1. Code Formatting & Naming Conventions

### 1.1. Đặt tên file & thư mục

- **Router (`src/app`)**
  - Tên thư mục route dùng **kebab-case** không dấu cho đường dẫn tiếng Việt:
    `chuyen-xe`, `dat-ve`, `quan-tri`, `tuyen-duong`.
  - Ngoặc đơn `()` cho route group không ảnh hưởng URL: `(admin)`, `(client)`.
  - Ngoặc vuông `[]` cho dynamic segment: `[locale]`, `[slug]`.
- **Code (`src/components`, `src/views`, `src/services`, `src/utils`)**
  - File JS/React component: **kebab-case** — `admin-api.js`, `booking-page.jsx`,
    `seat-picker.jsx`.
  - Custom hook: tiền tố `use-` + kebab-case — `use-body-scroll-lock.js`,
    `use-admin-list.js`.

### 1.2. Thứ tự import

1. React & framework core — `react`, `next/link`, `next/navigation`, `next/image`, `next-intl`.
2. Thư viện bên thứ ba — `@tanstack/react-query`, `lucide-react`, `zod`.
3. Services & utilities nội bộ — `@/services/api-base`, `@/utils/client-format`, `@/utils/cn`.
4. Components & views — `@/components/ui/button`, `@/components/client/forms/field`.
5. Styles & assets — `import "./admin.css"`.

---

## 2. Component Design & State Management

### 2.1. Server vs Client Component

- Mặc định file trong `src/app` là **Server Component**.
- Chỉ thêm `"use client";` khi component cần:
  - React state / hook (`useState`, `useEffect`, `useQuery`);
  - event handler của người dùng (`onClick`, `onChange`, `onSubmit`);
  - thư viện chỉ chạy phía client (`@dnd-kit`, `@tiptap/react`, `react-day-picker`).

### 2.2. Server state với TanStack Query

- Mọi thao tác đọc dữ liệu động phía admin đi qua **React Query**
  (`useQuery`, `useMutation`).
- `queryKey` đặt theo cấu trúc phân cấp mảng rõ ràng.
- Sau mỗi `useMutation` tạo/sửa/xóa, bắt buộc gọi
  `queryClient.invalidateQueries({ queryKey: [...] })`.

### 2.3. Giá trị phụ thuộc thời gian trong SSR

Không tính "hôm nay" bằng giờ local của host trong code chạy cả trên server lẫn
client — server thường chạy UTC còn trình duyệt chạy ICT, dẫn tới hydration
mismatch. Dùng `todayIso()` (`@/utils/client-format`), hàm này chốt theo múi giờ
`Asia/Ho_Chi_Minh`.

---

## 3. Client Component Folders

`src/components/client/` chỉ chứa thư mục con theo domain — **không đặt file
component ở gốc thư mục này**.

| Thư mục | Nội dung |
|---|---|
| `ui/` | Primitive trình bày dùng chung: `PageHero`, `Breadcrumbs`, `SectionHeader`, `IconFeature`, `MediaCard`, `feedback-state`, `Reveal` |
| `layout/` | Khung trang: `nav-bar`, `footer`, `floating-contact`, `mobile-sticky-booking-bar` |
| `forms/` | Control form và date picker (xem mục 4) |
| `search/` | Form tìm chuyến (`search-bar`, `location-field`), `date-strip`, bộ lọc tuyến |
| `route/` | `RouteTile`, `RouteListCard` |
| `trip/` | `trip-row-card`, `trip-detail-modal` |
| `booking/` | Form đặt vé, tóm tắt giá, thanh toán, khung booking dùng chung |
| `auth/`, `account/`, `hotel/`, `tour/`, `home/`, `about/`, `contact/`, `cms-page/` | Component riêng của từng trang/domain |

Quy tắc đặt chỗ: component dùng ở ≥ 2 domain → `ui/` (hoặc `forms/` nếu là
control); chỉ một domain dùng → thư mục của domain đó. View trang nằm ở
`src/views/client/*` và chỉ ghép các component trên.

---

## 4. Client Forms, Inputs & Date Pickers

- **Form controls**
  - Form phía client bắt buộc dùng bộ primitive tại `src/components/client/forms/`:
    `Field`, `TextInput`, `SelectInput`, `TextareaInput`.
  - Mỗi input kế thừa `.ksb-form-control` (chiều cao 48px, touch target ≥ 44px).
  - `<Field>` gắn nhãn, chỉ báo bắt buộc `*` và thông báo lỗi kèm `role="alert"`.
    **Mọi control sinh lỗi validation đều phải nằm trong `Field`** — kể cả
    `NumberStepper`. Gán `errors.x` cho control không nằm trong `Field` nghĩa là
    submit bị chặn mà người dùng không thấy lý do.
  - Input primitive dùng `forwardRef` để tương thích React Hook Form và
    controlled/uncontrolled state.
- **Date picker**
  - Không dùng `<input type="date">` thô hay flatpickr.
  - Dùng `<ClientDatePicker>` / `<ClientDateRangePicker>` từ
    `@/components/client/forms/date-picker` — tự render Popover trên desktop và bottom
    sheet trên mobile.
  - Component được truyền vào `PopoverTrigger asChild` phải là `forwardRef` **và**
    spread props còn lại xuống element DOM thật. Bỏ qua ref khiến Radix mất anchor
    (popover render lệch khỏi màn hình) và coi click vào trigger là click bên ngoài.
- **Ràng buộc số lượng**
  - `NumberStepper` chỉ chặn `max` tại thời điểm bấm. Khi trần thay đổi theo state
    khác, phải clamp lại giá trị đang giữ, không chỉ dựa vào `validate()`.
- **Định dạng tiền tệ**
  - Chỉ dùng `formatMoney(amount, locale)` từ `@/utils/client-format.js`.
    Không viết lại hàm format tiền cục bộ.

---

## 5. Mobile Contract & Interaction Standards

- **Z-index**: chỉ dùng utility sinh từ token trong `globals.css` —
  `z-elevated` (10), `z-search` (20), `z-header` (40), `z-header-menu` (45),
  `z-action-bar` (55), `z-drawer` (60), `z-modal` (70), `z-popover` (75),
  `z-alert` (80). Không đặt số `z-index` thô trong JSX.
- **Body scroll lock**: mọi drawer / modal / bottom sheet dùng
  `useBodyScrollLock(open)` từ `@/hooks/use-body-scroll-lock`. Hook **không
  re-entrant** — chỉ một component duy nhất được gọi nó cho mỗi overlay, và đó là
  chính component overlay chứ không phải component cha.
- **Dynamic viewport**: khối phủ màn hình dùng `100dvh`, không dùng `100vh`.
- **Safe area**: `.ksb-safe-bottom` cho thanh sticky dưới đáy;
  `.ksb-page-has-action-bar` cho trang có sticky action bar.

---

## 6. Multi-language (i18n)

1. **Không hardcode chuỗi hiển thị.** Mọi nhãn, văn bản, thông báo lỗi phía client
   đi qua `useTranslations()` của `next-intl`.
2. **Đồng bộ key giữa các ngôn ngữ.** Trước khi commit:

   ```bash
   npm run check:i18n
   ```

   Lệnh này chỉ so sánh **parity** giữa `vi.json` và `en.json`. Nó **không** phát
   hiện được key bị gọi trong code nhưng thiếu ở cả hai file — khi thêm `t("...")`
   mới, phải tự kiểm tra key đã tồn tại.

---

## 7. Error Handling & API Contracts

- **Không nuốt lỗi.** Không dùng `catch {}` rỗng hay bắt mọi lỗi rồi trả về
  fallback. Chỉ bắt đúng trường hợp đã lường trước (ví dụ `ApiError` với
  `status === 404`) và `throw` phần còn lại, để lỗi hạ tầng thật sự nổi lên.
- **Trích thông điệp lỗi** từ payload `detail` của FastAPI qua
  `apiErrorMessage(err, fallback)` (client) hoặc `getErrorMessage(err, fallback)`
  (admin), thay vì đọc thẳng `err.body`.
- **Toast**: dùng `sonner` (`toast.success()`, `toast.error()`).

---

## 8. Lint & Encoding

- `npm run lint` phải thực sự lint file. Nếu ESLint in
  `File ignored because no matching configuration was supplied`, config đang hỏng —
  exit code 0 lúc đó không có nghĩa là code sạch.
- Chỉ ghi file nguồn và tài liệu bằng **UTF-8**. Công cụ ghi file qua codepage
  Windows (cp1252) sẽ phá dấu tiếng Việt thành `?` hoặc `U+FFFD` và **không khôi
  phục được**. Sau khi chỉnh sửa hàng loạt, kiểm tra:

  ```bash
  grep -rn $'�' src/ docs/
  ```
