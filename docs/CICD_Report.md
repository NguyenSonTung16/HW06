# Báo cáo CI/CD – HW06 API Testing (MSSV 23120399)

Repo: https://github.com/NguyenSonTung16/HW06 · Workflow: `.github/workflows/api-tests.yml` ("API tests (HW06)")

## 1. Mục tiêu và cấu hình pipeline

Pipeline chạy bộ test regression của 3 API (A: `PUT /api/users/me`, B: `PUT /api/orders/:id/cancel`, C: `PUT /api/admin/orders/:id/status`) trên SUT EShop bằng Newman, mỗi khi có push lên `main`, có pull request, hoặc bấm chạy tay (`workflow_dispatch`).

Các bước của job `newman` (ubuntu-latest):

| # | Bước | Nội dung |
|---|---|---|
| 1 | Checkout repo HW06 | Lấy collection, environment, script. |
| 2 | Checkout SUT | `ttbhanh/eshop-sut`, cố định ở commit `85af3ba875c88283615e22cb108f13e2fccaf0e9` để kết quả không đổi theo thời gian. |
| 3 | Setup Node 20 | Có cache npm theo `sut/backend/package-lock.json`. |
| 4 | Cài backend SUT | `npm ci` trong `sut/backend`. |
| 5 | Cài Newman | `npm install -g newman newman-reporter-htmlextra`. |
| 6 | Tạo collection regression | `tools/make-regression.mjs` bỏ folder `known-bugs` khỏi từng collection. |
| 7 | Chạy Newman cho 3 API | Với mỗi API: khởi động backend mới (DB tự xóa và tạo lại), đợi `GET /api/products` trả 200, chạy `newman run ... -e postman/ci-env.json -r cli,json,htmlextra`, rồi tắt backend. Vòng lặp chạy hết cả 3 API rồi mới trả exit code, nên một API lỗi không che kết quả của API khác. |
| 8 | Upload báo cáo | Artifact `newman-reports` (JSON và HTML của từng API, log backend), chạy cả khi test fail (`if: always()`). |

Environment: `postman/env.json` (tên `local`, dùng khi chạy tay trên máy) và `postman/ci-env.json` (tên `ci`, dùng trong pipeline); cả hai có `baseUrl = http://localhost:3000`. Mọi request đều gửi header `X-Student-Id: 23120399` (có trong log CI).

## 2. Tập test chạy trong CI

CI chạy tập **regression**: các case mà SUT hiện tại trả đúng như oracle, nên pipeline xanh khi SUT giữ nguyên hành vi.

| API | Case trong collection | Case trong `known-bugs` (không chạy trong CI) | Case regression |
|---|---|---|---|
| A | 52 | 24 (BUG-01..05) | 28 |
| B | 40 | 4 (BUG-06, BUG-07) | 36 |
| C | 47 | 4 (BUG-07, BUG-08) | 43 |
| Tổng | 139 | 32 | 107 |

Các case xác nhận bug thật luôn FAIL trên SUT hiện tại, nên chúng ở folder `known-bugs` và chạy ở máy cục bộ (xem `reports/` và `bug-reports/`). Nếu đưa vào CI thì pipeline sẽ luôn đỏ và mất khả năng phát hiện lỗi mới (regression). Khi nhóm phát triển sửa một bug, chuyển case tương ứng từ `known-bugs` về folder thường để CI bảo vệ bản sửa.

Kiểm tra trước khi đẩy lên GitHub: chạy đúng script của bước 7 trên SUT cục bộ cho kết quả A: 98 request, 99 assertion; B: 155 request, 165 assertion; C: 182 request, 192 assertion; không có assertion lỗi. (Số request lớn hơn số case vì mỗi case có thêm request chuẩn bị dữ liệu.)

## 3. Lịch sử các lần chạy

