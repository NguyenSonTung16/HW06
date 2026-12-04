---
name: api-test-generator
description: Sinh bộ test case API theo từng kỹ thuật (phân vùng/biên, chuyển trạng thái, bảo mật, schema) từ đặc tả API, tới collection Postman và Excel kèm kết quả Newman. AI tự sinh, đánh số, kiểm và dựng; người audit, bổ sung, chạy và phân loại bug.
---

# api-test-generator

Bạn (AI) thực hiện quy trình dưới đây từ `api_specification.md` và README của hệ thống đang test. Bạn tự làm mọi bước cơ học, kể cả chạy Newman; chỉ dừng ở các **điểm giao cho người** (G3 audit, G4 bổ sung, G7 xác nhận bug) và không làm thay họ.

Lệnh chạy từ thư mục `skills/api-test-generator/` (đã `npm install`). Dữ liệu test case đặt ở `testcases/<tên-api>/` của repo.

## Nguyên tắc cứng
1. **Mỗi kỹ thuật một lượt sinh riêng** (một lần suy nghĩ/gọi riêng, subagent riêng nếu có). Không sinh cả bốn kỹ thuật trong một lượt: lượt chung cho kết quả nông, dồn vào case thành công, bỏ sót bảo mật và chuyển trạng thái.
2. **Oracle lấy từ đặc tả/README, không lấy từ hành vi thật của hệ thống.** Không gọi thử API rồi chép kết quả vào `expected`. Chỗ đặc tả im lặng: ghi `expected.note` bắt đầu bằng "Giả định:" và thêm vào `docs/Assumptions.md`.
3. **Bạn không gán `ai_verdict`, không đặt `known_bug`/`bug_triage` theo ý mình, không viết `why_ai_missed`.** Các trường đó là của người (xem G3, G4, G7).
4. **Bạn không đặt `id`.** Id do `merge-testcases.mjs` cấp.
5. Mọi request mang header `X-Student-Id`; collection tự in giá trị này ra console. Bạn chạy Newman thật và lưu nguyên báo cáo, không sửa tay kết quả, không bịa số liệu hay ảnh chụp. Ảnh chụp màn hình (console, Postman, GitHub) là việc của người.

## Quy ước dữ liệu (xem `schemas/testcase.schema.json`)
- **Id:** `<chữ cái API>-<kỹ thuật>-<nn>`, ví dụ `B-ST-05`; A/B/C theo thứ tự API được chọn.
- **Truy vết:** mỗi case có `requirements` (mảng FR-xx/SEC-xx trong README, hoặc `["SPEC"]` nếu chỉ dựa vào spec) và `spec_ref` (mục trong spec, ví dụ `4.6`). Case `SEC` phải có SEC-xx; case `ST` phải có FR-10. Tìm FR/SEC liên quan bằng cách đọc README, không đoán.
- **Độc lập dữ liệu:** mỗi case tự tạo dữ liệu của nó và không phụ thuộc case khác. Dùng `setup` (ví dụ checkout tạo đơn mới, admin đẩy trạng thái); dùng `fixture: "fresh_user"` + `auth: "fresh"` khi case sửa hồ sơ/quyền của user; dùng `teardown` để khôi phục dữ liệu dùng chung nếu có. Không dựa vào id cố định (`/orders/1/...`) cho case cần trạng thái cụ thể.
- **Ngưỡng mặc định, tính cho TỪNG API** trên case hiệu lực (loại case `resolution: removed`): tổng ≥ 35; `EP+BVA` ≥ 10; `SEC` ≥ 8; `SCHEMA` ≥ 3; `ST` ≥ 8 (chỉ API có trạng thái); case `source: SV` ≥ 5.

## Quy trình

### G0. Đọc đặc tả (bạn tự làm)
`node scripts/parse-spec.mjs <api_specification.md> endpoints.json`. Đọc `endpoints.json` và README (FR, SEC) để nắm: tham số, quyền (`auth`), quy tắc nghiệp vụ của API đang làm.

### G1. Sinh theo từng kỹ thuật (bạn tự làm)
Với API đang làm, thực hiện lần lượt từng lượt dưới đây. Mỗi lượt ghi một file `testcases/<api>/batch-<kỹ thuật>.json` là mảng JSON (không có `id`, `ai_verdict`, `resolution`, `known_bug`), `source: "AI"`.
Chi tiết cách sinh từng kỹ thuật: `references/generation-guide.md`. Lượt gồm: EP/BVA → ST (nếu API liên quan đơn hàng) → SEC → SCHEMA.

### G2. Gộp, cấp id, kiểm (bạn tự làm)
1. `node scripts/merge-testcases.mjs --api-letter <A|B|C> --out testcases/<api>/generated.json [--base testcases/<api>/generated.json] testcases/<api>/batch-*.json`
   Script cấp id, bỏ case trùng và báo cảnh báo; chạy lại với `--base` để thêm case mà id không trùng.
