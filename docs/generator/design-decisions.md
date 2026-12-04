# Quyết định thiết kế để bạn tự vẽ sơ đồ

Sơ đồ phải do **bạn tự vẽ** (draw.io / Excalidraw), lưu `docs/generator/diagram.png` kèm file nguồn. Dưới đây chỉ là danh sách thành phần và luồng cần có, không phải sơ đồ.

## Khối (hộp) nên có
1. **Đầu vào**: `api_specification.md`, README của SUT (FR/SEC), danh sách API chọn.
2. **parse-spec** (script) → `endpoints.json`.
3. **Sinh bằng AI**, vẽ thành 4 hộp song song hoặc nối tiếp, mỗi hộp một prompt: EP/BVA, Chuyển trạng thái, Bảo mật, Schema. Ghi chú: "không gộp một prompt chung".
4. **Test case JSON trung gian** (theo `testcase.schema.json`).
5. **validate** (script): vòng lặp quay lại AI nếu có lỗi.
6. **Human audit**: gắn VALID / INVALID / INCOMPLETE + lý do + bản sửa; nhánh INVALID/INCOMPLETE quay lại sửa.
7. **Human bổ sung** ≥ 5 case + giải thích vì sao AI sót.
8. **build-collection** (script) → Postman collection + environment.
9. **Newman run** → báo cáo (cli/htmlextra) + console `X-Student-Id`.
10. **export-excel** (script) → testcases.xlsx.
11. **Đầu ra**: collection, Excel, báo cáo, và rẽ nhánh: test fail → bug report/Issue hoặc quay lại audit nếu oracle sai.

## Nên đánh dấu trên sơ đồ
- Màu/nhãn khác nhau cho bước **AI**, **script**, **người**.
- Mũi tên "oracle lấy từ spec/README" (không lấy từ hành vi hệ thống).
- Chỗ CI (GitHub Actions) chạy lại từ collection + env, bỏ folder `known-bugs`.

## Ghi chú nộp
Đề yêu cầu sơ đồ tự vẽ; bạn chỉ cần khớp với `pseudocode.md` (G0–G7). Nếu đổi bước nào khi vẽ, báo mình để sửa pseudocode cho khớp.
