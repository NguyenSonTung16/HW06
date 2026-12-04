# Giả định dùng làm oracle (HW06)

Đặc tả API và README không nói hết schema phản hồi và mã lỗi. Chỗ thiếu thì dùng các giả định sau (chốt ngày 04/12/2026, nguồn khảo sát: `audit/P1-api-survey.md`). Mỗi giả định là chỗ có thể bàn lại, không phải sự thật về hệ thống.

| # | Giả định | Nguồn / lý do | Áp dụng |
|---|---|---|---|
| 1 | Hình dạng phản hồi thành công và lỗi (ví dụ `{"message":...}`, `{"error":...}`) là schema "giả định" suy từ khảo sát; chỗ đã có quy định trong spec/README thì kiểm theo quy định, không theo hành vi quan sát | Spec không có schema phản hồi | A, B, C (nhóm SCHEMA) |
| 2 | Máy trạng thái FR-10: pending → confirmed → shipping → delivered; hủy ở pending/confirmed; delivered và canceled là cuối. Admin hủy đơn shipping cũng coi là không hợp lệ | README FR-10 (chỉ nói rõ cho user; phần admin là suy ra) | B, C (nhóm ST) |
| 3 | User thường gọi API admin → 403; thiếu token → 401; token sai → 403 | Quy ước HTTP; spec không nêu | C (nhóm SEC), mọi API (thiếu token) |
| 4 | `PUT /api/users/me` cập nhật một phần: trường không gửi giữ nguyên giá trị cũ; `role` và email không đổi được qua API này | README FR-04 (role, email), phần "giữ nguyên" là giả định | A (nhóm EP, SEC) |

Lưu ý: các giả định 2 và 4 có thể hỏi giảng viên/TA để xác nhận; nếu được xác nhận khác, sửa bảng này và các case liên quan ở bước audit (G3).
