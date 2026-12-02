# CLAUDE.md

## Project

Tiền Chung – web app giúp nhóm 3–5 sinh viên ở trọ chung ghi các khoản chi chung và biết ai nợ ai bao nhiêu.
Spec: [docs/PRD.md](docs/PRD.md) (US-01..US-05). Đã làm: US-01 (CRUD khoản chi), US-02 (nhà + mã mời), US-03 (chia đều cho người được chọn). Tiếp theo: US-04, US-05.

## Stack

- `client/`: React 19 + Vite + TypeScript, CSS thuần (không UI library, không router).
- `server/`: Node.js + Express 5 + TypeScript, chạy bằng `tsx`.
- DB: Prisma ORM 6 + SQLite (`server/prisma/dev.db`). Chuyển sang PostgreSQL ở Session 9.
- Validation: zod 4, phía server, trong `server/src/schemas/`.
- Monorepo: npm workspaces (`client`, `server`). `concurrently` chạy hai dev server cùng lúc.
- Test: Vitest. Server: Vitest + Supertest gọi thẳng `createApp(prisma)` (không `listen`), mỗi file test dùng một SQLite tạm. Client: Vitest + Testing Library + jsdom. E2E: Playwright trong `e2e/`.
- CI: GitHub Actions (`.github/workflows/ci.yml`) chạy lint, build, `npm test`, `npm run test:e2e` cho mọi PR và khi push lên `main`.
- Lint: ESLint + typescript-eslint.
- Node >= 22. npm 11 chặn install script: chỉ Prisma và esbuild được cho phép trong `allowScripts` của `package.json`.

## Commands (chạy ở thư mục gốc repo)

```bash
npm install                     # cài mọi workspace
cp .env.example server/.env     # chỉ lần đầu
npm run db:setup                # prisma generate + áp dụng migration đã commit
npm run dev                     # client http://127.0.0.1:5173 + API http://127.0.0.1:3000
npm run dev -w server           # chỉ API
npm run dev -w client           # chỉ client
npm test                        # Vitest: server (unit + API, SQLite tạm) rồi client (jsdom)
npm run test:e2e                # Playwright: tự chạy API :3100 + client :5180 với server/prisma/e2e.db
npx playwright install chromium # chỉ lần đầu, trước test:e2e
npm run lint                    # ESLint
npm run build                   # tsc server + tsc/vite build client
cd server && npx prisma migrate dev --name <change>   # khi đổi schema.prisma
```

## Folder structure

```
client/src/app.tsx       chọn màn hình: chưa vào nhà -> household-page, đã vào -> expenses-page
client/src/pages/        một file cho mỗi trang (expenses-page.tsx, household-page.tsx)
client/src/components/   phần giao diện dùng lại (household-bar.tsx)
client/src/api/          hàm fetch gọi /api/* (expenses.ts, households.ts)
client/src/styles.css    CSS chung
server/src/index.ts      đọc .env, mở Prisma, listen 127.0.0.1
server/src/app.ts        tạo Express app, xử lý lỗi chung (dùng được trong test)
server/src/routes/       một router cho mỗi entity (expenses.ts, households.ts)
server/src/schemas/      zod schema (expense.ts, household.ts)
server/src/services/     hàm thuần không đụng DB, có unit test (split.ts)
server/prisma/           schema.prisma và migrations/
server/tests/            test Vitest (*.test.ts); helpers/test-app.ts tạo app + SQLite tạm
client/src/__tests__/    test component (*.test.tsx); fake-fetch.ts chỉ giả lập mạng
e2e/                     Playwright E2E (*.spec.ts); cấu hình ở playwright.config.ts
docs/                    problem-statement.md, PRD.md
docs/notes/              kế hoạch đã duyệt + tiến độ của từng story (us-XX.md)
docs/prs/                bản mô tả PR kèm bảng AC và review
logs/                    AI Engineering Log của từng người
Templates/               template của môn
```

## Conventions

