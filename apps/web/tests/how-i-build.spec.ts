import { test, expect } from '@playwright/test';

const REQUIRED_KEYWORDS = [
  'Agent harness',
  'agentic workflows',
  'MCP (Model Context Protocol)',
  'Guardrails and safety',
  'prompt-injection defense',
  'PII redaction',
  'RAG and knowledge',
  'hybrid search',
  'knowledge graphs',
  'Memory and context',
  'context engineering',
  'prompt caching',
  'LLMs and prompting',
  'fine-tuning (LoRA)',
  'Anthropic Claude',
  'Evals and reliability',
  'LLM-as-judge',
  'golden datasets',
  'Observability and ops',
  'LLM observability (LangSmith / Langfuse)',
  'Product and delivery',
  'end-to-end ownership',
  'SQL/Postgres',
];

test.describe('How I build Section', () => {
  test('renders right after About with curved cylinder row and all 8 discipline keywords', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    const section = page.locator('#how-i-build');
    await expect(section).toBeVisible();

    const isAfterAbout = await section.evaluate((el) => {
      const prev = el.previousElementSibling;
      return Boolean(prev && prev.classList.contains('about-section'));
    });
    expect(isAfterAbout).toBe(true);

    await expect(section.locator('.hib-heading')).toHaveText('How I build');
    await expect(section.locator('.hib-discipline-card')).toHaveCount(8);

    const tileCount = await section.locator('.tgr-tile').count();
    expect(tileCount).toBeGreaterThanOrEqual(2);
    const firstTileSlices = await section.locator('.tgr-tile').first().locator('.tgr-slice').count();
    expect(firstTileSlices).toBe(16);

    const bodyText = await page.evaluate(() => document.body.innerText);
    for (const kw of REQUIRED_KEYWORDS) {
      expect(bodyText).toContain(kw);
    }
  });

  test('freezes curved row under prefers-reduced-motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    const section = page.locator('#how-i-build');
    await section.scrollIntoViewIfNeeded();
    await expect(section.locator('.hib-heading')).toBeVisible();

    const playState = await section
      .locator('.tgr-tile')
      .first()
      .evaluate((el) => window.getComputedStyle(el).animationPlayState);
    expect(playState).toBe('paused');
  });

  test('caps tile width on 390px mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    const section = page.locator('#how-i-build');
    await section.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);

    const tileWidths = await section.locator('.tgr-tile').evaluateAll((els) =>
      els
        .filter((el) => window.getComputedStyle(el).visibility === 'visible')
        .map((el) => parseFloat(window.getComputedStyle(el).width)),
    );
    expect(tileWidths.length).toBeGreaterThan(0);
    for (const w of tileWidths) {
      expect(w).toBeLessThanOrEqual(390 * 0.55);
    }
  });
});
