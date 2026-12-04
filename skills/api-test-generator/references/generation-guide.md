# Hướng dẫn sinh test case cho từng kỹ thuật (G1)

Áp dụng cho API đang làm; mỗi mục là **một lượt sinh riêng**. Mọi lượt: đọc đoạn spec của endpoint, các FR/SEC liên quan trong README, và `schemas/testcase.schema.json`; xuất một mảng JSON, không có `id`; điền `requirements`, `spec_ref`, `source: "AI"`.

## Lượt 1: Phân vùng tương đương + giá trị biên (EP / BVA)
- Với TỪNG tham số (body, path, header) lập bảng phân vùng hợp lệ/không hợp lệ rồi chọn đại diện mỗi phân vùng (`technique: "EP"`) và các giá trị biên của phân vùng có biên số/độ dài (`technique: "BVA"`: min−1, min, max, max+1, rỗng, thiếu trường).
- Điền `partition` bằng tên phân vùng/biên đang kiểm.
- Kết quả mong đợi theo spec/README (ví dụ FR-04 cho số điện thoại). Hành vi không được quy định: `expected.note` = "Giả định: ...".
- Phần dữ liệu cần trạng thái riêng (user, đơn) tạo bằng `setup`/`fixture`; không dùng id cố định.

## Lượt 2: Chuyển trạng thái (ST), chỉ API liên quan đơn hàng
- Máy trạng thái FR-10: pending → confirmed → shipping → delivered; hủy ở pending/confirmed; delivered và canceled là cuối.
- Lập ma trận (trạng thái hiện tại × hành động của API), sinh case cho mọi chuyển hợp lệ, mọi chuyển không hợp lệ, và trạng thái cuối. Với API của user và API admin dùng đúng vai trò (`auth`).
- Mỗi case có `setup` đưa một đơn MỚI về trạng thái xuất phát (checkout, rồi admin đổi trạng thái từng bước, mỗi bước có `expect_status`), lưu `orderId` bằng `save`.
- `requirements` phải chứa `FR-10`.

## Lượt 3: Bảo mật (SEC)
- Đọc SEC-01…SEC-07 trong README, mỗi case gắn đúng SEC-xx vào `requirements`.
- Phủ tối thiểu: thiếu token; token sai (`invalid`); token giả tự ký (`forged_admin`); user thường gọi API admin; IDOR (đơn/hồ sơ của người khác, dùng `fresh_user` hoặc đơn của user khác); SQL injection ở mỗi tham số chuỗi; nâng quyền qua body (`role`); body JSON hỏng (`raw_body`); sai kiểu dữ liệu.
- Case sửa dữ liệu dùng chung (ví dụ đổi `role`) dùng `fresh_user` và `teardown`.

## Lượt 4: Schema phản hồi (SCHEMA)
- Với phản hồi thành công và từng phản hồi lỗi có thể xảy ra, viết `expected.schema` (JSON Schema draft-07: `type`, `required`, `additionalProperties`).
- Spec không có schema: suy từ spec và README, ghi `expected.note` = "Giả định: ..." (phải khớp `docs/Assumptions.md`).

## Sau khi sinh
Không tự đếm bằng mắt: chạy G2 để script đếm và báo thiếu.
