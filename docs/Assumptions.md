# Giả định dùng làm oracle (HW06)

Đặc tả API và README không nói hết schema phản hồi và mã lỗi. Chỗ thiếu thì dùng các giả định sau (chốt ngày 04/12/2026, nguồn khảo sát: `audit/P1-api-survey.md`). Mỗi giả định là chỗ có thể bàn lại, không phải sự thật về hệ thống.

| # | Giả định | Nguồn / lý do | Áp dụng |
|---|---|---|---|
| 1 | Hình dạng phản hồi thành công và lỗi (ví dụ `{"message":...}`, `{"error":...}`) là schema "giả định" suy từ khảo sát; chỗ đã có quy định trong spec/README thì kiểm theo quy định, không theo hành vi quan sát | Spec không có schema phản hồi | A, B, C (nhóm SCHEMA); ngoại lệ lỗi parse JSON: xem #13 |
| 2 | Máy trạng thái FR-10: pending → confirmed → shipping → delivered; hủy được ở pending và confirmed; delivered và canceled là cuối. Hủy đơn ở trạng thái shipping không được quy định rõ, không sinh case kỳ vọng (khoảng trống của spec, sinh viên chọn 04/12/2026) | README FR-10 (sơ đồ chỉ vẽ hủy từ pending/confirmed) | B, C (nhóm ST) |
| 3 | User thường gọi API admin → 403; thiếu token → 401; token sai → 403 | Quy ước HTTP; spec không nêu | C (nhóm SEC), mọi API (thiếu token) | *(Sinh viên xác nhận 04/12/2026.)*
| 4 | `PUT /api/users/me` cập nhật một phần: trường không gửi giữ nguyên giá trị cũ; `role` và email không đổi được qua API này | README FR-04 (role, email), phần "giữ nguyên" là giả định | A (nhóm EP, SEC) |
| 5 | Phone vi phạm FR-04 (không bắt đầu bằng 0, có ký tự khác chữ số, rỗng, `null`, kiểu số, độ dài ngoài 10–11) bị từ chối với status 400 | FR-04 nêu điều kiện hợp lệ nhưng không nêu mã lỗi; 400 là mã quy ước cho dữ liệu sai | A (EP, BVA) |
| 6 | Phản hồi lỗi 400 là JSON `{"error": string}`. Chỉ áp dụng cho case có kiểm body/schema | Quy ước; spec không có schema lỗi (cụ thể hóa #1) | A (SCHEMA, SEC-16) |
| 7 | `name` rỗng (`""`) bị từ chối 400 | README/spec không nêu; quy tắc tối thiểu cho họ tên | A (EP) |
| 8 | `name` không phải chuỗi (ví dụ số) bị từ chối 400 | Spec không nêu kiểu dữ liệu của name | A (EP) |
| 9 | `name` Unicode hợp lệ (tiếng Việt có dấu) được chấp nhận 200 và lưu nguyên chuỗi | Hệ thống phục vụ người dùng Việt; spec không cấm | A (EP) |
| 10 | `name` tối thiểu 1 ký tự: 1 ký tự được chấp nhận 200 | Spec không nêu giới hạn dưới ngoài việc không rỗng (#7) | A (BVA) |
| 11 | `shipping_address` phải là chuỗi; mảng hoặc kiểu khác bị từ chối 400 | Spec chỉ nêu trường, không nêu kiểu | A (EP) |
| 12 | Body `{}` (không có trường nào) là cập nhật một phần rỗng: trả 200 và giữ nguyên hồ sơ, không bị từ chối | Spec không nêu; nhất quán với #4 (trường không gửi giữ nguyên). Sinh viên chốt 04/12/2026 | A (EP) |
| 13 | JSON hỏng trả 400 với JSON `{"error": string}`, không chứa stack trace hay đường dẫn nội bộ. Đây là hợp đồng mong muốn, không lấy HTML lỗi mặc định của SUT làm chuẩn | Bảo mật cơ bản (không lộ chi tiết nội bộ); cụ thể hóa #6 | A (SEC, SCHEMA) |
| 14 | Robustness: `name` 1000 ký tự không gây lỗi máy chủ (status dưới 500); chấp nhận hay từ chối đều được | Spec không nêu giới hạn độ dài trên | A (BVA) |
| 15 | `name` chỉ gồm khoảng trắng (không có ký tự hiển thị) được xem là rỗng và bị từ chối 400 | Quy tắc hợp thức hóa dữ liệu; spec không nêu | A (EP) |
| 16 | Gửi lặp lại cùng payload PUT hợp lệ cho hồ sơ cho kết quả cuối giống sau lần đầu, không phát sinh thay đổi cộng dồn | Bổ sung kiểm tra tính lặp lại của thao tác cập nhật; spec không mô tả rõ | A (EP) |
| 17 | Chuyển trạng thái không hợp lệ (ví dụ hủy đơn canceled/delivered, admin đặt canceled → delivered) trả 400 với body `{"error": string}` | FR-10 yêu cầu lỗi cho chuyển đổi không hợp lệ nhưng không nêu mã; 400 là mã quy ước | B (ST), C | *(Sinh viên xác nhận 04/12/2026.)*
| 18 | Đơn không tồn tại, hoặc user thường hủy đơn không thuộc mình, trả 404 với `{"error": string}`. Giới hạn sở hữu chỉ áp cho user thường; Admin được hủy đơn pending hoặc confirmed theo FR-10 | FR-11 (chỉ xem đơn của mình); FR-10 (Admin hủy); mã 404 là quy ước | B (EP, SEC, SCHEMA) | *(Sinh viên thu hẹp và xác nhận 04/12/2026.)*
| 19 | Id đơn không phải số nguyên hợp lệ (chữ, SQLi, `0`, số âm) không khớp đơn nào và trả 404 | Spec không nêu; 404 là hệ quả của tra cứu theo id | B (BVA, EP, SEC) | *(Sinh viên xác nhận 04/12/2026.)*
| 20 | Id vượt biên int32 (2147483648) không gây lỗi máy chủ (không 5xx) | Robustness; spec không nêu giới hạn id | B (BVA) | *(Sinh viên xác nhận 04/12/2026.)*
| 21 | Trường `status` gửi trong body của API hủy bị bỏ qua; hủy vẫn đi theo máy trạng thái | Spec không nêu cách xử lý body thừa | B (EP) | *(Sinh viên xác nhận 04/12/2026.)*
| 22 | `status` trong body của API admin không thuộc 5 giá trị hợp lệ (sai chính tả, sai hoa thường, có khoảng trắng, rỗng, `null`, kiểu số, chứa SQL) hoặc thiếu trả 400 với `{"error": string}` | Spec 6.2 liệt kê 5 giá trị; mã 400 là quy ước | C (EP, SEC) | *(Sinh viên xác nhận 05/12/2026.)*
| 23 | Trường thừa trong body của API đổi trạng thái bị bỏ qua; chuyển hợp lệ vẫn trả 200 | Spec không nêu cách xử lý body thừa | C (EP) | *(Sinh viên chấp nhận làm oracle đã chọn 05/12/2026; đây là chính sách bổ sung, không phải yêu cầu ghi trong spec.)*
| 24 | Chuyển thành công trả 200 `{"message": string}` và trạng thái đơn đọc lại qua `GET /api/orders/:id` đúng giá trị mới; chuyển bị từ chối không đổi trạng thái đơn | FR-18 (State Machine của FR-10); `GET /api/orders/:id` dùng làm bước kiểm | C (ST) | *(Sinh viên xác nhận 05/12/2026.)*

| 25 | `PATCH /api/orders/:id/cancel` không được hỗ trợ, trả 404 và không đổi trạng thái đơn | Spec chỉ khai báo method PUT; hành vi với PATCH chưa mô tả | B (EP) | *(Sinh viên xác nhận 05/12/2026.)*

Lưu ý: các giả định 2, 4, 12 có thể hỏi giảng viên/TA để xác nhận; nếu được xác nhận khác, sửa bảng này và các case liên quan ở bước audit (G3).
