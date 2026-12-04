# Ghi chú cho báo cáo: API A `PUT /api/users/me`

Ba điểm sau cần nêu rõ trong AI Audit Report / README (sinh viên yêu cầu ghi vào báo cáo, 04/12/2026).

1. **A-EP-18 (phone có khoảng trắng đầu/cuối, kỳ vọng 400).** Kỳ vọng dựa trên Giả định #5 ("ký tự ngoài chữ số bị từ chối") và đọc FR-04 theo hướng nghiêm ngặt. Một số hệ thống tự cắt khoảng trắng rồi chấp nhận, nên đây là lựa chọn theo FR-04 nghiêm ngặt, không phải sự thật hiển nhiên của đặc tả.
2. **A-BVA-08 (phone 1000 chữ số) gần cùng phân vùng với A-BVA-04 (12 chữ số).** Chỉ khác độ dài. Giá trị bổ sung chủ yếu là kiểm 400 và hệ thống không lỗi với đầu vào rất lớn.
3. **A-EP-21 (gửi cùng payload PUT hai lần).** Hai PUT nằm trong `setup`, bước kiểm chính là `GET /api/users/me`, nên trường `api` ghi PUT nhưng request được kiểm là GET. Hợp lệ với schema, cần nói rõ khi mô tả case.
