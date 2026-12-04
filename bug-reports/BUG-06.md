# BUG-06: Admin không hủy được đơn của user khác

**Title (GitHub Issue):** [BUG-06] Admin không hủy được đơn của user khác
**Labels:** bug, FR-10, severity:high
**API:** `PUT /api/orders/:id/cancel` (API B, spec 4.6)

## Yêu cầu bị vi phạm
- FR-10 (README): Admin có thể hủy đơn ở trạng thái `pending` hoặc `confirmed`.

## Mức độ
High. Admin không xử lý được đơn của khách hàng bằng API hủy; đơn của user bị kẹt ở `pending` hoặc `confirmed` nếu Admin cần hủy.

## Test case tự động ảnh hưởng
- B-SEC-05: Admin hủy đơn `pending` của user, kỳ vọng 200, nhận 404.
- B-EP-08: Admin hủy đơn `confirmed` của user, kỳ vọng 200, nhận 404.
- B-ST-10: Admin hủy lại đơn đã `canceled` bởi user, kỳ vọng 400 theo #17, nhận 404. Cùng nguyên nhân: Admin không tới được bước kiểm tra trạng thái.

Sinh viên xác nhận là bug (G7, 04/12/2026).

## Bước tái hiện
1. Đăng ký và đăng nhập `fresh_user`, gọi `POST /api/checkout` để có đơn `pending`, lấy `orderId`.
2. Đăng nhập admin (`admin@eshop.com`), lấy token admin.
3. `PUT /api/orders/{orderId}/cancel` với `Authorization: Bearer <token admin>`.

## Expected
Phản hồi 200 `{"message":"Order canceled successfully"}`, vì FR-10 cho phép Admin hủy đơn `pending`.

## Actual
Phản hồi 404 `{"error":"Order not found"}`. Nguyên nhân trong `backend/server.js` (dòng 321–325): câu truy vấn `SELECT * FROM orders WHERE id = ? AND user_id = ?` dùng `req.user.id` của Admin, nên không tìm thấy đơn của user khác.

## Môi trường
SUT `ttbhanh/eshop-sut` chạy cục bộ (Express + SQLite, cổng 3000), Newman 6.2.3, header `X-Student-Id: 23120399`. Kết quả trong `reports/B-orders-cancel/newman.json` (run 04/12/2026, backend khởi động mới).

## Bằng chứng
- `reports/B-orders-cancel/newman.json`: ba case FAIL với thông báo "expected response to have status code 200 but got 404" (B-SEC-05, B-EP-08) và 400 nhận 404 (B-ST-10).
- `evidence/B-console-3-bug06-sec05.png`: B-SEC-05 trả 404 khi Admin hủy đơn pending của user.
- `evidence/B-console-4-bug06-st10.png`: B-ST-10 trả 404 thay vì 400.
- `evidence/B-console-5-bug06-ep08.png`: B-EP-08 trả 404 khi Admin hủy đơn confirmed của user.
- `evidence/B-console-2-tong-ket.png`: bảng tổng kết có 4 FAIL, trong đó có B-ST-05 (dùng cho BUG-07).

## Ghi chú
- Không ghi mã GitHub Issue cho đến khi issue được đăng.

- GitHub Issue: https://github.com/NguyenSonTung16/HW06/issues/6 (đăng ngày 04/12/2026, kèm ảnh console).
