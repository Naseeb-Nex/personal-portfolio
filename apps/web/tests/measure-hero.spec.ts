import { test } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

test('measure hero robot vs headline offsets and take screenshots at 375, 768, 1024, 1440', async ({ page }) => {
  const widths = [375, 768, 1024, 1440];
  const results: any = {};

  for (const w of widths) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto('http://localhost:5180');
    await page.waitForTimeout(800);

    const measurements = await page.evaluate(() => {
      const heading = document.querySelector('h1.hero-heading');
      const robot = document.querySelector('.hero-robot-wrapper');
      const contentWrap = document.querySelector('.hero-content-wrap');

      const headingRect = heading ? heading.getBoundingClientRect() : null;
      const robotRect = robot ? robot.getBoundingClientRect() : null;
      const wrapRect = contentWrap ? contentWrap.getBoundingClientRect() : null;

      return {
        wrapLeft: wrapRect ? wrapRect.left : 0,
        wrapRight: wrapRect ? wrapRect.right : 0,
        headingLeft: headingRect ? headingRect.left : 0,
        headingRight: headingRect ? headingRect.right : 0,
        robotLeft: robotRect ? robotRect.left : 0,
        robotRight: robotRect ? robotRect.right : 0,
      };
    });

    results[w] = measurements;

    // Take screenshot
    const dir = path.resolve('docs/evidence');
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    await page.screenshot({ path: path.join(dir, `hero-${w}.png`) });
  }

  console.log('MEASUREMENTS:', JSON.stringify(results, null, 2));
});
