# Báo cáo HW06 – API Testing

**Sinh viên:** Nguyễn Sơn Tùng · **MSSV:** 23120399
**Repo:** https://github.com/NguyenSonTung16/HW06
**SUT:** EShop, `ttbhanh/eshop-sut` (commit `85af3ba875c88283615e22cb108f13e2fccaf0e9`)
**Trạng thái:** bản nộp.

---

## 1. Tóm tắt

- Kiểm thử 3 API: `PUT /api/users/me` (A), `PUT /api/orders/:id/cancel` (B), `PUT /api/admin/orders/:id/status` (C).
- Tổng 139 test case: A 52, B 40, C 47. Có 124 case do AI sinh và 15 case do sinh viên bổ sung (5 case mỗi API).
- Chạy Newman: 107 PASS, 32 FAIL. Cả 32 FAIL đều được phân loại vào 8 bug (BUG-01 đến BUG-08), mỗi bug có GitHub Issue (#1 đến #8) kèm ảnh console.
- CI/CD trên GitHub Actions: 5 lần chạy mẫu, gồm 2 commit mẫu (một run xanh, một run có 1 case fail).
- Postman: đã dùng 10 trên 14 tính năng, chi tiết ở `docs/Postman_Features.md`.
- Video demo Agent Skill (YouTube, unlisted): https://youtu.be/tBhH37yc22c

## 2. API được chọn

| API | Endpoint | Nhóm (Pool) | Chức năng | Lý do chọn |
|---|---|---|---|---|
| A | `PUT /api/users/me` | A | FR-04 Quản lý hồ sơ | Có nhiều phân vùng (name, phone, shipping_address), có rủi ro SEC-02, SEC-06 (đổi `role` từ client) và IDOR. |
| B | `PUT /api/orders/:id/cancel` | B | FR-10 Máy trạng thái đơn hàng | Quy tắc hủy theo trạng thái và IDOR (hủy đơn của người khác). |
| C | `PUT /api/admin/orders/:id/status` | C | FR-18 và FR-10 Quản lý đơn (admin) | Máy trạng thái pending → confirmed → shipping → delivered, và SEC-03 (user thường gọi API admin). |

## 3. Quy trình thực hiện

Mỗi API đi qua các bước G1 đến G7 theo đề, mỗi bước có một commit.

- **G1 Sinh bằng AI:** từng kỹ thuật một prompt riêng (phân vùng và biên, chuyển trạng thái, bảo mật, schema). Không dùng một prompt chung cho cả API.
- **G2 Audit:** sinh viên gắn VALID, INVALID hoặc INCOMPLETE kèm lý do và bản sửa.
- **G3 Mở rộng:** sinh viên thêm 5 case AI bỏ sót, có giải thích lý do.
- **G4 Chạy:** Newman với header `X-Student-Id: 23120399`, sinh report `newman.json` và `report.html`.
- **G5 Dựng collection:** collection được dựng từ test case đã audit, có kiểm tra chạy lại độc lập (rerun-check).
- **G6 Chạy Newman:** ghi kết quả và ảnh console.
- **G7 Bug:** case xác nhận lỗi thật được đưa vào folder `known-bugs`, mỗi bug có file trong `bug-reports/` và một GitHub Issue.

Bộ sinh test được đóng gói thành Agent Skill `skills/api-test-generator/` (xem mục 8).

## 4. Kết quả

| API | Tổng case | AI sinh | Sinh viên thêm | PASS | FAIL | Số assertion (lần chạy lại) | Bug |
|---|---|---|---|---|---|---|---|
| A `PUT /api/users/me` | 52 | 47 | 5 | 28 | 24 | 25 FAIL | BUG-01 đến BUG-05 |
| B `PUT /api/orders/:id/cancel` | 40 | 35 | 5 | 36 | 4 | 184 assertion, 4 FAIL | BUG-06, BUG-07 |
| C `PUT /api/admin/orders/:id/status` | 47 | 42 | 5 | 43 | 4 | 209 assertion, 4 FAIL | BUG-07, BUG-08 |
| **Tổng** | **139** | **124** | **15** | **107** | **32** | | **8 bug** |

Số liệu A lấy từ lần chạy G6 trong `reports/A-users-me/`. Số liệu B và C lấy từ lần chạy lại ngày 05/12/2026, có trong `reports/B-orders-cancel/` và `reports/C-admin-orders-status/`.

Lưu ý: 4 FAIL của B và C và 4 FAIL của C-ST-12 nằm trong cùng nhóm bug, nên mục "Bug" không trùng tổng FAIL. Xem `docs/TestCases.xlsx` (sheet Summary và Traceability) để đối chiếu từng case.

Theo sheet Summary của `docs/TestCases.xlsx`, phân bố kỹ thuật là EP 45, BVA 15, ST 27, SEC 36, SCHEMA 16. Verdict sau audit: VALID 96, INVALID 6, INCOMPLETE 37. Không có case nào bị loại, và mọi FAIL đều đã được phân loại.

## 5. Bug đã báo cáo

| Bug | API | Mô tả | Mức độ | GitHub Issue |
|---|---|---|---|---|
| BUG-01 | A | User thường tự đổi `role` thành `admin` qua `PUT /api/users/me` (SEC-06) | critical | #1 |
| BUG-02 | A | Không kiểm tra đầu vào của `phone`, `name`, `shipping_address` | medium | #2 |
| BUG-03 | A | Cập nhật một phần làm các trường không gửi bị đặt thành null | medium | #3 |
| BUG-04 | A | Body JSON hỏng trả về trang HTML kèm stack trace và đường dẫn nội bộ (SEC-02) | medium | #4 |
| BUG-05 | A | Hồ sơ trả về mật khẩu dạng plaintext (SEC-01) | high | #5 |
| BUG-06 | B | Admin không hủy được đơn của user khác (FR-10) | high | #6 |
| BUG-07 | B, C | Đơn có thể chuyển từ canceled sang delivered (FR-10) | high | #7 |
| BUG-08 | C | API admin đổi trạng thái đơn không kiểm tra role admin (SEC-03) | critical | #8 |

Link Issue: https://github.com/NguyenSonTung16/HW06/issues (số Issue theo bảng trên).

Kiểm thử đã tìm được bug mà AI sinh ra chưa nêu, gồm BUG-04 và BUG-05 (SEC-01, SEC-02). Chi tiết lý do AI bỏ sót nằm trong nhật ký audit (mục 9).

## 6. Tính năng Postman

Đã dùng 10 trên 14 tính năng: workspace, collection theo folder, biến collection, biến động, environment, pre-request script `X-Student-Id`, `pm.test`, kiểm schema, Newman CLI với htmlextra, và GitHub Actions. Ba tính năng chưa làm là mock server, monitor và deploy Render. Tính năng Collection Runner với file dữ liệu được thực hiện bằng Newman CLI vì gói Free chặn data file trong Runner. Chi tiết và ảnh xem `docs/Postman_Features.md`.

## 7. CI/CD

Pipeline GitHub Actions chạy bộ regression (không có folder `known-bugs`) trên 3 API, mỗi API một backend mới. Có 5 lần chạy mẫu, gồm commit mẫu 1 (xanh) và commit mẫu 2 (có 1 case fail do sinh viên cố ý sửa assertion, sau đó revert). Chi tiết xem `docs/CICD_Report.md`.

## 8. Agent Skill: bộ sinh test API

- Sơ đồ thiết kế do sinh viên tự vẽ: `docs/generator/diagram.drawio` và `docs/generator/diagram.png`.
- Pseudocode khớp với sơ đồ: `docs/generator/pseudocode.md`.
- Quyết định thiết kế: `docs/generator/design-decisions.md`.
- Skill: `skills/api-test-generator/` (SKILL.md, script parse-spec, build-collection, export-excel, schema test case, bộ test tự kiểm).
- Video demo Agent Skill (YouTube, unlisted): https://youtu.be/tBhH37yc22c

## 9. AI Audit

- Nhật ký đầy đủ: `audit/AI_LOG.md` (mỗi tin nhắn sinh viên là một hàng, gồm thời gian, prompt và output).
- Báo cáo AI Audit theo mẫu: `docs/AI_Audit_Report.docx`.
- AI Critique: sinh viên tự viết, nằm trong `docs/AI_Critique.md`.

## 10. Giả định và hạn chế

- Các giả định được đánh số và nêu rõ trong `docs/Assumptions.md`. Với những chỗ spec im lặng, kỳ vọng dựa trên giả định, không coi là sự thật hiển nhiên của đặc tả.
- Ba điểm cần nêu rõ khi đọc kết quả A (`docs/report-notes-A.md`): A-EP-18 (phone có khoảng trắng hai đầu), A-BVA-08 (phone 1000 chữ số gần phân vùng với A-BVA-04), A-EP-21 (PUT gửi hai lần, bước kiểm là GET).
- Chưa làm: mock server, monitor và deploy Render. Nếu không hoàn thành, báo cáo này ghi rõ như trên.
- Gói Postman Free không cho chọn file dữ liệu trong Runner. Đây là lý do dùng Newman CLI cho data-driven.

## 11. AI Critique

Trong quá trình làm bài, em dùng AI để lên kế hoạch, tạo và rà soát test case, xử lý kết quả kiểm thử và thiết lập CI. AI giúp em làm nhanh hơn, nhưng em cũng thấy câu trả lời có thể sai nếu không đối chiếu với điều kiện thực tế và bằng chứng gốc. Khi đề xuất chạy data-driven bằng Postman Runner, AI chưa kiểm tra gói Free có hỗ trợ chọn file dữ liệu hay không. AI đã mặc định tính năng này dùng được; thực tế Postman yêu cầu nâng cấp nên em chuyển sang Newman. Với CI, AI viết workflow đầu tiên dùng SHA rút gọn 85af3ba để checkout SUT. Run #1 thất bại vì action cần SHA đầy đủ; AI đã nhận lỗi và sửa thành full SHA. Đây là lỗi trong đề xuất ban đầu của AI, không chỉ là cấu hình em nhập sai. AI cũng đọc ảnh console C không kỹ, nói chỉ thấy hai trong bốn dòng FAIL dù ảnh có đủ cả bốn. Ngoài ra, AI từng nhầm 4 PASS và 11 FAIL là số assertion thay vì số dòng dữ liệu. Những lỗi này cho thấy AI đã kết luận trước khi kiểm tra từng dòng và đơn vị của số liệu. Em phải đối chiếu ảnh và báo cáo Newman để sửa lại. Nguyên tắc em rút ra là kiểm tra giới hạn công cụ trước khi làm theo hướng dẫn, và yêu cầu AI chỉ rõ bằng chứng cho mỗi kết luận. Em chịu trách nhiệm xác nhận kết quả cuối cùng bằng tài liệu, ảnh và log thực tế.
