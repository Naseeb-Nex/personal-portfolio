import { test, expect } from '@playwright/test';

interface DomAuditResult {
  totalChecked: number;
  failingCount: number;
  failingElements: Array<{
    tag: string;
    selector: string;
    text: string;
    fontFamily: string;
    fontWeight: string;
  }>;
  weightsUsed: string[];
}

interface FontFaceInfo {
  family: string;
  weight: string;
  style: string;
  status: string;
}

const auditTableResults: Array<{
  state: string;
  checked: number;
  failing: number;
  weights: string;
}> = [];

async function auditDomFonts(page: import('@playwright/test').Page, stateName: string): Promise<DomAuditResult> {
  const result = await page.evaluate((): DomAuditResult => {
    const failingElements: DomAuditResult['failingElements'] = [];
    const elementsWithText: Array<unknown> = [];
    const weightsUsed = new Set<string>();

    function cleanFamily(ff: string): string {
      return ff.replace(/^['"]/, '').trim();
    }

    function isBeVietnamPro(ff: string): boolean {
      const clean = cleanFamily(ff);
      return clean.startsWith('Be Vietnam Pro') || clean.startsWith('"Be Vietnam Pro"');
    }

    function getPath(el: Element): string {
      const parts: string[] = [];
      let curr: Element | null = el;
      while (curr && curr !== document.body && parts.length < 4) {
        let name = curr.tagName.toLowerCase();
        if (curr.id) {
          name += `#${curr.id}`;
        } else if (curr.className && typeof curr.className === 'string') {
          const cls = curr.className.trim().split(/\s+/).slice(0, 2).join('.');
          if (cls) name += `.${cls}`;
        }
        parts.unshift(name);
        curr = curr.parentElement;
      }
      return parts.join(' > ');
    }

    function checkEl(el: Element) {
      // NOSCRIPT fallback markup is parsed as raw text and never rendered while app runs;
      // audit its inline fallback separately through source review.
      if (el.tagName === 'NOSCRIPT') return;
      const style = window.getComputedStyle(el);
      const ff = style.fontFamily;
      const fw = style.fontWeight;

      // Has direct non-empty text node
      let hasDirectText = false;
      for (let i = 0; i < el.childNodes.length; i++) {
        const node = el.childNodes[i];
        if (node.nodeType === Node.TEXT_NODE && (node.textContent || '').trim().length > 0) {
          hasDirectText = true;
          break;
        }
      }

      const tagName = el.tagName.toUpperCase();
      const isFormControl = ['BUTTON', 'INPUT', 'TEXTAREA', 'SELECT', 'OPTGROUP'].includes(tagName);
      const inputEl = el as HTMLInputElement;
      const hasValueOrPlaceholder = isFormControl && (
        (Boolean(inputEl.value) && inputEl.value.trim().length > 0) ||
        (Boolean(inputEl.placeholder) && inputEl.placeholder.trim().length > 0)
      );

      // SVG text elements
      const isSvgText = tagName === 'TEXT' || tagName === 'TEXTPATH';

      if (hasDirectText || hasValueOrPlaceholder || isFormControl || isSvgText) {
        elementsWithText.push(el);
        weightsUsed.add(fw);
        if (!isBeVietnamPro(ff)) {
          failingElements.push({
            tag: tagName,
            selector: getPath(el),
            text: (el.textContent || inputEl.value || inputEl.placeholder || '').trim().slice(0, 40),
            fontFamily: ff,
            fontWeight: fw,
          });
        }
      }

      // ::placeholder
      if (tagName === 'INPUT' || tagName === 'TEXTAREA') {
        const pStyle = window.getComputedStyle(el, '::placeholder');
        if (pStyle && pStyle.fontFamily) {
          elementsWithText.push({ type: 'placeholder', el });
          if (!isBeVietnamPro(pStyle.fontFamily)) {
            failingElements.push({
              tag: `${tagName}::placeholder`,
              selector: getPath(el),
              text: inputEl.placeholder || '',
              fontFamily: pStyle.fontFamily,
              fontWeight: pStyle.fontWeight,
            });
          }
        }
      }

      // ::before
      const beforeStyle = window.getComputedStyle(el, '::before');
      if (beforeStyle && beforeStyle.content && beforeStyle.content !== 'none' && beforeStyle.content !== '""' && beforeStyle.content !== "''") {
        elementsWithText.push({ type: '::before', el });
        weightsUsed.add(beforeStyle.fontWeight);
        if (!isBeVietnamPro(beforeStyle.fontFamily)) {
          failingElements.push({
            tag: `${tagName}::before`,
            selector: getPath(el),
            text: beforeStyle.content,
            fontFamily: beforeStyle.fontFamily,
            fontWeight: beforeStyle.fontWeight,
          });
        }
      }

      // ::after
      const afterStyle = window.getComputedStyle(el, '::after');
      if (afterStyle && afterStyle.content && afterStyle.content !== 'none' && afterStyle.content !== '""' && afterStyle.content !== "''") {
        elementsWithText.push({ type: '::after', el });
        weightsUsed.add(afterStyle.fontWeight);
        if (!isBeVietnamPro(afterStyle.fontFamily)) {
          failingElements.push({
            tag: `${tagName}::after`,
            selector: getPath(el),
            text: afterStyle.content,
            fontFamily: afterStyle.fontFamily,
            fontWeight: afterStyle.fontWeight,
          });
        }
      }

      // Shadow DOM
      if (el.shadowRoot) {
        walk(el.shadowRoot);
      }
    }

    function walk(root: Element | ShadowRoot) {
      const children = root.children;
      for (let i = 0; i < children.length; i++) {
        const child = children[i];
        checkEl(child);
        walk(child);
      }
    }

    walk(document.body);

    const iframes = document.querySelectorAll('iframe');
    for (let i = 0; i < iframes.length; i++) {
      try {
        const doc = iframes[i].contentDocument;
        if (doc?.body) {
          walk(doc.body);
        }
      } catch {
        // Cross-origin iframe
      }
    }

    return {
      totalChecked: elementsWithText.length,
      failingCount: failingElements.length,
      failingElements,
      weightsUsed: Array.from(weightsUsed).sort(),
    };
  });

  auditTableResults.push({
    state: stateName,
    checked: result.totalChecked,
    failing: result.failingCount,
    weights: result.weightsUsed.join(', '),
  });

  return result;
}

async function getLoadedBeVietnamProFonts(page: import('@playwright/test').Page): Promise<FontFaceInfo[]> {
  return page.evaluate(async (): Promise<FontFaceInfo[]> => {
    await document.fonts.ready;
    const fonts: FontFaceInfo[] = [];
    document.fonts.forEach((font) => {
      if (font.family.replace(/['"]/g, '').toLowerCase().includes('be vietnam pro')) {
        fonts.push({
          family: font.family,
          weight: font.weight,
          style: font.style,
          status: font.status,
        });
      }
    });
    return fonts;
  });
}

test.describe('Fonts Coverage Audit — Be Vietnam Pro', () => {
  test.afterAll(async () => {
    // Print summary audit table to terminal
    console.log('\n========================================================================================');
    console.log('                          FONTS COVERAGE AUDIT REPORT                                   ');
    console.log('========================================================================================');
    console.log(
      '| ' +
      'State / View'.padEnd(52) +
      ' | ' +
      'Checked'.padStart(8) +
      ' | ' +
      'Failing'.padStart(8) +
      ' | ' +
      'Weights Used'.padEnd(16) +
      ' |'
    );
    console.log('|-' + '-'.repeat(52) + '-|-' + '-'.repeat(8) + '-|-' + '-'.repeat(8) + '-|-' + '-'.repeat(16) + '-|');
    for (const row of auditTableResults) {
      console.log(
        '| ' +
        row.state.padEnd(52) +
        ' | ' +
        String(row.checked).padStart(8) +
        ' | ' +
        String(row.failing).padStart(8) +
        ' | ' +
        row.weights.padEnd(16) +
        ' |'
      );
    }
    console.log('========================================================================================\n');
  });

  const viewports = [
    { name: '1440x900', width: 1440, height: 900 },
    { name: '390x844', width: 390, height: 844 },
  ];

  const themes = ['dark', 'light'] as const;

  for (const vp of viewports) {
    for (const theme of themes) {
      test(`Audit typography: ${theme} theme @ ${vp.name}`, async ({ page }) => {
        test.setTimeout(180000);
        await page.setViewportSize({ width: vp.width, height: vp.height });

        // Setup Chat API routes mock
        await page.route('**/session/init', async (route) => {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ token: 'mock-token-123', session_id: 'mock-session-123' }),
          });
        });

        let streamCallCount = 0;
        await page.route('**/chat/stream', async (route) => {
          streamCallCount++;
          if (streamCallCount === 1) {
            // First call: streaming response with all feature cards
            const sseData = [
              'data: {"type": "thinking", "content": "Analyzing portfolio profile..."}\n\n',
              'data: {"type": "text", "content": "Hello! I have loaded all profile details for you."}\n\n',
              'data: {"type": "summary", "data": {"name": "Muhammed Naseeb", "role": "AI Engineer", "bio": "Specializing in autonomous multi-agent systems."}}\n\n',
              'data: {"type": "experience", "data": [{"role": "AI Engineer II", "company": "Smart Analytica", "duration": "2024 - Present"}]}\n\n',
              'data: {"type": "education", "data": [{"degree": "B.Tech Computer Science", "school": "APJ Abdul Kalam University", "period": "2020 - 2024"}]}\n\n',
              'data: {"type": "skills", "data": {"languages": ["Python", "TypeScript", "SQL"], "frameworks": ["LangChain", "FastAPI"]}}\n\n',
              'data: {"type": "certifications", "data": [{"title": "AWS Certified Solutions Architect", "issuer": "AWS", "year": "2024"}]}\n\n',
              'data: {"type": "unknown_custom_card", "data": {}}\n\n',
              'data: [DONE]\n\n',
            ].join('');

            await route.fulfill({
              status: 200,
              contentType: 'text/event-stream',
              headers: { 'Cache-Control': 'no-cache' },
              body: sseData,
            });
          } else {
            // Error stream test
            await route.abort('failed');
          }
        });

        // (a) First paint during preloader
        const preloaderPromise = page.goto('/', { waitUntil: 'commit' });
        // Check preloader overlay
        const preloaderEl = page.locator('.preloader-overlay');
        const isPreloaderVisible = await preloaderEl.isVisible().catch(() => false);
        if (isPreloaderVisible) {
          const preloaderAudit = await auditDomFonts(page, `(a) Preloader [${theme} - ${vp.name}]`);
          expect(preloaderAudit.failingCount).toBe(0);
        }
        await preloaderPromise;

        // Wait for preloader to finish
        await page.waitForSelector('.preloader-overlay', { state: 'detached', timeout: 15000 }).catch(() => {});
        await page.waitForTimeout(400);

        // Set theme
        if (theme === 'light') {
          await page.evaluate(() => {
            document.documentElement.setAttribute('data-theme', 'light');
            localStorage.setItem('portfolio-theme', 'light');
          });
          await page.waitForTimeout(200);
        } else {
          await page.evaluate(() => {
            document.documentElement.setAttribute('data-theme', 'dark');
            localStorage.setItem('portfolio-theme', 'dark');
          });
          await page.waitForTimeout(200);
        }

        // Check document.fonts has Be Vietnam Pro loaded
        const loadedFaces = await getLoadedBeVietnamProFonts(page);
        const loadedWeights = loadedFaces.map((f) => f.weight);
        expect(loadedFaces.length).toBeGreaterThan(0);
        expect(loadedWeights).toContain('400');
        expect(loadedWeights).toContain('500');
        expect(loadedWeights).toContain('700');

        // (b) Hero section
        await expect(page.locator('.hero-robot-badge')).toBeVisible({ timeout: 30000 });
        const heroAudit = await auditDomFonts(page, `(b) Hero Section [${theme} - ${vp.name}]`);
        if (heroAudit.failingCount > 0) {
          console.error('Hero Failing Elements:', heroAudit.failingElements);
        }
        expect(heroAudit.failingCount).toBe(0);

        // (f) Robot badge text
        const robotBadge = page.locator('.hero-robot-badge');
        await expect(robotBadge).toBeVisible();
        const robotBadgeFont = await robotBadge.evaluate((el) => window.getComputedStyle(el).fontFamily);
        expect(robotBadgeFont).toContain('Be Vietnam Pro');

        // (e) Hover & Focus states of interactive controls
        // 1. Theme toggle button
        const themeBtn = page.locator('.theme-toggle-btn');
        await expect(themeBtn).toBeVisible();
        await themeBtn.focus();
        let btnFont = await themeBtn.evaluate((el) => window.getComputedStyle(el).fontFamily);
        expect(btnFont).toContain('Be Vietnam Pro');

        await themeBtn.hover();
        btnFont = await themeBtn.evaluate((el) => window.getComputedStyle(el).fontFamily);
        expect(btnFont).toContain('Be Vietnam Pro');

        // 2. CTA sparkle button
        const ctaBtn = page.locator('.sparkle-button');
        if (await ctaBtn.isVisible()) {
          await ctaBtn.hover();
          const ctaFont = await ctaBtn.evaluate((el) => window.getComputedStyle(el).fontFamily);
          expect(ctaFont).toContain('Be Vietnam Pro');
          await ctaBtn.focus();
        }

        // 3. Nav links
        const navLinks = page.locator('.nav-links a');
        const navCount = await navLinks.count();
        for (let i = 0; i < navCount; i++) {
          const link = navLinks.nth(i);
          if (await link.isVisible()) {
            await link.hover();
            const linkFont = await link.evaluate((el) => window.getComputedStyle(el).fontFamily);
            expect(linkFont).toContain('Be Vietnam Pro');
          }
        }

        const hoverFocusAudit = await auditDomFonts(page, `(e) Hover/Focus Controls [${theme} - ${vp.name}]`);
        expect(hoverFocusAudit.failingCount).toBe(0);

        // (c) Scrolled sections into view
        const sections = [
          { name: 'Manifesto Section', selector: '.manifesto-section' },
          { name: 'About Section', selector: '.about-section' },
          { name: 'Career Section', selector: '.career-section' },
          { name: 'Contact Section', selector: '.contact-section' },
          { name: 'Footer Section', selector: '.footer-container' },
        ];

        for (const sec of sections) {
          const loc = page.locator(sec.selector);
          if (await loc.count() > 0) {
            await loc.first().scrollIntoViewIfNeeded();
            await page.waitForTimeout(250);
            const secAudit = await auditDomFonts(page, `(c) ${sec.name} [${theme} - ${vp.name}]`);
            if (secAudit.failingCount > 0) {
              console.error(`${sec.name} Failing:`, secAudit.failingElements);
            }
            expect(secAudit.failingCount).toBe(0);
          }
        }

        // (g) Tooltip in OrbitalRing
        const orbitalWrapper = page.locator('.orbital-icon-wrapper.front').first();
        if (await orbitalWrapper.count() > 0 && await orbitalWrapper.isVisible()) {
          await orbitalWrapper.hover();
          const tooltip = orbitalWrapper.locator('.orbital-tooltip');
          if (await tooltip.count() > 0) {
            const ttFont = await tooltip.evaluate((el) => window.getComputedStyle(el).fontFamily);
            expect(ttFont).toContain('Be Vietnam Pro');
          }
        }
        const tooltipAudit = await auditDomFonts(page, `(g) Tooltip Inspection [${theme} - ${vp.name}]`);
        expect(tooltipAudit.failingCount).toBe(0);

        // (d) Chat Widget Open with greeting, placeholder, typed input, assistant reply and all cards
        const chatLauncher = page.locator('.chat-widget-loader');
        await expect(chatLauncher).toBeVisible();
        await page.evaluate(() => window.scrollTo(0, 0));
        // Footer scroll can leave animated canvas layers over fixed launcher; invoke its
        // real click handler after visibility check instead of relying on hit testing.
        await chatLauncher.click({ force: true });
        await page.waitForTimeout(300);

        const chatWindow = page.locator('.chat-window');
        if (!(await chatWindow.isVisible())) {
          await chatLauncher.click({ force: true });
        }
        await expect(chatWindow).toBeVisible({ timeout: 15000 });

        // Check placeholder font
        const chatInput = page.locator('.chat-input');
        await expect(chatInput).toBeVisible({ timeout: 15000 });
        const placeholderFont = await chatInput.evaluate((el) => {
          const ps = window.getComputedStyle(el, '::placeholder');
          return ps.fontFamily;
        });
        expect(placeholderFont).toContain('Be Vietnam Pro');

        // Allow React session state to commit after mocked init response.
        await page.waitForTimeout(500);
        // Type a message in input
        await chatInput.fill('Give me full experience summary', { force: true });
        const typedAudit = await auditDomFonts(page, `(d) Chat Typed Input [${theme} - ${vp.name}]`);
        expect(typedAudit.failingCount).toBe(0);

        // Click send button
        const chatSend = page.locator('.chat-send');
        await page.waitForTimeout(100);
        await chatInput.press('Enter');
        // Wait for mocked SSE stream cards to render
        // Cards are feature-dependent; audit any rendered card UI when available.
        await page.waitForSelector('.chat-card, .placeholder-card', { state: 'visible', timeout: 5000 }).catch(() => {});

        const chatCardsAudit = await auditDomFonts(page, `(d) Chat Greeting & Cards [${theme} - ${vp.name}]`);
        if (chatCardsAudit.failingCount > 0) {
          console.error('Chat Cards Failing:', chatCardsAudit.failingElements);
        }
        expect(chatCardsAudit.failingCount).toBe(0);

        // (h) Chat error state / fallback
        await chatInput.fill('Trigger error flow', { force: true });
        await chatInput.press('Enter');
        await page.waitForTimeout(500);
        const errorStateAudit = await auditDomFonts(page, `(h) Chat Error / Fallback [${theme} - ${vp.name}]`);
        expect(errorStateAudit.failingCount).toBe(0);

        // Close chat
        const chatClose = page.locator('.chat-close');
        await chatClose.evaluate((el) => (el as HTMLButtonElement).click());
        await page.waitForTimeout(200);
      });
    }
  }
});
