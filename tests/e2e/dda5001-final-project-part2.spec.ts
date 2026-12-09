import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const route = '/writing/dda5001-final-project-part2/';

test('part 2 note renders figures, math, and resolves every quick-reference link', async ({
  page,
}) => {
  const response = await page.goto(route);
  expect(response?.ok()).toBeTruthy();

  const a11y = await new AxeBuilder({ page }).analyze();
  expect(a11y.violations).toEqual([]);

  const missingIds = await page
    .locator('.prose a[href^="#"]:not(.heading-anchor)')
    .evaluateAll((links) =>
      links
        .map((link) => decodeURIComponent((link.getAttribute('href') ?? '').slice(1)))
        .filter((id) => id && !document.getElementById(id)),
    );
  expect(missingIds).toEqual([]);

  const unrenderedMath = await page.locator('.prose p, .prose li, .prose td').evaluateAll(
    (nodes) =>
      nodes.filter((node) => {
        const clone = node.cloneNode(true) as HTMLElement;
        clone.querySelectorAll('.katex').forEach((katex) => katex.remove());
        return clone.textContent?.includes('$');
      }).length,
  );
  expect(unrenderedMath).toBe(0);
  await expect(page.locator('.prose .katex-error')).toHaveCount(0);

  const plots = page.locator('.prose figure img');
  await expect(plots).toHaveCount(2);
  for (const plot of await plots.all()) {
    await plot.scrollIntoViewIfNeeded();
    await expect
      .poll(() => plot.evaluate((image) => (image as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
  }

  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(1);
});

test('readers can explore KL direction tradeoffs and OPD LoRA backward steps', async ({
  page,
}) => {
  await page.goto(route);

  const klLab = page.getByRole('group', {
    name: '交互实验：Forward KL vs. Reverse KL 与脉冲交叉熵',
  });
  const klStatus = klLab.getByRole('status');
  await klLab.getByRole('button', { name: '完美拟合 p = q' }).click();
  await expect(klStatus).toContainText('Forward KL = 0.0000');

  await klLab.getByRole('button', { name: '漏掉次优分支 (Mode-Seeking)' }).click();
  await expect(klStatus).toContainText('One-hot SFT Loss = 0.04');
  await klLab.getByRole('button', { name: '出错前缀后（自我纠偏）' }).click();
  await expect(klLab.locator('[data-prefix]')).toContainText('remainder 0');

  const opdLab = page.getByRole('group', { name: '单步 OPD 流水线与 LoRA 反向传播' });
  const opdStatus = opdLab.getByRole('status');
  await expect(opdStatus).toContainText('B 拿到非零梯度破冰，A 梯度暂为 0');

  const step2Btn = opdLab.getByRole('button', { name: 'Step 2+（B ≠ 0）' });
  await step2Btn.focus();
  await page.keyboard.press('Enter');
  await expect(opdStatus).toContainText('A 与 B 同时获得非零梯度');

  await opdLab.getByRole('button', { name: '1. Student Rollout' }).click();
  await expect(opdStatus).toContainText('Teacher 不吐字');
});

test('interactive examples remain readable without JavaScript', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  try {
    await page.goto(route);
    await expect(
      page
        .getByRole('group', { name: '交互实验：Forward KL vs. Reverse KL 与脉冲交叉熵' })
        .getByRole('status'),
    ).toContainText('Forward KL =');
    await expect(
      page
        .getByRole('group', { name: '单步 OPD 流水线与 LoRA 反向传播' })
        .getByRole('status'),
    ).toContainText('B 拿到非零梯度破冰');
  } finally {
    await page.close();
  }
});
