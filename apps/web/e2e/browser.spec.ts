import { expect, test } from '@playwright/test';
import { addPlan, choose, enterCode, fillIdentity } from './actions';

test.describe.configure({ timeout: 90_000 });

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('radio', { name: '由伺服器代為連線' })).toBeDisabled();
  await page.getByRole('button', { name: '繼續' }).click();
  await page.getByRole('button', { name: '在這台裝置使用' }).click();
  await expect(page.getByRole('heading', { name: '時刻表' })).toBeVisible();
});

test('registers the campaigns that match the filter', async ({ page }) => {
  await addPlan(page, '日本旅遊', async () => {
    await page.getByText('依名稱篩選').click();
    await page.getByLabel('名稱包含').fill('日本|超市');
    await page.getByLabel('排除').fill('超市');
  });
  await page.getByRole('button', { name: '開始登錄' }).click();
  await fillIdentity(page);
  await page.getByRole('button', { name: '儲存並繼續' }).click();
  await enterCode(page);

  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: '登錄完成' })).toBeVisible({ timeout: 60_000 });
  await expect(dialog.getByRole('listitem').filter({ hasText: '日本旅遊消費加碼 5%' })).toBeVisible();
  await expect(dialog.getByText('超市週末加碼 3%')).toBeHidden();
  await dialog.getByRole('button', { name: '完成' }).click();

  await expect(page.getByRole('region', { name: '這期已登錄' })).toContainText('日本旅遊');
  await page.getByRole('link', { name: '紀錄' }).click();
  await expect(page.getByRole('main').getByText('日本旅遊消費加碼 5%')).toBeVisible();
});

test('picks campaigns from the bank before saving a plan', async ({ page }) => {
  await page.getByRole('button', { name: '新增活動' }).click();
  await page.getByRole('button', { name: '查詢目前的活動' }).click();
  await fillIdentity(page);
  await page.getByRole('button', { name: '儲存並繼續' }).click();
  await enterCode(page);
  const browser = page.getByRole('dialog', { name: '示範銀行' });
  await browser.getByText('日本旅遊消費加碼 5%').click({ timeout: 20_000 });
  await browser.getByText('超市週末加碼 3%').click();
  await browser.getByRole('button', { name: '勾選的 2 個設為例行活動' }).click();

  await expect(page.getByLabel('活動名稱')).toHaveValue('日本旅遊消費加碼 5%');
  const preview = page.getByRole('region', { name: '篩選結果' });
  await expect(preview).toContainText('會登錄 2 個');
  await page.getByLabel('排除').fill('超市');
  await expect(preview).toContainText('會登錄 1 個');
  await page.getByRole('button', { name: '加入時刻表' }).click();
  await expect(page.getByRole('region', { name: '等待開放' }).or(page.getByRole('region', { name: '現在可以登錄' }))).toContainText('日本旅遊消費加碼 5%');
});

test('asks for another code after a wrong one', async ({ page }) => {
  await addPlan(page, '全部活動');
  await page.getByRole('button', { name: '開始登錄' }).click();
  await fillIdentity(page);
  await page.getByRole('button', { name: '儲存並繼續' }).click();
  await expect(page.getByAltText('銀行驗證碼')).toBeVisible({ timeout: 15_000 });
  await page.getByLabel('輸入圖中的 4 碼').fill('0000');
  await expect(page.getByText('驗證碼不正確，請重新輸入驗證碼')).toBeVisible({ timeout: 20_000 });
});

test('opens the official site for banks without assistance', async ({ page }) => {
  await addPlan(page, '玉山旅遊', () => choose(page, '銀行', '玉山銀行'));
  await expect(page.getByRole('link', { name: '前往登錄' })).toHaveAttribute('href', /esunbank\.com\.tw/);
  await page.getByRole('button', { name: '已登錄' }).click();
  await expect(page.getByRole('region', { name: '這期已登錄' })).toContainText('玉山旅遊');
});

test('adds a well-known campaign from its preset', async ({ page }) => {
  await page.getByRole('button', { name: '新增活動' }).click();
  await choose(page, '銀行', '凱基銀行');
  const editor = page.getByRole('dialog', { name: '新增活動' });
  await editor.getByRole('button', { name: '魔BUY卡行動支付加碼' }).click();
  await expect(page.getByLabel('活動名稱')).toHaveValue('魔BUY卡行動支付加碼');
  await expect(page.getByRole('combobox', { name: '時', exact: true })).toHaveText('00 時');
  await choose(page, '銀行', '彰化銀行');
  await editor.getByRole('button', { name: 'My樂卡行動支付加碼' }).click();
  await expect(page.getByRole('switch', { name: '只開放當天' })).toBeChecked();
  await page.getByRole('button', { name: '加入時刻表' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: 'My樂卡行動支付加碼' })).toBeVisible();
});

