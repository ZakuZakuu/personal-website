import { expect, test } from '@playwright/test';

const route = '/writing/csc5041-database-review/';

test('the note renders at the project viewport and its quick links resolve', async ({ page }) => {
  const response = await page.goto(route);
  expect(response?.ok()).toBeTruthy();
  await expect(page.getByRole('img', { name: /根节点的分隔键/ })).toBeVisible();
  const missingIds = await page.locator('main a[href^="#"]').evaluateAll((links) =>
    links
      .map((link) => decodeURIComponent(link.getAttribute('href')!.slice(1)))
      .filter((id) => id && !document.getElementById(id)),
  );
  expect(missingIds).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
});

test('a reader can expose the counterexample and change the lookup by keyboard', async ({ page }) => {
  await page.goto(route);
  const lab = page.getByRole('group', { name: '稀疏索引定位实验' });
  const status = lab.getByRole('status');
  await expect(status).toContainText('读取第 8 页，找到 113');
  const layout = lab.getByLabel('数据布局');
  await expect(layout).toBeVisible();
  await layout.focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(status).toContainText('读取第 8 页，没找到，但记录在第 7 页');
  await lab.getByLabel('查找学号').selectOption('104');
  await expect(status).toContainText('读取第 7 页，找到 104');
  await lab.getByLabel('查找学号').selectOption('99');
  await expect(status).toContainText('无需读取数据页');
});

test('the worked example remains visible without JavaScript', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  try {
    await page.goto(route);
    await expect(page.getByRole('group', { name: '稀疏索引定位实验' }).getByRole('status')).toContainText('读取第 8 页，找到 113');
    await expect(page.getByLabel('数据布局')).toBeHidden();
  } finally {
    await page.close();
  }
});
