import { test, expect } from "@playwright/test";

test("both physical cabinet knobs toggle doors and the boat enters SailBot hall", async ({ page }) => {
  await page.goto("/#room/cabinet");
  await page.waitForFunction(() => window.galleryDiagnostics?.().webgl);
  await page.waitForTimeout(1000);
  expect(await page.evaluate(() => galleryDiagnostics().availableRooms)).not.toContain("workshop");
  for (const sign of [-1, 1]) {
    for (const angle of [1.75, 0]) {
      const knob = await page.evaluate(sign => galleryDiagnostics().cabinetDoors.find(door => door.sign === sign), sign);
      await page.mouse.click(knob.x, knob.y);
      await expect.poll(() => page.evaluate(() => Math.abs(galleryDiagnostics().cabinetDoors[0].angle))).toBeCloseTo(angle, 2);
    }
  }
  // Activate the same callback used by the 3D boat's raycast.
  await page.locator('[data-project="sailbot"]').evaluate(button => button.click());
  await expect.poll(() => page.evaluate(() => galleryDiagnostics().space)).toBe("sailbot");
  await expect(page).toHaveURL(/#room\/sailbot$/);
  await expect(page.locator("#project-dialog")).not.toBeVisible();
});

test("VoxelCraft transition finishes at 2500 ms and the computer unloads on close", async ({ page }) => {
  await page.goto("/#room/cabinet");
  await page.waitForFunction(() => window.galleryDiagnostics?.().webgl);
  await page.clock.install();
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 1000)));
  await page.locator('[data-project="voxelcraft"]').evaluate(button => button.click());
  await page.clock.fastForward(2499);
  expect(await page.evaluate(() => galleryDiagnostics().state)).toBe("transition");
  await page.clock.fastForward(2);
  expect(await page.evaluate(() => galleryDiagnostics().state)).toBe("detail");
  await expect(page.locator('.voxelcraft-computer iframe')).toHaveAttribute("src", "http://127.0.0.1:4173");
  await page.locator("#close-detail").click();
  await expect(page.locator('.voxelcraft-computer iframe')).toHaveCount(0);
});
