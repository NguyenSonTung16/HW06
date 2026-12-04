# BUG-03: Cập nhật một phần làm mất (null) các trường không gửi

**Title (GitHub Issue):** [BUG-03] Cập nhật một phần làm mất (null) các trường không gửi
**Labels:** bug, FR-04, severity:medium
**API:** `PUT /api/users/me` (API A, spec 2.2)

## Yêu cầu bị vi phạm
- Giả định #4 (`docs/Assumptions.md`): `PUT /api/users/me` cập nhật một phần, trường không gửi giữ nguyên giá trị cũ. Đây là giả định, spec/README không nêu rõ.

## Mức độ
Medium. Mất dữ liệu hồ sơ khi chỉ cập nhật một trường.

## Test case tự động ảnh hưởng
- A-EP-04: cập nhật một phần giữ nguyên trường không gửi.

Sinh viên xác nhận là bug (G7, 04/12/2026) theo giả định #4.

## Bước tái hiện
1. Đăng ký và đăng nhập user mới, lấy token.
2. `PUT /api/users/me` với `{"name":"Nguyen Van B","shipping_address":"2 Hai Ba Trung","phone":"0912345678"}` (200).
3. `PUT /api/users/me` với `{"name":"Ten Moi Thu Hai"}` (200).
4. `GET /api/users/me`.

## Expected
`name` là `"Ten Moi Thu Hai"`, `shipping_address` vẫn là `"2 Hai Ba Trung"`, `phone` vẫn là `"0912345678"` (trường không gửi giữ nguyên, theo giả định #4).

## Actual
GET trả `{"id":6,"name":"Ten Moi Thu Hai",...,"shipping_address":null,"phone":null}`: các trường không gửi bị xóa thành `null`, trái oracle cập nhật một phần. Là mục 1 trong danh sách lỗi của `newman.json`.

## Môi trường
SUT `ttbhanh/eshop-sut` chạy cục bộ (Express + SQLite, cổng 3000), Newman 6.2.3, header `X-Student-Id: 23120399`. Bộ báo cáo trong `reports/A-users-me/` do AI chạy trên Linux (Node 22); ảnh console trong `evidence/` do sinh viên chạy lại trên Windows 11 (Node v24) với backend khởi động mới, kết quả khớp (181 assertion, 25 failed).

## Bằng chứng
- `reports/A-users-me/newman.json`, `report.html`, `console.log`; ảnh tổng kết `evidence/A-console-2-tong-ket.png` (181 assertion, 25 failed).

## Ghi chú
- Căn cứ là giả định #4, không phải câu chữ của README. Nếu giảng viên xác nhận PUT là thay thế toàn bộ thì đây không phải bug và case phải sửa.
- GitHub Issue: https://github.com/NguyenSonTung16/HW06/issues/3 (đăng ngày 04/12/2026, kèm ảnh console).
