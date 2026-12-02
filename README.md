# Tiền Chung

Web app giúp nhóm sinh viên ở trọ chung ghi lại các khoản chi chung. Đã có: tạo nhà và mời bạn bằng mã (US-02), ghi khoản chi (US-01) và chia đều cho những người được chọn (US-03). Xem [docs/PRD.md](docs/PRD.md) để biết các tính năng tiếp theo (số dư, trả nợ).

## Yêu cầu

- Git
- Node.js **22 trở lên** (kiểm tra bằng `node -v`) và npm 10 trở lên
- Không cần cài database: SQLite là một file nằm trong `server/prisma/`

## Cài đặt (chỉ làm lần đầu)

Chạy các lệnh sau ở **thư mục gốc** của repo.

**Git Bash / macOS / Linux**

```bash
npm install
cp .env.example server/.env
npm run db:setup
```

**PowerShell**

```powershell
npm install
Copy-Item .env.example server/.env
npm run db:setup
```

- `npm install` cài cả `client` và `server`. Thư viện Prisma và esbuild cần chạy script cài đặt, và đã được cho phép sẵn trong `allowScripts` của `package.json`.
- `server/.env` chứa `PORT` và `DATABASE_URL`, không có bí mật nào. Đừng commit file này (đã có trong `.gitignore`).
- `npm run db:setup` sinh Prisma Client và tạo bảng trong `server/prisma/dev.db` từ migration đã commit.

## Chạy

```bash
npm run dev
```

Mở <http://127.0.0.1:5173>. API chạy ở <http://127.0.0.1:3000>, và Vite tự chuyển tiếp `/api` sang API. Bấm `Ctrl + C` để dừng cả hai.

## Thử nhanh

1. **Tạo nhà (US-02):** nhập tên nhà "Phòng 302" và tên mình "Lan", bấm **Tạo nhà**. Đầu trang hiện mã mời 8 ký tự và "Lan (bạn)".
2. **Vào nhà bằng mã:** mở cửa sổ ẩn danh, nhập mã mời (hoa hay thường đều được) và tên "Minh". Quay lại cửa sổ đầu: danh sách thành viên có thêm Minh. Nhập sai mã thì thấy "Mã mời không đúng.".
3. **Thêm khoản chi (US-01, US-03):** nhập "Đi chợ", 120000. **Người trả** mặc định là mình, **Chia cho** mặc định tick cả nhà. Bấm **Lưu**: khoản chi hiện kèm "Chia cho: ..." và số tiền của từng người.
4. Bỏ tick hết ô **Chia cho** rồi bấm **Lưu**: hiện "Chọn ít nhất 1 người cùng chia." và không có gì được lưu.
5. Bấm **Sửa** để đổi số tiền hoặc người cùng chia, **Xóa** để xóa. F5 vẫn giữ dữ liệu.
6. **Rời nhà trên máy này** chỉ xóa nhà khỏi trình duyệt này; nhà và thành viên vẫn còn trên server.

## Lệnh khác

| Lệnh | Tác dụng |
|---|---|
| `npm test` | Vitest: unit + API test của server (SQLite tạm riêng, không đụng `dev.db`) và test component của client |
| `npx playwright install chromium` | Tải trình duyệt cho E2E (chỉ lần đầu) |
| `npm run test:e2e` | Playwright: tự bật API ở cổng 3100 và client ở 5180 với `server/prisma/e2e.db`, chạy luồng chính |
| `npm run lint` | ESLint cho toàn bộ TypeScript |
| `npm run build` | Build server và client |
| `cd server && npx prisma studio` | Xem dữ liệu trong DB trên trình duyệt |
| `cd server && npx prisma migrate dev --name <ten>` | Tạo migration mới sau khi sửa `schema.prisma` |

## API

| Phương thức | Đường dẫn | Thành công |
|---|---|---|
| POST | `/api/households` | 201, `{ household, member }`. Body `{ "name", "memberName" }` |
| POST | `/api/households/join` | 201, `{ household, member }`. Body `{ "inviteCode", "memberName" }`. Sai mã 404, đủ 8 người 409 |
| GET | `/api/households/:id` | 200, nhà kèm `members` |
| GET | `/api/expenses?householdId=<id>` | 200, khoản chi của một nhà, kèm `shares` |
| GET | `/api/expenses` | 200, danh sách (ngày chi mới nhất trước) |
| GET | `/api/expenses/:id` | 200, một khoản chi |
| POST | `/api/expenses` | 201, khoản chi vừa tạo |
| PUT | `/api/expenses/:id` | 200, khoản chi đã sửa |
| DELETE | `/api/expenses/:id` | 204 |

Body của POST và PUT, khoản chi trong nhà (US-03):

```json
{ "description": "Đi chợ", "amount": 120000, "paidAt": "2026-12-01", "householdId": 1, "payerId": 1, "participantIds": [1, 2, 3, 4] }
```

Server chia đều cho `participantIds` (phần dư làm tròn cho người trả) và trả về `shares: [{ "memberId", "amount" }]`. Không có nhà thì vẫn dùng body cũ của US-01: `{ "description", "amount", "payerName", "paidAt" }`.

- `description`: 1–80 ký tự sau khi cắt khoảng trắng.
- `amount`: số nguyên VND, từ 1000 đến 100000000.
- `payerName`: 1–40 ký tự (chỉ khi không có nhà).
- `participantIds`: ít nhất 1 người, tất cả phải thuộc nhà `householdId`.
- `paidAt`: `YYYY-MM-DD`, không ở tương lai.

Dữ liệu sai trả `400 { "error": "..." }`. Id không tồn tại trả `404 { "error": "..." }`.

## Lỗi thường gặp

| Lỗi | Cách xử lý |
|---|---|
| `Port 5173 is already in use` hoặc `EADDRINUSE :3000` | Tắt dev server cũ (`Ctrl + C` ở terminal đó). Hoặc đổi `PORT=3001` trong `server/.env`, rồi chạy dev với `API_PROXY_TARGET=http://127.0.0.1:3001 npm run dev` (PowerShell: `$env:API_PROXY_TARGET='http://127.0.0.1:3001'; npm run dev`). |
| `The table main.Expense does not exist` | Chưa tạo bảng: chạy `npm run db:setup`. |
| `Environment variable not found: DATABASE_URL` | Chưa có `server/.env`: chạy lại bước `cp .env.example server/.env`. |
| `Cannot find module '.prisma/client'` | Chạy `npm run db:setup` (hoặc `cd server && npx prisma generate`). |
| PowerShell báo `npm.ps1 cannot be loaded` | Dùng `npm.cmd` thay cho `npm`, hoặc chạy trong Git Bash. |
| Gửi tiếng Việt bằng `curl` trong Git Bash bị lỗi font | Do bảng mã của terminal Windows, không phải lỗi app. Thử qua giao diện web hoặc dùng `curl --data-binary @file.json`. |
