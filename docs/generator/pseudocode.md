# Pseudocode – api-test-generator

Khớp với sơ đồ tự vẽ `docs/generator/diagram.png` và các script trong `skills/api-test-generator/`.

```
INPUT : spec_md          # api_specification.md
        rules_md         # README của SUT (FR-xx, SEC-xx)
        chosen_apis      # ví dụ ["PUT /api/users/me", "PUT /api/orders/:id/cancel", ...]
        student_id       # "23120399"
OUTPUT: collection.json, env.json, testcases.xlsx, newman report

# G0 – đọc đặc tả (script)
endpoints = parse_spec(spec_md)            # mỗi endpoint: method, path, auth, body_example, path_params

FOR api IN chosen_apis:
    ep    = endpoints[api]
    rules = rules_relevant_to(ep, rules_md)           # FR/SEC liên quan, người chọn đoạn dán vào prompt
    cases = []

    # G1 – sinh bằng AI, MỖI KỸ THUẬT MỘT PROMPT
    FOR technique IN [EP_BVA, ST (nếu API liên quan đơn hàng), SEC, SCHEMA]:
        prompt = PROMPT_TEMPLATE[technique](ep, rules, testcase_schema)
        batch  = ask_ai(prompt)                       # trả về mảng JSON
        cases += batch

    # G2 – kiểm tự động (script)
    REPEAT
        errors = validate(cases, min_cases = 35)      # schema, id trùng, đủ số lượng
        IF errors: cases = ask_ai(fix_prompt(cases, errors))
    UNTIL errors is empty

    # G3 – audit (NGƯỜI quyết định)
    FOR c IN cases:
        c.ai_verdict = human_decide(c)                # VALID | INVALID | INCOMPLETE
        IF c.ai_verdict != VALID: c.reason, c.fix = human_write(c)
        # case INVALID/INCOMPLETE được sửa hoặc loại, rồi chạy lại G2

    # G4 – bổ sung (NGƯỜI)
    extra = human_write_cases(min = 5, source = "SV")   # ưu tiên bảo mật, chuyển trạng thái
    FOR e IN extra: e.why_ai_missed = human_explain(e)
    cases += extra
    ASSERT validate(cases, min_cases = 35, sv_min = 5) is empty

    save(cases → testcases/<api>/<name>.json)

# G5 – sinh collection (script)
collection = build_collection(all_cases, student_id)
    # mỗi request: header X-Student-Id = {{studentId}}
    # pre-request cấp token user/admin/forged, console.log("X-Student-Id: ...")
    # case có setup → thêm request chuẩn bị (checkout, admin đổi trạng thái) trước case
    # test script: kiểm status, body_match, schema
    # case known_bug → folder "known-bugs"

# G6 – chạy (NGƯỜI chạy và chụp bằng chứng)
run  newman collection.json -e env.json -r cli,htmlextra
FOR failing test IN report:
    IF failing test là bug thật  → viết bug report + GitHub Issue
    ELSE (oracle sai / case sai) → quay lại G3, sửa case

# G7 – xuất Excel (script)
export_excel(all_cases) → testcases.xlsx          # sheet TestCases + Summary
```
