import { expect, type Page } from '@playwright/test';

export const choose = async (page: Page, label: string, option: string) => {
  await page.getByRole('combobox', { name: label, exact: true }).click();
  await page.getByRole('option', { name: option }).click();
};

export async function addPlan(page: Page, name: string, fill?: () => Promise<void>) {
  await page.getByRole('button', { name: '新增活動' }).click();
  await page.getByLabel('活動名稱').fill(name);
  await page.getByText('隨時可登錄').click();
  await fill?.();
  await page.getByRole('button', { name: '加入時刻表' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: name })).toBeVisible();
}

export async function fillIdentity(page: Page) {
  await page.getByLabel('身分證字號').fill('a123456789');
  await page.getByRole('textbox', { name: '出生年月日' }).fill('19900731');
}

export async function readCode(page: Page) {
  const image = (await page.getByAltText('銀行驗證碼').getAttribute('src')) ?? '';
  return [...decodeURIComponent(image).matchAll(/>(\d)<\/text>/g)].map(([, digit]) => digit).join('');
}

export async function enterCode(page: Page) {
  await expect(page.getByAltText('銀行驗證碼')).toBeVisible({ timeout: 15_000 });
  await page.getByLabel('輸入圖中的 4 碼').fill(await readCode(page));
}
