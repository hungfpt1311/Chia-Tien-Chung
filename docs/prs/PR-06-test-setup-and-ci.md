# PR #6 – Lab 04: Vitest, Supertest, Testing Library, Playwright và CI (`chore/test-setup` → `main`)

## What
Làm **Part A, C, D** của Lab 04: hạ tầng test 3 tầng (unit, API, E2E) và CI chạy tự động trên mọi PR.

## How
- **Server (`d63faf6`):** chuyển 19 test từ `node:test` sang **Vitest + Supertest**. Test gọi thẳng `createApp(prisma)` (app được export, không `listen`). `tests/helpers/test-app.ts` tạo SQLite tạm cho mỗi file test và chạy `prisma migrate deploy`, nên không bao giờ đụng `dev.db`.
- **Client (`99cf22b`):** **Vitest + Testing Library + jsdom** (`client/vitest.config.ts`), 6 test cho `HouseholdPage` và `ExpensesPage`. Chỉ giả lập mạng bằng `fakeFetch`; component và hàm API chạy thật.
- **E2E (`64f42ba`):** **Playwright** (`playwright.config.ts`, `e2e/main-flow.spec.ts`). Tự bật API ở cổng 3100 và client ở cổng 5180 với `server/prisma/e2e.db`. Luồng: Lan tạo nhà → Minh vào bằng mã ở một cửa sổ riêng → Lan thêm 120.000đ chia 2 → thấy 60.000 ₫ mỗi người → xóa. Chỉ dùng `getByRole` / `getByLabel`.
- **Weak test (`7f69b27` → `33c591b`):** xem mục bên dưới.
- **Test biên thêm (`204dc77`):** sửa khoản chi để thêm người nhà khác thì bị chặn và phần chia cũ giữ nguyên; người trả thuộc nhà khác bị chặn; body > 16 kB trả 413 và không lưu gì.
- **CI (`40bef94`):** `.github/workflows/ci.yml` chạy `npm ci` → `prisma generate` → lint → build → `npm test` → cài Chromium → `npm run test:e2e`; khi lỗi thì upload `playwright-report`. Dùng `actions/checkout@v7`, `setup-node@v7`, `upload-artifact@v7` (bản mới nhất lúc làm).

## Acceptance check (Lab 04 deliverables)
| Yêu cầu | Bằng chứng | Kết quả |
|---|---|---|
| `npm test` chạy được | 22 test server + 6 test client xanh | **Pass** |
| `npm run test:e2e` tự bật app | 1 E2E xanh, dùng `e2e.db` riêng (`dev.db` không đổi giờ sửa) | **Pass** |
| CI chạy trên PR | Actions → CI #1 trên PR #6: **completed successfully** (1m 12s) | **Pass** |
| Weak test tìm và sửa | Commit test đỏ `7f69b27`, sửa code `33c591b` | **Pass** |

## Weak-Test Hunt Record
- **Test yếu:** `server/tests/expenses.test.ts`, test US-01 AC3. Với 12 input sai, test chỉ kiểm tra:
  ```ts
  expect(typeof response.body.error).toBe('string')
  ```
- **Vì sao yếu:** câu lỗi nào cũng qua, kể cả câu sai lý do. Khi mình dò từng trường hợp, gửi trường lạ `extra` trả về câu tiếng Anh mặc định của zod `Unrecognized key: "extra"`, trái quy ước "thông báo lỗi bằng tiếng Việt" trong `CLAUDE.md`. Test cũ không bắt được.
- **Cách sửa:** mỗi trường hợp ghi đúng lý do mong đợi và kiểm tra `toEqual({ error: '<lý do>' })`. Thêm trường hợp số tiền vượt 100.000.000đ. Test mới đỏ ở `extra`. Sau đó sửa `schemas/strict.ts` để báo "Trường không được hỗ trợ: extra." cho cả schema khoản chi và schema nhà.
- **Mutation check:** đổi tạm câu "Nội dung tối đa 80 ký tự." thành câu khác → test mới đỏ; hoàn tác → xanh.

## AI usage
- Agent: Claude Code. Mỗi bước 1 commit; trước mỗi commit chạy `npm test` + `npm run lint`.
- Agent đề xuất thêm nhiều test biên. Mình chỉ giữ những test kiểm tra hành vi thật (đúng lý do lỗi, DB không đổi, 413), bỏ những test chỉ lặp lại cái đã có.
- Thêm devDependencies theo đề Lab 04: `vitest`, `supertest`, `@testing-library/*`, `jsdom`, `@playwright/test`.

## Peer Review Comments & Resolution
> Làm một mình nên đây là **tự review** trên tab *Files changed*.

1. **Comment 1 (Question – `playwright.config.ts`):**
   > *"E2E có chạy trên `dev.db` hoặc đụng dev server đang mở ở cổng 5173/3000 không?"*
   - **Resolution:** Không. E2E dùng cổng 3100/5180, `DATABASE_URL=file:./e2e.db` và `reuseExistingServer: false`. `client/vite.config.ts` đọc cổng từ `CLIENT_PORT`. Đã kiểm tra: sau khi chạy E2E, `dev.db` không đổi giờ sửa.
2. **Comment 2 (Suggestion – `client/src/__tests__/fake-fetch.ts`):**
   > *"Đừng mock `householdsApi`/`expensesApi`, vì như vậy là test chính cái mock."*
   - **Resolution:** Chỉ thay `fetch` toàn cục. `fakeFetch` ném lỗi khi gặp request không khai báo, nên test bắt được cả request thừa (sau này chính cơ chế này bắt được lỗi ở US-04).
