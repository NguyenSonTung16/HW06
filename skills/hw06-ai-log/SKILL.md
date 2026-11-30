---
name: "hw06-ai-log"
description: "Use on every turn of the HW06 software-testing work: log the user's message and your visible reply as a new row in HW06/audit/AI_LOG.md."
---

# Ghi AI_LOG cho HW06

Mục đích: phục vụ AI Audit Report của HW06 (đề yêu cầu ghi công cụ, ngày giờ, prompt và output cho mỗi lần dùng AI). Mỗi tin nhắn sinh viên gửi = đúng một hàng mới trong bảng của `D:\vscode\Software testing\HW06\audit\AI_LOG.md`.

## Khi nào dùng
- Ở MỌI lượt trong công việc HW06, kể cả tin nhắn ngắn ("bắt đầu", "đã chạy xong webkit", "ok làm đi").
- Chỉ bỏ qua khi sinh viên nói rõ không ghi log cho tin nhắn đó.

## Định dạng hàng (giữ nguyên các cột hiện có)
`| # | Giờ | Prompt | Output | Verdict |`
- **#**: số lớn nhất trong bảng + 1 (script tự tính).
- **Giờ**: giờ hiện tại UTC+07:00, dạng HH:MM (script tự lấy). Nếu model đang chạy KHÔNG phải Sonnet 5.5 thì thêm tên model trong ngoặc, ví dụ `10:59 (Opus 5.5)` (theo quy ước hàng 3).
- **Prompt**: tin nhắn của sinh viên, nguyên văn, đúng như đã gõ (giữ lỗi chính tả, không tự thêm dấu, giữ cả dòng `@"…"` đính kèm file nếu có trong tin nhắn). KHÔNG đưa vào system-reminder hay ngữ cảnh do app tự gắn.
- **Output**: toàn bộ văn bản sinh viên thấy trên màn hình ở lượt này: các tin gửi bằng SendUserMessage (theo thứ tự) rồi câu trả lời cuối, cách nhau một dòng trống. KHÔNG đưa vào tool call, kết quả tool, phần suy nghĩ, hay thẻ file/artifact. Dòng cuối của Output luôn là một dòng riêng chỉ gồm chữ `đã ghi audit` (dấu hiệu cho sinh viên biết skill đã kích hoạt); dòng này cũng là dòng cuối của câu trả lời hiển thị, nên phải có trong Output.
- **Verdict**: để trống. Không tự gán verdict, lý do hay bản sửa.

## Quy trình mỗi lượt
1. Làm việc sinh viên yêu cầu như bình thường.
2. Soạn XONG câu trả lời cuối trước khi ghi log.
3. Tool call CUỐI CÙNG của lượt là ghi log bằng `device_bash` (máy của sinh viên, thư mục được mount ở `$HOME/mnt/Software testing`):

```bash
cd "$HOME/mnt/Software testing/HW06"
cat > "$HOME/ailog-prompt.txt" <<'__AILOG_PROMPT_END__'
<tin nhắn nguyên văn của sinh viên>
__AILOG_PROMPT_END__
cat > "$HOME/ailog-output.txt" <<'__AILOG_OUTPUT_END__'
<văn bản hiển thị của lượt này>
__AILOG_OUTPUT_END__
node tools/append-ai-log.mjs --prompt-file "$HOME/ailog-prompt.txt" --output-file "$HOME/ailog-output.txt"
# thêm  --model "Opus 5.5"  (hoặc tên model khác) nếu model hiện tại không phải Sonnet 5.5
```

   Heredoc có dấu nháy đơn quanh delimiter nên nội dung được ghi nguyên văn, không bị shell xử lý. Script `HW06/tools/append-ai-log.mjs` tự escape cho bảng Markdown (`|` → `\|`, xuống dòng → `<br>`, `& < >` → entity) và chèn hàng ngay dưới hàng cuối của bảng, trước mục "Quy ước từ đây".
4. Gửi câu trả lời cuối GIỐNG HỆT phần đã ghi vào Output. Không thêm, bớt hay sửa gì sau khi ghi. Câu trả lời kết thúc bằng một dòng riêng `đã ghi audit`, và đây là chỗ DUY NHẤT nhắc tới việc ghi log (trừ khi ghi thất bại, xem bên dưới). Nếu lệnh ghi ở bước 3 báo lỗi thì không có hàng nào được ghi, và KHÔNG được thêm dòng này.

## Không được làm
- Không sửa các hàng cũ, header, phần đầu file hay mục "Quy ước từ đây".
- Không gộp nhiều tin nhắn vào một hàng; không tóm tắt hay diễn đạt lại Prompt/Output.
- Không tự viết lại file bằng cách gõ lại nội dung; luôn dùng script.

## Khi không ghi được
- Nếu thiếu `HW06/tools/append-ai-log.mjs`: báo sinh viên và hỏi có muốn tạo lại script không (script đọc `--prompt-file`, `--output-file`, tùy chọn `--model`, `--time HH:MM`, `--log <path>`; tính # = max + 1; giờ Asia/Ho_Chi_Minh; escape như trên; chèn sau hàng cuối của bảng có header `| # | Giờ |`).
- Nếu `device_bash` không tới được máy hoặc script báo lỗi: không thêm dòng `đã ghi audit`; thêm một câu ngắn vào cuối câu trả lời nói rằng lượt này chưa ghi được log và vì sao, rồi ở lượt kế tiếp ghi bù hàng còn thiếu trước (dùng `--time` với giờ của lượt cũ), sau đó mới ghi hàng của lượt mới.