| Run | Commit | Nội dung | Kết quả | Link |
|---|---|---|---|---|
| #1 | `36f7436` | Thêm workflow lần đầu | Đỏ ở bước "Checkout SUT": workflow khi đó ghi mã commit rút gọn `85af3ba`, mà action checkout cần mã đầy đủ 40 ký tự nên `git fetch` thất bại. Đây là lỗi cấu hình, không phải lỗi test. | https://github.com/NguyenSonTung16/HW06/actions/runs/47504303829 |
| #2 | `29f2a22` | Sửa thành mã commit đầy đủ | Xanh (37s) | https://github.com/NguyenSonTung16/HW06/actions/runs/47504711895 |
| #3 | `dde8a38` | **Commit mẫu 1**: cập nhật `audit/AI_LOG.md`, không đổi test | **Xanh** (job `newman` 36s, mọi bước xanh, artifact `newman-reports` 1.83 MB) | https://github.com/NguyenSonTung16/HW06/actions/runs/47504940664 |
| #4 | `edc145e` | **Commit mẫu 2**: cố ý sửa assertion B-EP-01 từ `status(200)` thành `status(201)` | **Đỏ** đúng 1 assertion: B-EP-01 báo `expected response to have status code 201 but got 200`; B có 165 assertion, 1 lỗi; C có 192 assertion, 0 lỗi; bước Newman thoát với exit code 1; artifact vẫn được upload (1.85 MB) | https://github.com/NguyenSonTung16/HW06/actions/runs/47506082664 |
| #5 | `a4f7550` | Revert commit mẫu 2 | **Xanh** (job `newman` 33s, artifact 1.83 MB) | https://github.com/NguyenSonTung16/HW06/actions/runs/47506608522 |

Ghi chú: commit `380c17b` (thêm báo cáo này và các ảnh CI) cũng kích hoạt một lần chạy, là run #6, kết quả xanh. Run #6 không thuộc 5 run mẫu ở trên và không có ảnh trong bộ bằng chứng, nên bảng giữ nguyên 5 run để khớp với bộ ảnh đã chụp.

Kết luận từ 2 commit mẫu: pipeline xanh khi toàn bộ regression đạt (run #3, #5) và đỏ khi chỉ cần một assertion sai (run #4). Run #4 còn cho thấy pipeline báo đúng case, đúng API, và các API khác vẫn chạy hết, nhờ vòng lặp ghi nhận trạng thái rồi mới thoát.

## 4. Bằng chứng (thư mục `evidence/`)

| Ảnh | Nội dung |
|---|---|
| `CI-1-run1-do-checkout-loi.png` | Run #1 đỏ ở bước checkout SUT (lỗi mã commit rút gọn). |
| `CI-2-run3-xanh-summary.png` | Run #3 (commit mẫu 1) Success, có artifact `newman-reports`. |
| `CI-3-run3-xanh-cac-buoc.png` | Run #3: mọi bước của job `newman` xanh. |
| `CI-4-run4-do-summary.png` | Run #4 (commit mẫu 2) Failure, annotation exit code 1, vẫn có artifact. |
| `CI-5-run4-do-loi-B-EP-01.png` | Log run #4: bảng tổng kết API B (165 assertion, 1 lỗi) và chi tiết lỗi B-EP-01. |
| `CI-6-run4-do-log-C-exit1.png` | Log run #4: API C chạy xanh (192 assertion, 0 lỗi) rồi dòng `Process completed with exit code 1`. |
| `CI-7-danh-sach-5-runs.png` | Danh sách 5 run trên nhánh main, GitHub hiển thị mới nhất trước: từ trên xuống là #5 xanh, #4 đỏ, #3 xanh, #2 xanh, #1 đỏ (thứ tự ngược với bảng ở mục 3). |
| `CI-8-run5-xanh-summary.png` | Run #5 (revert) Success. |

## 5. Hạn chế và ghi chú

- GitHub hiển thị cảnh báo vàng "Node.js 20 is deprecated" về phiên bản của các action (`checkout`, `setup-node`, `upload-artifact`); đây không phải lỗi và không ảnh hưởng kết quả test.
- CI chạy trên SUT cố định ở một commit, nên không phát hiện thay đổi của SUT sau commit đó. Khi cần theo SUT mới, đổi `ref` trong workflow.
- CI không thay thế việc chạy `known-bugs` ở máy cục bộ; 32 case đó chỉ dùng làm bằng chứng cho BUG-01..08.
