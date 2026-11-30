# P1 – Khảo sát 3 API (30/11/2026)

Nguồn: `eshop-sut/api_specification.md`, `eshop-sut/README.md` (FR, SEC-01–SEC-07), `backend/server.js`, `backend/database.js`.
Bản SUT trên máy (`D:\vscode\Software testing\eshop-sut`) có nội dung `server.js`, `database.js`, `package.json` trùng với repo gốc `ttbhanh/eshop-sut` (commit `85af3ba`), chỉ khác kiểu xuống dòng → CI có thể checkout thẳng repo gốc.
Phản hồi dưới đây do AI gọi thử trên một bản SUT chạy riêng (Node, DB vừa tạo), mọi request có `X-Student-Id: 23120399`. **Đây là khảo sát, không phải bằng chứng chạy test**; bằng chứng chính thức là Newman do SV chạy ở P3.

## Bối cảnh chung
- Mỗi lần khởi động, backend xóa và tạo lại DB. Seed: `admin@eshop.com` / `Admin123!` (admin), `test@eshop.com` / `Test1234!` (user), 5 sản phẩm, 3 danh mục; bảng `orders` trống → test phải tự tạo đơn bằng `POST /api/checkout`.
- Xác thực: `Authorization: Bearer <JWT>`. Không có header → 401 `{"error":"Unauthorized"}`; token sai → 403 `{"error":"Forbidden"}`.
- JWT ký bằng khóa cứng trong mã nguồn, payload `{id, role}`, không có hạn dùng.
- Đăng nhập: mỗi lần sai cộng 2 vào `login_attempts`, khóa 180 s khi ≥ 3 (tức sau lần sai thứ 2). Bộ test tránh đăng nhập sai với tài khoản seed.
- Body JSON hỏng → 400 kèm trang HTML có stack trace (không phải JSON).
- Spec **không** mô tả schema phản hồi (kể cả phản hồi lỗi) cho cả 3 API, chỉ có body request. Schema dùng để kiểm phải ghép từ spec + README; chỗ spec im lặng ghi là giả định.

## API A – `PUT /api/users/me` (FR-04, Pool A)
Spec: body `{name, shipping_address, phone}`, "chỉ cho phép cập nhật thông tin cá nhân cơ bản". README FR-04: số điện thoại hợp lệ bắt đầu bằng `0`, 10–11 chữ số; email không đổi được; user không tự đổi được `role`. SEC-02, SEC-06 áp dụng.

| Thử | Kết quả quan sát |
|---|---|
| Không token / token sai | 401 / 403 |
| Body hợp lệ | 200 `{"message":"Profile updated"}` |
| Chỉ gửi `{"phone":...}` | 200, nhưng `name` và `shipping_address` bị ghi thành `null` |
| `name` rỗng, `phone":"abc"` | 200, không kiểm tra định dạng |
| `name` chứa `' OR '1'='1` | 200, lưu nguyên chuỗi (truy vấn có tham số, SEC-05 đạt ở API này) |
| Thêm `"role":"admin"` | 200, `GET /api/users/me` cho thấy `role` đã thành `admin` |
| JSON hỏng | 400, trang HTML lỗi |

Ứng viên bug: (1) **SEC-06** client đổi được `role` (nâng quyền); (2) cập nhật một phần xóa trắng các trường không gửi; (3) không kiểm tra `name`, và `phone` sai quy tắc FR-04 (`abc`) vẫn được nhận; (4) `GET /api/users/me` và phản hồi đăng nhập trả cả `password` dạng rõ (**SEC-01**), liên quan tới oracle schema.

## API B – `PUT /api/orders/:id/cancel` (FR-10, Pool B)
Spec: chuyển đơn sang `canceled`, "chỉ được thực hiện khi đơn hàng chưa giao". README FR-10: user chỉ được hủy khi `pending` hoặc `confirmed`.

| Thử | Kết quả quan sát |
|---|---|
| Hủy đơn `pending` của mình | 200 `{"message":"Order canceled successfully"}` |
| Hủy lại đơn đã `canceled` | 400 `{"error":"Cannot cancel this order."}` |
| Hủy đơn của user khác | 404 `{"error":"Order not found"}` (chặn IDOR) |
| id không tồn tại / `abc` | 404 |
| Không token | 401 |
| Hủy đơn đang `shipping` | **200** |

Ứng viên bug: (1) **hủy được đơn đang giao** (mã nguồn còn chú thích điều kiện đúng là chỉ `pending`/`confirmed`); (2) API liên quan `GET /api/orders/:id` không cần token, xem được đơn của người khác (IDOR, SEC-02) — nằm ngoài 3 API nhưng dùng khi kiểm hậu điều kiện.

## API C – `PUT /api/admin/orders/:id/status` (FR-18 + FR-10, Pool C)
Spec: body `{"status": ...}`, 5 trạng thái `pending, confirmed, shipping, delivered, canceled`, API admin phải có quyền admin. SEC-03.

| Thử | Kết quả quan sát |
|---|---|
| Token **user thường** đổi pending → confirmed | **200** |
| Admin: confirmed → pending, confirmed → delivered | 400 `Invalid state transition from X to Y` |
| Admin: confirmed → canceled | 200 |
| Admin: canceled → delivered | **200** |
| `status` = `foo`, thiếu `status`, `CONFIRMED` | 400 (thông báo có `undefined` khi thiếu) |
| id không tồn tại | 404 |
| Không token | 401 |
| JWT tự ký bằng khóa trong mã nguồn, `role: admin`, `id` không tồn tại | **200** |

Bảng chuyển trạng thái đang cài: pending → {confirmed, canceled}; confirmed → {shipping, canceled}; shipping → delivered; **canceled → delivered**.
Ứng viên bug: (1) **SEC-03** không kiểm `role`, user thường đổi được trạng thái đơn; (2) canceled → delivered được phép; (3) khóa JWT nằm trong mã nguồn nên ai cũng tự ký được token admin.

## Cần SV chốt (oracle)
1. Phản hồi thành công/lỗi của 3 API: spec không có schema → dùng hình dạng quan sát được làm schema "giả định", ghi rõ trong báo cáo, và kiểm theo spec/README ở chỗ có quy định (FR-10, SEC-03, SEC-06).
2. Quy tắc chuyển trạng thái đúng (oracle cho API B, C): theo README FR-10 — pending → confirmed → shipping → delivered; hủy (user hoặc admin) ở pending/confirmed; `delivered` và `canceled` là trạng thái kết thúc, không đi tiếp. Điểm mơ hồ: README ghi khi `shipping` "chỉ Admin mới có thể thao tác" nhưng sơ đồ không có shipping → canceled; mình đề xuất coi admin hủy đơn `shipping` là **không hợp lệ** (theo sơ đồ), ghi chú mơ hồ trong báo cáo.
3. Mã lỗi mong đợi khi user thường gọi API admin: 403 (spec không nói, theo thông lệ).
4. Cập nhật một phần ở API A: kỳ vọng các trường không gửi giữ nguyên (spec không nói rõ) → ghi là giả định.
