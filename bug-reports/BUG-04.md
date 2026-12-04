# BUG-04: Body JSON hỏng trả trang HTML kèm stack trace và đường dẫn nội bộ

**Title (GitHub Issue):** [BUG-04] Body JSON hỏng trả trang HTML kèm stack trace và đường dẫn nội bộ
**Labels:** bug, SEC-02, severity:medium
**API:** `PUT /api/users/me` (API A, spec 2.2)

## Yêu cầu bị vi phạm
- Giả định #13 (`docs/Assumptions.md`): JSON hỏng trả 400, JSON `{"error": string}`, không chứa stack trace hay đường dẫn nội bộ. Đây là hợp đồng mong muốn, không lấy HTML lỗi của SUT làm chuẩn.
- Giả định #6: lỗi 400 là JSON `{"error": string}`.
- Yêu cầu bảo mật nền tảng: không lộ chi tiết nội bộ ra phản hồi lỗi (README không có mục riêng, nên đây thuộc giả định bảo mật).

## Mức độ
Medium. Lộ thông tin nội bộ (thư viện, đường dẫn file của server) qua thông báo lỗi.

## Test case tự động ảnh hưởng
- A-SEC-16: JSON hỏng trả 400, không lộ chi tiết nội bộ.
- A-SCHEMA-05: phản hồi 400 do JSON hỏng là JSON `{error:string}`.

Sinh viên xác nhận là bug (G7, 04/12/2026) theo giả định bảo mật #13.

## Bước tái hiện
1. Đăng ký và đăng nhập user mới, lấy token.
2. `PUT /api/users/me` với `Authorization: Bearer <token>`, `Content-Type: application/json` và body thô hỏng: `{"name": "A",`.

## Expected
400 và body JSON `{"error": "..."}`, không chứa stack trace hay đường dẫn file.

## Actual
Status 400 nhưng body là trang HTML (`<!DOCTYPE html>`) có `<pre>SyntaxError: Expected double-quoted property name in JSON at position 13 ...` cùng stack trace gồm đường dẫn `node_modules/body-parser/lib/types/json.js`, `raw-body/index.js`. Hai assertion lỗi `JSONError: Unexpected token '<'` là mục 17 và 21 của danh sách lỗi.

## Môi trường
SUT `ttbhanh/eshop-sut` chạy cục bộ (Express + SQLite, cổng 3000), Newman 6.2.3, header `X-Student-Id: 23120399`. Bộ báo cáo trong `reports/A-users-me/` do AI chạy trên Linux (Node 22); ảnh console trong `evidence/` do sinh viên chạy lại trên Windows 11 (Node v24) với backend khởi động mới, kết quả khớp (181 assertion, 25 failed).

## Bằng chứng
- `reports/A-users-me/newman.json`, `report.html`, `console.log`; ảnh tổng kết `evidence/A-console-2-tong-ket.png` (181 assertion, 25 failed).

## Ghi chú
- Đường dẫn tuyệt đối trong stack trace phụ thuộc máy chạy SUT; kết luận (có lộ stack trace) không đổi.
- GitHub Issue: https://github.com/NguyenSonTung16/HW06/issues/4 (đăng ngày 04/12/2026, kèm ảnh console).
