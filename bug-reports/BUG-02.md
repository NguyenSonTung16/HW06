# BUG-02: PUT /api/users/me không kiểm tra dữ liệu đầu vào (phone, name, shipping_address)

**Title (GitHub Issue):** [BUG-02] PUT /api/users/me không kiểm tra dữ liệu đầu vào (phone, name, shipping_address)
**Labels:** bug, FR-04, severity:medium
**API:** `PUT /api/users/me` (API A, spec 2.2)

## Yêu cầu bị vi phạm
- FR-04 (README): phone bắt đầu bằng 0 và có 10–11 chữ số.
- Giả định #5 (`docs/Assumptions.md`): phone vi phạm FR-04 bị từ chối với 400.
- Name và address (không phải yêu cầu của README) dựa trên giả định #7 (name rỗng bị từ chối), #8 (name sai kiểu), #11 (address phải là chuỗi), #15 (name chỉ khoảng trắng bị từ chối).

## Mức độ
Medium. Dữ liệu sai định dạng được lưu vào hồ sơ; phone sai vi phạm quy tắc README, các trường khác thiếu kiểm tra kiểu và rỗng.

## Test case tự động ảnh hưởng
**Phone (13 case, căn cứ FR-04 và #5):** A-EP-08 (không bắt đầu bằng 0), A-EP-09 (chữ cái), A-EP-10 (rỗng), A-EP-11 (dấu gạch ngang), A-EP-12 (kiểu số), A-EP-13 (null), A-EP-18 (khoảng trắng hai đầu), A-EP-19 (+84), A-BVA-01 (9 chữ số), A-BVA-04 (12 chữ số), A-BVA-05 (1 chữ số), A-BVA-08 (1000 chữ số), A-SCHEMA-04 (phone `abc`, kiểm cả status và schema `{error}`).

**Name và address (4 case, chỉ dựa trên giả định, không phải README):** A-EP-14 (name rỗng, #7), A-EP-15 (name là số, #8), A-EP-17 (address là mảng, #11), A-EP-20 (name toàn khoảng trắng, #15).

Sinh viên xác nhận đây là một bug (G7, 04/12/2026): hệ thống không kiểm tra đầu vào; nhóm name/address được gộp vào cùng bug nhưng cần đọc theo đúng căn cứ là giả định.

## Bước tái hiện
1. Đăng ký và đăng nhập user mới (`POST /api/register`, `POST /api/login`), lấy token.
2. `PUT /api/users/me` với `Authorization: Bearer <token>` và body, ví dụ `{"name":"Nguyen Van B","shipping_address":"2 Hai Ba Trung","phone":"1912345678"}` (hoặc `phone: "abc"`, `"phone": null`, `"name": ""`, `"shipping_address": ["a","b"]`...).

## Expected
400 và body `{"error": string}` cho từng dữ liệu không hợp lệ ở trên (giả định #5, #6, #7, #8, #11, #15).

## Actual
Tất cả trả `200 {"message":"Profile updated"}`, ví dụ phone `1912345678`, phone `abc`, name `""`, address `["a","b"]`. Trong `newman.json`, đây là các mục 2–13, 19, 20, 22–25 của danh sách lỗi.

## Môi trường
SUT `ttbhanh/eshop-sut` chạy cục bộ (Express + SQLite, cổng 3000), Newman 6.2.3, header `X-Student-Id: 23120399`. Bộ báo cáo trong `reports/A-users-me/` do AI chạy trên Linux (Node 22); ảnh console trong `evidence/` do sinh viên chạy lại trên Windows 11 (Node v24) với backend khởi động mới, kết quả khớp (181 assertion, 25 failed).

## Bằng chứng
- `evidence/A-console-4-loi-01-06.png`: Mục 2–6: phone sai định dạng vẫn trả 200 (A-EP-08 đến A-EP-12)
- `evidence/A-console-5-loi-07-16.png`: Mục 7–13: phone null, name rỗng/số, address mảng, phone BVA (A-EP-13, 14, 15, 17, A-BVA-01, 04, 05)
- `evidence/A-console-6-loi-17-25.png`: Mục 19–20, 22–25: phone `abc`, phone khoảng trắng, +84, 1000 chữ số, name khoảng trắng

## Ghi chú
- A-SCHEMA-04 fail cả status (200 thay vì 400) lẫn schema (thiếu `error`).
- Các case name/address phụ thuộc giả định của nhóm; nếu giảng viên xác nhận quy tắc khác thì sửa giả định và case, phần phone vẫn là vi phạm trực tiếp FR-04.
- GitHub Issue: https://github.com/NguyenSonTung16/HW06/issues/2 (đăng ngày 04/12/2026, kèm ảnh console).
