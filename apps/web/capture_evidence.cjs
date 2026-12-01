const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const outDir = path.join(process.cwd(), '../../docs', 'evidence', 'pr-17');
fs.mkdirSync(outDir, { recursive: true });

async function run() {
  const browser = await chromium.launch({ headless: true });

  // 1. Capture AFTER shots from :5180
  console.log('Capturing AFTER shots from :5180...');
  const page = await browser.newPage();
  
  const viewports = [
    { w: 320, h: 568, name: 'after-320x568.png' },
    { w: 390, h: 844, name: 'after-390x844.png' },
    { w: 768, h: 1024, name: 'after-768x1024.png' },
    { w: 1024, h: 768, name: 'after-1024x768.png' },
    { w: 1280, h: 720, name: 'after-1280x720.png' },
    { w: 1440, h: 900, name: 'after-1440x900.png' },
    { w: 1920, h: 1080, name: 'after-1920x1080.png' },
  ];

  for (const vp of viewports) {
    await page.setViewportSize({ width: vp.w, height: vp.h });
    await page.goto('http://127.0.0.1:5180/', { waitUntil: 'networkidle' });
    await page.waitForSelector('.preloader-overlay', { state: 'detached', timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(outDir, vp.name) });
    console.log(`Captured ${vp.name}`);
  }

  // Pointer tracking at 1280x720
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('http://127.0.0.1:5180/', { waitUntil: 'networkidle' });
  await page.waitForSelector('.preloader-overlay', { state: 'detached', timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(2000);

  await page.mouse.move(100, 100);
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(outDir, 'pointer-tl.png') });

  await page.mouse.move(1180, 620);
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(outDir, 'pointer-br.png') });
  console.log('Captured pointer screenshots');

  // 2. BEFORE shots from temporary worktree at commit 8ab3129
  console.log('Setting up before worktree at 8ab3129...');
  const { execSync } = require('child_process');
  const tempWorktreeDir = path.join(process.cwd(), '../../.tmp-before-worktree');
  try {
    execSync(`git worktree add ${tempWorktreeDir} 8ab3129`, { stdio: 'inherit' });
    execSync(`cd ${tempWorktreeDir}/apps/web && npm install --no-save`, { stdio: 'inherit' });
    
    // Start dev server on port 5196 in background
    console.log('Starting dev server on port 5196...');
    const serverProcess = require('child_process').spawn('npx', ['vite', '--host', '0.0.0.0', '--port', '5196'], {
      cwd: path.join(tempWorktreeDir, 'apps/web'),
      env: { ...process.env, PORT: '5196' },
      detached: true,
      stdio: 'ignore'
    });
    serverProcess.unref();

    // Wait for server to be ready
    await new Promise(r => setTimeout(r, 4000));

    const beforeViewports = [
      { w: 390, h: 844, name: 'before-390x844.png' },
      { w: 768, h: 1024, name: 'before-768x1024.png' },
      { w: 1280, h: 720, name: 'before-1280x720.png' },
      { w: 1920, h: 1080, name: 'before-1920x1080.png' },
    ];

    for (const vp of beforeViewports) {
      await page.setViewportSize({ width: vp.w, height: vp.h });
      await page.goto('http://127.0.0.1:5196/', { waitUntil: 'networkidle' });
      await page.waitForSelector('.preloader-overlay', { state: 'detached', timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(2000);
      await page.screenshot({ path: path.join(outDir, vp.name) });
      console.log(`Captured before ${vp.name}`);
    }

    // Kill process on port 5196
    execSync(`lsof -t -i:5196 | xargs kill -9`, { stdio: 'ignore' });
  } catch (e) {
    console.error('Error in before capture:', e);
  } finally {
    try {
      execSync(`git worktree remove --force ${tempWorktreeDir}`, { stdio: 'inherit' });
    } catch (e) {}
  }

  await browser.close();
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
