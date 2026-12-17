import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || 'admin';
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || 'admin';

test.describe('MÉLORA Beauty Classroom Walkthrough & Accessibility', () => {
  test('full guest ordering, admin confirmation, guest tracking, mobile overflow & axe check', async ({
    page,
    browser,
  }) => {
    // 1. Home page on desktop + footer credit + no announcement banner + dark/light mode + axe check
    await page.goto('/');
    await expect(
      page.getByText('School demo • Use sample details only. No real purchases or deliveries.'),
    ).toHaveCount(0);
    await expect(page.getByText('© 2026 MÉLORA Beauty. All rights reserved.')).toBeVisible();
    await expect(page.getByText(/Jen B\. Opeso and Groupmates/)).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Your Beauty');

    // Wait for initial entrance animations to settle, then check axe in Light mode
    await page.waitForTimeout(750);
    const homeAxe = await new AxeBuilder({ page }).analyze();
    const seriousHome = homeAxe.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious',
    );
    expect(seriousHome, JSON.stringify(seriousHome, null, 2)).toEqual([]);

    // Toggle Dark Mode -> wait for 220ms color transition -> verify theme attribute + axe in Dark mode -> toggle back to Light
    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.waitForTimeout(350);
    const darkAxe = await new AxeBuilder({ page }).analyze();
    const seriousDark = darkAxe.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious',
    );
    expect(seriousDark, JSON.stringify(seriousDark, null, 2)).toEqual([]);
    await page.getByRole('button', { name: 'Switch to light mode' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    // Test inner carousel button on a featured product card
    await page.getByRole('button', { name: 'Next photo of Rose Letter Lipstick' }).first().click();

    // Verify redesigned How-to-Order page loads cleanly and passes axe
    await page.goto('/how-to-order');
    await expect(page.getByRole('heading', { name: 'How to order' })).toBeVisible();
    await page.waitForTimeout(600);
    const howToAxe = await new AxeBuilder({ page }).analyze();
    expect(
      howToAxe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious'),
    ).toEqual([]);

    // Open Shop mega menu (pure solid surface) -> click Lips
    await page.getByRole('button', { name: 'Shop', exact: true }).click();
    await page.getByRole('link', { name: /Lips/i }).first().click();
    await expect(page).toHaveURL(/\/shop\?category=lips/);

    // Expect 6 Lips products
    await expect(page.getByText('Showing 6 of 6 products')).toBeVisible();

    // Open Rose Letter Lipstick -> select Tea Rose -> add qty 2
    await page.getByRole('link', { name: 'Rose Letter Lipstick' }).first().click();
    await expect(page).toHaveURL(/\/product\/rose-letter-lipstick/);

    await page.getByRole('radio', { name: /Tea Rose/i }).click();
    await page.getByRole('button', { name: /Increase quantity/i }).click();
    await page.getByRole('button', { name: 'Add to bag' }).click();

    // Bag drawer opens -> proceed to checkout
    await expect(page.getByRole('dialog', { name: 'Your bag' })).toBeVisible();
    await page.getByRole('link', { name: 'Proceed to checkout' }).click();
    await expect(page).toHaveURL(/\/checkout/);

    // Apply PETAL50 -> expect ₱825 delivery total
    await page.getByLabel(/Voucher code/i).fill('PETAL50');
    await page.getByRole('button', { name: 'Apply' }).click();
    await expect(page.getByText('PETAL50 applied')).toBeVisible();
    await expect(page.getByText('₱825')).toBeVisible();

    // Step 2: Guest details + Region X -> Misamis Oriental -> Manticao -> Poblacion
    await page.getByRole('button', { name: /Continue to contact details/i }).click();
    await page.getByLabel(/Full name/i).fill('Demo Student');
    await page.getByLabel(/Email address/i).fill('guest@example.com');
    await page.getByLabel(/Philippine mobile/i).fill('09000000000');

    await page.getByRole('combobox', { name: /Region/i }).click();
    await page.getByRole('option', { name: 'Region X' }).click();
    await page.getByRole('combobox', { name: /Province/i }).click();
    await page.getByRole('option', { name: 'Misamis Oriental' }).click();
    await page.getByRole('combobox', { name: /City/i }).click();
    await page.getByRole('option', { name: 'Manticao' }).click();
    await page.getByRole('combobox', { name: /Barangay/i }).click();
    await page.getByRole('option', { name: 'Poblacion' }).click();
    await page.getByLabel(/Street/i).fill('Demo Street 1');
    await page.getByLabel(/4-digit postal code/i).fill('0000');

    // Step 3: GCash + order confirmation dialog
    await page.getByRole('button', { name: /Continue to payment/i }).click();
    await page.getByRole('radio', { name: /GCash/i }).click();
    await page.getByRole('button', { name: /Review & place order/i }).click();

    const placeBtn = page.getByRole('button', { name: 'Place order' });
    await expect(placeBtn).toBeDisabled();
    await page.getByLabel('I confirm my order details are correct.').click();
    await expect(placeBtn).toBeEnabled();
    await placeBtn.click();

    // Confirmation screen with reference
    await expect(page).toHaveURL(/\/confirmation/);
    await expect(page.getByRole('heading', { name: 'Thank you for your order' })).toBeVisible();

    const refEl = page.locator('p.font-mono').first();
    const orderRef = (await refEl.textContent())?.trim() ?? '';
    expect(orderRef).toMatch(/^MLR-[A-F0-9]{32}$/);

    // 4. Separate incognito context: Admin clicks Sign in in header -> Auth side drawer opens -> signs in as admin/admin
    const adminContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const adminPage = await adminContext.newPage();
    await adminPage.goto('/');
    await adminPage.getByRole('button', { name: 'Sign in' }).click();
    const authDialog = adminPage.getByRole('dialog');
    await expect(authDialog).toBeVisible();
    // Switch to Create account tab inside drawer, then back to Sign in
    await authDialog.getByRole('tab', { name: 'Create account' }).click();
    await expect(authDialog.getByLabel('Full name')).toBeVisible();
    await authDialog.getByRole('tab', { name: 'Sign in' }).click();
    await authDialog.getByLabel('Email or username').fill(ADMIN_EMAIL);
    await authDialog.locator('input[type="password"]').fill(ADMIN_PASSWORD);
    await authDialog.getByRole('button', { name: 'Sign in', exact: true }).click();

    await expect(adminPage).toHaveURL(/\/admin/);
    await expect(adminPage.getByText(/Jen B\. Opeso and Groupmates/)).toBeVisible();

    await adminPage.getByRole('link', { name: 'Orders', exact: true }).click();
    await expect(adminPage.getByText(orderRef)).toBeVisible();
    await adminPage.getByRole('button', { name: 'Open details' }).first().click();
    await adminPage.getByRole('button', { name: 'Mark as confirmed' }).click();
    await expect(adminPage.getByText(/moved to confirmed/i)).toBeVisible();
    await adminContext.close();

    // 5. Return to guest window: Track order and confirm status is "confirmed"
    await page.goto('/track');
    await page.getByLabel('Order reference').fill(orderRef);
    await page.getByLabel(/Email used at checkout/i).fill('guest@example.com');
    await page.getByRole('button', { name: 'Look up status' }).click();
    await expect(page.getByText('confirmed').first()).toBeVisible();
    await expect(page.getByText('₱825')).toBeVisible();

    // 6. Verify mobile viewport (375px) has zero horizontal page overflow
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);

    // 7. Verify deep-link reload & 404 page still render footer credit
    await page.goto('/product/after-hours-lipstick');
    await page.reload();
    await expect(page.getByRole('heading', { name: 'After Hours Lipstick' })).toBeVisible();
    await expect(page.getByText(/Jen B\. Opeso and Groupmates/)).toBeVisible();

    await page.goto('/policies/unknown-slug');
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    await expect(page.getByText(/Jen B\. Opeso and Groupmates/)).toBeVisible();
  });
});
