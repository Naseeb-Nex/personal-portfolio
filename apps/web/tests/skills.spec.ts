import { expect, test } from '@playwright/test';

test.describe('Skills section', () => {
  test('renders header, 42 globe tiles with loaded icons, and hover/focus liquid-glass pill', async ({
    page,
  }) => {
    const failedIcons: string[] = [];
    page.on('response', (res) => {
      if (res.url().includes('/icons/skills/') && res.status() >= 400) {
        failedIcons.push(`${res.status()} ${res.url()}`);
      }
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });

    const section = page.locator('#skills');
    await section.scrollIntoViewIfNeeded();
    await expect(section).toBeVisible();
    await page.waitForTimeout(1000);

    await expect(section.locator('#skills-title')).toContainText('Where models meet engineering.');
    await expect(section.locator('.skills-subtitle')).toContainText(
      'The tools behind systems that hold up.',
    );

    const tiles = section.locator('.tile');
    await expect(tiles).toHaveCount(42);

    const icons = section.locator('.orbit-icon');
    await expect(icons).toHaveCount(42);

    const allLoaded = await icons.evaluateAll((imgs) =>
      imgs.every((img) => {
        const el = img as HTMLImageElement;
        return el.complete && el.naturalWidth > 0;
      }),
    );
    expect(allLoaded).toBe(true);
    expect(failedIcons).toEqual([]);

    const stage = section.locator('#orbit-stage');
    await expect(stage).toBeVisible();
    const stageBox = await stage.boundingBox();
    expect(stageBox?.width ?? 0).toBeGreaterThan(300);
    expect(stageBox?.height ?? 0).toBeGreaterThan(300);

    // Focus the brightest front-facing tile to trigger the liquid-glass pill
    const frontIndex = await tiles.evaluateAll((els) => {
      let bestIdx = 0;
      let bestOp = -1;
      els.forEach((el, i) => {
        const op = parseFloat(window.getComputedStyle(el).opacity || '0');
        if (op > bestOp) {
          bestOp = op;
          bestIdx = i;
        }
      });
      return bestIdx;
    });

    const frontTile = tiles.nth(frontIndex);
    await frontTile.focus();
    const pill = section.locator('#skill-pill');
    await expect(pill).toHaveClass(/is-open/);
    await expect(pill).not.toBeEmpty();
  });

  test('renders cleanly on mobile viewport without horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'networkidle' });

    const section = page.locator('#skills');
    await section.scrollIntoViewIfNeeded();
    await expect(section).toBeVisible();

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasOverflow).toBe(false);
  });
});
