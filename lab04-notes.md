# Lab 04 – Testing with AI

- **Thực hiện:** hungfpt1311 (làm một mình)
- **Dự án:** Tiền Chung – <https://github.com/hungfpt1311/Chia-Tien-Chung>
- **Feature 3 làm test-first:** **US-04 – Xem bảng số dư** (`docs/notes/us-04.md`, `docs/prs/PR-07-us-04-balances-tdd.md`)

---

## 1. Kết quả theo 4 phần

### Part A – Cài đặt test (PR #6, nhánh `chore/test-setup`)
- **Server:** **Vitest + Supertest** (`server/vitest.config.ts`). `createApp(prisma)` trong `server/src/app.ts` trả về app mà không `listen`. `tests/helpers/test-app.ts` tạo SQLite tạm cho mỗi file test, không đụng `dev.db`.
- **Client:** **Vitest + Testing Library + jsdom** (`client/vitest.config.ts`, `client/src/test-setup.ts`).
- **E2E:** **Playwright** (`playwright.config.ts`) tự bật API :3100 và client :5180 với `server/prisma/e2e.db`.
- **Scripts:** `npm test` (server rồi client), `npm run test:e2e`. Lệnh và mục **Testing rules** đã ghi vào [CLAUDE.md](CLAUDE.md).

### Part B – Feature 3 (US-04) làm test-first (PR #7, nhánh `feat/us-04-balances`)
- `ff28d4b` **test: US-04 acceptance tests (failing)**: 10 test (3 unit, 4 API, 3 client) viết trước, chạy thấy **đỏ**.
- `c770370` **feat**: code làm test **xanh**, không sửa dòng test nào.
- Lỗi test bắt được trong lúc làm, kiểm tra chống hard-code và mutation check: xem [docs/notes/us-04.md](docs/notes/us-04.md).

### Part C – Mở rộng test, 1 E2E, săn test yếu
- **Tổng: 38 test unit/API/component + 1 E2E** (yêu cầu tối thiểu 10 + 1):
  - Server unit: `split.test.ts` (5), `balances.test.ts` (3)
  - Server API: `expenses.test.ts` (5), `households.test.ts` (5), `split-expenses.test.ts` (7), `balances-api.test.ts` (4)
  - Client: `household-page.test.tsx` (3), `expenses-page.test.tsx` (3), `balances.test.tsx` (3)
  - E2E: `e2e/main-flow.spec.ts`. Hai trình duyệt: tạo nhà → vào bằng mã → thêm khoản chi chia 2 → xem Số dư → xóa. Chỉ dùng `getByRole` / `getByLabel`.
- **Test yếu đã sửa:** test US-01 AC3 chỉ kiểm tra `typeof error === 'string'`, nên đã che lỗi câu báo tiếng Anh `Unrecognized key: "extra"`. Đã siết thành `toEqual({ error: '<lý do>' })` (commit đỏ `7f69b27`) và sửa code (`33c591b`). Chi tiết trong [docs/prs/PR-06-test-setup-and-ci.md](docs/prs/PR-06-test-setup-and-ci.md).

### Part D – CI
- [.github/workflows/ci.yml](.github/workflows/ci.yml) chạy `npm ci` → `prisma generate` → lint → build → `npm test` → Playwright cho mọi PR và khi push lên `main`.
- Lần chạy đầu trên PR #6: **xanh** (1m 12s).
- Bắt buộc CI xanh trước khi merge: thêm **Require status checks to pass → `test`** vào ruleset `protect-main`.

### Part D (tiếp) – AI Engineering Log
- [logs/hungfpt1311.md](logs/hungfpt1311.md): entry "Lab 04".

---

## 2. Exit ticket – bảng tra cho quiz (loại test nào bắt lỗi sớm nhất)

- **Unit:** lỗi nằm gọn trong một hàm thuần, một schema zod hoặc một component (không cần HTTP, DB hay trình duyệt thật).
- **API:** lỗi ở status code, route Express, kiểm tra quyền phía server, hoặc dữ liệu lưu/xóa trong DB.
- **E2E:** lỗi chỉ lộ ra khi ghép giao diện thật với server thật (sai URL/proxy, nút gọi nhầm, hộp thoại `confirm`, hai trình duyệt).

| Lỗi (ví dụ trong Tiền Chung) | Loại test bắt sớm nhất |
|---|---|
| `splitEqually` làm phần dư rơi vào sai người, tổng lệch 1đ | **Unit** |
| `formatBalance(-30000)` hiện "-30.000 ₫" thay vì "−30.000 ₫" | **Unit** |
| Schema cho nội dung 81 ký tự đi qua | **Unit** (hoặc API) |
| POST khoản chi với `participantIds: []` trả 500 thay vì 400 | **API** |
| DELETE trả 204 nhưng `ExpenseShare` vẫn còn trong DB | **API** |
| Thành viên nhà khác được chọn làm người cùng chia | **API** |
| Nút "Xóa" gọi sai URL nên bấm không xóa được | **E2E** |
| Client hard-code `http://localhost:3000` nên lỗi khi chạy qua proxy Vite | **E2E** |
