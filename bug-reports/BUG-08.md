# BUG-08: API admin đổi trạng thái đơn không kiểm role admin

**Title (GitHub Issue):** [BUG-08] API admin đổi trạng thái đơn không kiểm role admin
**Labels:** bug, SEC-03, FR-18, severity:critical
**API:** `PUT /api/admin/orders/:id/status` (API C, spec 6.2)

## Yêu cầu bị vi phạm
- SEC-03 (README): API Admin phải kiểm tra `role = 'admin'` trong Token, không chỉ kiểm tra sự tồn tại của Token.
- FR-18 (README): chức năng chuyển trạng thái đơn là của Admin.

## Mức độ
Critical. Bất kỳ user đăng nhập nào cũng đổi được trạng thái đơn của mọi người dùng (xác nhận, giao, hủy), không cần quyền admin.

## Test case tự động ảnh hưởng
- C-SEC-05: user thường đổi trạng thái đơn của chính mình, kỳ vọng 403, nhận 200.
- C-SEC-06: user test (`test@eshop.com`) đổi trạng thái đơn của người khác, kỳ vọng 403, nhận 200.
- C-SEC-07: user thường gửi chuyển không hợp lệ (pending → delivered), kỳ vọng 403, nhận 400. Cùng nguyên nhân: kiểm quyền không chạy nên request đi thẳng tới kiểm máy trạng thái (giả định #3, SEC-03).

Sinh viên xác nhận là bug và gộp ba case thành một bug (G7, 05/12/2026).

## Bước tái hiện
1. Đăng ký user mới, đăng nhập, lấy token user thường; `POST /api/checkout` để có đơn `pending`, lấy `orderId`.
2. `PUT /api/admin/orders/{orderId}/status` với `Authorization: Bearer <token user thường>` và body `{"status":"confirmed"}`.
3. Lặp lại với body `{"status":"delivered"}` (chuyển không hợp lệ) để thấy phản hồi là 400 của máy trạng thái chứ không phải 403.

## Expected
Phản hồi 403 với `{"error": ...}` cho mọi lời gọi của user thường, vì SEC-03 yêu cầu kiểm `role = 'admin'` trước khi xử lý.

## Actual
Bước 2 trả 200 `{"message":"Order status updated"}` và đơn đổi sang `confirmed`. Bước 3 trả 400 `Invalid state transition ...`. Nguyên nhân trong `backend/server.js`: route (dòng 525) chỉ dùng `authenticateToken`, và middleware này (dòng 100–110) chỉ xác thực JWT, không đọc `req.user.role`.

## Môi trường
SUT `ttbhanh/eshop-sut` chạy cục bộ (Express + SQLite, cổng 3000), Newman 6.2.3, header `X-Student-Id: 23120399`. Ảnh console do sinh viên chạy trên Windows với backend khởi động mới (182 assertion, 4 failed).

## Bằng chứng
- `evidence/C-console-2-tong-ket.png`: bảng tổng kết 182 assertion, 4 failed (C-SEC-05, 06, 07 và C-ST-12).
- `evidence/C-console-4-sec05-06.png`: C-SEC-05 và C-SEC-06 nhận 200 thay vì 403.
- `evidence/C-console-5-sec06-07.png`: C-SEC-07 nhận 400 thay vì 403.

## Ghi chú
- GitHub Issue: https://github.com/NguyenSonTung16/HW06/issues/8 (đăng ngày 05/12/2026, kèm ảnh console).
