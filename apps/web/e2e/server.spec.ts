import { expect, test } from '@playwright/test';
import { SignJWT } from 'jose';
import { addPlan, enterCode, fillIdentity } from './actions';

const secret = new TextEncoder().encode('e2e-session-secret-that-is-only-used-in-tests');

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
  const token = await new SignJWT({ name: '測試者', email: 'tester@example.com', picture: '' })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(crypto.randomUUID())
    .setAudience('catcher-session')
    .setExpirationTime('10m')
    .sign(secret);
  await context.addCookies([
    { name: '__Host-session', value: token, domain: new URL(baseURL!).hostname, path: '/', secure: true, httpOnly: true, sameSite: 'Lax' },
  ]);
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
