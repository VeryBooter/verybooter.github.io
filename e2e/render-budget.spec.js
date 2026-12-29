import { test, expect } from "@playwright/test";

test("mirror ownership, idle reuse, walking, light and room eviction", async ({ page }) => {
  test.setTimeout(90000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1360, height: 700 });
  await page.goto("/#room/cabinet");
  const read = () =>
    page.evaluate(() => {
      const { mirror, rendering } = galleryDiagnostics();
      return { mirror, rendering };
    });
  const frames = async (n) =>
    page.evaluate(async (count) => {
      while (count--) await new Promise(requestAnimationFrame);
    }, n);
  await page.waitForFunction(() => window.galleryDiagnostics?.().mirror?.baked);
  await page.evaluate(() => mirrorMonitor.start(150));
  await expect.poll(async () => (await read()).mirror.cacheHits).toBeGreaterThan(5);
  const gallery = await read();
  expect(gallery.mirror.name).toBe("gallery-wall-mirror");
  expect(gallery.mirror.resolution.width).toBeLessThan(1360);
  await frames(10);
  expect((await read()).mirror.captures).toBe(gallery.mirror.captures);
  const knob = await page.evaluate(() => galleryDiagnostics().cabinetDoors[0]);
  await page.mouse.click(knob.x, knob.y);
  await expect.poll(async () => (await read()).mirror.captures).toBeGreaterThan(gallery.mirror.captures);
  const go = async (room) => {
    await page.evaluate((id) => (location.hash = "room/" + id), room);
    await page.waitForFunction((id) => galleryDiagnostics().space === id, room);
  };
  await go("optics");
  await page.waitForFunction(() => galleryDiagnostics().rendering.skipped > 15);
  const idle = await read();
  expect(idle.mirror.name).toBe("optics-mirror");
  expect(idle.rendering.sunIntensity).toBeGreaterThan(0);
  expect(idle.rendering.architecture.primitives).toBeGreaterThan(500);
  expect(idle.mirror.duplicates).toBeGreaterThan(0);
  expect(idle.rendering.transmissionPasses).toBeGreaterThan(0);
  await frames(12);
  expect((await read()).rendering.renders).toBe(idle.rendering.renders);
  await page.locator("#scene").focus();
  await page.keyboard.down("d");
  await frames(7);
  await page.keyboard.up("d");
  const moving = await read();
  expect(moving.rendering.shadowPasses).toBe(idle.rendering.shadowPasses);
  const updates = moving.mirror.captures - idle.mirror.captures;
  expect(updates).toBeGreaterThan(1);
  expect(updates).toBeLessThanOrEqual(moving.rendering.renders - idle.rendering.renders);
  await page.locator("#sky-phase").click();
  await expect.poll(async () => (await read()).rendering.sunIntensity).toBe(0);
  const night = await read();
  expect(night.rendering.shadowPasses).toBe(moving.rendering.shadowPasses);
  await page.locator("#sky-phase").click();
  await expect
    .poll(async () => (await read()).rendering.shadowPasses)
    .toBeGreaterThan(night.rendering.shadowPasses);
  expect(night.mirror.captures).toBeGreaterThan(moving.mirror.captures);
  await go("sailbot");
  expect((await read()).mirror).toBeNull();
  await go("optics");
  await page.waitForFunction(() => galleryDiagnostics().rendering.skipped > 15);
  const revisit = await read();
  expect(revisit.mirror.baked).toBe(true);
  expect(revisit.mirror.captures).toBeLessThan(moving.mirror.captures);
  expect(revisit.rendering.textures).toBeLessThanOrEqual(idle.rendering.textures);
  await page.evaluate(() => (location.hash = "gallery"));
  await page.waitForFunction(
    () => galleryDiagnostics().mirror?.name === "gallery-wall-mirror" && galleryDiagnostics().mirror.baked,
  );
  expect((await read()).rendering.geometries).toBeLessThan(revisit.rendering.geometries);
  console.log("Render Room", JSON.stringify(idle.rendering));
  await page.evaluate(() => mirrorMonitor.stop());
  expect(errors).toEqual([]);
});
