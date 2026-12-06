# Redesign giao diện quản trị (/quan-tri)

Status: done (lint, build, e2e 116/116 pass) · Tiếp nối: [client redesign](../261206-1225-client-ui-redesign/plan.md)

## Outcome

Admin dùng cùng ngôn ngữ thiết kế với client (navy + vàng thương hiệu, bo góc
12–16px, nền xám mát) nhưng giữ mật độ dữ liệu cao. Không đổi API, route,
auth, form schema hay logic bảng.

## Constraints

- Token-driven: mọi màn hình đọc `--color-admin-*` trong `src/app/(admin)/admin.css`,
  nên đổi token trước, sau đó chỉ viết lại phần khung.
- `admin-accent`/`admin-primary` là màu hành động (nền + chữ trắng) → navy, không phải
  vàng (chữ trắng trên vàng không đọc được). Vàng là token mới `admin-brand` cho điểm nhấn.
- `components/ui/calendar.jsx` tone `client` dùng token client riêng — không ảnh hưởng.

## Phases

1. **Tokens** — `admin.css`: màu, radius (sm 8 / md 12 / lg 16), `admin-brand`.
2. **Primitive dùng chung** — `components/ui`: button, tabs (segmented), table
   (header/hover theo token), badge; bỏ `slate-*` thô trong admin.
3. **Khung** — sidebar (logo, nhóm menu, chỉ báo vàng, link xem website),
   topbar (tiêu đề, avatar, xem website), `PageHeader`, `AdminCard`, `FilterBar`, layout padding.
4. **Màn hình** — đăng nhập (2 cột), tổng quan (thẻ số liệu có icon, biểu đồ, trạng thái).
5. **Kiểm tra** — lint, build, e2e, duyệt trực quan desktop + mobile.
6. **Docs** — `docs/design-guidelines.md` mục Admin.

## Acceptance

- Build, lint sạch; e2e không hồi quy.
- Không còn `slate-*`/`bg-slate` trong `components/admin`, `views/admin`, primitive admin.
- Đăng nhập, tổng quan và một trang CRUD hiển thị đúng ở 1440px và 390px.
