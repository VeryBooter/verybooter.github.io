import { test, expect } from "@playwright/test";
test("proposal room mirror settles without repeated idle captures", async ({
  page,
}) => {
  await page.goto("/");
  await page.waitForFunction(() => window.galleryDiagnostics?.().webgl);
  await page.getByRole("button", { name: "Proposals ↻", exact: true }).click();
  await page.waitForFunction(() => {
    const d = galleryDiagnostics();
    return (
      d.location === "interior" &&
      d.mirror.baked &&
      !d.mirror.dirty &&
      d.mirror.pendingFace === 0
    );
  });
  const before = await page.evaluate(
    () => galleryDiagnostics().mirror.facesRendered,
  );
  await page.waitForTimeout(1200);
  expect(
    await page.evaluate(() => galleryDiagnostics().mirror.facesRendered),
  ).toBe(before);
});
