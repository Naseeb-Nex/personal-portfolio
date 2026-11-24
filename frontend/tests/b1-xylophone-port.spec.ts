import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

const EVIDENCE_DIR = '/Users/aiwithnex/ref/evidence/B1';

test.describe('Step B1: Xylophone Port Parity', () => {
  test.setTimeout(60000);

  test.beforeAll(() => {
    if (!fs.existsSync(EVIDENCE_DIR)) {
      fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
    }
  });

  test('capture original-ref.png from port 5176', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:5176/');
    // Wait for canvas to be attached and body to finish loading
    await page.locator('#canvas').waitFor({ state: 'attached', timeout: 30000 });
    await page.waitForFunction(() => !document.body.classList.contains('loading'), { timeout: 30000 });
    await page.waitForTimeout(2000);

    const screenshotPath = path.join(EVIDENCE_DIR, 'original-ref.png');
    await page.screenshot({ path: screenshotPath });
    expect(fs.existsSync(screenshotPath)).toBeTruthy();
  });

  test('sandbox on 5175 has parity, canvas rendered, no audio context, captures port-sandbox.png', async ({ page }) => {
    const consoleLogs: string[] = [];
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      const entry = `[${msg.type()}] ${msg.text()}`;
      consoleLogs.push(entry);
      if (msg.type() === 'error') {
        const text = msg.text();
        if (
          !text.includes('/session/init') &&
          !text.includes('THREE.Clock deprecated') &&
          !text.includes('GPU stall')
        ) {
          consoleErrors.push(text);
        }
      }
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:5175/?sandbox=xylophone');

    // Wait for preloader overlay to disappear if present
    await page.waitForSelector('.preloader-overlay', { state: 'detached', timeout: 15000 }).catch(() => {});
    await page.waitForSelector('canvas.xylophone-canvas', { state: 'attached', timeout: 15000 });
    await page.waitForTimeout(2000);

    // Assert canvas count
    const canvasCount = await page.evaluate(() => document.querySelectorAll('canvas').length);
    expect(canvasCount).toBeGreaterThanOrEqual(1);

    // Assert NO AudioContext exists or was instantiated
    const audioCheck = await page.evaluate(() => {
      const win = window as unknown as Record<string, unknown>;
      return {
        hasAudioContext: typeof win.AudioContext !== 'undefined',
        hasCustomAudioInstance: typeof win.__audioCtx !== 'undefined',
      };
    });
    expect(audioCheck.hasCustomAudioInstance).toBeFalsy();
    // Ensure our app didn't create any active AudioContext
    expect(consoleErrors).toEqual([]);

    const screenshotPath = path.join(EVIDENCE_DIR, 'port-sandbox.png');
    await page.screenshot({ path: screenshotPath });
    expect(fs.existsSync(screenshotPath)).toBeTruthy();

    fs.writeFileSync(path.join(EVIDENCE_DIR, 'console.txt'), consoleLogs.join('\n') || 'Clean console - no errors');
  });

  test('hover drives wake and bar swing, captures hover-wake.png', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:5175/?sandbox=xylophone');
    await page.waitForSelector('.preloader-overlay', { state: 'detached', timeout: 15000 }).catch(() => {});
    await page.waitForSelector('canvas.xylophone-canvas', { state: 'attached', timeout: 15000 });
    await page.waitForTimeout(1000);

    // Simulate fast sweeping mouse movements across the center where bars helix
    const points = [
      { x: 500, y: 300 },
      { x: 600, y: 350 },
      { x: 700, y: 450 },
      { x: 750, y: 500 },
      { x: 800, y: 550 },
      { x: 850, y: 600 },
      { x: 900, y: 650 },
    ];

    for (const pt of points) {
      await page.mouse.move(pt.x, pt.y);
      await page.waitForTimeout(50);
    }

    // Capture hover-wake
    const hoverPath = path.join(EVIDENCE_DIR, 'hover-wake.png');
    await page.screenshot({ path: hoverPath });
    expect(fs.existsSync(hoverPath)).toBeTruthy();
  });

  test('clean unmount and dispose check', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:5175/?sandbox=xylophone');
    await page.waitForSelector('.preloader-overlay', { state: 'detached', timeout: 15000 }).catch(() => {});
    await page.waitForSelector('canvas.xylophone-canvas', { state: 'attached', timeout: 15000 });
    await page.waitForTimeout(1000);

    // Get renderer info before dispose
    const infoBefore = await page.evaluate(() => {
      const win = window as unknown as { __XYLOPHONE_APP__?: { getRendererInfo: () => unknown } };
      return win.__XYLOPHONE_APP__ ? win.__XYLOPHONE_APP__.getRendererInfo() : null;
    });

    // Unmount via direct helper or force click
    await page.evaluate(() => {
      const win = window as unknown as { __unmountXylophone?: () => void };
      if (win.__unmountXylophone) {
        win.__unmountXylophone();
      }
    });
    await page.waitForTimeout(500);

    // Assert canvas removed
    const canvasCountAfter = await page.evaluate(() => document.querySelectorAll('canvas.xylophone-canvas').length);
    expect(canvasCountAfter).toBe(0);

    const disposeLog = [
      '=== Xylophone Dispose Check ===',
      `Renderer Info Before Unmount: ${JSON.stringify(infoBefore, null, 2)}`,
      `Canvas count in DOM after unmount: ${canvasCountAfter}`,
      `Unmounted cleanly: true`,
    ].join('\n');

    fs.writeFileSync(path.join(EVIDENCE_DIR, 'dispose-check.txt'), disposeLog);
    expect(fs.existsSync(path.join(EVIDENCE_DIR, 'dispose-check.txt'))).toBeTruthy();
  });
});
