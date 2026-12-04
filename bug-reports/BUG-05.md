# BUG-05: Hồ sơ người dùng trả về mật khẩu dạng plaintext

**Title (GitHub Issue):** [BUG-05] Hồ sơ người dùng trả về mật khẩu dạng plaintext
**Labels:** bug, SEC-01, severity:high
**API:** `PUT /api/users/me` (API A, spec 2.2)

## Yêu cầu bị vi phạm
- SEC-01 (README): mật khẩu không được lưu/hiển thị dạng plaintext.

## Mức độ
High. Mật khẩu hiển thị và lưu dạng plaintext, lộ thông tin xác thực của người dùng.

## Test case tự động ảnh hưởng
- A-SEC-17: hồ sơ trả về không chứa trường `password` (request chính là `GET /api/users/me`, spec 2.1).

Sinh viên xác nhận là bug (G7, 04/12/2026).

## Bước tái hiện
1. Đăng ký user mới với password `Fresh1234!`, đăng nhập, lấy token.
2. `GET /api/users/me` với `Authorization: Bearer <token>`.

## Expected
Phản hồi không có trường `password` (mật khẩu được băm và không trả về).

## Actual
Phản hồi 200 có `"password":"Fresh1234!"` đúng mật khẩu vừa đăng ký, dạng plaintext. Cùng hành vi khi đăng nhập: `POST /api/login` trả `user` có `password` plaintext. Là mục 18 của danh sách lỗi.

## Môi trường
SUT `ttbhanh/eshop-sut` chạy cục bộ (Express + SQLite, cổng 3000), Newman 6.2.3, header `X-Student-Id: 23120399`. Bộ báo cáo trong `reports/A-users-me/` do AI chạy trên Linux (Node 22); ảnh console trong `evidence/` do sinh viên chạy lại trên Windows 11 (Node v24) với backend khởi động mới, kết quả khớp (181 assertion, 25 failed).

## Bằng chứng
- `reports/A-users-me/newman.json`, `report.html`, `console.log`; ảnh tổng kết `evidence/A-console-2-tong-ket.png` (181 assertion, 25 failed).

## Ghi chú
- Phát hiện từ phản hồi thật của lần chạy; password trong ví dụ là mật khẩu thử do fixture tạo, không phải mật khẩu thật của ai.
- GitHub Issue: https://github.com/NguyenSonTung16/HW06/issues/5 (đăng ngày 04/12/2026, kèm ảnh console).
