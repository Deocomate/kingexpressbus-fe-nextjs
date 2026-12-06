# Redesign giao diện client King Express Bus

Status: done (lint, build, e2e 116/116 pass) · Survey: [research report](../reports/research-261206-1225-vn-bus-operator-ux-survey.md)

## Outcome

Toàn bộ trang client (`src/app/(client)`, `src/app/(bare)` thanh toán) có giao diện mới,
hiện đại, nhất quán, dựng trên hệ thống component client có cấu trúc thư mục rõ ràng.

## Constraints / non-goals

- Không đổi API, route, i18n key đang dùng, logic đặt vé/thanh toán, SEO metadata.
- Không đụng trang quản trị (`(admin)`, `components/admin`, `views/admin`).
- Giữ màu thương hiệu vàng + navy.

## Phases

1. **Design tokens** — `globals.css`: màu trung tính mới, radius 12/16px, shadow nhiều tầng,
   viết lại class `ksb-*`.
2. **Cấu trúc thư mục** — `components/client/{layout,ui,forms,search,trip,booking,auth,account,hotel,tour,home,about,contact,cms-page}`,
   cập nhật import.
3. **Primitive dùng chung** — `SectionHeader`, `PageHero`, `Breadcrumbs`, `IconFeature`,
   `LocationField` (gom code lặp trong search bar).
4. **Trang** — header, footer, trang chủ, tuyến đường (danh sách + chi tiết + thẻ chuyến),
   tìm kiếm, đặt vé, khách sạn, tour, giới thiệu, liên hệ, CMS, tài khoản/đăng nhập, trang thành công.
5. **Kiểm tra** — `npm run lint`, `npm run build`, duyệt trực quan desktop + mobile.
6. **Docs** — cập nhật `docs/design-guidelines.md`, `docs/code-standards.md` (cây thư mục).

## Acceptance

- Build và lint sạch; không import hỏng.
- Mọi trang client render với giao diện mới, mobile không tràn ngang.
- `components/client` không còn file component ở cấp gốc ngoài thư mục chức năng.
