# Tiền Chung

Web app giúp nhóm sinh viên ở trọ chung ghi lại các khoản chi chung. Mốc M1 có trang **Khoản chi** và API CRUD cho US-01. Xem [docs/PRD.md](docs/PRD.md) để biết các tính năng tiếp theo (nhà, chia tiền, số dư, trả nợ).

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

1. Nhập "Đi chợ", 230000, "Lan", rồi bấm **Lưu**. Khoản chi hiện ở đầu danh sách với số tiền 230.000 ₫. Bấm F5 thì dữ liệu vẫn còn.
2. Để trống nội dung rồi bấm **Lưu**: hiện "Nhập nội dung khoản chi." và không có gì được lưu.
3. Bấm **Sửa**, đổi số tiền thành 250000 rồi **Lưu**. Danh sách cập nhật, F5 vẫn giữ giá trị mới.
4. Bấm **Xóa** rồi xác nhận: khoản chi biến mất.

## Lệnh khác

| Lệnh | Tác dụng |
|---|---|
| `npm test` | Test API của US-01 (tạo SQLite tạm riêng, không đụng `dev.db`) |
| `npm run lint` | ESLint cho toàn bộ TypeScript |
| `npm run build` | Build server và client |
| `cd server && npx prisma studio` | Xem dữ liệu trong DB trên trình duyệt |
| `cd server && npx prisma migrate dev --name <ten>` | Tạo migration mới sau khi sửa `schema.prisma` |

## API

| Phương thức | Đường dẫn | Thành công |
|---|---|---|
| GET | `/api/expenses` | 200, danh sách (ngày chi mới nhất trước) |
| GET | `/api/expenses/:id` | 200, một khoản chi |
| POST | `/api/expenses` | 201, khoản chi vừa tạo |
| PUT | `/api/expenses/:id` | 200, khoản chi đã sửa |
| DELETE | `/api/expenses/:id` | 204 |

Body của POST và PUT:

```json
{ "description": "Đi chợ", "amount": 230000, "payerName": "Lan", "paidAt": "2026-12-01" }
```

- `description`: 1–80 ký tự sau khi cắt khoảng trắng.
- `amount`: số nguyên VND, từ 1000 đến 100000000.
- `payerName`: 1–40 ký tự.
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
