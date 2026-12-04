---
name: api-test-generator
description: Sinh bộ test case API bằng AI theo từng kỹ thuật (phân vùng/biên, chuyển trạng thái, bảo mật, schema) từ đặc tả API, rồi đổi sang Postman collection và Excel. Dùng khi cần test API REST có đặc tả markdown.
---

# api-test-generator

Quy trình biến `api_specification.md` (+ README có FR/SEC) thành test case JSON, collection Postman chạy được bằng Newman và file Excel. AI **sinh**, con người **audit** và **bổ sung**; script chỉ làm phần cơ học.

## Nguyên tắc
1. **Mỗi kỹ thuật một prompt riêng.** Không gộp "sinh test cho API này" thành một prompt chung: prompt chung cho kết quả nông, dồn vào case thành công, bỏ sót bảo mật và chuyển trạng thái.
2. **Oracle (kết quả mong đợi) lấy từ đặc tả/README, không lấy từ hành vi hiện tại của hệ thống.** Chỗ đặc tả im lặng thì ghi vào `docs/Assumptions.md` kèm lý do. Nếu lấy đúng hành vi thật làm mong đợi thì không bao giờ bắt được bug.
3. **AI không tự gán `ai_verdict`.** Verdict VALID / INVALID / INCOMPLETE do người audit gắn (G3).
4. Mọi request mang header `X-Student-Id`; collection tự in giá trị này ra console trước mỗi request.
5. Case dự kiến fail vì bug đã biết gắn `known_bug` (vào folder `known-bugs`, CI không chạy folder này).

## Quy trình G0–G7
| Bước | Ai làm | Việc | Công cụ / đầu ra |
|---|---|---|---|
| G0 | script | Tách đặc tả thành danh sách endpoint | `node scripts/parse-spec.mjs <api_specification.md> endpoints.json` |
| G1 | AI | Sinh test case, **từng kỹ thuật một prompt**: EP/BVA → ST → SEC → SCHEMA | JSON theo `schemas/testcase.schema.json`; prompt mẫu ở `references/prompts.md` |
| G2 | script | Kiểm định dạng, id trùng, đủ số lượng | `node scripts/validate-testcases.mjs <file> --min 35` |
| G3 | **người** | Audit: gắn `ai_verdict`, `reason`, `fix` cho từng case | sửa trực tiếp file JSON |
| G4 | **người** | Bổ sung ≥ 5 case AI sót (`source: "SV"` + `why_ai_missed`) | `--sv-min 5` khi validate |
| G5 | script | Sinh Postman collection + environment | `node scripts/build-collection.mjs --cases ... --out collection.json --env-out env.json` |
| G6 | người | Chạy Newman, giữ báo cáo | `newman run collection.json -e env.json -r cli,htmlextra` |
| G7 | script | Xuất Excel (sheet TestCases + Summary) | `node scripts/export-excel.mjs --cases ... --out testcases.xlsx` |

## Định dạng test case
Xem `schemas/testcase.schema.json`. Điểm chính:
- `request.auth`: `none` | `user` | `admin` | `invalid` | `forged_admin` (JWT tự ký bằng khóa lộ trong mã nguồn, dùng cho SEC).
- `setup`: các bước chuẩn bị chạy trước case (ví dụ checkout tạo đơn, admin đẩy trạng thái); `save` lưu giá trị từ body phản hồi vào biến collection, `expect_status` kiểm bước chuẩn bị.
- `expected`: `status` (bắt buộc), `body_match` (khóa/giá trị bằng nhau), `schema` (JSON Schema draft-07).

## Cách dùng một lượt
1. Chạy G0, đọc `endpoints.json`, chọn API.
2. Với từng kỹ thuật, dán prompt mẫu tương ứng (kèm đoạn đặc tả + quy tắc README liên quan) và lưu kết quả; hợp nhất vào `testcases/<api>/generated.json`.
3. Chạy G2 cho tới khi sạch lỗi. Dừng ở đây để người audit (G3–G4).
4. Sau audit: G5, G6, G7.

## Điều AI không được làm trong skill này
- Tự gắn verdict, tự viết `why_ai_missed` thay người cho case `source: "SV"`.
- Dùng kết quả chạy thực tế làm `expected` rồi cho là "PASS".
- Bịa ảnh chụp / số liệu chạy Newman: bằng chứng chạy do người chạy và chụp.

## Tự kiểm thử skill
`npm install && npm test` (12 test cho parse-spec, validate, build-collection, export-excel).
