# HW06 – API Testing (EShop) – MSSV 23120399

Kiểm thử API của EShop (`https://github.com/ttbhanh/eshop-sut`) bằng Postman + Newman, có dùng AI theo từng bước và human review.

Repo bài làm (công khai): https://github.com/NguyenSonTung16/HW06

## API đã chọn
| Pool | API | Chức năng |
|---|---|---|
| A | `PUT /api/users/me` | FR-04 Cập nhật hồ sơ cá nhân |
| B | `PUT /api/orders/:id/cancel` | FR-10 Hủy đơn hàng |
| C | `PUT /api/admin/orders/:id/status` | FR-18 Admin cập nhật trạng thái đơn hàng |

## Bảng tự chấm
| STT | Tiêu chí | Điểm tối đa | Tự chấm |
|---|---|---|---|
| 1 | API 1 — full pipeline (generate + audit + extend + execute + bugs) | 30 | 30 |
| 2 | API 2 — full pipeline | 30 | 30 |
| 3 | API 3 — full pipeline | 30 | 30 |
| 4 | Agent Skills (AI-driven test generator) | 10 | 10 |
| | **Tổng** | **100** | **100** |

Lý do tự chấm: 
- **API A, B, C (mỗi API 30):** đủ 5 bước của pipeline. (1) Sinh case bằng AI theo từng lượt: A 47, B 35, C 42 case AI, đều đạt ngưỡng ≥ 35 cùng với case sinh viên. (2) Audit: mỗi case có nhãn VALID / INVALID / INCOMPLETE; 43 case không VALID đã được sửa (37 INCOMPLETE, 6 INVALID), dữ liệu trong `docs/TestCases.xlsx`. (3) Bổ sung: 5 case của sinh viên cho mỗi API, kèm lý do AI bỏ sót. (4) Thực thi: chạy Newman, 139 case, 107 PASS, 32 FAIL, có `report.html` và ảnh console. (5) Bug: 8 bug (BUG-01 đến BUG-08), mỗi bug có GitHub Issue (#1 đến #8) kèm ảnh.
- **Agent Skill (10):** skill `api-test-generator`, sơ đồ tự vẽ (`docs/generator/diagram.drawio`), pseudocode và `design-decisions.md`. Video demo (YouTube, unlisted): https://youtu.be/tBhH37yc22c
- **CI/CD:** workflow GitHub Actions có hai commit mẫu (run #3 xanh, run #4 đỏ có một case FAIL) và run #5 sau revert.
- **Hạn chế đã ghi nhận:** mock server, monitor và deploy Render chưa làm (đề không bắt buộc); gói Postman Free không cho file dữ liệu nên data-driven chạy bằng Newman CLI.

## Test summary
| Chỉ số | Giá trị |
|---|---|
| Số API kiểm thử | 3 |
| Test case do AI sinh | 124 |
| Test case do sinh viên bổ sung | 15 (5 mỗi API) |
| Test case đã chạy | 139 |
| Test case PASS | 107 |
| Test case FAIL | 32 (đều thuộc 8 bug) |
| Số bug | 8 (BUG-01 đến BUG-08, GitHub Issues #1 đến #8) |
| Lượt chạy CI mẫu | 5 |

Theo từng API:

| API | Case | PASS | FAIL | Bug |
|---|---|---|---|---|
| A `PUT /api/users/me` | 52 | 28 | 24 | BUG-01 đến BUG-05 |
| B `PUT /api/orders/:id/cancel` | 40 | 36 | 4 | BUG-06, BUG-07 |
| C `PUT /api/admin/orders/:id/status` | 47 | 43 | 4 | BUG-07, BUG-08 |

Chi tiết: `docs/Main_Report.md`, `docs/TestCases.xlsx`.

## Nội dung nộp bài
- Báo cáo đầy đủ: `docs/Main_Report.md` và `docs/Main_Report.pdf`
- Tính năng Postman đã dùng: `docs/Postman_Features.md`
- CI/CD: `docs/CICD_Report.md`, workflow `.github/workflows/api-tests.yml`
- Bộ sinh test (Agent Skill): `skills/api-test-generator/`, sơ đồ và pseudocode trong `docs/generator/`; video demo: https://youtu.be/tBhH37yc22c
- Nhật ký AI: `audit/AI_LOG.md`; báo cáo AI Audit: `docs/AI_Audit_Report.docx`
- AI Critique: `docs/AI_Critique.md`
- Git commit log: `docs/Git_Commit_Log.txt`

## Cấu trúc thư mục
- `audit/` – nhật ký AI (`AI_LOG.md`) và ghi chú từng bước.
- `docs/` – báo cáo.
- `skills/` – Agent Skill bộ sinh test API.
- `tools/` – script tiện ích (khởi động backend, push GitHub).
- `postman/`, `reports/`, `evidence/`, `bug-reports/` – collection, kết quả Newman, ảnh bằng chứng, báo cáo bug.

## Ghi chú
- Gói Postman Free không cho chọn file dữ liệu trong Collection Runner, nên phần data-driven chạy bằng Newman CLI (`-d`).
- Mock server, monitor và deploy Render: chưa hoàn thành (xem `docs/Postman_Features.md`).
