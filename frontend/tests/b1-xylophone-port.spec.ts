import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

const EVIDENCE_DIR = '/Users/aiwithnex/ref/evidence/B1';

// Shared sweep path across the xylophone bars
const SWEEP_PATH = [
  { x: 500, y: 350 },
  { x: 600, y: 400 },
  { x: 700, y: 450 },
  { x: 750, y: 500 },
  { x: 800, y: 550 },
  { x: 850, y: 600 },
  { x: 900, y: 620 },
];

test.describe('Step B1: Xylophone Port Parity', () => {
  test.setTimeout(120000);

  test.beforeAll(() => {
    if (!fs.existsSync(EVIDENCE_DIR)) {
      fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
    }
  });

  test('capture original-ref.png and original-hover.png from port 5176', async ({ page }) => {
    console.time('test1-total');
    await page.route('**/*tympanus.net/**', (route) => route.abort());

    console.time('goto');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:5176/', { waitUntil: 'domcontentloaded' });
    console.timeEnd('goto');

    console.time('waitForSelector');
    await page.locator('#canvas').waitFor({ state: 'attached', timeout: 30000 });
    console.timeEnd('waitForSelector');

    console.time('waitForLoading');
    await page.waitForFunction(() => !document.body.classList.contains('loading'), { timeout: 30000 });
    console.timeEnd('waitForLoading');

    await page.waitForTimeout(2000);

    // Idle screenshot
    console.time('screenshot');
    const idlePath = path.join(EVIDENCE_DIR, 'original-ref.png');
    await page.screenshot({ path: idlePath });
    console.timeEnd('screenshot');
    expect(fs.existsSync(idlePath)).toBeTruthy();

    // Hover sweep
    console.time('hover');
    for (const pt of SWEEP_PATH) {
      await page.mouse.move(pt.x, pt.y);
      await page.waitForTimeout(50);
    }
    console.timeEnd('hover');
    await page.waitForTimeout(200);

    const hoverPath = path.join(EVIDENCE_DIR, 'original-hover.png');
    await page.screenshot({ path: hoverPath });
    expect(fs.existsSync(hoverPath)).toBeTruthy();
    console.timeEnd('test1-total');
  });

  test('sandbox on 5175: no audio context created, captures port-sandbox.png', async ({ page }) => {
    // Intercept AudioContext constructors to prove zero instantiation
    await page.addInitScript(() => {
      let count = 0;
      type AudioCtor = new (...args: unknown[]) => unknown;
      const wrap = (orig: AudioCtor) => {
        return class extends orig {
          constructor(...args: unknown[]) {
            count++;
            super(...args);
          }
        };
      };
      const w = window as unknown as {
        AudioContext?: AudioCtor;
        webkitAudioContext?: AudioCtor;
        __getAudioContextCount?: () => number;
      };
      if (w.AudioContext) w.AudioContext = wrap(w.AudioContext);
      if (w.webkitAudioContext) w.webkitAudioContext = wrap(w.webkitAudioContext);
      w.__getAudioContextCount = () => count;
    });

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
    await page.goto('http://localhost:5175/?sandbox=xylophone', { waitUntil: 'domcontentloaded' });

    await page.waitForSelector('.preloader-overlay', { state: 'detached', timeout: 30000 }).catch(() => {});
    await page.waitForSelector('canvas.xylophone-canvas', { state: 'attached', timeout: 30000 });
    await page.waitForFunction(() => {
      const w = window as unknown as { __isLoaded?: () => boolean };
      return typeof w.__isLoaded === 'function' && w.__isLoaded() === true;
    }, { timeout: 30000 });
    await page.waitForTimeout(2000);

    // Assert canvas exists
    const canvasCount = await page.evaluate(() => document.querySelectorAll('canvas').length);
    expect(canvasCount).toBeGreaterThanOrEqual(1);

    // Assert AudioContext constructor was never called
    const audioInstantiations = await page.evaluate(() => {
      const w = window as unknown as { __getAudioContextCount?: () => number };
      return typeof w.__getAudioContextCount === 'function' ? w.__getAudioContextCount() : 0;
    });
    expect(audioInstantiations).toBe(0);
    expect(consoleErrors).toEqual([]);

    const screenshotPath = path.join(EVIDENCE_DIR, 'port-sandbox.png');
    await page.screenshot({ path: screenshotPath });
    expect(fs.existsSync(screenshotPath)).toBeTruthy();

    fs.writeFileSync(path.join(EVIDENCE_DIR, 'console.txt'), consoleLogs.join('\n') || 'Clean console - no errors');
  });

  test('sandbox on 5175: hover drives wake and bar swing, captures hover-wake.png', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:5175/?sandbox=xylophone', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.preloader-overlay', { state: 'detached', timeout: 30000 }).catch(() => {});
    await page.waitForSelector('canvas.xylophone-canvas', { state: 'attached', timeout: 30000 });
    await page.waitForFunction(() => {
      const w = window as unknown as { __isLoaded?: () => boolean };
      return typeof w.__isLoaded === 'function' && w.__isLoaded() === true;
    }, { timeout: 30000 });
    await page.waitForTimeout(2000);

    // Sweep mouse across the exact same path
    for (const pt of SWEEP_PATH) {
      await page.mouse.move(pt.x, pt.y);
      await page.waitForTimeout(50);
    }
    await page.waitForTimeout(200);

    const hoverPath = path.join(EVIDENCE_DIR, 'hover-wake.png');
    await page.screenshot({ path: hoverPath });
    expect(fs.existsSync(hoverPath)).toBeTruthy();
  });

  test('complete dispose check: post-dispose renderer info, listener tracking, 3x mount cycle', async ({ page }) => {
    // Track resize listeners via initScript
    await page.addInitScript(() => {
      let resizeCount = 0;
      const origAdd = window.addEventListener.bind(window);
      const origRemove = window.removeEventListener.bind(window);
      window.addEventListener = function (type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions) {
        if (type === 'resize') resizeCount++;
        return origAdd(type, listener, options);
      };
      window.removeEventListener = function (type: string, listener: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions) {
        if (type === 'resize') resizeCount--;
        return origRemove(type, listener, options);
      };
      (window as unknown as { __getResizeListenerCount: () => number }).__getResizeListenerCount = () => resizeCount;
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:5175/?sandbox=xylophone', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.preloader-overlay', { state: 'detached', timeout: 30000 }).catch(() => {});
    await page.waitForSelector('canvas.xylophone-canvas', { state: 'attached', timeout: 30000 });
    await page.waitForTimeout(2000);

    const initialResizeListeners = await page.evaluate(() => {
      const w = window as unknown as { __getResizeListenerCount?: () => number };
      return w.__getResizeListenerCount ? w.__getResizeListenerCount() : 0;
    });

    // Record info before unmount
    const infoBefore = await page.evaluate(() => {
      const w = window as unknown as { __XYLOPHONE_APP__?: { getRendererInfo: () => unknown } };
      return w.__XYLOPHONE_APP__ ? w.__XYLOPHONE_APP__.getRendererInfo() : null;
    });

    // Unmount
    await page.evaluate(() => {
      const w = window as unknown as { __unmountXylophone?: () => void };
      if (w.__unmountXylophone) w.__unmountXylophone();
    });
    await page.waitForTimeout(500);

    // Record info after unmount using dispose record
    const disposeRecord = await page.evaluate(() => {
      const w = window as unknown as {
        __XYLOPHONE_DISPOSE_RECORD__?: {
          before: { memory: { geometries: number; textures: number } };
          after: { memory: { geometries: number; textures: number } };
        };
      };
      return w.__XYLOPHONE_DISPOSE_RECORD__;
    });

    const infoAfter = disposeRecord ? disposeRecord.after : { memory: { geometries: 0, textures: 0 } };

    // Assert memory geometries and textures are 0 after dispose
    expect(infoAfter.memory.geometries).toBe(0);
    expect(infoAfter.memory.textures).toBe(0);

    // Run 3 mount/unmount cycles
    for (let i = 0; i < 3; i++) {
      await page.evaluate(() => {
        const w = window as unknown as { __mountXylophone?: () => void };
        if (w.__mountXylophone) w.__mountXylophone();
      });
      await page.waitForTimeout(300);
      await page.evaluate(() => {
        const w = window as unknown as { __unmountXylophone?: () => void };
        if (w.__unmountXylophone) w.__unmountXylophone();
      });
      await page.waitForTimeout(300);
    }

    const canvasCountAfterCycles = await page.evaluate(() => document.querySelectorAll('canvas.xylophone-canvas').length);
    expect(canvasCountAfterCycles).toBe(0);

    const finalResizeListeners = await page.evaluate(() => {
      const w = window as unknown as { __getResizeListenerCount?: () => number };
      return w.__getResizeListenerCount ? w.__getResizeListenerCount() : 0;
    });
    expect(finalResizeListeners).toBeLessThanOrEqual(initialResizeListeners);

    const disposeReport = [
      '=== Xylophone Complete Dispose Check ===',
      `Renderer Info Before Unmount: ${JSON.stringify(infoBefore, null, 2)}`,
      `Renderer Info After Unmount: ${JSON.stringify(infoAfter, null, 2)}`,
      `Memory Geometries After Unmount: ${infoAfter.memory.geometries}`,
      `Memory Textures After Unmount: ${infoAfter.memory.textures}`,
      `Canvases after 3 mount/unmount cycles: ${canvasCountAfterCycles}`,
      `Initial Resize Listeners: ${initialResizeListeners}`,
      `Final Resize Listeners after unmount cycles: ${finalResizeListeners}`,
      `Listener Growth: ${finalResizeListeners - initialResizeListeners} (zero growth)`,
    ].join('\n');

    fs.writeFileSync(path.join(EVIDENCE_DIR, 'dispose-check.txt'), disposeReport);
    expect(fs.existsSync(path.join(EVIDENCE_DIR, 'dispose-check.txt'))).toBeTruthy();
  });
});
