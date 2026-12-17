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
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);

    const section = page.locator('#how-i-build');
    await expect(section).toBeVisible();

    const isAfterAbout = await section.evaluate((el) => {
      let prev = el.previousElementSibling;
      while (prev && !prev.classList.contains('about-section') && prev.getAttribute('aria-hidden') === 'true') {
        prev = prev.previousElementSibling;
      }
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
    await expect(panel.locator('.deal-card.is-landed')).toHaveCount(6, { timeout: 5000 });

    const panelPos = await panel.evaluate((el) => window.getComputedStyle(el).position);
    expect(panelPos).toBe('sticky');
  });

  test('lands all cards immediately under prefers-reduced-motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);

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
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);

    const section = page.locator('#how-i-build');
    const panel = section.locator('.card-deal-panel');
    const baseWords = panel.locator('.hero-wrap:not(.hero-wrap--invert) .word');
    const invertWords = panel.locator('.hero-wrap--invert .word');

    await expect(baseWords).toHaveCount(15);
    await expect(invertWords).toHaveCount(15);

    // Verify DESIGN.md font family
    const fontFamily = await panel
      .locator('.hero-wrap:not(.hero-wrap--invert) .hero-title')
      .evaluate((el) => window.getComputedStyle(el).fontFamily);
    expect(fontFamily).toContain('Be Vietnam Pro');

    // Before entering section: words start at opacity 0 with no blur
    const box = await section.boundingBox();
    expect(box).not.toBeNull();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(200);
    const initialOpacity = await baseWords
      .first()
      .evaluate((el) => parseFloat(window.getComputedStyle(el).opacity));
    expect(initialOpacity).toBe(0);

    // Mid-reveal: scrub as section pins/centers (leading words > trailing words, no blur)
    await page.evaluate((y) => window.scrollTo(0, y), box!.y + 90);
    await page.waitForTimeout(700);
    const { firstMidOpacity, lastMidOpacity, firstInvertOpacity, wordFilter } = await page.evaluate(() => {
      const baseFirst = document.querySelector('#how-i-build .hero-wrap:not(.hero-wrap--invert) .word');
      const baseAll = document.querySelectorAll('#how-i-build .hero-wrap:not(.hero-wrap--invert) .word');
      const baseLast = baseAll[baseAll.length - 1];
      const invertFirst = document.querySelector('#how-i-build .hero-wrap--invert .word');
      return {
        firstMidOpacity: parseFloat(window.getComputedStyle(baseFirst!).opacity),
        lastMidOpacity: parseFloat(window.getComputedStyle(baseLast!).opacity),
        firstInvertOpacity: parseFloat(window.getComputedStyle(invertFirst!).opacity),
        wordFilter: window.getComputedStyle(baseFirst!).filter,
      };
    });
    expect(firstMidOpacity).toBeGreaterThan(lastMidOpacity);
    expect(firstInvertOpacity).toBeCloseTo(firstMidOpacity, 2);
    expect(wordFilter).toBe('none');

    // Full reveal: while sticky panel is centered in view
    await page.evaluate((y) => window.scrollTo(0, y), box!.y + 350);
    await page.waitForTimeout(500);
    const fullLastOpacity = await baseWords
      .last()
      .evaluate((el) => parseFloat(window.getComputedStyle(el).opacity));
    expect(fullLastOpacity).toBe(1);

    // Reverse scroll: scroll deep into cards, then back up to headline reveal
    await page.evaluate((y) => window.scrollTo(0, y), box!.y + box!.height * 0.72);
    await page.waitForTimeout(700);
    await page.evaluate((y) => window.scrollTo(0, y), box!.y + 350);
    await expect
      .poll(
        () =>
          panel
            .locator('.hero-wrap:not(.hero-wrap--invert) .hero-title')
            .evaluate((el) => parseFloat(window.getComputedStyle(el).opacity)),
        { timeout: 3000 },
      )
      .toBeGreaterThan(0.9);
    expect(errors).toEqual([]);
  });
});
