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
    rules = rules_relevant_to(ep, rules_md)           # AI tự đọc README, chọn FR/SEC liên quan
    letter = next_letter()                            # A, B, C

    # G1 – sinh bằng AI, MỖI KỸ THUẬT MỘT LƯỢT RIÊNG (không đặt id)
    batches = []
    FOR technique IN [EP_BVA, ST (nếu API liên quan đơn hàng), SEC, SCHEMA]:
        batches += generate(technique, ep, rules, testcase_schema)   # theo references/generation-guide.md

    # G2 – gộp + cấp id + kiểm (script)
    cases = merge(batches, letter)                    # cấp id <letter>-<kỹ thuật>-<nn>, bỏ case trùng
    WHILE validate(cases, per_api: total>=35, per_technique, traceability) has errors:
        cases = merge(generate(missing_technique, ...), base = cases)
        # không độn case trùng ý

    # G3 – audit (NGƯỜI quyết định; AI không gán verdict)
    FOR c IN cases:
        c.ai_verdict = human_decide(c)                # VALID | INVALID | INCOMPLETE
        IF c.ai_verdict != VALID: c.reason, c.fix = human_write(c)
    REPEAT
        FOR c IN cases WHERE c.ai_verdict != VALID:
            IF human says "sửa": AI applies c.fix; c.resolution = "fixed"  (người xem diff)
            IF human says "loại": c.resolution = "removed"                 (bỏ khỏi collection + ngưỡng)
        IF per_api thresholds broken: cases = merge(generate(missing_technique), base = cases)  # case mới phải audit
    UNTIL every active case has verdict AND every non-VALID case has resolution

    # G4 – bổ sung (NGƯỜI)
    extra = human_write_cases(min = 5, source = "SV", why_ai_missed = human_explain)
    cases = merge([extra], base = cases)
    ASSERT validate(cases, per_api thresholds, sv_min = 5) is empty

    save(cases → testcases/<api>/generated.json)

# G5 – sinh collection (script, BỊ CHẶN nếu audit chưa xong)
collection = build_collection(all_cases, student_id)
    # từ chối build nếu còn case hiệu lực chưa audit / INVALID chưa có resolution
    # bỏ case removed; mỗi request có X-Student-Id; pre-request in console + cấp token user/admin/forged
    # fixture fresh_user → register + login user mới; setup → request chuẩn bị; teardown → khôi phục sau case
    # test script: kiểm status, body_match, schema; known_bug → folder "known-bugs"
rerun_check(collection)            # Newman chạy 2 lần liên tiếp trên cùng backend; case đổi kết quả → thêm setup/fresh_user/teardown, build lại

# G6 – chạy (AI chạy thật, thu báo cáo + log X-Student-Id; người chụp ảnh nộp)
run  newman collection.json -e env.json -r cli,htmlextra,json | tee console.log

# G7 – phân loại bug rồi xuất Excel
FOR failing test IN report:
    AI proposes: real bug | wrong oracle/case
    IF human confirms real bug:
        create BUG-xx report + GitHub Issue
        c.known_bug = BUG-xx; c.bug_triage = {by: SV, on: date, run_result: fail}   # chỉ theo chỉ thị của người
    ELSE: back to G3 (sửa oracle/case)
export_excel(all_cases, newman_json) → testcases.xlsx   # TestCases (có kết quả chạy + phân loại), Summary, Traceability
