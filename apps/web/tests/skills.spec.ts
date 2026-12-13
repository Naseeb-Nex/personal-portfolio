import { expect, test } from '@playwright/test';

test.describe('Skills section', () => {
  test('renders header, 3 orbit rings, 42 loaded icons, particle sphere, and hover tooltip', async ({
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

    await expect(section.locator('#skills-title')).toContainText('Every layer from code to cognition.');
    await expect(section.locator('.skills-subtitle')).toContainText(
      'Built, orchestrated, and shipped for enterprise scale.',
    );

    const rings = section.locator('.orbit-ring');
    await expect(rings).toHaveCount(3);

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

    const canvas = section.locator('#particle-sphere');
    await expect(canvas).toBeVisible();
    const canvasBox = await canvas.boundingBox();
    expect(canvasBox?.width ?? 0).toBeGreaterThan(100);
    expect(canvasBox?.height ?? 0).toBeGreaterThan(100);

    const firstBadge = section.locator('.orbit-badge').first();
    const firstTooltip = section.locator('.orbit-tooltip').first();
    await firstBadge.hover({ force: true });
    await expect(firstTooltip).toHaveCSS('opacity', '1');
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
