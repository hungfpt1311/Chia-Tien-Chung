# PRD v1 – Tiền Chung

Bản PRD cho mốc M1, viết dựa trên [problem statement](problem-statement.md). Đề tài làm cá nhân, khoảng 7 tuần bán thời gian. Các tình huống dưới đây là giả định từ trải nghiệm ở trọ chung, cần kiểm chứng với 3–5 sinh viên trước khi chốt phạm vi MVP.

## 1. Mục tiêu

Giúp nhóm 3–5 sinh viên ở trọ chung ghi lại các khoản chi chung ở một chỗ, và biết ngay **ai đang nợ ai bao nhiêu** mà không phải ngồi cộng trừ cuối tháng.

| Tình huống | Điểm vướng hiện nay | Cách kiểm chứng |
|---|---|---|
| Lan đi chợ hết 230.000đ cho cả phòng 4 người | Báo trong nhóm Zalo, tin nhắn bị trôi, cuối tháng không ai nhớ | Hỏi 5 bạn ở trọ: cuối tháng mất bao lâu để tính tiền chung |
| Bữa lẩu chỉ có 3/4 người ăn | Chia đều cả phòng thì bất công, chia riêng thì phải tính tay | Đếm trong 1 tháng có bao nhiêu khoản không chia cho cả phòng |
| Minh nói "mình trả rồi", Lan không nhớ | Không có bằng chứng ai đã trả cho ai | Hỏi người dùng đã từng tranh cãi vì tiền chung chưa |

**Chỉ số thành công:** một nhóm thử dùng app trong 2 tuần, và ở cuối kỳ biết được ai nợ ai mà không cần mở lại nhóm chat.

## 2. Người dùng và vai trò

| Vai trò | Mô tả | Quyền |
|---|---|---|
| Thành viên nhà | Sinh viên trong một phòng hoặc căn hộ ở chung | Thêm, sửa, xóa khoản chi; xem số dư của cả nhà |
| Người tạo nhà | Thành viên đầu tiên, tạo nhà và mời người khác | Như thành viên, và tạo mã mời |

Ở M1 chưa có đăng nhập. App chạy cục bộ cho một nhà, tên người trả được nhập dạng chữ. Từ US-02 trở đi mới có nhà và danh sách thành viên.

## 3. User stories và tiêu chí nghiệm thu

### US-01 (Must, M1) – Quản lý khoản chi

**As a** thành viên nhà, **I want** thêm, xem, sửa và xóa khoản chi chung, **so that** mọi khoản tiền chung được ghi ở một chỗ thay vì trôi trong nhóm chat.

Một khoản chi gồm: nội dung (1–80 ký tự), số tiền (số nguyên VND, từ 1.000đ đến 100.000.000đ), tên người trả (1–40 ký tự), ngày chi (`YYYY-MM-DD`, không ở tương lai).

- **AC1:** **Given** trang Khoản chi đang mở, **when** tôi nhập "Đi chợ", 230000, "Lan", ngày hôm nay rồi bấm Lưu, **then** API trả 201, khoản chi hiện ở đầu danh sách với số tiền "230.000 ₫", và vẫn còn sau khi tải lại trang.
- **AC2:** **Given** nội dung rỗng (hoặc chỉ có dấu cách), **when** tôi bấm Lưu, **then** tôi thấy "Nhập nội dung khoản chi." ngay dưới form và **không có request nào được gửi**.
- **AC3:** **Given** client gửi số tiền ≤ 0, số tiền lẻ (ví dụ 1500.5), nội dung dài 81 ký tự, ngày sai định dạng hoặc ngày ở tương lai, **when** POST hoặc PUT `/api/expenses` được gọi, **then** API trả 400 với `{ "error": "<lý do>" }` và dữ liệu trong DB không đổi.
- **AC4:** **Given** khoản chi "Đi chợ" đã có, **when** tôi bấm Sửa, đổi số tiền thành 250000 rồi Lưu, **then** API trả 200, danh sách hiện "250.000 ₫" và giá trị mới còn sau khi tải lại.
- **AC5:** **Given** một khoản chi đang có trong danh sách, **when** tôi bấm Xóa và xác nhận, **then** DELETE trả 204, khoản chi biến mất, và `GET /api/expenses/:id` với id đó trả 404.
- **AC6:** **Given** id không tồn tại, **when** client gọi GET, PUT hoặc DELETE `/api/expenses/:id`, **then** API trả 404 với `{ "error": "..." }`.

### US-02 (Must) – Tạo nhà và mời bạn cùng phòng

**As a** người tạo nhà, **I want** tạo một nhà và gửi mã mời, **so that** cả phòng dùng chung một danh sách khoản chi.

- **AC1:** **Given** tôi nhập tên nhà "Phòng 302" và tên của mình, **when** tôi bấm Tạo, **then** hệ thống tạo nhà với một mã mời 8 ký tự và tôi là thành viên đầu tiên.
- **AC2:** **Given** một mã mời đúng, **when** bạn tôi nhập mã và tên "Minh", **then** Minh xuất hiện trong danh sách thành viên của nhà. **Given** mã sai, **then** Minh thấy "Mã mời không đúng" và danh sách thành viên không đổi.
- **AC3:** **Given** nhà đã có 8 thành viên, **when** có người nhập mã, **then** họ thấy "Nhà đã đủ người" và không được thêm vào.

### US-03 (Must) – Chọn người cùng chia một khoản chi

**As a** người trả tiền, **I want** chọn những ai cùng chia khoản chi, **so that** người không dùng không bị tính tiền.

