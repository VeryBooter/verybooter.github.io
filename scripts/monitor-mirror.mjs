import { chromium } from "@playwright/test";

const url = process.argv[2] || "http://127.0.0.1:4178/#gallery";
const seconds = Math.min(600, Math.max(1, Number(process.argv[3]) || 10));
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || "chrome" });
try {
  const page = await browser.newPage();
  await page.goto(url);
  await page.waitForFunction(() => window.galleryDiagnostics?.().webgl);
  await page.locator('#room-navigation a[href="#gallery"]').click();
  await page.locator('#gallery-menu button[data-room-view="cabinet"]').click();
  await page.waitForFunction(() => window.galleryDiagnostics().entryProgress === 1);
  await page.evaluate(() => window.mirrorMonitor.start());
  for (let second = 0; second < seconds; second++) {
    await page.waitForTimeout(1000);
    const sample = await page.evaluate(() => ({
      timestamp: new Date().toISOString(),
      ...window.mirrorMonitor.snapshot(),
    }));
    process.stdout.write(JSON.stringify(sample) + "\n");
  }
} finally {
  await browser.close();
}