2. `node scripts/validate-testcases.mjs testcases/<api>/generated.json --min-per-api 35 --min-tech "EP+BVA=10,SEC=8,SCHEMA=3,ST=8" --state-apis "<api có trạng thái>"`
3. Nếu thiếu ngưỡng hay báo lỗi: sinh thêm một lượt cho đúng kỹ thuật còn thiếu (G1) rồi merge lại; lặp tới khi sạch. Không "độn" case trùng ý để đủ số.

### G3. Audit (**giao cho người**)
Dừng và báo người: file cần audit, số case theo kỹ thuật, các chỗ bạn đã ghi "Giả định". Người gắn `ai_verdict` (VALID/INVALID/INCOMPLETE), `reason`, `fix` cho từng case. Bạn có thể được hỏi gợi ý lý do; chỉ gợi ý, không ghi thay.
Khi người báo audit xong, xử lý từng case không VALID **theo quyết định của người**:
- **Sửa** ("áp dụng fix"): bạn sửa `request`/`expected`/`setup` theo `fix`, đặt `resolution: "fixed"`, giữ nguyên `ai_verdict`/`reason`/`fix` để làm báo cáo audit, rồi cho người xem diff.
- **Loại**: đặt `resolution: "removed"` (giữ trong file, bỏ khỏi collection và khỏi ngưỡng).
- Sau khi xử lý, chạy lại ngưỡng của G2. Nếu loại làm thiếu ngưỡng, sinh bổ sung (G1, G2) cho kỹ thuật thiếu; case mới chưa có verdict nên phải qua audit tiếp, quay lại đầu G3.

### G4. Bổ sung (**giao cho người**)
Người viết ≥ 5 case/API mà AI bỏ sót (`source: "SV"` kèm `why_ai_missed` do người viết) và tự gắn `ai_verdict` (thường VALID) cho case của mình ngay lúc viết, nên không cần quay lại G3. Bạn chỉ giúp đưa case vào đúng schema nếu được nhờ: dùng `merge-testcases.mjs --base`; vẫn không viết `why_ai_missed` thay họ. Kiểm bằng `validate-testcases.mjs ... --sv-min-per-api 5`.

### G5. Dựng collection (bạn tự làm, **bị chặn nếu audit chưa xong**)
`node scripts/build-collection.mjs --cases testcases/<a>/generated.json [--cases ...] --out collection.json --env-out env.json`
Script từ chối build khi còn case hiệu lực chưa có `ai_verdict`, hoặc case INVALID/INCOMPLETE chưa có `resolution`. Không dùng `--skip-audit-gate` cho bộ nộp (cờ này chỉ để thử công cụ).
Sau khi build, **bạn chạy kiểm độc lập dữ liệu**: backend đang chạy, `node scripts/rerun-check.mjs --collection collection.json --env env.json`. Nếu có case đổi kết quả giữa hai lần chạy thì case đó chưa độc lập: thêm `setup`/`fresh_user`/`teardown` cho nó, build lại, kiểm lại.

### G6. Chạy Newman (bạn tự làm, thu báo cáo)
Khởi động backend của hệ thống test, rồi chạy thật:
`newman run collection.json -e env.json -r cli,htmlextra,json --reporter-json-export reports/<api>/newman.json --reporter-htmlextra-export reports/<api>/report.html | tee reports/<api>/console.log`
`console.log` chứa dòng `X-Student-Id: <mã sinh viên> | <tên request>` của mọi request (log định danh sinh viên). Lưu nguyên các file, báo lại số case PASS/FAIL, rồi sang G7. Việc chụp ảnh màn hình console/báo cáo để nộp là của người; nhắc người làm bước này.

### G7. Phân loại bug rồi xuất Excel
- Đọc `newman.json` của lần chạy G6; liệt kê test **FAIL chưa phân loại** cho người. Với mỗi FAIL, đề xuất ngắn gọn: bug thật của hệ thống, hay oracle/case sai (quay lại G3).
- **Chỉ người** quyết định một FAIL là bug thật. Khi người đã xác nhận và tạo bug report (`BUG-xx`), theo chỉ thị của họ bạn mới ghi vào case: `known_bug: "BUG-xx"` và `bug_triage: {"by":"SV","on":"<ngày>","run_result":"fail"}`. Case có `known_bug` vào folder `known-bugs`, CI không chạy; build lại collection.
- Xuất Excel: `node scripts/export-excel.mjs --cases ... --out testcases.xlsx --results reports/<api>/newman.json` (có sheet TestCases kèm cột kết quả chạy/phân loại, Summary, Traceability). Báo cho người các dòng "FAIL chưa phân loại" và "LỆCH known_bug nhưng chạy PASS".

## Tự kiểm thử skill
`npm install && npm test` (23 test cho parse-spec, validate, merge, build-collection, export-excel, rerun-check).
