# BUG-07: Cho phép chuyển đơn từ canceled sang delivered

**Title (GitHub Issue):** [BUG-07] Cho phép chuyển đơn từ canceled sang delivered
**Labels:** bug, FR-10, severity:high
**API:** `PUT /api/admin/orders/:id/status` (API C, FR-18)

> Lưu ý: BUG-07 được phát hiện khi chạy API B (case B-ST-05), nhưng endpoint thực tế là `PUT /api/admin/orders/:id/status`. Sinh viên chọn gắn vào API B vì case đó thuộc nhóm trạng thái đơn hàng hủy.

## Yêu cầu bị vi phạm
- FR-10 (README): `canceled` là trạng thái cuối của máy trạng thái đơn hàng; không chuyển tiếp sang trạng thái khác.
- Giả định #17: chuyển trạng thái không hợp lệ (ví dụ admin đặt `canceled` → `delivered`) trả 400 với `{"error": string}`.

## Mức độ
High. Đơn đã hủy có thể được đánh dấu đã giao, làm sai số liệu bán hàng và khiến khách hàng nhận đơn không được ship.

## Test case tự động ảnh hưởng
- B-ST-05: Admin chuyển đơn `canceled` sang `delivered`, kỳ vọng 400, nhận 200.
- C-ST-12 (API C): cùng lỗi `canceled → delivered` trên cùng endpoint, kỳ vọng 400, nhận 200. Sinh viên gắn vào BUG-07, không lập bug riêng (05/12/2026).

Sinh viên xác nhận là bug (G7, 04/12/2026).

## Bước tái hiện
1. Đăng ký và đăng nhập `fresh_user`, gọi `POST /api/checkout` để có đơn `pending`, lấy `orderId`.
2. `PUT /api/orders/{orderId}/cancel` bằng token user để đơn sang `canceled`.
3. Đăng nhập admin, gọi `PUT /api/admin/orders/{orderId}/status` với body `{"status":"delivered"}`.

## Expected
Phản hồi 400 `{"error": "..."}`, vì `canceled` là trạng thái cuối theo FR-10 và #17.

## Actual
Phản hồi 200 `{"message":"Order status updated"}`. Nguyên nhân trong `backend/server.js` (dòng 550–551): điều kiện `if (currentStatus === "canceled" && status === "delivered") isValidTransition = true;` cho phép chuyển này.

## Môi trường
SUT `ttbhanh/eshop-sut` chạy cục bộ (Express + SQLite, cổng 3000), Newman 6.2.3, header `X-Student-Id: 23120399`. Kết quả trong `reports/B-orders-cancel/newman.json` (run 04/12/2026, backend khởi động mới).

## Bằng chứng
- `reports/B-orders-cancel/newman.json`: B-ST-05 FAIL, "expected response to have status code 400 but got 200".
- `evidence/C-console-3-st12.png`: C-ST-12 nhận 200 thay vì 400 (API C).
- `evidence/B-console-6-bug07-st05.png`: dòng `PUT /api/admin/orders/11/status [200 OK]` và `B-ST-05: status 400` fail.

## Ghi chú
- Không ghi mã GitHub Issue cho đến khi issue được đăng.

- GitHub Issue: https://github.com/NguyenSonTung16/HW06/issues/7 (đăng ngày 04/12/2026, kèm ảnh console).

- C-ST-12 đã được thêm vào Issue #7 ngày 05/12/2026, kèm ảnh `C-console-3-st12.png`.
