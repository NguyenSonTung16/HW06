# Tính năng Postman đã dùng trong HW06 (MSSV 23120399)

Bảng này liệt kê các tính năng đề yêu cầu ("Exercise as many Postman features as you reasonably can"), trạng thái thực tế, và ảnh hoặc file chứng minh. Mục chưa làm được ghi rõ lý do.

| # | Tính năng | Trạng thái | Bằng chứng | Ghi chú |
|---|---|---|---|---|
| 1 | Workspace riêng `HW06` | Đã làm | `evidence/P4-1-workspace-3-collections.png` | Ba collection đổi tên theo API để không trùng. |
| 2 | Collection theo folder | Đã làm | `postman/A-users-me.collection.json`, `postman/B-orders-cancel.collection.json`, `postman/C-admin-orders-status.collection.json`, `postman/D-data-driven.collection.json` | Mỗi collection có folder API, folder `known-bugs` chứa case xác nhận bug. |
| 3 | Biến collection | Đã làm | `evidence/P4-2-collection-variables.png` | `studentId`, `userEmail`, `userPassword`, `adminEmail`, `adminPassword`, `jwtSecret`. |
| 4 | Biến động (sinh ra khi chạy) | Đã làm | `evidence/P4-2-request-headers-200.png`, `evidence/P4-2-variables-tokenFresh.png` | `tokenFresh`, `freshEmail`, `tokenUser`, `tokenAdmin`, `tokenForged` được ghi bằng `pm.collectionVariables.set` trong pre-request và setup request. |
| 5 | Environment | Đã làm | `evidence/P4-3-environments-list.png`, `evidence/P4-3-env-local-baseurl.png` | `local` (`postman/env.json`) và `ci` (`postman/ci-env.json`), cùng `baseUrl = http://localhost:3000`. |
| 6 | Pre-request script cấp collection | Đã làm | `evidence/P4-4-prerequest-script.png`, `evidence/P4-4-console-student-id.png` | In `X-Student-Id: 23120399 \| <tên request>` mỗi lần gửi; đăng nhập lấy token; tạo `tokenForged` để test token giả. |
| 7 | Test script `pm.test` | Đã làm | `evidence/P4-5-bva02-posttest.png` | Ví dụ `A-BVA-02: status 200`. |
| 8 | Kiểm schema `pm.response.to.have.jsonSchema` | Đã làm | `evidence/P4-5-schema01-posttest.png`, `evidence/P4-5-schema01-testresults.png` | `A-SCHEMA-01` kiểm `{message: string}`; cả 2 test PASSED. |
| 9 | Collection Runner với file dữ liệu | Làm bằng Newman, chưa làm trong Runner | `evidence/P4-6-newman-command-iter1-2.png`, `evidence/P4-6-newman-summary.png`, `evidence/P4-6-newman-iter12-13.png`, `reports/D-data-driven/run-report.json` | Gói Free của Postman chặn chọn file dữ liệu trong Runner (hộp thoại "Upgrade to use data files"). Chạy bằng Newman CLI với `-d postman/data/users-me-partitions.json`, 15 iteration. Xem `docs/Postman_DataDriven.md`. |
| 10 | Newman CLI và reporter htmlextra | Đã làm | `reports/A-users-me/`, `reports/B-orders-cancel/`, `reports/C-admin-orders-status/` | Mỗi thư mục có `newman.json` và `report.html`. |
| 11 | Mock server từ example của collection | Chưa làm | — | Chưa thực hiện; đề không bắt buộc. |
| 12 | Monitor | Chưa làm | — | Kế hoạch: chạy monitor trên bản deploy Render, dự phòng bằng mock (D4). |
| 13 | Deploy Render và environment `render` | Chưa làm | — | Chưa thực hiện; đề không bắt buộc. |
| 14 | GitHub Actions chạy Newman (ngoài Postman) | Đã làm | `docs/CICD_Report.md`, `.github/workflows/api-tests.yml` | 5 run mẫu, gồm 2 commit mẫu (một run xanh, một run có 1 case fail). |

Tóm lại: đã dùng 10 trên 14 tính năng. Ba mục chưa làm là mock server, monitor và Render. Mục 9 dùng Newman thay cho Runner vì giới hạn của gói Free.
