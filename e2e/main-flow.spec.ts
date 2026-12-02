import { expect, test, type Page } from '@playwright/test'

// Main flow: Lan creates a household, Minh joins with the invite code,
// Lan adds an expense shared by both, sees the split and the balances, then deletes it.
const form = (page: Page, heading: string) => page.locator('form', { has: page.getByRole('heading', { name: heading }) })

test('create household → friend joins by code → add shared expense → see balances → delete it', async ({ browser }) => {
  const house = `Phòng E2E ${Date.now()}`

  // Lan (first browser) creates the household.
  const lan = await (await browser.newContext()).newPage()
  await lan.goto('/')
  const create = form(lan, 'Tạo nhà mới')
  await create.getByLabel('Tên nhà').fill(house)
  await create.getByLabel('Tên của bạn').fill('Lan')
  await create.getByRole('button', { name: 'Tạo nhà' }).click()
  await expect(lan.getByRole('heading', { name: house })).toBeVisible()
  const codeText = await lan.getByText(/^Mã mời:/).textContent()
  const inviteCode = codeText!.replace('Mã mời:', '').trim()
  expect(inviteCode).toMatch(/^[A-HJ-NP-Z2-9]{8}$/)

  // Minh (separate browser, separate localStorage) joins with a lowercase code.
  const minh = await (await browser.newContext()).newPage()
  await minh.goto('/')
  const join = form(minh, 'Vào nhà bằng mã mời')
  await join.getByLabel('Mã mời').fill(inviteCode.toLowerCase())
  await join.getByLabel('Tên của bạn').fill('Minh')
  await join.getByRole('button', { name: 'Vào nhà' }).click()
  await expect(minh.getByText('Thành viên (2/8): Lan, Minh (bạn)')).toBeVisible()

  // Lan reloads and sees Minh; both are ticked by default.
  await lan.reload()
  await expect(lan.getByText('Thành viên (2/8): Lan (bạn), Minh')).toBeVisible()
  await lan.getByLabel('Nội dung').fill('Đi chợ')
  await lan.getByLabel('Số tiền (VND)').fill('120000')
  await expect(lan.getByRole('checkbox', { name: 'Minh' })).toBeChecked()
  await lan.getByRole('button', { name: 'Lưu' }).click()

  const item = lan.getByRole('listitem').filter({ hasText: 'Đi chợ' })
  await expect(item).toContainText('Lan trả')
  await expect(item).toContainText(/Chia cho: Lan 60\.000\s₫ · Minh 60\.000\s₫/)
  await expect(lan.getByRole('heading', { name: 'Khoản chi (1)' })).toBeVisible()

  // US-04: the balances card shows who is owed and who owes, adding up to 0.
  const balances = lan.locator('section', { has: lan.getByRole('heading', { name: 'Số dư' }) })
  await expect(balances.getByRole('listitem')).toHaveText([/^Lan \(bạn\)\+60\.000\s₫$/, /^Minh−60\.000\s₫$/])

  // Minh sees the same expense after a reload.
  await minh.reload()
  await expect(minh.getByRole('listitem').filter({ hasText: 'Đi chợ' })).toContainText('120.000')

  // Lan deletes it (accepting the confirm dialog).
  lan.once('dialog', (dialog) => dialog.accept())
  await item.getByRole('button', { name: 'Xóa' }).click()
  await expect(lan.getByText('Chưa có khoản chi nào.')).toBeVisible()
  await expect(balances.getByRole('listitem')).toHaveText([/^Lan \(bạn\)0\s₫$/, /^Minh0\s₫$/])
})
