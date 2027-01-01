import { expect, test, type BrowserContext } from '@playwright/test';
import { SignJWT } from 'jose';
import { addPlan, enterCode, fillIdentity, readCode } from './actions';

const secret = new TextEncoder().encode('e2e-session-secret-that-is-only-used-in-tests');

async function signIn(context: BrowserContext, baseURL: string) {
  const token = await new SignJWT({ name: '測試者', email: 'tester@example.com', picture: '' })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(crypto.randomUUID())
    .setAudience('catcher-session')
    .setExpirationTime('10m')
    .sign(secret);
  await context.addCookies([
    { name: '__Host-session', value: token, domain: new URL(baseURL).hostname, path: '/', secure: true, httpOnly: true, sameSite: 'Lax' },
  ]);
}

test('shows the Google sign-in when signed out', async ({ page }) => {
  await page.route('https://accounts.google.com/**', (route) => route.abort());
  await page.goto('/');
  await expect(page.getByRole('radio', { name: '從這台裝置直接連線' })).toBeDisabled();
  await page.getByRole('button', { name: '繼續' }).click();
  await expect(page.getByRole('heading', { name: /活動幾點開放登錄/ })).toBeVisible();
  await expect(page.getByText('無法載入 Google 登入。')).toBeVisible();
});

test('registers through the worker and keeps the record in D1', async ({ page, context, baseURL }) => {
  test.setTimeout(90_000);
  await signIn(context, baseURL!);
  await page.goto('/');
  await expect(page.getByRole('radio', { name: '從這台裝置直接連線' })).toBeDisabled();
  await page.getByRole('button', { name: '繼續' }).click();
  await expect(page.getByText(/台北時間 \d\d:\d\d:\d\d GMT\+8/)).toBeVisible();
  await expect(page.getByRole('button', { name: /已對時/ })).toBeVisible();
  await addPlan(page, '全部活動');
  await page.getByRole('button', { name: '開始登錄' }).click();
  await fillIdentity(page);
  await page.getByRole('button', { name: '儲存並繼續' }).click();
  await enterCode(page);
  await expect(page.getByRole('heading', { name: '登錄完成' })).toBeVisible({ timeout: 60_000 });
  await page.getByRole('dialog').getByRole('button', { name: '完成' }).click();

  await page.goto('/records');
  await expect(page.getByText('保費 12 期零利率')).toBeVisible();
});

test('submits a recognized code by itself until the bank rejects three', async ({ page, context, baseURL }) => {
  test.setTimeout(90_000);
  const answers = ['x', 'x', 'x'];
  let attempts = 0;
  page.on('request', (request) => {
    if (request.url().endsWith('/registration/verify')) attempts += 1;
  });
  await page.route('**/api/config', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, json: { ...(await response.json()), codeReader: 'workers-ai' } });
  });
  await page.route('**/api/code', async (route) => {
    const { image } = route.request().postDataJSON();
    const code = [...decodeURIComponent(image).matchAll(/>(\d)<\/text>/g)].map(([, digit]) => digit).join('');
    const isWrong = answers.shift() === 'x';
    await route.fulfill({ json: { code: isWrong ? code.replace(/\d$/, (digit) => String((Number(digit) + 1) % 10)) : code } });
  });
  await signIn(context, baseURL!);
  await page.goto('/');
  await page.getByRole('button', { name: '繼續' }).click();
  await addPlan(page, '全部活動');
  await page.getByRole('button', { name: '開始登錄' }).click();
  await fillIdentity(page);
  await page.getByRole('button', { name: '儲存並繼續' }).click();

  await expect.poll(() => attempts, { timeout: 30_000 }).toBe(3);
  await expect(page.getByText('請重新輸入驗證碼')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByLabel('輸入圖中的 4 碼')).toHaveValue(await readCode(page));
  expect(attempts).toBe(3);
  await page.getByRole('button', { name: '送出' }).click();
  await expect(page.getByRole('heading', { name: '登錄完成' })).toBeVisible({ timeout: 60_000 });
  expect(attempts).toBe(4);
});
