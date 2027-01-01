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
  await page.locator("#scene").focus();
  await page.keyboard.down("KeyS");
  await expect.poll(async () => (await camera())[2]).toBeGreaterThan(stopped[2] + 1);
  await page.keyboard.up("KeyS");
  const knob = await page.evaluate(() => galleryDiagnostics().cabinetDoors.find(
    ({ x, y }) => x > 0 && x < innerWidth && y > 0 && y < innerHeight,
  ));
  await page.mouse.click(knob.x, knob.y);
  await expect.poll(() => page.evaluate(() => Math.abs(galleryDiagnostics().cabinetDoors[0].angle))).toBeCloseTo(1.75, 2);
  await page.screenshot({ path: "/tmp/gallery-walk-acceptance.png" });
});

test("entering reveals the working presentation without a gallery menu or attendants", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => window.galleryDiagnostics?.().webgl);
  await page.locator("#enter-room").click();
  await page.waitForFunction(() => galleryDiagnostics().location === "interior");
  await expect(page.locator("#future-board")).toBeInViewport({ ratio: 0.95, timeout: 15000 });
  await expect(page.locator('#room-navigation a[href="#gallery"], [data-attendant]')).toHaveCount(0);
  await page.locator("#slide-next").click();
  await expect(page.locator("#slide-count")).toHaveText("2 / 2");
  await page.screenshot({ path: "/tmp/entry-board.png" });
});
