const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const SITES = [
  // Award-winning / Design-Engineer portfolios
  {
    id: 'AW-01',
    name: 'Dennis Snellenberg',
    role: 'Freelance Designer & Developer',
    url: 'https://dennissnellenberg.com/',
    slug: 'dennis-snellenberg',
    category: 'Award-winning / Design-Engineer',
    award: 'Awwwards Site of the Year Nominee, Independent of the Year'
  },
  {
    id: 'AW-02',
    name: 'Emil Kowalski',
    role: 'Design Engineer',
    url: 'https://emilkowal.ski/',
    slug: 'emil-kowalski',
    category: 'Award-winning / Design-Engineer',
    award: 'Godly / Siteinspire featured design engineer'
  },
  {
    id: 'AW-03',
    name: 'Paco Coursey',
    role: 'Design Engineer',
    url: 'https://paco.me/',
    slug: 'paco-coursey',
    category: 'Award-winning / Design-Engineer',
    award: 'Linear / Vercel ecosystem benchmark'
  },
  {
    id: 'AW-04',
    name: 'Rauno Freiberg',
    role: 'Staff Design Engineer (Vercel)',
    url: 'https://rauno.me/',
    slug: 'rauno-freiberg',
    category: 'Award-winning / Design-Engineer',
    award: 'Awwwards / Siteinspire featured craft portfolio'
  },
  {
    id: 'AW-05',
    name: 'Brian Lovin',
    role: 'Product Designer & Software Engineer',
    url: 'https://brianlovin.com/',
    slug: 'brian-lovin',
    category: 'Award-winning / Design-Engineer',
    award: 'Widely cited design-engineering portfolio'
  },
  {
    id: 'AW-06',
    name: 'Pedro Duarte',
    role: 'Design Engineer (Radix / Modulz)',
    url: 'https://ped.ro/',
    slug: 'pedro-duarte',
    category: 'Award-winning / Design-Engineer',
    award: 'Leading design-systems & engineering portfolio'
  },
  {
    id: 'AW-07',
    name: 'Bruno Simon',
    role: 'Creative Developer',
    url: 'https://bruno-simon.com/',
    slug: 'bruno-simon',
    category: 'Award-winning / 3D WebGL',
    award: 'Awwwards Site of the Year 2019, FWA of the Day'
  },
  {
    id: 'AW-08',
    name: 'Harikrishnan R',
    role: 'Machine Learning Engineer',
    url: 'https://harikrishnan.dev/',
    slug: 'harikrishnan',
    category: 'Award-winning / AI-ML Engineer',
    award: 'Awwwards Honorable Mention (Machine Learning Engineer portfolio)'
  },
  {
    id: 'AW-09',
    name: 'Wassim Nasr',
    role: 'Conversational AI / Creative Developer',
    url: 'https://wassimnasr.com/',
    slug: 'wassim-nasr',
    category: 'Award-winning / AI-Native',
    award: 'Awwwards Nominee (A Portfolio You Can Talk To)'
  },
  {
    id: 'AW-10',
    name: 'Sean Currlin',
    role: 'AI / Product Engineer',
    url: 'https://seancurrlin.com/',
    slug: 'sean-currlin',
    category: 'Award-winning / AI-Product Engineer',
    award: 'Awwwards Nominee'
  },
  // AI / ML Engineer / Research Engineer Authorities
  {
    id: 'AI-01',
    name: 'Andrej Karpathy',
    role: 'AI Researcher & Educator (ex-Tesla AI Director, ex-OpenAI)',
    url: 'https://karpathy.ai/',
    slug: 'andrej-karpathy',
    category: 'AI Engineer Authority',
    award: 'World-renowned AI researcher / educator'
  },
  {
    id: 'AI-02',
    name: 'Chip Huyen',
    role: 'AI/ML Systems Engineer & Author',
    url: 'https://huyenchip.com/',
    slug: 'chip-huyen',
    category: 'AI Engineer Authority',
    award: 'Author "Designing Machine Learning Systems", Voltron Data'
  },
  {
    id: 'AI-03',
    name: 'Lilian Weng',
    role: 'VP of Research / Head of Safety Systems (ex-OpenAI)',
    url: 'https://lilianweng.github.io/',
    slug: 'lilian-weng',
    category: 'AI Researcher Authority',
    award: 'Author Lil\'Log (gold standard LLM/RL notes)'
  },
  {
    id: 'AI-04',
    name: 'Eugene Yan',
    role: 'Member of Technical Staff (Anthropic)',
    url: 'https://eugeneyan.com/',
    slug: 'eugene-yan',
    category: 'AI Engineer Authority',
    award: 'Top AI systems writer & practitioner (evals, agents)'
  },
  {
    id: 'AI-05',
    name: 'Hamel Husain',
    role: 'AI Engineer & Evals Consultant',
    url: 'https://hamel.dev/',
    slug: 'hamel-husain',
    category: 'AI Engineer Authority',
    award: 'Leading AI engineering consultant (ex-GitHub, ex-DataRobot)'
  },
  {
    id: 'AI-06',
    name: 'Simon Willison',
    role: 'AI Tooling Builder & Open Source Pioneer',
    url: 'https://simonwillison.net/',
    slug: 'simon-willison',
    category: 'AI Engineer Authority',
    award: 'Creator Datasette, prolific AI practitioner'
  }
];

