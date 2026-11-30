import { chromium } from './frontend/node_modules/playwright/index.mjs';
import fs from 'fs';
import path from 'path';

const OUT_DIR = '/Users/aiwithnex/ref/evidence/A1';

async function main() {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });

  const consoleLogs = [];
  const consoleErrors = [];

  const capture = async (url, filename, evaluateFn) => {
    const page = await context.newPage();
    page.on('console', msg => {
      const txt = msg.text();
      consoleLogs.push(`[${msg.type()}] ${txt}`);
      if (
        txt.includes('/session/init') ||
        txt.includes('THREE.Clock deprecated') ||
        txt.includes('GPU stall due to ReadPixels') ||
        txt.includes('PCFSoftShadowMap has been deprecated')
      ) {
        return;
      }
      if (msg.type() === 'error') {
        consoleErrors.push(txt);
      }
    });

    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);
    if (evaluateFn) {
      await page.evaluate(evaluateFn);
      await page.waitForTimeout(500);
    }
    const screenshotPath = path.join(OUT_DIR, filename);
    await page.screenshot({ path: screenshotPath, fullPage: false });
    console.log(`Saved screenshot: ${filename}`);
    await page.close();
  };

  // 1. bot-dark-idle.png
  await capture('http://localhost:5174/?sandbox=companion&expr=neutral', 'bot-dark-idle.png');

  // 2. bot-expr-happy.png
  await capture('http://localhost:5174/?sandbox=companion&expr=happy', 'bot-expr-happy.png');

  // 3. bot-expr-sleepy.png
  await capture('http://localhost:5174/?sandbox=companion&expr=sleepy', 'bot-expr-sleepy.png');

  // 4. bot-expr-surprised.png
  await capture('http://localhost:5174/?sandbox=companion&expr=surprised', 'bot-expr-surprised.png');

  // 5. bot-gaze-left.png
  await capture('http://localhost:5174/?sandbox=companion&expr=neutral&gaze=left', 'bot-gaze-left.png');

  // 6. bot-gaze-right.png
  await capture('http://localhost:5174/?sandbox=companion&expr=neutral&gaze=right', 'bot-gaze-right.png');

  // Write console.txt
  fs.writeFileSync(path.join(OUT_DIR, 'console.txt'), consoleLogs.join('\n') + '\n');
  console.log(`Console errors count: ${consoleErrors.length}`);

  await browser.close();
}

main().catch(console.error);
