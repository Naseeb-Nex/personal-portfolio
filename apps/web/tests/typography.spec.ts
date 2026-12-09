import { test, expect } from '@playwright/test';

test.describe('Typography Design Tokens', () => {
  test('matches design tokens at desktop viewport (1440px)', async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    // Wait for preloader and hero entrance to finish.
    await expect(page.locator('.hero-heading')).toBeVisible({ timeout: 15000 });

    // 1. Manifesto Choreography Track & Micro Tag (Be Vietnam Pro)
    const manifestoTag = page.locator('.mf-tag');
    await expect(manifestoTag).toBeVisible();
    const manifestoTagStyles = await manifestoTag.evaluate((el) => {
      const cs = window.getComputedStyle(el);
      return { fontFamily: cs.fontFamily, fontSize: cs.fontSize };
    });
    expect(manifestoTagStyles.fontFamily).toContain('Be Vietnam Pro');
    expect(manifestoTagStyles.fontSize).toBe('12px'); // --text-micro-size

    const manifesto = page.locator('.mf-track');
    await expect(manifesto).toBeVisible();
    const manifestoStyles = await manifesto.evaluate((el) => {
      const cs = window.getComputedStyle(el);
      return { fontFamily: cs.fontFamily, fontSize: cs.fontSize, fontWeight: cs.fontWeight };
    });
    expect(manifestoStyles.fontFamily).toContain('Be Vietnam Pro');
    expect(parseFloat(manifestoStyles.fontSize)).toBeGreaterThanOrEqual(46);
    expect(parseFloat(manifestoStyles.fontSize)).toBeLessThanOrEqual(88);

    // 2. About Statement (Be Vietnam Pro, weight 300)
    const aboutStatement = page.locator('.about-statement');
    await expect(aboutStatement).toBeVisible();
    const aboutStyles = await aboutStatement.evaluate((el) => {
      const cs = window.getComputedStyle(el);
      return { fontFamily: cs.fontFamily, fontSize: cs.fontSize, fontWeight: cs.fontWeight };
    });
    expect(aboutStyles.fontFamily).toContain('Be Vietnam Pro');
    expect(aboutStyles.fontWeight).toBe('300');
    expect(parseFloat(aboutStyles.fontSize)).toBeGreaterThanOrEqual(42);

    // 3. About Column Text (Be Vietnam Pro)
    const aboutCol = page.locator('.about-col').first();
    await expect(aboutCol).toBeVisible();
    const aboutColStyles = await aboutCol.evaluate((el) => {
      const cs = window.getComputedStyle(el);
      return { fontFamily: cs.fontFamily, fontSize: cs.fontSize };
    });
    expect(aboutColStyles.fontFamily).toContain('Be Vietnam Pro');
    expect(aboutColStyles.fontSize).toBe('13px'); // --text-caption-size

    // 4. Career Title (display-lg: 62px)
    const careerTitle = page.locator('.career-title');
    await expect(careerTitle).toBeVisible();
    const careerStyles = await careerTitle.evaluate((el) => {
      const cs = window.getComputedStyle(el);
      return { fontFamily: cs.fontFamily, fontSize: cs.fontSize };
    });
    expect(careerStyles.fontFamily).toContain('Be Vietnam Pro');
    expect(careerStyles.fontSize).toBe('62px'); // --text-display-lg-size

    // 5. Career Copy (supporting: Be Vietnam Pro, body-lg: 18px)
    const careerCopy = page.locator('.career-info-box p').first();
    await expect(careerCopy).toBeVisible();
    const careerCopyStyles = await careerCopy.evaluate((el) => {
      const cs = window.getComputedStyle(el);
      return { fontFamily: cs.fontFamily, fontSize: cs.fontSize };
    });
    expect(careerCopyStyles.fontFamily).toContain('Be Vietnam Pro');
    expect(careerCopyStyles.fontSize).toBe('18px'); // --text-body-lg-size

    // 6. Contact Title (display-xxl: 110px)
    const contactTitle = page.locator('.contact-title');
    await expect(contactTitle).toBeVisible();
    const contactStyles = await contactTitle.evaluate((el) => {
      const cs = window.getComputedStyle(el);
      return { fontFamily: cs.fontFamily, fontSize: cs.fontSize };
    });
    expect(contactStyles.fontFamily).toContain('Be Vietnam Pro');
    expect(contactStyles.fontSize).toBe('110px'); // --text-display-xxl-size

    // 7. Hero Heading (display-lg: 62px)
    const heroHeading = page.locator('.hero-heading');
    await expect(heroHeading).toBeVisible();
    const heroH1Styles = await heroHeading.evaluate((el) => {
      const cs = window.getComputedStyle(el);
      return { fontFamily: cs.fontFamily, fontSize: cs.fontSize };
    });
    expect(heroH1Styles.fontFamily).toContain('Be Vietnam Pro');
    expect(heroH1Styles.fontSize).toBe('62px');

    // 8. Hero Subheading (body-lg: 18px)
    const heroSubhead = page.locator('.hero-subheading');
    await expect(heroSubhead).toBeVisible();
    const heroSubStyles = await heroSubhead.evaluate((el) => {
      const cs = window.getComputedStyle(el);
      return { fontFamily: cs.fontFamily, fontSize: cs.fontSize };
    });
    expect(heroSubStyles.fontFamily).toContain('Be Vietnam Pro');
    expect(heroSubStyles.fontSize).toBe('18px');

    // 9. Career Year (.career-info h3)
    const careerYear = page.locator('.career-info h3').first();
    await expect(careerYear).toBeVisible();
    const careerYearStyles = await careerYear.evaluate((el) => {
      const cs = window.getComputedStyle(el);
      return { fontFamily: cs.fontFamily, fontVariantNumeric: cs.fontVariantNumeric };
    });
    expect(careerYearStyles.fontFamily).toContain('Be Vietnam Pro');
    expect(careerYearStyles.fontVariantNumeric).toBe('tabular-nums');

    // 10. Hero Wordmark (.hero-wordmark) & Manifesto Chip (.mf-chip)
    const heroWordmark = page.locator('.hero-wordmark');
    await expect(heroWordmark).toBeVisible();
    const wordmarkStyles = await heroWordmark.evaluate((el) => {
      const cs = window.getComputedStyle(el);
      return { fontFamily: cs.fontFamily, fontSize: cs.fontSize };
    });
    expect(wordmarkStyles.fontFamily).toContain('Be Vietnam Pro');
    expect(wordmarkStyles.fontSize).toBe('22px');

    // 11. Buttons / CTAs (button: 14px)
    const contactSocial = page.locator('.contact-socials a').first();
    await expect(contactSocial).toBeVisible();
    const btnStyles = await contactSocial.evaluate((el) => {
      const cs = window.getComputedStyle(el);
      return { fontFamily: cs.fontFamily, fontSize: cs.fontSize };
    });
    expect(btnStyles.fontFamily).toContain('Be Vietnam Pro');
    expect(btnStyles.fontSize).toBe('14px'); // --text-button-size

    // 12. Document Font Check
    const fontReady = await page.evaluate(async () => {
      await document.fonts.ready;
      return document.fonts.check('16px "Be Vietnam Pro"');
    });
    expect(fontReady).toBe(true);
  });

  test('matches responsive scale step-downs at mobile viewport (390px)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    // Wait for preloader and hero entrance to finish.
    await expect(page.locator('.hero-heading')).toBeVisible({ timeout: 15000 });

    // Contact Title steps down: 110px -> 32px (mobile display-xxl)
    const contactTitle = page.locator('.contact-title');
    await expect(contactTitle).toBeVisible();
    const contactStyles = await contactTitle.evaluate((el) => {
      const cs = window.getComputedStyle(el);
      return { fontSize: cs.fontSize };
    });
    expect(contactStyles.fontSize).toBe('32px'); // --text-display-xxl-size @ <=480px

    // Manifesto Choreography Track & Micro Tag (Be Vietnam Pro)
    const manifestoTag = page.locator('.mf-tag');
    await expect(manifestoTag).toBeVisible();
    const manifestoTagStyles = await manifestoTag.evaluate((el) => {
      const cs = window.getComputedStyle(el);
      return { fontFamily: cs.fontFamily, fontSize: cs.fontSize };
    });
    expect(manifestoTagStyles.fontFamily).toContain('Be Vietnam Pro');
    expect(manifestoTagStyles.fontSize).toBe('12px');

    const manifesto = page.locator('.mf-track');
    await expect(manifesto).toBeVisible();
    const manifestoStyles = await manifesto.evaluate((el) => {
      const cs = window.getComputedStyle(el);
      return { fontFamily: cs.fontFamily, fontSize: cs.fontSize };
    });
    expect(manifestoStyles.fontFamily).toContain('Be Vietnam Pro');
    expect(parseFloat(manifestoStyles.fontSize)).toBeGreaterThanOrEqual(26);
    expect(parseFloat(manifestoStyles.fontSize)).toBeLessThanOrEqual(40);

    // About Statement scales down on mobile
    const aboutStatement = page.locator('.about-statement');
    await expect(aboutStatement).toBeVisible();
    const aboutStyles = await aboutStatement.evaluate((el) => {
      const cs = window.getComputedStyle(el);
      return { fontSize: cs.fontSize, fontWeight: cs.fontWeight };
    });
    expect(aboutStyles.fontWeight).toBe('300');
    expect(parseFloat(aboutStyles.fontSize)).toBeLessThanOrEqual(36);
  });
});
