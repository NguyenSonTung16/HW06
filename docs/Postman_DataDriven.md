# Data-driven testing bằng Postman Collection Runner

Tính năng Postman: **Collection Runner với file dữ liệu** (một collection, nhiều bộ dữ liệu, mỗi dòng là một iteration).

## Thành phần

| File | Vai trò |
|---|---|
| `postman/D-data-driven.collection.json` | Collection gồm 3 request: đăng ký user mới, đăng nhập (lấy `tokenFresh`), rồi `PUT /api/users/me` với body dùng biến `{{name}}`, `{{shipping_address}}`, `{{phone}}` lấy từ dòng dữ liệu hiện tại. |
| `postman/data/users-me-partitions.json` | 15 dòng dữ liệu: 11 dòng phân vùng và biên của `phone`, 4 dòng của `name`. Mỗi dòng có `case_id` (case đã audit trong `testcases/A-users-me/generated.json`), `label`, ba giá trị đầu vào và `expected_status`. |
| `postman/env.json` | Environment `local` (`baseUrl`). |
| `tools/make-data-driven.mjs` | Script sinh lại hai file trên. |

Cách hoạt động: pre-request script in `X-Student-Id` và dòng `[data-driven] <case_id> | <label> | phone=... | mong đợi <mã>` ra Console. Test script đọc `pm.iterationData.get('expected_status')` để so với mã phản hồi thật, nên một collection kiểm được mọi dòng dữ liệu.

## Cách chạy

Trong Postman: mở collection, chọn Run, ở mục Data chọn file `users-me-partitions.json`, chọn environment `local`, số iteration tự khớp 15, rồi Run. Backend cần khởi động mới trước khi chạy.

Bằng Newman:

```
newman run postman/D-data-driven.collection.json -e postman/env.json -d postman/data/users-me-partitions.json
```

## Kết quả mong đợi trên SUT hiện tại

15 iteration, 45 request, 45 assertion: **4 PASS** (phone 10 chữ số, phone 11 chữ số, name 1 ký tự, name tiếng Việt có dấu) và **11 FAIL**. 11 dòng FAIL đều là các phân vùng mà SUT nhận 200 thay vì 400, thuộc **BUG-02** (không validate dữ liệu đầu vào của `PUT /api/users/me`): phone 9 chữ số, 12 chữ số, 1 chữ số, không bắt đầu bằng 0, chứa chữ cái, rỗng, có dấu gạch ngang, có khoảng trắng hai đầu, dạng +84, name rỗng, name chỉ có khoảng trắng.

Kết quả này khớp với kết quả Newman của API A trong `reports/A-users-me/`. Collection này không nằm trong CI vì có các dòng xác nhận bug luôn FAIL.
