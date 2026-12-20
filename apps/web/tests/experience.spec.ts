import { expect, test } from '@playwright/test';

test.describe('Experience section', () => {
  test('reveals cards only when scroll reaches each node and never overlaps on desktop', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        if (!text.includes('/session/init') && !text.includes('status of 404')) {
          errors.push(text);
        }
      }
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });

    const section = page.locator('#experience');
    await expect(section).toBeVisible();
    await expect(section.locator('#experience-heading')).toContainText('The road so far.');

    // Before scrolling into the SVG timeline, cards must be hidden
    await section.locator('.exp-header').scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    const card1Before = await section.locator('.exp-card--1').evaluate((el) => {
      const cs = window.getComputedStyle(el);
      return { visibility: cs.visibility, opacity: parseFloat(cs.opacity) };
    });
    expect(card1Before.opacity).toBeLessThan(0.1);

    // Scroll to the end of the Experience stage so all 3 nodes are reached
    await section.locator('.exp-card--3').scrollIntoViewIfNeeded();
    await page.evaluate(() => {
      const stage = document.querySelector('#exp-svg-stage');
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      window.scrollBy(0, rect.top + rect.height * 0.72 - window.innerHeight / 2);
    });
    await page.waitForTimeout(300);

    const cardRects = await section.locator('.exp-card').evaluateAll((cards) =>
      cards.map((card) => {
        const cs = window.getComputedStyle(card);
        const r = card.getBoundingClientRect();
        return {
          visibility: cs.visibility,
          opacity: parseFloat(cs.opacity),
          top: r.top,
          bottom: r.bottom,
          left: r.left,
        };
      }),
    );

    const svgRight = await section
      .locator('.exp-svg-column')
      .evaluate((el) => el.getBoundingClientRect().right);

    for (const card of cardRects) {
      expect(card.visibility).toBe('visible');
      expect(card.opacity).toBeGreaterThan(0.9);
      expect(card.left).toBeGreaterThanOrEqual(svgRight - 1);
    }

    expect(cardRects[0].bottom).toBeLessThanOrEqual(cardRects[1].top);
    expect(cardRects[1].bottom).toBeLessThanOrEqual(cardRects[2].top);

    await expect(section.locator('.exp-card--1')).toContainText('FIA Global Technology');
    await expect(section.locator('.exp-card--2')).toContainText('Smart Analytica');
    await expect(section.locator('.exp-card--3')).toContainText('AI Engineer II');
    await expect(section.locator('.exp-card--3')).toContainText('Present');

    expect(errors).toEqual([]);
  });

  test('renders cleanly on mobile 390px without horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'networkidle' });

    const section = page.locator('#experience');
    await section.scrollIntoViewIfNeeded();
    await expect(section).toBeVisible();

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasOverflow).toBe(false);
  });

  test('shows all cards statically under prefers-reduced-motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });

    const section = page.locator('#experience');
    await section.scrollIntoViewIfNeeded();

    const opacities = await section
      .locator('.exp-card')
      .evaluateAll((cards) => cards.map((c) => parseFloat(window.getComputedStyle(c).opacity)));

    for (const op of opacities) {
      expect(op).toBeGreaterThan(0.95);
    }
  });
});
