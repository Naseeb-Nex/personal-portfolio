import { test, expect } from '@playwright/test';

test.describe('Selected Work Section', () => {
  test('renders CashBuffer from registry after Manifesto with verified facts only', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    const manifesto = page.locator('.manifesto-section');
    const selectedWork = page.locator('.selected-work-section');
    await expect(manifesto).toBeVisible();
    await expect(selectedWork).toBeVisible();

    const [manifestoBox, workBox] = await Promise.all([
      manifesto.boundingBox(),
      selectedWork.boundingBox(),
    ]);
    expect(manifestoBox).not.toBeNull();
    expect(workBox).not.toBeNull();
    expect(workBox!.y).toBeGreaterThanOrEqual(manifestoBox!.y + manifestoBox!.height - 2);

    const card = selectedWork.locator('[data-project-slug="cashbuffer"]');
    await expect(card).toBeVisible();
    await expect(card.locator('.sw-card-title')).toHaveText('CashBuffer');
    await expect(card.locator('.sw-card-repo')).toHaveText('Naseeb-Nex/CashBuffer');

    const chips = card.locator('.sw-chip');
    await expect(chips).toHaveCount(3);
    await expect(chips.nth(0)).toHaveText('Next.js');
    await expect(chips.nth(1)).toHaveText('FastAPI');
    await expect(chips.nth(2)).toHaveText('Email ingestion worker');

    const githubLink = card.locator('a.sw-btn-primary');
    await expect(githubLink).toHaveAttribute('href', 'https://github.com/Naseeb-Nex/CashBuffer');

    // No dead /work/<slug> link and no literal TODO
    await expect(selectedWork.locator('a[href*="/work/"]')).toHaveCount(0);
    const sectionText = await selectedWork.innerText();
    expect(sectionText).not.toContain('TODO');
  });

  test('navbar Work link scrolls to Selected Work section', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    const workNav = page.locator('.navbar a.nav-link', { hasText: 'Work' });
    await expect(workNav).toHaveAttribute('href', '.selected-work-section');
    await workNav.click();
    await page.waitForTimeout(700);

    const workBox = await page.locator('.selected-work-section').boundingBox();
    expect(workBox).not.toBeNull();
    expect(Math.abs(workBox!.y)).toBeLessThan(200);
  });

  test('respects prefers-reduced-motion and has no horizontal overflow at 1440 and 390', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });

    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');

      const selectedWork = page.locator('.selected-work-section');
      await selectedWork.scrollIntoViewIfNeeded();
      await expect(selectedWork.locator('.sw-card')).toHaveCSS('opacity', '1');

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(overflow).toBe(false);
    }
  });
});
