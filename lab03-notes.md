# Lab 03 – Working with an Agent: Plan → Build → Verify

- **Thực hiện:** hungfpt1311 (làm một mình)
- **Dự án:** Tiền Chung – chia tiền chung cho nhóm bạn ở trọ. Repo: <https://github.com/hungfpt1311/Chia-Tien-Chung>
- **Hai user story `Must` làm trong Lab 03:**
  1. **US-02:** Tạo nhà và mời bạn cùng phòng (`docs/notes/us-02.md`, `docs/prs/PR-03-us-02.md`)
  2. **US-03:** Chọn người cùng chia một khoản chi (`docs/notes/us-03.md`, `docs/prs/PR-03-us-03.md`)

---

## 1. Tóm tắt quy trình (Plan → Build → Verify)

### Part A – Plan first
- Đọc [docs/PRD.md](docs/PRD.md) và [CLAUDE.md](CLAUDE.md), cho agent lập kế hoạch từng bước trước khi viết code.
- **Điều chỉnh so với đề xuất:**
  - US-02: không làm đăng nhập (mức Should), không đụng `Expense`, không thêm `react-router-dom`.
  - US-03: tiền là số nguyên, phần dư cho người trả; giữ `payerName` để không phá US-01; không tính số dư (US-04).
- Lưu kế hoạch đã duyệt dạng checklist ở [docs/notes/us-02.md](docs/notes/us-02.md) và [docs/notes/us-03.md](docs/notes/us-03.md).
- Thêm template PR ở [.github/pull_request_template.md](.github/pull_request_template.md) (copy từ `Templates/PR_template.md`).

### Part B – Build in small steps
- **US-02** (nhánh `feat/us-02-household`):
  1. Model `Household`, `Member` và migration.
  2. API tạo nhà / vào nhà bằng mã / xem nhà, kèm 5 test.
  3. Giao diện tạo nhà, vào nhà bằng mã, thanh thông tin nhà.
- **US-03** (nhánh `feat/us-03-split`, tạo từ nhánh US-02):
  1. Model `ExpenseShare` và hàm `splitEqually()` kèm 5 unit test.
  2. API nhận người trả và người cùng chia, lưu phần chia, kèm 5 test.
  3. Giao diện chọn người trả, tick "Chia cho", hiện phần chia trong danh sách.
  4. Sửa sau review: thành viên vào sau cũng được tick sẵn.
- Mỗi bước: `npm test` + `npm run lint`, đọc `git diff`, rồi 1 commit `US-XX: ...`.

### Part C – Verify & review
- Kiểm tra mọi AC của US-02 (AC1–AC3) và US-03 (AC1–AC3) bằng test tự động và bằng tay trên trình duyệt. Kết quả ghi trong bảng AC của từng PR.
- `npm test` (19 test), `npm run lint`, `npm run build` đều sạch. Không có `console.log` debug, không commit `.env`.
- Hai story được merge chung trong [PR #3](https://github.com/hungfpt1311/Chia-Tien-Chung/pull/3) (nhánh US-03 tạo từ nhánh US-02). Mỗi story có ≥ 2 nhận xét review kèm cách xử lý: [docs/prs/PR-03-us-02.md](docs/prs/PR-03-us-02.md), [docs/prs/PR-03-us-03.md](docs/prs/PR-03-us-03.md). Vì làm một mình nên đây là tự review, có ghi rõ trong PR.

### Part D – AI Engineering Log & CLAUDE.md
- Nhật ký: [logs/hungfpt1311.md](logs/hungfpt1311.md), mỗi story 1 entry.
- Quy tắc mới trong [CLAUDE.md](CLAUDE.md):
  - mỗi story một nhánh và một PR;
  - lưu kế hoạch vào `docs/notes/us-XX.md`;
  - mỗi bước một commit, dùng `git add -A`;
  - không refactor ngoài phạm vi;
  - hằng số có tên, dùng `crypto` cho giá trị ngẫu nhiên;
  - không thêm `eslint-disable` cho rule chưa cài;
  - server kiểm tra id thành viên thuộc đúng nhà.

---

## 2. Exit ticket – dán vào LMS

```diff
- // eslint-disable-next-line react-hooks/exhaustive-deps -- load once per household
```

- **EN:** I rejected this agent-written line because the project has no `react-hooks` ESLint plugin, so the comment referenced a rule that does not exist and made `npm run lint` fail.
- **VI:** Mình xóa dòng agent thêm vào vì dự án chưa cài plugin `react-hooks`, nên comment này trỏ tới một rule không tồn tại và làm `npm run lint` báo lỗi.
