# AI Engineering Log – hungfpt1311

> Ghi lại cách mình dùng AI agent (Claude Code) theo quy trình Plan → Build → Verify: kế hoạch ra sao, mình sửa gì, agent sai ở đâu.

## 2026-12-02 – US-02 Tạo nhà và mời bạn cùng phòng

**Goal:** Tạo nhà, nhận mã mời 8 ký tự, bạn cùng phòng vào nhà bằng mã, tối đa 8 người.

**Key prompt:** `"Implement US-02 from docs/PRD.md. Follow CLAUDE.md. Make a step-by-step plan: files to change, new files, data model changes, how you will verify each acceptance criterion. Keep the change as small as possible."`

**Plan from the agent:** 3 bước: (1) model `Household` + `Member` và migration, (2) API create/join/get kèm test, (3) giao diện tạo/vào nhà và thanh thông tin nhà. Có bảng cách kiểm tra từng AC.

**What I changed in the plan:**
- Không làm đăng nhập: PRD xếp mức Should. Client nhớ `householdId` và `memberId` trong `localStorage`.
- Không sửa model `Expense` trong story này, để test US-01 không bị ảnh hưởng. Việc nối khoản chi với nhà để sang US-03.
- Không thêm `react-router-dom`, vì app chỉ có 2 trạng thái.
- AC3 (8 người) kiểm tra bằng test tự động, không làm bằng tay.

**What the agent got wrong / what I fixed:**
- Bản đầu của `app.tsx` chỉ tải nhà một lần. Bạn mới vào nhà thì người đang mở trang không thấy, phải F5. Đã yêu cầu tải lại khi cửa sổ được focus.
- Sau khi tạo nhà, công cụ đọc trang của trình duyệt trả nội dung cũ, nên lúc đầu tưởng giao diện chưa cập nhật. Đã kiểm tra lại bằng cách đọc trực tiếp phần tử `.household-bar`: giao diện vẫn đúng, lỗi nằm ở công cụ chứ không ở app.

**What I checked:** `npm test` (9 test), `npm run lint`, `npm run build`. Thử bằng tay AC1 và AC2 với 2 tab (mã đúng, mã sai, mã gõ chữ thường). Đọc `git diff` trước mỗi commit.

**What I learned:** Duyệt kế hoạch trước giúp chặn sớm những thứ ngoài phạm vi (đăng nhập, router). Test tự động hợp để kiểm tra giới hạn (8 người) mà làm bằng tay rất mất thời gian.

**Rule added to CLAUDE.md:** `"Giới hạn và quy tắc là hằng số có tên (MAX_MEMBERS, INVITE_CODE_LENGTH), không viết số trực tiếp. Giá trị ngẫu nhiên cần khó đoán thì dùng crypto, không dùng Math.random."`

---

## 2026-12-02 – US-03 Chọn người cùng chia một khoản chi

**Goal:** Khi thêm khoản chi, chọn người trả và những người cùng chia; chia đều, tổng các phần luôn bằng đúng số tiền.

**Key prompt:** `"Read docs/notes/us-03.md and continue from the next step. Keep US-01 expenses (no household) working so the old tests still pass."`

**Plan from the agent:** 3 bước: (1) model `ExpenseShare` + hàm thuần `splitEqually()` có unit test, (2) API nhận `householdId/payerId/participantIds` và trả `shares`, (3) giao diện ô chọn người trả và ô tick "Chia cho".

**What I changed in the plan:**
- Giữ tiền là số nguyên, phần dư cho người trả. Loại phương án số thực vì tổng có thể lệch 1đ, sai AC2.
- Giữ `payerName` cho khoản chi cũ thay vì đổi hết sang `payerId`, để không phải viết lại test US-01.
- Không tính số dư trong story này (là US-04).
- Thêm trường hợp PRD chưa nói: người trả không cùng chia thì phần dư tính cho ai. Ghi vào Câu hỏi mở của PRD.

