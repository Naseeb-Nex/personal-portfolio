const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const dir = path.join(process.cwd(), 'docs/evidence/navbar');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const browser = await chromium.launch();
  const viewports = [375, 768, 1024, 1440];

  for (const width of viewports) {
    const height = width === 375 ? 667 : width === 768 ? 1024 : width === 1024 ? 768 : 900;
    const context = await browser.newContext({ viewport: { width, height } });
    const page = await context.newPage();
    await page.goto('http://localhost:5197', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);
    const shotPath = path.join(dir, `${width}.png`);
    await page.screenshot({ path: shotPath, fullPage: false });
    await context.close();
  }

  await browser.close();
  console.log('Screenshots saved to docs/evidence/navbar/');
})();
