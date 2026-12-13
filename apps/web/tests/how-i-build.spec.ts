import { test, expect } from '@playwright/test';

const REQUIRED_ITEMS = [
  'Agent harness',
  'Guardrails & safety',
  'RAG & knowledge',
  'Memory & context',
  'LLMs & prompting',
  'Evals & reliability',
];

test.describe('How I build Section', () => {
  test('renders right after About with sticky panel, WebGL canvas, hero lines, and 6 liquid-glass cards', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    const section = page.locator('#how-i-build');
    await expect(section).toBeVisible();

    const isAfterAbout = await section.evaluate((el) => {
      const prev = el.previousElementSibling;
      return Boolean(prev && prev.classList.contains('about-section'));
    });
    expect(isAfterAbout).toBe(true);

    const panel = section.locator('.card-deal-panel');
    await expect(panel).toBeVisible();
    await expect(panel.locator('.fluid-bg-canvas')).toBeVisible();

    await expect(panel.locator('.hero-wrap:not(.hero-wrap--invert) .hero-line').first()).toHaveText(
      'Reliable agents come from architecture, not prompt luck.',
    );
    await expect(panel.locator('.hero-wrap:not(.hero-wrap--invert) .hero-line--muted')).toHaveText(
      'Every step is bounded, grounded, and evaluated.',
    );

    const cards = panel.locator('.deal-card');
    await expect(cards).toHaveCount(6);

    const srText = await panel.locator('.sr-only').innerText();
    for (const title of REQUIRED_ITEMS) {
      expect(srText).toContain(title);
    }

    // Scroll deep into section so all 6 cards land and flatten
    const box = await section.boundingBox();
    expect(box).not.toBeNull();
    await page.evaluate((y) => window.scrollTo(0, y), box!.y + box!.height * 0.72);
    await page.waitForTimeout(700);

    const landedCount = await panel.locator('.deal-card.is-landed').count();
    expect(landedCount).toBe(6);

    const panelPos = await panel.evaluate((el) => window.getComputedStyle(el).position);
    expect(panelPos).toBe('sticky');
  });

  test('lands all cards immediately under prefers-reduced-motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    const section = page.locator('#how-i-build');
    await section.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);

    await expect(section.locator('.deal-card.is-landed')).toHaveCount(6);
  });

  test('stacks single-column cards on 390px mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    const section = page.locator('#how-i-build');
    const box = await section.boundingBox();
    expect(box).not.toBeNull();
    await page.evaluate((y) => window.scrollTo(0, y), box!.y + box!.height * 0.72);
    await page.waitForTimeout(700);

    const cardWidth = await section
      .locator('.deal-card')
      .first()
      .evaluate((el) => parseFloat(window.getComputedStyle(el).width));
    expect(cardWidth).toBeLessThanOrEqual(390 - 32);
    expect(cardWidth).toBeGreaterThan(280);
  });

  test('scrubs hero text reveal with scroll using DESIGN.md font and keeps invert layer synced', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    const section = page.locator('#how-i-build');
    const panel = section.locator('.card-deal-panel');
    const primaryLine = panel.locator('.hero-wrap:not(.hero-wrap--invert) .hero-line').first();
    const invertLine = panel.locator('.hero-wrap--invert .hero-line').first();

    // Verify DESIGN.md font family
    const fontFamily = await panel
      .locator('.hero-wrap:not(.hero-wrap--invert) .hero-title')
      .evaluate((el) => window.getComputedStyle(el).fontFamily);
    expect(fontFamily).toContain('Be Vietnam Pro');

    // Before entering section: hidden
    const box = await section.boundingBox();
    expect(box).not.toBeNull();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(200);
    const initialOpacity = await primaryLine.evaluate((el) =>
      parseFloat(window.getComputedStyle(el).opacity),
    );
    expect(initialOpacity).toBe(0);

    // Mid-reveal: scrub as section enters viewport
    await page.evaluate((y) => window.scrollTo(0, y), box!.y - 450);
    await page.waitForTimeout(250);
    const midOpacity = await primaryLine.evaluate((el) =>
      parseFloat(window.getComputedStyle(el).opacity),
    );
    const midInvertOpacity = await invertLine.evaluate((el) =>
      parseFloat(window.getComputedStyle(el).opacity),
    );
    expect(midOpacity).toBeGreaterThan(0.1);
    expect(midOpacity).toBeLessThan(1);
    expect(midInvertOpacity).toBeCloseTo(midOpacity, 2);

    // Full reveal: right as section pins
    await page.evaluate((y) => window.scrollTo(0, y), box!.y);
    await page.waitForTimeout(250);
    const fullOpacity = await primaryLine.evaluate((el) =>
      parseFloat(window.getComputedStyle(el).opacity),
    );
    expect(fullOpacity).toBe(1);
    expect(errors).toEqual([]);
  });
});
