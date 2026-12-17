import { test, expect } from '@playwright/test';

test.describe('PixelTransition bridge', () => {
  test('renders 300px canvas strip between About and HowIBuild and dissolves blocks on scroll', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);

    const stripInfo = await page.evaluate(() => {
      const about = document.querySelector('.about-section');
      const how = document.querySelector('#how-i-build');
      const strip = about?.nextElementSibling as HTMLElement | null;
      const canvas = strip?.querySelector('canvas') as HTMLCanvasElement | null;
      return {
        hasStrip: Boolean(strip && canvas),
        isBeforeHow: strip?.nextElementSibling === how,
        height: strip ? strip.getBoundingClientRect().height : 0,
        top: strip ? strip.getBoundingClientRect().top + window.scrollY : 0,
      };
    });

    expect(stripInfo.hasStrip).toBe(true);
    expect(stripInfo.isBeforeHow).toBe(true);
    expect(stripInfo.height).toBe(300);

    const sampleNonZeroAlpha = () =>
      page.evaluate(() => {
        const strip = document.querySelector('.about-section')?.nextElementSibling;
        const canvas = strip?.querySelector('canvas') as HTMLCanvasElement | null;
        if (!canvas) return -1;
        const ctx = canvas.getContext('2d');
        if (!ctx) return -1;
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let opaque = 0;
        for (let i = 3; i < data.length; i += 64) {
          if (data[i] > 0) opaque++;
        }
        return opaque;
      });

    // At top (before strip enters): fully covered
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(200);
    const startOpaque = await sampleNonZeroAlpha();
    expect(startOpaque).toBeGreaterThan(0);

    // Mid-scroll across strip: partially dissolved
    await page.evaluate((y) => window.scrollTo(0, y), stripInfo.top - 300);
    await page.waitForTimeout(250);
    const midOpaque = await sampleNonZeroAlpha();
    expect(midOpaque).toBeGreaterThan(0);
    expect(midOpaque).toBeLessThan(startOpaque);

    // Past strip bottom top: fully revealed
    await page.evaluate((y) => window.scrollTo(0, y), stripInfo.top + 350);
    await page.waitForTimeout(250);
    const endOpaque = await sampleNonZeroAlpha();
    expect(endOpaque).toBe(0);
  });

  test('respects prefers-reduced-motion by keeping canvas cleared', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);

    const opaque = await page.evaluate(() => {
      const strip = document.querySelector('.about-section')?.nextElementSibling;
      const canvas = strip?.querySelector('canvas') as HTMLCanvasElement | null;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx) return -1;
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let count = 0;
      for (let i = 3; i < data.length; i += 64) {
        if (data[i] > 0) count++;
      }
      return count;
    });

    expect(opaque).toBe(0);
  });
});
