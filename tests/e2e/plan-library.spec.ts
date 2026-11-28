import { test, expect } from '@playwright/test';


test('creates independent plans and keeps real activity progress after reload', async ({
  page,
}, testInfo) => {
  const phone = testInfo.project.name === 'phone';
  await page.goto('/');
  if (phone) await page.getByRole('button', { name: /عرض الأقسام/ }).click();
  await page.getByRole('navigation', { name: phone ? 'أقسام الهاتف' : 'الأقسام الرئيسية' }).getByRole('button', { name: 'الخطط والمهام', exact: true }).click();
  await page.getByRole('button', { name: 'مكتبة الخطط', exact: true }).click();
  await page.getByRole('button', { name: 'إضافة خطة', exact: true }).click();
  await page.getByRole('textbox', { name: 'اسم الخطة *' }).fill('خطة المادة 2026');
  await page.getByRole('button', { name: 'حفظ الخطة' }).click();
  await expect(page.getByRole('heading', { name: 'مكتبة الخطط', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'إضافة نشاط يدوي' }).click();
  await page.getByRole('textbox', { name: 'اسم النشاط *' }).fill('تنفيذ درس تطبيقي');
  await page.getByRole('button', { name: 'حفظ النشاط' }).click();
  await page.getByRole('combobox', { name: 'حالة النشاط: تنفيذ درس تطبيقي' }).selectOption('completed');
  await expect(page.getByText('100%').first()).toBeVisible();
  await page.screenshot({path:'test-results/plan-library-detail-'+testInfo.project.name+'.png',fullPage:true,animations:'disabled'});
  await page.reload();
  if (phone) await page.getByRole('button', { name: /عرض الأقسام/ }).click();
  await page.getByRole('navigation', { name: phone ? 'أقسام الهاتف' : 'الأقسام الرئيسية' }).getByRole('button', { name: 'الخطط والمهام', exact: true }).click();
  await page.getByRole('button', { name: 'مكتبة الخطط', exact: true }).click();
  await expect(page.getByText('خطة المادة 2026').first()).toBeVisible();
  await expect(page.getByText('100%').first()).toBeVisible();
  const sizes = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(sizes.scroll).toBeLessThanOrEqual(sizes.client + 1);
});

test('الخطط والمهام قسم واحد يتنقل بين المهام ومكتبة الخطط', async ({ page }, testInfo) => {
  const phone = testInfo.project.name === 'phone';
  await page.goto('/');
  if (phone) await page.getByRole('button', { name: /عرض الأقسام/ }).click();
  const nav = page.getByRole('navigation', { name: phone ? 'أقسام الهاتف' : 'الأقسام الرئيسية' });
  await expect(nav.getByRole('button', { name: 'مكتبة الخطط', exact: true })).toHaveCount(0);
  await nav.getByRole('button', { name: 'الخطط والمهام', exact: true }).click();
  const tabs = page.getByRole('group', { name: 'عرض الخطط والمهام' });
  await expect(tabs.getByRole('button', { name: 'المهام' })).toHaveAttribute('aria-pressed', 'true');
  await tabs.getByRole('button', { name: 'مكتبة الخطط' }).click();
  await expect(page.getByRole('heading', { name: 'مكتبة الخطط', level: 1 })).toBeVisible();
  await expect(tabs.getByRole('button', { name: 'مكتبة الخطط' })).toHaveAttribute('aria-pressed', 'true');
  if (phone) await expect(page.locator('.mobile-current-section')).toHaveText('الخطط والمهام');
  else await expect(nav.getByRole('button', { name: 'الخطط والمهام', exact: true })).toHaveAttribute('aria-current', 'page');
});
