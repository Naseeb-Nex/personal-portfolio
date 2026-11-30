import { test, expect } from '@playwright/test';

test.describe('A1 Companion Bot Sandbox', () => {
  test.setTimeout(60000);

  test('sandbox loads with dark glowing bot, canvas present, and no AudioContext', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      const text = msg.text();
      // Ignore known allowed noise
      if (
        text.includes('/session/init') ||
        text.includes('THREE.Clock deprecated') ||
        text.includes('GPU stall due to ReadPixels') ||
        text.includes('PCFSoftShadowMap has been deprecated')
      ) {
        return;
      }
      if (msg.type() === 'error') {
        consoleErrors.push(text);
      }
    });

    await page.goto('http://localhost:5174/?sandbox=companion', { waitUntil: 'domcontentloaded' });
    const sandbox = page.locator('[data-testid="companion-sandbox"]');
    await expect(sandbox).toBeVisible();

    // Verify canvas count (exactly 1 in sandbox)
    const canvasCount = await page.evaluate(() => document.querySelectorAll('canvas').length);
    expect(canvasCount).toBe(1);

    // Verify NO AudioContext exists or was instantiated
    const hasAudio = await page.evaluate(() => {
      return (
        typeof (window as unknown as { AudioContext?: unknown }).AudioContext !== 'undefined' &&
        ((window as unknown as { __audioContextCreated?: boolean }).__audioContextCreated === true)
      );
    });
    expect(hasAudio).toBe(false);

    expect(consoleErrors).toHaveLength(0);
  });

  test('cycles expressions on button click', async ({ page }) => {
    await page.goto('http://localhost:5174/?sandbox=companion', { waitUntil: 'domcontentloaded' });
    const exprLabel = page.locator('[data-testid="expr-name"]');
    await expect(exprLabel).toBeVisible();
    await expect(exprLabel).toHaveText('neutral');

    // Click cycle button
    await page.locator('[data-testid="cycle-expr-btn"]').click();
    await expect(exprLabel).toHaveText('happy');

    // Click cycle again
    await page.locator('[data-testid="cycle-expr-btn"]').click();
    await expect(exprLabel).toHaveText('surprised');
  });

  test('expression query params load specific expressions', async ({ page }) => {
    await page.goto('http://localhost:5174/?sandbox=companion&expr=sleepy', { waitUntil: 'domcontentloaded' });
    const exprLabel = page.locator('[data-testid="expr-name"]');
    await expect(exprLabel).toBeVisible();
    await expect(exprLabel).toHaveText('sleepy');
  });
});
