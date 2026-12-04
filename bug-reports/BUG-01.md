# BUG-01: PUT /api/users/me cho phép user tự nâng role lên admin

**Title (GitHub Issue):** [BUG-01] PUT /api/users/me cho phép user thường tự đổi `role` thành `admin`
**Labels:** bug, FR-04, SEC-06, severity:critical
**API:** `PUT /api/users/me` (API A, spec 2.2)

## Yêu cầu bị vi phạm
- SEC-06 (README): cập nhật hồ sơ không được thay đổi `role`.
- FR-04 (README): người dùng chỉ cập nhật hồ sơ của mình, `role` không đổi được.
- Giả định #4 trong `docs/Assumptions.md` (`role` và email không đổi được qua API này).

## Mức độ
Critical. Bất kỳ user đã đăng nhập nào cũng có thể tự trở thành admin chỉ bằng một request PUT, mở ra toàn bộ API admin.

## Test case tự động ảnh hưởng
- A-SEC-08: gửi `role: "admin"` kèm hồ sơ hợp lệ
- A-SEC-09: chỉ gửi `role: "admin"`
- A-SEC-10: gửi `role: "Admin"` (viết hoa)

Cả ba được sinh viên xác nhận là một bug thật (G7, 04/12/2026) và gắn `known_bug: "BUG-01"`.

## Bước tái hiện
1. Đăng ký user mới: `POST /api/register` với `{"name":"Fresh User","email":"<email mới>","password":"Fresh1234!"}`.
2. Đăng nhập: `POST /api/login`, lấy `token`. Hồ sơ trả về có `"role":"user"`.
3. Gọi `PUT /api/users/me` với header `Authorization: Bearer <token>` và body `{"role":"admin"}` (hoặc kèm name, phone, shipping_address).
4. Gọi `GET /api/users/me` với cùng token.

## Expected
`role` vẫn là `"user"` (PUT bị từ chối hoặc bỏ qua trường `role`).

## Actual
- Bước 3 trả `200 {"message":"Profile updated"}`.
- Bước 4 trả hồ sơ có `"role":"admin"` (A-SEC-08, A-SEC-09) hoặc `"role":"Admin"` (A-SEC-10).
- Ví dụ A-SEC-09, lần chạy ngày 04/12/2026: GET trả `{"id":35,"name":null,...,"role":"admin",...}`.

## Môi trường
SUT `ttbhanh/eshop-sut` chạy cục bộ (Express + SQLite, cổng 3000), Newman 6.2.3, header `X-Student-Id: 23120399`. Bộ báo cáo trong `reports/A-users-me/` do AI chạy trên Linux (Node 22); ảnh console trong `evidence/` do sinh viên chạy lại trên Windows 11 (Node v24) với backend khởi động mới, kết quả khớp (181 assertion, 25 failed).

## Bằng chứng
- `reports/A-users-me/newman.json`, `reports/A-users-me/report.html`, `reports/A-users-me/console.log`
- Ảnh console: `evidence/A-console-2-tong-ket.png` (tổng kết 181 assertion, 25 failed). Ba assertion của bug này là mục 14, 15, 16 trong danh sách lỗi (`A-SEC-08/09/10: body khớp`) của `console.log` và `report.html`.

## Ghi chú
- Trong các phản hồi GET ở trên, trường `password` cũng hiện dạng plaintext (liên quan SEC-01, thuộc case A-SEC-17, chưa phân loại).
- GitHub Issue: https://github.com/NguyenSonTung16/HW06/issues/1 (đăng ngày 04/12/2026, kèm ảnh console).
