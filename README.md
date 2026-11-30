# HW06 – API Testing (EShop) – MSSV 23120399

Kiểm thử API của EShop (`https://github.com/ttbhanh/eshop-sut`) bằng Postman + Newman, có dùng AI theo từng bước và human review.

## API đã chọn
| Pool | API | Chức năng |
|---|---|---|
| A | `PUT /api/users/me` | FR-04 Cập nhật hồ sơ cá nhân |
| B | `PUT /api/orders/:id/cancel` | FR-10 Hủy đơn hàng |
| C | `PUT /api/admin/orders/:id/status` | FR-18 Admin cập nhật trạng thái đơn hàng |

## Bảng tự chấm
| STT | Tiêu chí | Điểm tối đa | Tự chấm |
|---|---|---|---|
| 1 | API 1 — full pipeline (generate + audit + extend + execute + bugs) | 30 | |
| 2 | API 2 — full pipeline | 30 | |
| 3 | API 3 — full pipeline | 30 | |
| 4 | Agent Skills (AI-driven test generator) | 10 | |
| | **Tổng** | **100** | |

## Test summary
(Điền sau khi chạy: số API, test case AI sinh / SV thêm / đã chạy / pass / fail, số bug.)

## Cấu trúc thư mục
- `PLAN.md` – kế hoạch thực hiện.
- `audit/` – nhật ký AI (`AI_LOG.md`) và ghi chú từng bước.
- `docs/` – báo cáo.
- `skills/` – Agent Skill bộ sinh test API.
- `tools/` – script tiện ích (khởi động backend, push GitHub).