- REST dưới `/api/<entities>` (số nhiều, chữ thường), ví dụ `/api/expenses`.
- Thành công: POST 201, GET/PUT 200, DELETE 204. Lỗi validate: 400 `{ "error": "<thông báo tiếng Việt>" }`. Không tìm thấy: 404 `{ "error": "..." }`.
- Mọi body POST/PUT đi qua zod `strictObject` trước khi chạm Prisma.
- Tiền là số nguyên VND (`Int`), không bao giờ dùng số thực. Ngày chi lưu dạng chuỗi `YYYY-MM-DD`.
- TypeScript strict. Không dùng `any` nếu không có comment giải thích.
- Tên code và file bằng tiếng Anh (kebab-case cho file, PascalCase cho component). Nhãn giao diện bằng tiếng Việt.
- Client chỉ gọi URL tương đối `/api/...`. Vite proxy sang server, không hard-code `http://localhost:3000`.
- Client kiểm tra lỗi hiển nhiên trước khi gửi (cùng luật với zod), nhưng server vẫn là nơi quyết định.
- Chưa có đăng nhập: client nhớ `{ householdId, memberId }` trong `localStorage` (key `tien-chung-session`).
- Khoản chi trong nhà gửi `householdId`, `payerId`, `participantIds`; server kiểm tra mọi id thuộc đúng nhà đó (sai trả 400) và tự điền `payerName`.
- Chia tiền bằng `splitEqually()` trong `server/src/services/split.ts`: tổng các phần luôn bằng đúng số tiền, phần dư cho người trả.
- Giới hạn và quy tắc là hằng số có tên (`MAX_MEMBERS`, `INVITE_CODE_LENGTH`), không viết số trực tiếp. Giá trị ngẫu nhiên cần khó đoán thì dùng `crypto`, không dùng `Math.random`.

## Testing rules

- Không bao giờ sửa, xóa, `.skip` hay nới lỏng test để làm test pass khi chưa hỏi. Nếu nghĩ test sai, dừng lại và giải thích.
- Không hard-code dữ liệu của test, không rẽ nhánh theo `NODE_ENV === 'test'` trong code ứng dụng.
- Test lỗi phải kiểm tra đúng **lý do** (`toEqual({ error: '...' })`), không chỉ `typeof error === 'string'` hay `toBeDefined()`. Test thay đổi dữ liệu phải kiểm tra cả DB (Prisma) chứ không chỉ status.
- Chỉ giả lập phần biên (mạng bằng `fakeFetch`), không mock chính hàm/component đang test.
- Test server không bao giờ đụng `dev.db`: dùng `createTestApp()`. E2E dùng `e2e.db` và port riêng.
- E2E dùng locator theo vai trò/nhãn (`getByRole`, `getByLabel`), không dùng CSS class.
- Story mới làm test-first: commit test đỏ (`test: US-XX ... (failing)`) trước, rồi mới commit code làm test xanh.

## Workflow rules

- Đọc `docs/PRD.md` trước. Với thay đổi nhiều hơn 1 file: đưa kế hoạch và danh sách file, chờ duyệt rồi mới viết code.
- Không commit lên `main` (đã bị chặn bằng ruleset). Làm trên nhánh `feat/...` hoặc `docs/...` và mở PR.
- Không đọc, in ra, tạo hay commit file `.env`. Biến mới thì thêm vào `.env.example` (không có giá trị bí mật).
- Không thêm npm dependency khi chưa hỏi và giải thích lý do.
- Chỉ làm đúng phần được giao. Gợi ý thêm thì liệt kê riêng, không tự làm.
- Thêm hoặc sửa test cùng với tính năng; chạy `npm test` và `npm run lint` trước khi báo xong.
- Khi đổi lệnh hoặc stack: cập nhật file này và `README.md`.
- Mỗi user story một nhánh `feat/us-XX-<tên>` và một PR. Lưu kế hoạch đã duyệt và tiến độ vào `docs/notes/us-XX.md` trước khi viết code.
- Làm từng bước của kế hoạch; mỗi bước chạy `npm test` + `npm run lint`, đọc `git diff`, rồi 1 commit `US-XX: <bước>`. Dùng `git add -A` (không dùng `commit -am`, vì nó bỏ sót file mới).
- Không refactor file nằm ngoài phạm vi story đang làm.
- Không thêm comment `eslint-disable` cho rule mà dự án chưa cài plugin; chạy `npm run lint` để chắc rule tồn tại.