test('turns the bank wheel and adds a reminder for that bank', async ({ page }) => {
  await page.getByRole('link', { name: '銀行', exact: true }).click();
  const wheel = page.getByRole('radiogroup', { name: '選擇銀行' });
  await expect(async () => {
    await wheel.getByText('凱基銀行').click();
    await expect(wheel.getByRole('radio', { name: '凱基銀行' })).toBeChecked({ timeout: 1_000 });
  }).toPass();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('region', { name: '凱基銀行的活動' })).toBeHidden();
  await page.keyboard.press('ArrowLeft');
  const board = page.getByRole('region', { name: '凱基銀行的活動' });
  await expect(board).not.toContainText('魔BUY');
  await board.getByRole('button', { name: '新增提醒' }).click();
  await page.getByRole('button', { name: '魔BUY卡行動支付加碼' }).click();
  await page.getByRole('button', { name: '加入時刻表' }).click();
  await expect(board).toContainText('已在時刻表');
  await page.getByRole('link', { name: '時刻表' }).click();
  await expect(page.getByRole('main').getByRole('listitem').filter({ hasText: '魔BUY卡行動支付加碼' })).toHaveCount(1);
  await expect(page.getByRole('region', { name: '下一個開放' }).getByRole('timer')).toHaveAccessibleName(/還有 .*秒/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('moves one bank per notch and turns left when scrolling down', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Touch screens have no mouse wheel');
  await page.getByRole('link', { name: '銀行', exact: true }).click();
  const wheel = page.getByRole('radiogroup', { name: '選擇銀行' });
  const position = () => wheel.getByRole('radio').evaluateAll((items) => items.findIndex((item) => (item as HTMLInputElement).checked));
  const start = await position();
  await wheel.hover();
  for (let count = 0; count < 3; count += 1) await page.mouse.wheel(0, 120);
  await expect.poll(position).toBe(start - 3);
  await page.waitForTimeout(800);
  expect(await position()).toBe(start - 3);
  await page.mouse.wheel(0, -120);
  await expect.poll(position).toBe(start - 2);
});

test('asks for the code inside the bank page and lists its campaigns', async ({ page }) => {
  await page.getByRole('link', { name: '銀行', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await fillIdentity(page);
  await page.getByRole('button', { name: '儲存並繼續' }).click();
  await enterCode(page);
  await page.getByText('日本旅遊消費加碼 5%').click({ timeout: 20_000 });
  await page.getByRole('button', { name: '勾選的 1 個設為例行活動' }).click();
  await expect(page.getByLabel('活動名稱')).toHaveValue('日本旅遊消費加碼 5%');
  await page.getByRole('button', { name: '加入時刻表' }).click();
  await expect(page.getByRole('region', { name: '示範銀行的活動' })).toContainText('已在時刻表');
});

test('keeps, edits, and removes a monthly plan', async ({ page }) => {
  await page.getByRole('button', { name: '新增活動' }).click();
  await page.getByLabel('活動名稱').fill('每月活動');
  await page.getByRole('button', { name: '11 日', exact: true }).click();
  await choose(page, '時', '15 時');
  await page.getByRole('button', { name: '加入時刻表' }).click();
  await expect(page.getByRole('status')).toContainText('活動已加入時刻表');
  await page.reload();

  await page.getByRole('button', { name: '編輯每月活動' }).click();
  await expect(page.getByRole('button', { name: '11 日', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('combobox', { name: '時', exact: true })).toHaveText('15 時');
  await page.getByRole('button', { name: '刪除', exact: true }).click();
  await page.getByRole('button', { name: '刪除活動' }).click();
  await expect(page.getByRole('heading', { name: '還沒有要登錄的活動' })).toBeVisible();
});

test('rejects an invalid identity and keeps a valid one encrypted', async ({ page }) => {
  await page.getByRole('link', { name: '個人設定' }).click();
  await page.getByLabel('身分證字號').fill('A123456788');
  await page.getByRole('textbox', { name: '出生年月日' }).fill('19900731');
  await page.getByRole('button', { name: '儲存' }).click();
  await expect(page.getByRole('status')).toContainText('身分證字號不正確');

  await fillIdentity(page);
  await page.getByRole('button', { name: '儲存' }).click();
  await expect(page.getByRole('status')).toContainText('登錄資料已存在這台裝置');
  await page.reload();
  await expect(page.getByText('A12＊＊＊＊789')).toBeVisible();
  await page.getByRole('button', { name: '顯示登錄資料' }).click();
  await expect(page.getByText('A123456789')).toBeVisible();
  await expect(page.getByText('1990/07/31')).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('A123456789');
});

test('repeats every campaign that matches a pattern', async ({ page }) => {
  await page.getByRole('link', { name: '銀行', exact: true }).click();
  await fillIdentity(page);
  await page.getByRole('button', { name: '儲存並繼續' }).click();
  await enterCode(page);
  await expect(page.getByRole('button', { name: '現在登錄 4 個' })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole('button', { name: '全部設為例行活動' })).toBeVisible();
  await page.getByLabel('篩選名稱').fill('旅遊|超市.*3%');
  await expect(page.getByRole('button', { name: '現在登錄 2 個' })).toBeVisible();
  await expect(page.getByText('指定網購滿額贈')).toBeHidden();
  await page.getByRole('button', { name: '符合篩選的設為例行活動' }).click();
  await expect(page.getByLabel('名稱包含')).toHaveValue('旅遊|超市.*3%');
  await expect(page.getByRole('region', { name: '篩選結果' })).toContainText('會登錄 2 個');
});

test('registers the picked campaigns after returning to a listed bank', async ({ page }) => {
  await page.getByRole('link', { name: '銀行', exact: true }).click();
  await fillIdentity(page);
  await page.getByRole('button', { name: '儲存並繼續' }).click();
  await enterCode(page);
  await expect(page.getByRole('button', { name: '現在登錄 4 個' })).toBeVisible({ timeout: 20_000 });
  await page.getByRole('link', { name: '紀錄' }).click();
  await page.getByRole('link', { name: '銀行', exact: true }).click();
  await page.getByText('指定網購滿額贈').click();
  await page.getByRole('button', { name: '現在登錄 1 個' }).click();
  await expect(page.getByText('驗證碼填好會自動登錄 1 個活動')).toBeVisible({ timeout: 15_000 });
  await enterCode(page);
  await expect(page.getByRole('heading', { name: '登錄完成' })).toBeVisible({ timeout: 60_000 });
  await expect(page.getByRole('main').getByRole('listitem').filter({ hasText: '指定網購滿額贈' })).toBeVisible();
});

test('schedules an upcoming campaign at its own opening time', async ({ page }) => {
  await page.getByRole('link', { name: '銀行', exact: true }).click();
  await fillIdentity(page);
  await page.getByRole('button', { name: '儲存並繼續' }).click();
  await enterCode(page);
  await page.getByText('年節限量加碼').click({ timeout: 20_000 });
  await expect(page.getByRole('button', { name: '現在登錄 0 個' })).toBeDisabled();
  await page.getByText('日本旅遊消費加碼 5%').click();
  await expect(page.getByText('開放時間不同的活動要分開設定。')).toBeVisible();
  await page.getByText('日本旅遊消費加碼 5%').click();
  await page.getByRole('button', { name: '勾選的 1 個設為例行活動' }).click();
  await expect(page.getByRole('combobox', { name: '時', exact: true })).toHaveText('10 時');
  await page.getByRole('button', { name: '加入時刻表' }).click();
  await page.getByRole('link', { name: '時刻表' }).click();
  await expect(page.getByRole('region', { name: '等待開放' })).toContainText('年節限量加碼');
});

test('picks the birthday from the date wheels', async ({ page }) => {
  await page.getByRole('link', { name: '個人設定' }).click();
  await page.getByRole('button', { name: '選擇出生年月日' }).click();
  const picker = page.getByRole('dialog', { name: '出生年月日' });
  await picker.getByRole('option', { name: '1991 年' }).click();
  await picker.getByRole('option', { name: '2 月', exact: true }).click();
  await picker.getByRole('listbox', { name: '日' }).press('End');
  await expect(picker.getByRole('option', { name: '28 日' })).toHaveAttribute('aria-selected', 'true');
  await picker.getByRole('button', { name: '完成' }).click();
  await expect(picker).toBeHidden();
  await expect(page.getByRole('textbox', { name: '出生年月日' })).toHaveValue('1991/02/28');
});

test('selects an option with the keyboard', async ({ page }) => {
  await page.getByRole('button', { name: '新增活動' }).click();
  const bank = page.getByRole('combobox', { name: '銀行' });
  await bank.focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('listbox')).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(bank).toHaveText('國泰世華');
  await expect(page.getByRole('listbox')).toBeHidden();
});
