# Problem Statement – Tiền Chung

> Đề tài làm cá nhân. Web app giúp nhóm sinh viên ở trọ chung ghi và chia các khoản chi tiêu chung.

## 1. Người dùng là ai?

Sinh viên đại học ở **trọ chung một phòng hoặc một căn hộ, nhóm 3–5 người**. Mỗi tháng nhóm có các khoản chi chung như tiền phòng, điện, nước, wifi, đi chợ, đồ dùng chung. Người trả tiền mỗi lần thường khác nhau.

## 2. Nỗi đau của họ là gì?

Hiện tại các khoản chi được báo trong **nhóm chat Zalo hoặc Messenger**, kiểu "mình vừa đi chợ hết 230k". Người thì ghi vào giấy, người thì nhớ trong đầu. Cuối tháng:

- **Không ai nhớ hết** đã chi những gì và ai đã trả. Tin nhắn báo chi tiêu bị trôi giữa các tin nhắn khác.
- **Tính ai nợ ai bao nhiêu rất mất thời gian** khi mỗi khoản lại chia cho một số người khác nhau, ví dụ có bạn không ăn chung bữa đó.
- **Dễ gây căng thẳng.** Không có bằng chứng rõ ràng nên hay xảy ra cảnh "mình nhớ là đã trả rồi", và có người ngại đòi tiền bạn.

Đây là **giả thuyết** dựa trên trải nghiệm cá nhân. Cần kiểm chứng bằng cách hỏi ít nhất 5 sinh viên đang ở trọ chung: họ đang chia tiền bằng cách nào, mất bao lâu, và đã từng tranh cãi vì tiền chung chưa.

## 3. Giải pháp đề xuất

**Tiền Chung** là một web app. Một người tạo "nhà" rồi gửi mã mời cho các bạn cùng phòng. Mỗi khi chi tiền, người trả ghi khoản chi gồm số tiền, nội dung, người trả và những người cùng chia (mặc định là cả nhà), có thể kèm ảnh hóa đơn. App tự tính **số dư của từng người** và đưa ra **cách trả nợ ít giao dịch nhất**, ví dụ "Minh chuyển cho Lan 120.000đ". Khi đã trả, người nhận bấm xác nhận "đã nhận", và lịch sử được giữ lại theo từng tháng.

## 4. Vì sao làm đề tài này?

- Vấn đề có thật, xảy ra hằng tháng với rất nhiều sinh viên, và dễ tìm người dùng thử ngay trong lớp hoặc khu trọ.
- Phạm vi vừa sức một người làm trong 9 tuần: có đăng nhập, dữ liệu dùng chung nhiều người, phần tính toán có thể viết test rõ ràng, và có thể deploy lên cloud.
- Có thể phát triển tiếp ở EXE101: nhắc nợ tự động, tạo mã QR chuyển khoản, chia tiền cho chuyến đi chơi hoặc sự kiện.

## 5. Luồng chính (dự kiến)

1. Đăng ký hoặc đăng nhập
2. Tạo nhà và mời bạn bằng mã, hoặc tham gia nhà bằng mã mời
3. Thêm khoản chi: số tiền, nội dung, người trả, những người cùng chia
4. Xem bảng số dư: ai đang nợ ai, bao nhiêu
5. Thanh toán: người trả nợ bấm "đã chuyển", người nhận bấm "đã nhận"
6. Chốt tháng và xem lại lịch sử

## 6. Rủi ro và câu hỏi mở

- **Người dùng có chịu ghi không?** Nếu ghi một khoản chi mất hơn 15 giây, họ sẽ quay lại dùng Zalo. Cần thử nghiệm form nhập thật nhanh.
- **Làm tròn tiền:** khi chia lẻ, ví dụ 100.000đ chia 3, phần dư tính cho ai.
- **Sửa hoặc xóa khoản chi đã ghi:** ai được phép sửa, và cần lưu lịch sử chỉnh sửa để tránh tranh cãi.
- **Bảo mật:** chỉ thành viên trong nhà mới xem được chi tiêu, và mã mời không được đoán ra dễ dàng.
- **Câu hỏi cần trả lời:** hiện nay sinh viên có đang dùng app nào để chia tiền không, và vì sao họ không tiếp tục dùng.
