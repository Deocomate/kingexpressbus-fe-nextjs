# Khảo sát UI/UX nhà xe top SEO Việt Nam

Ngày: 2026-12-06. Nguồn: xem trực tiếp vexere.com, interbuslines.com, kingexpressbus.com
(bản đang chạy); futabus.vn chặn trình duyệt tự động nên dùng hiểu biết sẵn có về giao diện
FUTA, Hà Sơn Hải Vân, Sao Việt, Thành Bưởi.

## Kết luận chính

Các trang dẫn đầu SEO đều xoay quanh **một hành động duy nhất: tìm chuyến và đặt vé**.
Mọi thành phần khác (khuyến mãi, tuyến phổ biến, nội dung SEO) phục vụ việc đưa người dùng
quay lại ô tìm kiếm hoặc vào trang tuyến.

## Mẫu giao diện lặp lại

| # | Mẫu | Thấy ở | Áp dụng cho King Express Bus |
|---|---|---|---|
| 1 | Hero ngắn, ô tìm kiếm trắng nổi trên ảnh, nút tìm màu thương hiệu rất nổi | Vexere, FUTA, HSHV | Hero mới: tiêu đề ngắn, thẻ tìm kiếm trắng bo góc lớn, nút vàng |
| 2 | Điểm đi ⇄ Điểm đến có nút đảo chiều ở giữa, ngày đi, "+ Thêm ngày về" | Vexere, FUTA | Giữ chức năng, gom ô chọn địa điểm thành một component dùng chung |
| 3 | Dải cam kết ngay dưới ô tìm kiếm (chắc chắn có chỗ, hỗ trợ 24/7, thanh toán đa dạng) | Vexere, FUTA | Dải cam kết 4 mục có icon |
| 4 | Tuyến phổ biến dạng thẻ ảnh dọc, "Từ X đ" nổi bật | Vexere, FUTA | Lưới thẻ ảnh dọc, giá + thời gian + quãng đường |
| 5 | Danh sách chuyến: giờ đi → giờ đến với thời lượng ở giữa, loại xe, số chỗ còn, giá bên phải, nút "Chọn chuyến" | Vexere, FUTA | Thẻ chuyến mới với timeline ngang và khối giá rõ |
| 6 | Bộ lọc bên trái (giờ đi, loại xe, giá), sắp xếp phía trên; mobile mở drawer | Vexere, FUTA | Giữ cấu trúc, làm lại giao diện bộ lọc |
| 7 | Đặt vé theo bước, khung tóm tắt dính bên phải, thanh hành động dính đáy trên mobile | FUTA, Vexere | Giữ luồng, làm lại stepper và thẻ tóm tắt |
| 8 | "Quy trình đặt vé 3 bước", FAQ, nội dung SEO dài cuối trang | FUTA, HSHV, Inter Bus | Thêm khối "Đặt vé trong 3 bước" ở trang chủ |
| 9 | Nút nổi gọi hotline / Zalo | Gần như tất cả | Giữ, làm gọn |
| 10 | Footer: hotline lớn, văn phòng, liên kết hỗ trợ, mạng xã hội | Tất cả | Footer mới có dải hotline + CTA phía trên |

## Điểm yếu giao diện hiện tại

- Góc bo 2px và nền kem làm giao diện trông cũ, nặng; thiếu phân tầng nổi (elevation).
- Thanh tìm kiếm lặp code ô địa điểm hai lần; style rải rác giữa class `ksb-*` và class viết tay.
- Thư mục `components/client` phẳng (40+ file cùng cấp), khó tìm và khó tái sử dụng.
- Tiêu đề mục (label + title + link "xem tất cả") viết tay lặp lại ở nhiều trang.

## Hướng thiết kế

- Giữ nhận diện: vàng `#FFC900` cho CTA, navy đậm cho nền tối / chữ.
- Nền trang xám ấm rất nhạt, bề mặt trắng, viền mảnh; bo góc 12px (control) / 16px (thẻ).
- Bóng đổ nhiều tầng mềm; hover nâng nhẹ thẻ.
- Chữ Be Vietnam Pro (hỗ trợ tiếng Việt tốt); số liệu dùng tabular-nums.
