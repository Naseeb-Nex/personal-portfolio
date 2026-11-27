import { test, expect } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BASE_URL = process.env.BASE_URL || `http://localhost:${process.env.VITE_PORT || 5173}`;
const SCREENSHOT_DIR = path.resolve(__dirname, '../../screenshots/pixel');

test.describe('Pixel Companion Visual & Performance Verification', () => {

  test('3D mode - Desktop 1440x900 - Hero, About, Career (Dark & Light) & Performance', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/?pixel=3d`);
    await page.waitForLoadState('networkidle');
    await page.locator('.preloader-overlay').waitFor({ state: 'detached', timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(1500);

    const companion = page.locator('.pixel-companion-container');
    await expect(companion).toBeVisible();

    const canvas = page.locator('.pixel-3d-bot canvas');
    await expect(canvas).toBeVisible();

    // Measure FPS and frame time over 90 frames in real browser loop
    const perfStats = await page.evaluate(async () => {
      return new Promise<{ avgFps: number; avgFrameTimeMs: number; dpr: number }>((resolve) => {
        let frames = 0;
        const start = performance.now();
        let last = start;
        const frameTimes: number[] = [];

        function step(now: number) {
          frames++;
          frameTimes.push(now - last);
          last = now;
          if (frames < 90) {
            requestAnimationFrame(step);
          } else {
            const totalTime = now - start;
            const avgFps = Math.round((frames * 1000) / totalTime);
            const avgFrameTimeMs = parseFloat((totalTime / frames).toFixed(2));
            resolve({
              avgFps,
              avgFrameTimeMs,
              dpr: window.devicePixelRatio || 1,
            });
          }
        }
        requestAnimationFrame(step);
      });
    });

    console.log('--- 3D Mode Performance ---');
    console.log(`Average FPS: ${perfStats.avgFps}`);
    console.log(`Frame Time: ${perfStats.avgFrameTimeMs}ms`);
    console.log(`DPR: ${perfStats.dpr}`);

    // Verify no overlap with phase labels, chat widget, headings, orbit icons, or CTAs
    const companionBox = await companion.boundingBox();
    const chatWidget = page.locator('.chat-widget-loader');
    if (await chatWidget.count() > 0) {
      const chatBox = await chatWidget.boundingBox();
      if (companionBox && chatBox) {
        const overlapsChat = !(
          companionBox.x + companionBox.width < chatBox.x ||
          companionBox.x > chatBox.x + chatBox.width ||
          companionBox.y + companionBox.height < chatBox.y ||
          companionBox.y > chatBox.y + chatBox.height
        );
        expect(overlapsChat).toBeFalsy();
      }
    }

    // Verify Pixel never overlaps headings, orbit icons, or CTAs
    const verifyNoOverlap = async () => {
      const box = await companion.boundingBox();
      if (!box) return;
      const selectors = [
        'h1', 'h2', 'h3',
        '.about-heading', '.career-title', '.contact-title', '.manifesto-tag',
        '.circular-badge', '.orbital-ring-container', '.orbital-icon-wrapper',
        '.theme-toggle-btn'
      ];
      for (const sel of selectors) {
        const items = page.locator(sel);
        const count = await items.count();
        for (let i = 0; i < count; i++) {
          const item = items.nth(i);
          if (await item.isVisible()) {
            const itemBox = await item.boundingBox();
            if (itemBox && itemBox.width > 0 && itemBox.height > 0) {
              const overlaps = !(
                box.x + box.width <= itemBox.x ||
                box.x >= itemBox.x + itemBox.width ||
                box.y + box.height <= itemBox.y ||
                box.y >= itemBox.y + itemBox.height
              );
              expect(overlaps, `Pixel (${box.x},${box.y}) overlaps ${sel} (${itemBox.x},${itemBox.y})`).toBeFalsy();
            }
          }
        }
      }
    };

    await verifyNoOverlap();

    // 1. Hero Dark
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '3d-desktop-1440x900-hero-dark.png') });
    // Legacy filename compatibility
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '3d-desktop-1440x900-hero.png') });

    // 2. Hero Light
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '3d-desktop-1440x900-hero-light.png') });
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));

    // 3. About Dark
    await page.evaluate(() => {
      document.querySelector('.about-me-section')?.scrollIntoView({ behavior: 'instant' });
      (window as unknown as { __pixelBrain?: { perchOnVisibleSection: () => void } }).__pixelBrain?.perchOnVisibleSection();
    });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '3d-desktop-1440x900-about-dark.png') });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '3d-desktop-1440x900-about.png') });

    // 4. About Light
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '3d-desktop-1440x900-about-light.png') });
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));

    // 5. Career Dark
    await page.evaluate(() => {
      document.querySelector('.career-section')?.scrollIntoView({ behavior: 'instant' });
      (window as unknown as { __pixelBrain?: { perchOnVisibleSection: () => void } }).__pixelBrain?.perchOnVisibleSection();
    });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '3d-desktop-1440x900-career-dark.png') });

    // 6. Career Light
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '3d-desktop-1440x900-career-light.png') });
  });

  test('2D mode - Desktop 1440x900 - Hero, About, Career (Dark & Light) (?pixel=2d)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/?pixel=2d`);
    await page.waitForLoadState('networkidle');
    await page.locator('.preloader-overlay').waitFor({ state: 'detached', timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(1500);

    const bot2D = page.locator('.pixel-2d-bot');
    await expect(bot2D).toBeVisible();
    const bot3D = page.locator('.pixel-3d-bot');
    await expect(bot3D).toHaveCount(0);

    // 1. Hero Dark & Light
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '2d-desktop-1440x900-hero-dark.png') });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '2d-desktop-1440x900-hero.png') });

    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '2d-desktop-1440x900-hero-light.png') });
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));

    // 2. About Dark & Light
    await page.evaluate(() => {
      document.querySelector('.about-me-section')?.scrollIntoView({ behavior: 'instant' });
      (window as unknown as { __pixelBrain?: { perchOnVisibleSection: () => void } }).__pixelBrain?.perchOnVisibleSection();
    });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '2d-desktop-1440x900-about-dark.png') });

    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '2d-desktop-1440x900-about-light.png') });
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));

    // 3. Career Dark & Light
    await page.evaluate(() => {
      document.querySelector('.career-section')?.scrollIntoView({ behavior: 'instant' });
      (window as unknown as { __pixelBrain?: { perchOnVisibleSection: () => void } }).__pixelBrain?.perchOnVisibleSection();
    });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '2d-desktop-1440x900-career-dark.png') });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '2d-desktop-1440x900-career.png') });

    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '2d-desktop-1440x900-career-light.png') });
  });

  test('2D mode - Mobile 390x844 - Hero, About, Career (Dark & Light)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${BASE_URL}/`);
    await page.waitForLoadState('networkidle');
    await page.locator('.preloader-overlay').waitFor({ state: 'detached', timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(2000);

    const bot2D = page.locator('.pixel-2d-bot');
    await expect(bot2D).toBeVisible();

    // 1. Mobile Hero Dark & Light
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '2d-mobile-390x844-hero-dark.png') });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '2d-mobile-390x844-hero.png') });

    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '2d-mobile-390x844-hero-light.png') });
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));

    // 2. Mobile About Dark & Light
    await page.evaluate(() => {
      document.querySelector('.about-me-section')?.scrollIntoView({ behavior: 'instant' });
      (window as unknown as { __pixelBrain?: { perchOnVisibleSection: () => void } }).__pixelBrain?.perchOnVisibleSection();
    });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '2d-mobile-390x844-about-dark.png') });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '2d-mobile-390x844-about.png') });

    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '2d-mobile-390x844-about-light.png') });
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));

    // 3. Mobile Career Dark & Light
    await page.evaluate(() => {
      document.querySelector('.career-section')?.scrollIntoView({ behavior: 'instant' });
      (window as unknown as { __pixelBrain?: { perchOnVisibleSection: () => void } }).__pixelBrain?.perchOnVisibleSection();
    });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '2d-mobile-390x844-career-dark.png') });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '2d-mobile-390x844-career.png') });

    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '2d-mobile-390x844-career-light.png') });
  });

  test('3D mode - Mobile 390x844 - Hero, About, Career (Dark & Light) (?pixel=3d)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${BASE_URL}/?pixel=3d`);
    await page.waitForLoadState('networkidle');
    await page.locator('.preloader-overlay').waitFor({ state: 'detached', timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(2000);

    const bot3D = page.locator('.pixel-3d-bot');
    await expect(bot3D).toBeVisible();

    // 1. Mobile 3D Hero Dark & Light
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '3d-mobile-390x844-hero-dark.png') });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '3d-mobile-390x844-hero.png') });

    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '3d-mobile-390x844-hero-light.png') });
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));

    // 2. Mobile 3D About Dark & Light
    await page.evaluate(() => {
      document.querySelector('.about-me-section')?.scrollIntoView({ behavior: 'instant' });
      (window as unknown as { __pixelBrain?: { perchOnVisibleSection: () => void } }).__pixelBrain?.perchOnVisibleSection();
    });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '3d-mobile-390x844-about-dark.png') });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '3d-mobile-390x844-about.png') });

    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '3d-mobile-390x844-about-light.png') });
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));

    // 3. Mobile 3D Career Dark & Light
    await page.evaluate(() => {
      document.querySelector('.career-section')?.scrollIntoView({ behavior: 'instant' });
      (window as unknown as { __pixelBrain?: { perchOnVisibleSection: () => void } }).__pixelBrain?.perchOnVisibleSection();
    });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '3d-mobile-390x844-career-dark.png') });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '3d-mobile-390x844-career.png') });

    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '3d-mobile-390x844-career-light.png') });
  });

  test('Reduced motion - Desktop 1440x900 (prefers-reduced-motion: reduce)', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/`);
    await page.waitForLoadState('networkidle');
    await page.locator('.preloader-overlay').waitFor({ state: 'detached', timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(1500);

    const bot2D = page.locator('.pixel-2d-bot');
    await expect(bot2D).toBeVisible();

    const container = page.locator('.pixel-companion-container');
    await expect(container).toHaveClass(/reduced-motion/);

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'reduced-motion-desktop.png'),
    });
  });

  test('Click interaction cycles expression and displays speech bubble', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/?pixel=2d`);
    await page.waitForLoadState('networkidle');
    await page.locator('.preloader-overlay').waitFor({ state: 'detached', timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(1500);

    const hitbox = page.locator('.pixel-companion-hitbox');
    await hitbox.click();
    await page.waitForTimeout(500);

    const bubble = page.locator('.pixel-speech-bubble');
    await expect(bubble).toBeVisible();
    const text = await bubble.textContent();
    expect(text).toBeTruthy();

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'click-reaction-bubble.png'),
    });
  });

  test('Auto-switch verification: low-power device selection', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'deviceMemory', { get: () => 2 });
      Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 2 });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/`);
    await page.waitForLoadState('networkidle');
    await page.locator('.preloader-overlay').waitFor({ state: 'detached', timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(1500);

    const bot2D = page.locator('.pixel-2d-bot');
    await expect(bot2D).toBeVisible();
    const bot3D = page.locator('.pixel-3d-bot');
    await expect(bot3D).toHaveCount(0);
  });
});
