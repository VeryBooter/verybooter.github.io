import { test, expect } from "@playwright/test";

test("gallery walking respects cabinet collision, dialogs, and cabinet clicks", async ({ page }) => {
  await page.goto("/#room/cabinet");
  await page.waitForFunction(() => window.galleryDiagnostics?.().location === "interior");
  await page.waitForTimeout(800);
  const camera = () => page.evaluate(() => galleryDiagnostics().cameraPosition);
  const initial = await camera();
  await page.locator("#scene").focus();
  await page.keyboard.down("KeyW");
  await page.waitForTimeout(650);
  await page.keyboard.up("KeyW");
  expect((await camera())[2]).toBeLessThan(initial[2] - 1);
  await page.keyboard.down("KeyW");
  await page.waitForTimeout(2200);
  await page.keyboard.up("KeyW");
  expect((await camera())[2]).toBeGreaterThan(-24.01);
  const stopped = await camera();
  await page.evaluate(() => document.querySelector("#project-dialog").showModal());
  await page.keyboard.down("KeyD");
  await page.waitForTimeout(400);
  await page.keyboard.up("KeyD");
  expect(await camera()).toEqual(stopped);
  await page.evaluate(() => document.querySelector("#project-dialog").close());
  const knob = await page.evaluate(() => galleryDiagnostics().cabinetDoors[0]);
  await page.mouse.click(knob.x, knob.y);
  await expect.poll(() => page.evaluate(() => Math.abs(galleryDiagnostics().cabinetDoors[0].angle))).toBeCloseTo(1.75, 2);
  await page.screenshot({ path: "/tmp/gallery-walk-acceptance.png" });
});
