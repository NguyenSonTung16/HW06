# Kế hoạch HW06 – API Testing (MSSV 23120399)

Trạng thái: **đã chốt D1–D4 (30/11/2026)**. Ký hiệu: **(AI)** Claude làm, **(BẠN)** sinh viên tự làm (bằng chứng không được để AI làm giả), **(CHUNG)** AI soạn, bạn review/sửa.
Mỗi bước kết thúc bằng một commit (đề mục 12). Tác giả commit: NguyenSonTung16, không có dòng Co-Authored-By.

## 0. Cần chốt trước
- [x] D1. Bộ 3 API (không trùng thành viên khác trong nhóm). Đề xuất:
  - **Đã chốt** Pool A: `PUT /api/users/me` (FR-04) — nhiều phân vùng (name, phone, shipping_address), bảo mật SEC-02, SEC-06 (đổi `role` từ client), IDOR. Phương án thay: `POST /api/login` (FR-02, khóa tài khoản).
  - **Đã chốt** Pool B: `PUT /api/orders/:id/cancel` (FR-10) — quy tắc hủy theo trạng thái, IDOR (hủy đơn người khác). Phương án thay: `POST /api/checkout` (FR-08).
  - **Đã chốt** Pool C: `PUT /api/admin/orders/:id/status` (FR-18 + FR-10) — máy trạng thái pending → confirmed → shipping → delivered, SEC-03 (user thường gọi API admin).
- [x] D2. Công cụ: Postman + Newman.
- [x] D3. Repo GitHub public mới `NguyenSonTung16/HW06`.
- [x] D4. Làm cả hai: mock server (tạo từ example của collection) + monitor chạy trên bản deploy Render (`eshop-render-deploy`, nhánh `codex/render-deploy`); nếu Render trục trặc thì monitor chuyển sang mock. Monitor chỉ chạy folder kiểm schema, có request `/healthz` đầu để đánh thức service. Tắt service Render sau khi nộp.

## P0. Chuẩn bị (BẠN + AI)
- [x] (BẠN) Cài/kiểm tra Postman desktop, Node, `npm i -g newman newman-reporter-htmlextra`.
- [x] (BẠN) Chạy SUT local (`localhost:3000`), xác nhận `GET /api/products` trả 200.
- [x] (AI) `git init`, `.gitignore`, `README.md` khung, `tools/push-github.bat`, `tools/start-backend.bat`. Commit.
- [x] (BẠN) Tạo repo GitHub public, push.

## P1. Khảo sát spec và SUT (AI, BẠN kiểm)
- [x] (AI) `audit/P1-api-survey.md`: với 3 API — endpoint, header, body, mã phản hồi, phản hồi thật (gọi thử), dữ liệu seed, tài khoản admin, việc DB tạo lại khi khởi động.
- [x] (AI) Đối chiếu FR và SEC-01–SEC-07 (README của SUT) với từng API; ghi chỗ spec thiếu (spec không mô tả schema phản hồi lỗi, mã lỗi) → giả định schema phải ghi rõ, không tự bịa là "đúng spec".
- [ ] (CHUNG) Chốt "oracle" cho schema: spec + README; chỗ nào spec im lặng thì ghi là giả định.

## P2. Agent Skill – bộ sinh test API bằng AI (10 điểm, làm trước để dùng cho P3)
- [x] (BẠN) **Tự vẽ sơ đồ thiết kế** (draw.io/Excalidraw), lưu `docs/generator/diagram.png` + file nguồn. AI chỉ được góp ý, không vẽ.
  Các quyết định thiết kế bạn cần chốt trên sơ đồ: đầu vào (spec md + README FR/SEC), bước tách endpoint, bước sinh theo từng kỹ thuật (EP/BVA → state transition → security → schema), định dạng test case trung gian (JSON), bước human review (VALID/INVALID/INCOMPLETE), đầu ra (Postman collection, Excel), bước chạy thử Newman.
- [~] (CHUNG) `docs/generator/pseudocode.md` (hoặc `.py`) khớp sơ đồ. — bản nháp đã có, chờ khớp sơ đồ bạn vẽ; thêm `docs/generator/design-decisions.md`, `docs/Assumptions.md`
- [x] (AI) `skills/api-test-generator/` (23 test tự động pass; đã chạy thử với Newman trên SUT, kể cả rerun-check):
  - `SKILL.md`: quy trình G1–G7, prompt mẫu cho từng kỹ thuật, quy tắc không gộp một prompt chung.
  - `scripts/parse-spec.mjs`: tách `api_specification.md` thành `endpoints.json`.
  - `schemas/testcase.schema.json`: định dạng test case (id, api, technique, partition, precondition, request, expected status/body/schema, ai_verdict, reason, fix, source = AI|SV).
  - `scripts/build-collection.mjs`: test case JSON → Postman collection v2.1 (pre-request `X-Student-Id`, test script, schema check).
  - `scripts/export-excel.mjs`: test case JSON → Excel (sheet test case + summary).
  - `scripts/test/`: tự kiểm thử script.
- [ ] (BẠN, khuyến khích) Video YouTube unlisted demo skill sinh test cho 1 API.

