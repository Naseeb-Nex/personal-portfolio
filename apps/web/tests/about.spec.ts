import { test, expect } from '@playwright/test';

test.describe('About Section', () => {
  test('renders right after Manifesto with no heading, weight 300 statement, inline avatar, and two columns; Selected work is gone', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // Selected work is completely removed
    await expect(page.locator('.selected-work-section')).toHaveCount(0);
    await expect(page.locator('.navbar a.nav-link', { hasText: 'Work' })).toHaveCount(0);

    const manifesto = page.locator('.mf-section');
    const about = page.locator('.about-section');
    await expect(manifesto).toBeVisible();
    await expect(about).toBeVisible();

    // About appears right after Manifesto
    const isDirectlyAfter = await about.evaluate((el) => {
      const prev = el.previousElementSibling;
      if (!prev) return false;
      return prev.classList.contains('mf-section') || Boolean(prev.querySelector('.mf-section'));
    });
    expect(isDirectlyAfter).toBe(true);

    // No heading element (h1-h6) inside About
    await expect(about.locator('h1, h2, h3, h4, h5, h6')).toHaveCount(0);

    // Statement font-weight is 300 and uses Be Vietnam Pro
    const statement = about.locator('.about-statement');
    await expect(statement).toBeVisible();
    const styles = await statement.evaluate((el) => {
      const cs = window.getComputedStyle(el);
      return {
        fontWeight: cs.fontWeight,
        fontFamily: cs.fontFamily,
        fontSize: parseFloat(cs.fontSize),
      };
    });
    expect(styles.fontWeight).toBe('300');
    expect(styles.fontFamily).toContain('Be Vietnam Pro');

    // Inline round avatar exists inside statement
    const avatar = statement.locator('[data-about-avatar]');
    await expect(avatar).toBeVisible();
    const avatarBox = await avatar.boundingBox();
    expect(avatarBox).not.toBeNull();
    expect(Math.abs(avatarBox!.width - avatarBox!.height)).toBeLessThanOrEqual(2);

    // Two small columns present side-by-side at bottom-right
    const cols = about.locator('.about-col');
    await expect(cols).toHaveCount(2);
    const [col0Box, col1Box] = await Promise.all([
      cols.nth(0).boundingBox(),
      cols.nth(1).boundingBox(),
    ]);
    expect(col0Box).not.toBeNull();
    expect(col1Box).not.toBeNull();
    expect(Math.abs(col0Box!.y - col1Box!.y)).toBeLessThan(8);
    expect(col1Box!.x).toBeGreaterThan(col0Box!.x);

    // Robot anchor exists in About and does not overlap statement or columns
    const robotAnchor = about.locator('[data-robot-anchor="about"]');
    await expect(robotAnchor).toBeAttached();
    const [stmtBox, anchorBox] = await Promise.all([
      statement.boundingBox(),
      robotAnchor.boundingBox(),
    ]);
    expect(stmtBox).not.toBeNull();
    expect(anchorBox).not.toBeNull();
    expect(anchorBox!.y).toBeGreaterThanOrEqual(stmtBox!.y + stmtBox!.height - 4);
  });

  test('navbar About link scrolls to About section', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);

    const aboutNav = page.locator('.navbar a.nav-link', { hasText: 'About' });
    await expect(aboutNav).toHaveAttribute('href', '.about-section');
    await aboutNav.click();
    await page.waitForTimeout(1000);

    const aboutBox = await page.locator('.about-section').boundingBox();
    expect(aboutBox).not.toBeNull();
    expect(Math.abs(aboutBox!.y)).toBeLessThan(200);
  });

  test('scales down on mobile (390px), stacks columns, and has no horizontal overflow', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    const desktopSize = await page
      .locator('.about-statement')
      .evaluate((el) => parseFloat(window.getComputedStyle(el).fontSize));

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const about = page.locator('.about-section');
    await about.scrollIntoViewIfNeeded();

    const mobileSize = await about
      .locator('.about-statement')
      .evaluate((el) => parseFloat(window.getComputedStyle(el).fontSize));
    expect(mobileSize).toBeLessThan(desktopSize);

    const cols = about.locator('.about-col');
    await expect(cols).toHaveCount(2);
    await expect(cols.nth(0)).toHaveCSS('opacity', '1');
    await expect(cols.nth(1)).toHaveCSS('opacity', '1');

    const [col0Box, col1Box] = await Promise.all([
      cols.nth(0).boundingBox(),
      cols.nth(1).boundingBox(),
    ]);
    expect(col0Box).not.toBeNull();
    expect(col1Box).not.toBeNull();
    expect(col1Box!.y).toBeGreaterThan(col0Box!.y + col0Box!.height - 4);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
  });

  test('navbar pill hides off-screen at end of bg transition and restores when scrolled back to top', async ({
    page,
  }) => {
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/', { waitUntil: 'networkidle' });
      await page.waitForTimeout(500);

      const navContainer = page.locator('.nav-links-container');
      const initialBox = await navContainer.boundingBox();
      expect(initialBox).not.toBeNull();
      expect(initialBox!.y).toBeGreaterThan(0);

      await page.locator('.about-section').scrollIntoViewIfNeeded();
      await page.waitForTimeout(1100);

      await expect(page.locator('.about-section')).toHaveCSS(
        'background-color',
        'rgb(0, 0, 0)',
      );
      await expect(page.locator('.page-wrapper')).toHaveCSS(
        'background-color',
        'rgb(0, 0, 0)',
      );

      const hiddenBox = await navContainer.boundingBox();
      expect(hiddenBox).not.toBeNull();
      expect(hiddenBox!.y).toBeLessThan(0);
      await expect(navContainer).toHaveCSS('pointer-events', 'none');

      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(1100);

      const restoredBox = await navContainer.boundingBox();
      expect(restoredBox).not.toBeNull();
      expect(Math.abs(restoredBox!.y - initialBox!.y)).toBeLessThanOrEqual(1);
      await expect(navContainer).toHaveCSS('pointer-events', 'auto');
    }
  });
});
