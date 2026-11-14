import { test, expect } from "@playwright/test";
const ready = async (page, path) => {
  await page.goto(path);
  await page.waitForFunction(() => window.galleryDiagnostics?.().webgl);
};
test("SailBot goes through a Benedum reveal and third-floor zoom", async ({
  page,
}) => {
  await ready(page, "/#room/benedum");
  await page.waitForTimeout(700);
  await page.clock.install();
  await page.locator("#enter-sailbot").click();
  await page.clock.runFor(50);
  expect(await page.evaluate(() => galleryDiagnostics().sailbotTravel)).toBe(
    "benedum-reveal",
  );
  await page.clock.runFor(300);
  expect(await page.evaluate(() => galleryDiagnostics().sailbotTravel)).toBe(
    "zooming-to-third-floor",
  );
  await page.clock.runFor(270);
  expect(await page.evaluate(() => galleryDiagnostics().sailbotTravel)).toBe(
    "entering-third-floor",
  );
  const position = await page.evaluate(
    () => galleryDiagnostics().cameraPosition,
  );
  expect(position[1]).toBeCloseTo(3.1, 1);
  await page.clock.runFor(60);
  expect(await page.evaluate(() => galleryDiagnostics().space)).toBe("sailbot");
});
test("Light Room renders three live studies and game development replaces Bellefield", async ({
  page,
}) => {
  await ready(page, "/#room/optics");
  await page.locator("#space-panel summary").click();
  for (const [name, mode] of [
    ["Wave interference", 0],
    ["Gravitational lensing", 1],
    ["Julia fractal", 2],
  ]) {
    await page.getByRole("button", { name, exact: true }).click();
    expect(await page.evaluate(() => galleryDiagnostics().renderStudy)).toBe(
      mode,
    );
  }
  await ready(page, "/#room/desk");
  await expect(page.locator("#space-title")).toHaveText("Game Development");
  await page.screenshot({
    path: "artifacts/browser/screenshots/game-development-desk.png",
  });
});
test("museum art cinema plays Lens Dwellers and pauses on leaving", async ({
  page,
}) => {
  await ready(page, "/#room/art");
  await page
    .locator("#room-destinations button")
    .filter({ hasText: "Cinema" })
    .click();
  await page.locator("#play-film").click();
  await expect
    .poll(() => page.locator("#film-video").evaluate((v) => v.currentTime))
    .toBeGreaterThan(0.25);
  expect(
    await page.evaluate(() => galleryDiagnostics().cinemaScreenVideo),
  ).toBe(true);
  await page.locator("#open-map").click();
  await page.locator('[data-space="gallery"]').click();
  await page.locator("#map-enter").click();
  expect(await page.locator("#film-video").evaluate((v) => v.paused)).toBe(
    true,
  );
});
test("Escape closes the map and lighting controls; normal page text remains selectable", async ({
  page,
}) => {
  await ready(page, "/");
  await page.locator("#open-map").click();
  await page.keyboard.press("Escape");
  await expect(page.locator("#house-map")).toBeHidden();
  await page.locator(".settings-toggle").click();
  await page.keyboard.press("Escape");
  await expect(page.locator("#atmosphere")).not.toHaveClass(/open/);
  const b = await page.locator(".intro-copy .intro-body").first().boundingBox();
  await page.mouse.move(b.x + 2, b.y + 4);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width - 2, b.y + b.height - 3, { steps: 12 });
  await page.mouse.up();
  expect(await page.evaluate(() => getSelection().toString())).toContain(
    "physics",
  );
});
