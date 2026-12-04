# Quyết định thiết kế để bạn tự vẽ sơ đồ

Sơ đồ phải do **bạn tự vẽ** (draw.io / Excalidraw), lưu `docs/generator/diagram.png` kèm file nguồn. Dưới đây chỉ là danh sách thành phần và luồng cần có, không phải sơ đồ.

## Khối (hộp) nên có
1. **Đầu vào**: `api_specification.md`, README của SUT (FR/SEC), danh sách API chọn.
2. **parse-spec** (script) → `endpoints.json`.
3. **Sinh bằng AI**, vẽ thành 4 hộp song song hoặc nối tiếp, mỗi hộp một prompt: EP/BVA, Chuyển trạng thái, Bảo mật, Schema. Ghi chú: "không gộp một prompt chung".
4. **Test case JSON trung gian** (theo `testcase.schema.json`).
5. **merge + validate** (script): cấp id tự động, bỏ case trùng, kiểm ngưỡng cho TỪNG API và từng kỹ thuật, kiểm truy vết FR/SEC; vòng lặp quay lại AI sinh bổ sung nếu thiếu.
6. **Human audit**: gắn VALID / INVALID / INCOMPLETE + lý do + bản sửa; nhánh INVALID/INCOMPLETE: người chọn "sửa" (AI áp dụng fix) hoặc "loại"; thiếu ngưỡng thì sinh bổ sung và audit lại. **Cổng chặn**: chưa audit xong thì không build collection.
7. **Human bổ sung** ≥ 5 case + giải thích vì sao AI sót.
8. **build-collection** (script, có cổng audit) → Postman collection + environment; sau đó **rerun-check** (Newman 2 lần trên cùng backend, kiểm case độc lập dữ liệu).
9. **AI chạy Newman** (bước AI) → báo cáo (cli/htmlextra/json) + log console có `X-Student-Id`.
10. **Phân loại bug** (người xác nhận; sau đó mới đặt known_bug) rồi **export-excel** (script, lấy thêm kết quả Newman) → testcases.xlsx (TestCases, Summary, Traceability).
11. **Đầu ra**: collection, Excel, báo cáo, và rẽ nhánh: test fail → bug report/Issue hoặc quay lại audit nếu oracle sai.

## Nên đánh dấu trên sơ đồ
- Màu/nhãn khác nhau cho bước **AI**, **script**, **người**.
- Ranh giới "AI làm" / "người làm": audit, bổ sung, chạy Newman, xác nhận bug là của người.
- Mũi tên "oracle lấy từ spec/README" (không lấy từ hành vi hệ thống).
- Chỗ CI (GitHub Actions) chạy lại từ collection + env, bỏ folder `known-bugs`.

## Ghi chú nộp
Đề yêu cầu sơ đồ tự vẽ; bạn chỉ cần khớp với `pseudocode.md` (G0–G7). Nếu đổi bước nào khi vẽ, báo mình để sửa pseudocode cho khớp.