## P3. Quy trình cho từng API (×3; mỗi API 30 điểm)
- Tiến độ: API A (PUT /api/users/me): G1 và G2 xong (47 case, đạt ngưỡng) · G3 audit xong (47 case, 20 case non-VALID đã sửa, giả định #5–#14) · G4 xong (5 case SV; giả định #15–#16) · G5 dựng collection + rerun-check OK (52 case) · G6 Newman đã chạy: 28 case PASS, 24 case FAIL (25 assertion), ảnh console đã lưu (evidence/) · G7 xong: 24 FAIL → 5 bug (BUG-01..05, Issues #1–#5), 28 case regression xanh, 24 case ở known-bugs
- Tiến độ: API B (PUT /api/orders/:id/cancel): G1–G7 xong · 40 case (35 AI + 5 SV), Newman chạy lại 05/12: 36 PASS, 4 FAIL (184 assertion) → 2 bug (BUG-06 Issue #6, BUG-07 Issue #7), ảnh console v2 đã lưu, `report.html` sinh từ `newman.json`
- Tiến độ: API C (PUT /api/admin/orders/:id/status): G1–G7 xong · 47 case (42 AI + 5 SV), Newman chạy lại 05/12: 43 PASS, 4 FAIL (209 assertion) → C-ST-12 thuộc BUG-07, C-SEC-05/06/07 thuộc BUG-08 (Issue #8), ảnh console v2 đã lưu, `report.html` sinh từ `newman.json`
- Excel tổng hợp `docs/TestCases.xlsx`: 139 case của A, B, C kèm kết quả chạy (107 PASS, 32 FAIL, đều đã phân loại vào BUG-01..08)
Mỗi API làm theo thứ tự, mỗi bước một commit:
- [ ] G1 **Sinh** (BẠN gửi từng prompt, AI sinh) — từng kỹ thuật một prompt riêng:
  1) phân vùng + biên cho từng tham số; 2) chuyển trạng thái (nếu API liên quan đơn hàng); 3) bảo mật SEC-01–SEC-07 (SQLi, IDOR, nâng quyền, thiếu/sai token); 4) schema phản hồi. Mục tiêu ≥ 35 case. Lưu `testcases/<api>/generated.json`. Commit `gen`.
- [ ] G2 **Audit** (BẠN quyết định, AI chỉ gợi ý lý do): gắn VALID/INVALID/INCOMPLETE + lý do + bản sửa. Commit `audit`.
- [ ] G3 **Mở rộng** (BẠN): ≥ 5 case AI bỏ sót (ưu tiên bảo mật, chuyển trạng thái), giải thích vì sao AI sót (prompt, giới hạn model, đặc điểm API). Commit `extend`.
- [ ] G4 **Chạy** (BẠN chạy, AI dựng collection): `newman run` + htmlextra, lưu `reports/<api>/`. Chụp console pre-request in `X-Student-Id`. Commit `exec`.
- [ ] G5 **Bug** (CHUNG soạn, BẠN đăng): `bug-reports/BUG-xx.md`, GitHub Issue kèm ảnh.

## P4. Tính năng Postman (liệt kê trong báo cáo, mỗi mục có ảnh)
- [ ] Workspace riêng HW06; collection theo folder 3 API.
- [ ] Biến: collection (`studentId`), environment (`baseUrl`, token), biến động (token chuỗi từ login).
- [ ] 2 environment: `local` và `ci`.
- [ ] Pre-request script cấp collection: thêm `X-Student-Id`, `console.log` để chụp.
- [ ] Test script `pm.test`, kiểm schema bằng `pm.response.to.have.jsonSchema`.
- [ ] Data-driven: Collection Runner với file CSV/JSON (phân vùng dữ liệu).
- [ ] Mock server từ example của collection.
- [ ] (BẠN) Deploy Render, (AI) environment `render`.
- [ ] Monitor trên Render (dự phòng: mock), theo D4.
- [ ] Newman CLI + reporter htmlextra.

## P5. CI/CD (GitHub Actions)
- [ ] (AI) `.github/workflows/api-tests.yml`: checkout repo HW06 + `ttbhanh/eshop-sut`; `npm ci` backend; chạy backend nền; đợi `/api/products`; `newman run` với environment `ci`; upload report HTML làm artifact.
- [ ] (CHUNG) Chọn tập chạy trong CI: bộ "regression" phải xanh khi SUT đúng như hiện tại. Case xác nhận bug (luôn fail do bug thật) để ở folder `known-bugs`, chạy local, không chạy trong CI — nếu không pipeline sẽ luôn đỏ.
- [ ] (BẠN) Commit mẫu 1: pipeline xanh (tất cả pass). Chụp ảnh + link run.
- [ ] (BẠN) Commit mẫu 2: sửa một assertion để đúng 1 case fail. Chụp ảnh + link run. Sau đó revert.
- [ ] (CHUNG) `docs/CICD_Report.md`: cấu hình pipeline, 2 lượt chạy, ảnh, link.

## P6. Tài liệu và nộp bài
- [ ] (AI) `docs/TestCases.xlsx` (tất cả case + verdict + kết quả) và test summary.
- [ ] (CHUNG) `docs/Main_Report.md` + PDF: 3 API, số liệu, tính năng Postman, CI/CD, bug, link repo.
- [ ] (BẠN viết, AI góp ý) `docs/AI_Critique.md` 200–300 từ.
- [ ] (AI) `docs/AI_Audit_Report` (docx/md/pdf) từ `audit/AI_LOG.md`, theo template AI-02.
- [ ] (Tùy chọn) Spec sang OpenAPI `docs/openapi.yaml` — nếu AI sinh thì audit.
- [ ] (AI) `README.md`: bảng tự chấm + test summary (số API, case sinh/thêm/chạy/pass/fail, số bug).
- [ ] (AI) `Git_Commit_Log.txt`.
- [ ] (BẠN) Kiểm tra lần cuối, đóng zip `23120399_HW06_AI_API_<điểm>.zip`, nộp Moodle.

## Bằng chứng bạn phải tự làm (đề mục 11)
- Ảnh console pre-request script có `X-Student-Id: 23120399`.
- Output Newman thật (hostname localhost/127.0.0.1).
- Sơ đồ bộ sinh test tự vẽ.
- Ảnh GitHub Issues, ảnh 2 lượt CI, ảnh Postman (workspace, runner, mock, monitor).
