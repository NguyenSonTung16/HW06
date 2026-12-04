# Prompt mẫu cho G1 (một prompt cho mỗi kỹ thuật)

Chỗ `<...>` điền theo API. Luôn đính kèm: đoạn đặc tả của endpoint, các FR/SEC liên quan trong README, và nội dung `schemas/testcase.schema.json`. Yêu cầu trả về **một mảng JSON duy nhất**, không kèm giải thích.

## 1. Phân vùng tương đương + giá trị biên (EP/BVA)
> Bạn là kỹ sư kiểm thử. API: `<METHOD /path>`. Đặc tả: `<dán>`. Quy tắc: `<FR liên quan, ví dụ FR-04>`.
> Với TỪNG tham số (body, path, header) hãy liệt kê phân vùng hợp lệ/không hợp lệ và giá trị biên, rồi sinh test case. Chỉ dùng kỹ thuật `EP` hoặc `BVA`, id dạng `<A|B|C>-EP-nn`. Kết quả mong đợi phải theo ĐẶC TẢ/README, không đoán theo hành vi hệ thống. Chỗ đặc tả không nói rõ, ghi vào `expected.note` là "giả định". Không gán `ai_verdict`.

## 2. Chuyển trạng thái (ST) — chỉ cho API liên quan đơn hàng
> API: `<METHOD /path>`. Máy trạng thái (FR-10): pending → confirmed → shipping → delivered; hủy ở pending/confirmed; delivered và canceled là trạng thái cuối.
> Sinh test case cho (a) mọi chuyển hợp lệ, (b) mọi chuyển không hợp lệ (ma trận 5×5), (c) trạng thái cuối. Mỗi case có `setup` đưa đơn về đúng trạng thái xuất phát (dùng checkout và API admin), biến `orderId` lưu bằng `save`. id dạng `<A|B|C>-ST-nn`.

## 3. Bảo mật (SEC)
> API: `<METHOD /path>`. Yêu cầu: SEC-01 đến SEC-07 trong README: `<dán>`.
> Sinh test case cho: thiếu token, token sai/hết hạn, token giả tự ký (`forged_admin`), user thường gọi API admin, IDOR (truy cập tài nguyên người khác), SQL injection trong từng tham số chuỗi, nâng quyền qua body (`role`), body JSON hỏng, kiểu dữ liệu sai. id dạng `<A|B|C>-SEC-nn`, ghi `requirement`.

## 4. Schema phản hồi (SCHEMA)
> API: `<METHOD /path>`. Với phản hồi thành công và mọi phản hồi lỗi có thể xảy ra, viết `expected.schema` (JSON Schema draft-07: `required`, `type`, `additionalProperties`). Đặc tả không có schema: suy từ đặc tả + README, ghi `note` là "giả định". id dạng `<A|B|C>-SCHEMA-nn`.