- **AC1:** **Given** nhà có 4 thành viên, **when** tôi thêm khoản 120.000đ mà không bỏ chọn ai, **then** mỗi người được tính 30.000đ.
- **AC2:** **Given** tôi chỉ chọn 3 người cho khoản 100.000đ, **when** tôi Lưu, **then** hai người chịu 33.333đ, người trả chịu 33.334đ (phần dư làm tròn tính cho người trả), và tổng 3 phần bằng đúng 100.000đ.
- **AC3:** **Given** tôi bỏ chọn tất cả mọi người, **when** tôi Lưu, **then** tôi thấy "Chọn ít nhất 1 người cùng chia" và khoản chi không được lưu.

### US-04 (Must) – Xem bảng số dư

**As a** thành viên nhà, **I want** xem mỗi người đang dư hay nợ bao nhiêu, **so that** tôi không phải tự cộng trừ.

- **AC1:** **Given** Lan trả 120.000đ chia đều cho 4 người, **when** tôi mở trang Số dư, **then** Lan hiện "+90.000 ₫", ba người còn lại mỗi người hiện "−30.000 ₫".
- **AC2:** **Given** bất kỳ tập khoản chi nào, **when** trang Số dư được tính, **then** tổng số dư của cả nhà bằng đúng 0đ.

### US-05 (Must) – Gợi ý cách trả nợ và đánh dấu đã trả

**As a** thành viên đang nợ, **I want** biết cần chuyển cho ai bao nhiêu và đánh dấu khi đã chuyển, **so that** cả nhà về 0 với ít giao dịch nhất và có bằng chứng đã trả.

- **AC1:** **Given** số dư Lan +90.000, Minh −30.000, Hà −30.000, Tú −30.000, **when** tôi mở phần Gợi ý trả nợ, **then** hệ thống gợi ý đúng 3 giao dịch, mỗi giao dịch 30.000đ chuyển cho Lan.
- **AC2:** **Given** gợi ý "Minh → Lan 30.000đ", **when** Lan bấm "Đã nhận", **then** số dư của Minh về 0đ, của Lan giảm còn +60.000đ, và giao dịch được lưu vào lịch sử kèm thời điểm.

### Các mức khác (MoSCoW)

| Mức | Tính năng |
|---|---|
| Should | Đăng nhập (sau Session 7); chốt sổ theo tháng; lọc khoản chi theo tháng hoặc theo người trả |
| Could | Ảnh hóa đơn; tạo mã QR chuyển khoản cho từng gợi ý; xuất CSV |
| Won't | Xem mục 7 – Out of scope |

## 4. Mô hình dữ liệu

| Entity | Trường chính | Quan hệ | Có từ |
|---|---|---|---|
| Expense | id, description, amount (Int, VND), payerName, paidAt, createdAt, updatedAt | – (M1); sau này n–1 Household, n–1 Member (payer), n–n Member (người cùng chia) | M1 |
| Household | id, name, inviteCode, createdAt | 1–n Member, 1–n Expense | US-02 |
| Member | id, name, householdId | n–1 Household | US-02 |
| Settlement | id, fromMemberId, toMemberId, amount, settledAt | n–1 Member (2 lần) | US-05 |

Tiền lưu dạng **số nguyên VND**, không dùng số thực, để tránh lỗi làm tròn.

## 5. Màn hình và luồng

- **M1:** trang Khoản chi gồm form thêm/sửa ở trên và danh sách bên dưới (mới nhất lên đầu), có tổng tiền.
- **MVP:** tạo nhà hoặc nhập mã mời → trang Khoản chi → trang Số dư và gợi ý trả nợ → lịch sử đã trả.

## 6. Yêu cầu phi chức năng (đo được)

- Ở chiều rộng 375 px, trang Khoản chi không có thanh cuộn ngang.
- Với 200 khoản chi trong DB, `GET /api/expenses` trả về trong < 500 ms trên localhost.
- Server kiểm tra lại mọi dữ liệu bằng zod, không tin dữ liệu từ client. Ở M1, API chỉ lắng nghe `127.0.0.1`.

## 7. Out of scope

- **M1:** nhà, thành viên, mã mời, chia theo người, số dư và trả nợ (US-02 đến US-05); đăng nhập; deploy.
- **Toàn khóa học:** thanh toán thật hoặc kết nối ngân hàng/ví điện tử; nhiều loại tiền tệ; chia theo tỉ lệ hoặc số tiền tùy ý (chỉ chia đều); chat; thông báo đẩy; ứng dụng di động native.

## 8. Ràng buộc

- Stack của môn: một repo npm workspaces, `client/` (React + Vite + TypeScript), `server/` (Express + TypeScript), Prisma ORM + SQLite (chuyển PostgreSQL ở Session 9), zod.
- Chỉ dùng dịch vụ miễn phí. Một người làm, khoảng 7 tuần bán thời gian.

## 9. Câu hỏi mở

- Sinh viên có muốn chia theo tỉ lệ (ví dụ phòng to trả nhiều hơn) không, hay chia đều là đủ?
- Khi một khoản chi đã được tính vào giao dịch "đã trả" mà bị sửa số tiền, xử lý thế nào?
- Có cần chốt sổ theo tháng ngay ở MVP không, hay chỉ cần xem số dư hiện tại?
- Làm tròn phần dư cho người trả có được người dùng chấp nhận không?
- Khi người trả **không** nằm trong nhóm cùng chia (trả hộ), phần dư làm tròn tính cho ai? Tạm thời (US-03): tính cho người cùng chia có `id` nhỏ nhất.
