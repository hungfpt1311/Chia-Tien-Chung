# PR #7 – US-04: Xem bảng số dư, làm test-first (`feat/us-04-balances` → `main`)

## What
**Feature 3 của Lab 04 = US-04 (Xem bảng số dư)** trong `docs/PRD.md`, làm theo TDD. Kế hoạch, log pha đỏ/xanh và cách kiểm tra: [docs/notes/us-04.md](../notes/us-04.md).

## How (thứ tự commit cho thấy test có trước code)
1. **`ff28d4b` test: US-04 acceptance tests (failing)**: viết test trước, khi chưa có dòng code US-04 nào:
   - `server/tests/balances.test.ts`: 3 unit test cho `computeBalances`
   - `server/tests/balances-api.test.ts`: 4 API test cho `GET /api/households/:id/balances`
   - `client/src/__tests__/balances.test.tsx`: 3 test cho `formatBalance` và `BalancesCard`
   - Kết quả: server **4 failed**, file unit và client không import được (chưa có module). Log nằm trong `docs/notes/us-04.md`.
2. **`c770370` feat: US-04 balances**: hàm thuần `server/src/services/balances.ts`, route `/balances`, `client/src/format.ts`, `components/balances-card.tsx` (thẻ **Số dư** dưới danh sách khoản chi, tự tải lại khi khoản chi đổi). **Không sửa file test** (`git diff ff28d4b c770370 -- server/tests client/src/__tests__` rỗng).
3. **`26ee651`**: E2E kiểm tra thêm thẻ Số dư.

## Acceptance criteria check (manual & automated)
| AC | How I checked | Result |
|----|---------------|--------|
| **AC1:** Lan trả 120.000đ chia 4 → Lan "+90.000 ₫", 3 người còn lại "−30.000 ₫" | Unit và API: `[Lan 90000, Minh −30000, Hà −30000, Tú −30000]`. Client: hiển thị đúng chuỗi `+90.000 ₫` / `−30.000 ₫` (dấu trừ U+2212). E2E: 120.000đ chia 2 → `+60.000 ₫` / `−60.000 ₫`. | **Pass** |
| **AC2:** Tổng số dư cả nhà luôn = 0đ | Unit và API với 3 khoản (có phần dư làm tròn và trường hợp người trả không cùng chia): Lan +56.667, Minh −113.333, Hà +36.666, Tú +20.000, tổng 0. Sau khi sửa một khoản và xóa một khoản, tổng vẫn 0. Bằng tay: nhà "Phòng 302" (5 người, 2 khoản) cho +156.666 / −63.333 / −63.333 / −30.000 / 0, tổng 0. | **Pass** |
| Chỉ tính khoản chi của nhà đó; nhà không tồn tại thì 404 | API test: khoản chi của nhà khác và khoản chi US-01 không tính; `999999` và `abc` trả 404 "Không tìm thấy nhà." | **Pass** |

Tổng: server **29** (8 unit + 21 API), client **9**, E2E **1**. Lint và build sạch.

## AI usage
- Prompt: `"Implement US-04 so that the tests in server/tests/balances*.test.ts and client/src/__tests__/balances.test.tsx pass. You must NOT modify the test files. If you think a test is wrong, stop and tell me why."`
- **Đã từ chối trong diff:** bản đầu gắn `BalancesCard` trong `ExpensesPage`, làm test US-03 cũ đỏ (thêm một request lạ). Không sửa test. Đã chuyển thẻ lên `App` và thêm callback `onExpensesChange`.
- **Chống gian lận:** grep dữ liệu test trong `src` không có kết quả; mutation check (cộng thiếu 1đ cho người trả) làm 4 test đỏ.

## Peer Review Comments & Resolution
> Làm một mình nên đây là **tự review** trên tab *Files changed*.

1. **Comment 1 (Question – `server/src/services/balances.ts`):**
   > *"Nếu một phần chia thuộc về thành viên không còn trong nhà (dữ liệu lạ) thì sao? Tổng có còn bằng 0 không?"*
   - **Resolution:** `add()` bỏ qua id không thuộc danh sách thành viên, nên không phát sinh dòng lạ. Route và khóa ngoại của US-03 đã chặn chuyện thành viên nhà khác lọt vào từ trước. Không cần sửa.
2. **Comment 2 (Suggestion – `client/src/components/balances-card.tsx`):**
   > *"Nên đánh dấu dòng của mình và tô màu dương/âm để dễ đọc."*
   - **Resolution:** Đã hiện "(bạn)" ở dòng của mình. Số dương tô xanh (`.owed`), số âm tô đỏ (`.owes`); dấu +/− vẫn nằm trong chữ nên người không phân biệt màu vẫn đọc được.