**What the agent got wrong / what I fixed:**
- Agent thêm `// eslint-disable-next-line react-hooks/exhaustive-deps` vào `expenses-page.tsx`, nhưng dự án chưa cài plugin `react-hooks`, nên `npm run lint` báo lỗi rule không tồn tại. Đã xóa dòng này.
- Ô tick "Chia cho" mặc định được tính một lần lúc mở trang, nên thành viên vào nhà sau không được tick. Phát hiện khi tự review diff; đã sửa để tick lại cả nhà khi số thành viên thay đổi.

**What I checked:** `npm test` (19 test: unit + API), `npm run lint`, `npm run build`. Bằng tay trên trình duyệt: AC1 (4 × 30.000 ₫), AC2 (33.333 / 33.334 / 33.333, phần dư về người trả), AC3 (hiện lỗi, không có POST mới).

**What I learned:** Tách phần tính toán ra hàm thuần (`splitEqually`) giúp test các trường hợp làm tròn rất nhanh mà không cần DB. Không tin id do client gửi lên: server phải kiểm tra thành viên có thuộc đúng nhà.

**Rule added to CLAUDE.md:** `"Làm từng bước của kế hoạch; mỗi bước chạy npm test + npm run lint, đọc git diff, rồi 1 commit. Dùng git add -A (không dùng commit -am, vì nó bỏ sót file mới)."` và `"Không thêm comment eslint-disable cho rule mà dự án chưa cài plugin."`

---

## 2026-12-02 – Lab 04: Test setup, CI và US-04 Bảng số dư (test-first)

**Goal:** Dựng test 3 tầng (Vitest + Supertest, Testing Library, Playwright) và CI, rồi làm US-04 theo kiểu test trước, code sau.

**Key prompts:**
- `"Set up testing for this repo, following CLAUDE.md: server Vitest + Supertest (app without listen, separate SQLite), client Vitest + Testing Library + jsdom, Playwright in /e2e starting both servers. Show me the plan first."`
- `"Implement US-04 so that the tests in server/tests/balances*.test.ts and client/src/__tests__/balances.test.tsx pass. You must NOT modify the test files. If you think a test is wrong, stop and tell me why."`

**What the agent did:**
- PR #6: chuyển 19 test server sang Vitest + Supertest, thêm 6 test client, 1 E2E, CI.
- PR #7: test đỏ US-04 (`ff28d4b`), rồi code (`c770370`).

**What I checked:**
- `npm test` (server 29, client 9), `npm run test:e2e`, lint, build.
- CI trên PR #6 xanh.
- `git diff ff28d4b c770370 -- server/tests client/src/__tests__` rỗng, tức không sửa test.
- grep dữ liệu test trong `src` không có kết quả.
- Mutation check cho cả weak test và `computeBalances`.
- Sau khi chạy E2E, `dev.db` không đổi giờ sửa.

**What was wrong / what I changed:**
- **Weak test:** test US-01 AC3 chỉ kiểm tra `typeof error === 'string'`. Khi dò từng input, mình thấy trường lạ trả câu tiếng Anh của zod `Unrecognized key: "extra"`. Đã siết test thành `toEqual({ error: '<lý do>' })` (commit đỏ trước), rồi sửa schema để báo bằng tiếng Việt.
- **Agent gắn `BalancesCard` vào trong `ExpensesPage`:** test US-03 cũ đỏ vì có thêm request. Mình không cho sửa test; đổi sang hiển thị thẻ ở `App`, còn trang khoản chi gọi callback `onExpensesChange`.
- Lệnh dò lỗi đầu tiên của agent bị treo vì một `cat > file` không có dữ liệu vào, đang chờ stdin. Đã dừng task và chạy lại.

**What I learned:** Test chỉ kiểm tra "có lỗi" mà không kiểm tra "lỗi gì" sẽ xanh cả khi app trả sai lý do. Cách `fakeFetch` ném lỗi khi gặp request lạ cũng giúp bắt được thay đổi ngoài ý muốn.

**Rule added to CLAUDE.md:** `"Không bao giờ sửa, xóa, .skip hay nới lỏng test để làm test pass khi chưa hỏi"` và `"Test lỗi phải kiểm tra đúng lý do (toEqual({ error })), không chỉ typeof/toBeDefined"` (mục Testing rules).