const SHOTS_DIR = path.resolve(__dirname, '../research/portfolio-formats/shots');
if (!fs.existsSync(SHOTS_DIR)) {
  fs.mkdirSync(SHOTS_DIR, { recursive: true });
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  const results = [];

  for (const site of SITES) {
    console.log(`\n========================================\nProcessing [${site.id}] ${site.name} (${site.url})...`);
    const siteData = { ...site, sections: [], headings: [], nav: [], ctas: [], metrics: [], tools: [] };

    try {
      // 1. Desktop 1440x900
      const desktopCtx = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
      });
      const page = await desktopCtx.newPage();

      try {
        await page.goto(site.url, { waitUntil: 'domcontentloaded', timeout: 20000 });
        await page.waitForTimeout(2000); // allow hydration/animations
      } catch (err) {
        console.warn(`Timeout/error loading ${site.url}:`, err.message);
      }

      siteData.pageTitle = await page.title();

      // Screenshot Hero (1440x900)
      const heroPath = path.join(SHOTS_DIR, `${site.slug}-hero-1440.png`);
      await page.screenshot({ path: heroPath });
      siteData.heroScreenshot = heroPath;
      siteData.heroScreenshotSize = fs.statSync(heroPath).size;

      // Screenshot Full Page (1440x900)
      const fullPath = path.join(SHOTS_DIR, `${site.slug}-full-1440.png`);
      try {
        await page.screenshot({ path: fullPath, fullPage: true, timeout: 15000 });
        siteData.fullScreenshot = fullPath;
        siteData.fullScreenshotSize = fs.statSync(fullPath).size;
      } catch (e) {
        console.warn(`Full page screenshot failed for ${site.name}:`, e.message);
        // Fallback to regular viewport screenshot
        siteData.fullScreenshot = heroPath;
      }

      // Analyze DOM structure & content
      const domAnalysis = await page.evaluate(() => {
        // Find nav links
        const navLinks = Array.from(document.querySelectorAll('header a, nav a, [role="navigation"] a'))
          .map(a => a.textContent.trim())
          .filter(t => t.length > 0 && t.length < 40);

        // Find headings in document order
        const headings = Array.from(document.querySelectorAll('h1, h2, h3'))
          .map(h => ({
            tag: h.tagName.toLowerCase(),
            text: h.textContent.trim().replace(/\s+/g, ' ')
          }))
          .filter(h => h.text.length > 0 && h.text.length < 150);

        // Find semantic sections or landmarks
        const sections = Array.from(document.querySelectorAll('section, main > div, article'))
          .map(s => {
            const heading = s.querySelector('h1, h2, h3, h4');
            const ariaLabel = s.getAttribute('aria-label') || s.getAttribute('id') || s.className;
            return {
              heading: heading ? heading.textContent.trim() : null,
              label: ariaLabel || 'unlabeled'
            };
          })
          .filter(s => s.heading || (s.label && s.label !== 'unlabeled'));

        // Find buttons / CTAs
        const ctas = Array.from(document.querySelectorAll('button, a.button, a.btn, a[class*="cta"], a[class*="button"]'))
          .map(b => b.textContent.trim().replace(/\s+/g, ' '))
          .filter(t => t.length > 1 && t.length < 50);

        // Extract body text snippet
        const bodySnippet = document.body.innerText.slice(0, 3000);

        return {
          navLinks: Array.from(new Set(navLinks)).slice(0, 10),
          headings: headings.slice(0, 20),
          sections: sections.slice(0, 15),
          ctas: Array.from(new Set(ctas)).slice(0, 8),
          bodySnippet
        };
      });

      siteData.nav = domAnalysis.navLinks;
      siteData.headings = domAnalysis.headings;
      siteData.sections = domAnalysis.sections;
      siteData.ctas = domAnalysis.ctas;
      siteData.bodySnippet = domAnalysis.bodySnippet;

      await desktopCtx.close();

      // 2. Mobile 390x844
      const mobileCtx = await browser.newContext({
        viewport: { width: 390, height: 844 },
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
      });
      const mobilePage = await mobileCtx.newPage();
      try {
        await mobilePage.goto(site.url, { waitUntil: 'domcontentloaded', timeout: 20000 });
        await mobilePage.waitForTimeout(2000);
      } catch (err) {
        console.warn(`Timeout loading mobile ${site.url}`);
      }

      const mobilePath = path.join(SHOTS_DIR, `${site.slug}-mobile-390.png`);
      await mobilePage.screenshot({ path: mobilePath });
      siteData.mobileScreenshot = mobilePath;
      siteData.mobileScreenshotSize = fs.statSync(mobilePath).size;

      await mobileCtx.close();
      console.log(`✓ Completed [${site.id}] ${site.name}: Hero (${siteData.heroScreenshotSize}b), Full (${siteData.fullScreenshotSize}b), Mobile (${siteData.mobileScreenshotSize}b)`);

    } catch (err) {
      console.error(`Error processing ${site.name}:`, err);
      siteData.error = err.message;
    }

    results.push(siteData);
  }

  await browser.close();

  const outPath = path.resolve(__dirname, '../research/portfolio-formats/sites-analysis.json');
  fs.writeFileSync(outPath, JSON.stringify(results, null, 2));
  console.log(`\nAll done! Analysis written to ${outPath}`);
})();
