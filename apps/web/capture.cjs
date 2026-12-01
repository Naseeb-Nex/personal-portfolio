const { chromium } = require("playwright");
const fs = require("fs");
const { execSync } = require("child_process");

(async () => {
  fs.mkdirSync("docs/evidence/pr-17", { recursive: true });

  const browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();
  
  const sizes = [
    [320, 568], [390, 844], [768, 1024], [1024, 768], [1280, 720], [1440, 900], [1920, 1080]
  ];

  console.log("Taking after screenshots on :5180...");
  for (const [w, h] of sizes) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto("http://127.0.0.1:5180", { waitUntil: "networkidle" });
    await page.waitForTimeout(7000);
    await page.screenshot({ path: `docs/evidence/pr-17/after-${w}x${h}.png` });
  }

  console.log("Taking pointer proof...");
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("http://127.0.0.1:5180", { waitUntil: "networkidle" });
  await page.waitForTimeout(7000);
  
  await page.mouse.move(100, 100);
  await page.waitForTimeout(800);
  await page.screenshot({ path: `docs/evidence/pr-17/pointer-tl.png` });

  await page.mouse.move(1180, 620);
  await page.waitForTimeout(800);
  await page.screenshot({ path: `docs/evidence/pr-17/pointer-br.png` });
  await browser.close();

  console.log("Taking before screenshots on temporary worktree at commit 8ab3129...");
  try {
    execSync("git worktree add /tmp/before-worktree 8ab3129", { stdio: "inherit" });
  } catch (e) {}

  console.log("Installing deps in before worktree...");
  execSync("cd /tmp/before-worktree/apps/web && npm install", { stdio: "inherit" });

  console.log("Starting before server on 5196...");
  const beforeServer = execSync("cd /tmp/before-worktree/apps/web && VITE_HOST=0.0.0.0 VITE_PORT=5196 VITE_ALLOWED_HOSTS=100.81.175.22 npm run dev > /tmp/before-5196.log 2>&1 & echo $!", { encoding: "utf8" }).trim();
  console.log("Before server PID:", beforeServer);
  await new Promise(r => setTimeout(r, 6000));

  const browser2 = await chromium.launch();
  const context2 = await browser2.newContext();
  const page2 = await context2.newPage();

  const beforeSizes = [[390, 844], [768, 1024], [1280, 720], [1920, 1080]];
  for (const [w, h] of beforeSizes) {
    await page2.setViewportSize({ width: w, height: h });
    await page2.goto("http://127.0.0.1:5196", { waitUntil: "networkidle" });
    await page2.waitForTimeout(7000);
    await page2.screenshot({ path: `docs/evidence/pr-17/before-${w}x${h}.png` });
  }
  await browser2.close();

  try {
    execSync(`kill ${beforeServer}`);
  } catch(e) {}
  try {
    execSync("git worktree remove --force /tmp/before-worktree");
  } catch(e) {}

  console.log("Evidence capture complete!");
})();
