import { test, expect } from "@playwright/test";
async function ready(page, path = "/") {
  await page.goto(path);
  await page.waitForFunction(() => window.galleryDiagnostics?.().webgl);
}
async function enter(page, id) {
  await page.locator("#open-map").click();
  await page.locator(`[data-space="${id}"]`).click();
  await page.locator("#map-enter").click();
  await expect
    .poll(() => page.evaluate(() => galleryDiagnostics().space))
    .toBe(id);
}
for (const [name, width, height] of [
  ["desktop", 1440, 900],
  ["tablet", 820, 1180],
  ["phone", 390, 844],
]) {
  test(`${name}: image map previews before entry and keeps a single viewport`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await ready(page);
    await expect(page.locator("#entrance")).toBeHidden();
    await expect(page.locator('a[href*="personal-website"]')).toHaveCount(0);
    await page.locator("#open-map").click();
    await expect(page.locator("#map-rooms button")).toHaveCount(7);
    expect(
      await page
        .locator("#map-rooms img")
        .evaluateAll((images) =>
          images.every((i) => i.complete && i.naturalWidth > 0),
        ),
    ).toBe(true);
    await page.locator('[data-space="museum"]').click();
    expect(await page.evaluate(() => galleryDiagnostics().location)).toBe(
      "courtyard",
    );
    await expect(page.locator("#map-preview-image")).toBeVisible();
    await page.locator("#map-enter").click();
    await expect
      .poll(() => page.evaluate(() => galleryDiagnostics().space))
      .toBe("museum");
    await expect(page.locator("#room-motto")).toHaveText(
      "Everything has a story.",
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollHeight),
    ).toBe(height);
    await page.screenshot({
      path: `artifacts/browser/screenshots/${name}-curated-museum.png`,
    });
  });
}
test("public routes cannot enter or redirect to the personal warehouse", async ({
  page,
}) => {
  await ready(page, "/#room/workshop");
  expect(new URL(page.url()).pathname).toBe("/");
  expect(await page.evaluate(() => galleryDiagnostics().space)).not.toBe(
    "workshop",
  );
  await page.locator("#open-map").click();
  await expect(page.locator('[data-space="workshop"]')).toHaveCount(0);
  await ready(page, "/personal-website/");
  await page.locator("#open-map").click();
  await expect(page.locator('[data-space="workshop"]')).toBeVisible();
  await expect(page.locator('[data-space="cinema"]')).toHaveCount(0);
});
test("personal projects uses a large podium button without cabinet or attendants", async ({
  page,
}) => {
  await ready(page, "/#room/projects");
  await expect
    .poll(() => page.evaluate(() => galleryDiagnostics().bigButton))
    .toBe(true);
  await expect(page.locator("#doors")).toBeHidden();
  await expect(page.locator(".attendant-options")).toBeHidden();
  await expect(page.getByText("Bulletin board", { exact: true })).toHaveCount(
    0,
  );
  await page.locator("#space-panel summary").click();
  await page
    .getByRole("button", { name: "Open VoxelCraft", exact: true })
    .click();
  await expect(page.locator("#project-dialog")).toBeVisible();
  await expect(page.locator("#detail-title")).toHaveText("VoxelCraft");
  await expect(page.locator("#placeholder-label")).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(page.locator("#project-dialog")).toBeHidden();
});
test("museum has Concepts, Work, Art and the requested project groups", async ({
  page,
}) => {
  await ready(page, "/#room/museum");
  await expect(page.locator("#room-destinations button")).toHaveCount(3);
  await page
    .locator("#room-destinations button")
    .filter({ hasText: "Work" })
    .click();
  await page.locator("#space-panel summary").click();
  for (const title of ["SailBot", "Kichua", "SOAR", "Drone"])
    await expect(
      page.locator("#space-objects button").getByText(title, { exact: true }),
    ).toBeVisible();
  await page
    .locator("#space-objects button")
    .filter({ hasText: "SOAR" })
    .click();
  await expect(page.locator("#project-dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await ready(page, "/#room/art");
  if (!(await page.locator("#space-panel details").evaluate((el) => el.open)))
    await page.locator("#space-panel summary").click();
  for (const title of ["Merry-Men", "Indie Game", "House"])
    await expect(
      page.locator("#space-objects button").getByText(title, { exact: true }),
    ).toBeVisible();
  await expect(
    page.locator("#room-destinations button").filter({ hasText: "Cinema" }),
  ).toBeVisible();
});
test("face drawing opens in 220ms and any click or Escape dismisses it", async ({
  page,
}) => {
  await ready(page, "/#room/gallery");
  await page.locator("#space-panel summary").click();
  const drawing = page.getByRole("button", {
    name: "Face drawing",
    exact: true,
  });
  await drawing.click();
  await expect(page.locator("#artwork-dialog")).toBeVisible();
  await expect(page.locator("#artwork-image")).toHaveCSS(
    "animation-duration",
    "0.22s",
  );
  await page.mouse.click(5, 5);
  await expect(page.locator("#artwork-dialog")).toBeHidden();
  await drawing.click();
  await page.keyboard.press("Escape");
  await expect(page.locator("#artwork-dialog")).toBeHidden();
});
test("Proposals finishes its camera turn in less than 700ms", async ({
  page,
}) => {
  await ready(page, "/#room/projects");
  await page.clock.install();
  await page.getByRole("button", { name: "Proposals ↻", exact: true }).click();
  await page.clock.runFor(680);
  expect(await page.evaluate(() => galleryDiagnostics().viewAnimating)).toBe(
    false,
  );
  await expect(page.locator("#future-board")).toBeVisible();
  await page.locator("#slide-next").click();
  await expect(page.locator("#slide-count")).toHaveText("2 / 2");
});

test("old room links and direct project links land in their replacement displays", async ({
  page,
}) => {
  await ready(page, "/#room/bellefield");
  await expect(page.locator("#space-title")).toHaveText("Game Development");
  await ready(page, "/#room/cabinet");
  await expect(page.locator("#space-title")).toHaveText("Personal Projects");
  await page.goto("about:blank");
  await ready(page, "/#project/voxelcraft");
  await expect(page.locator("#project-dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  expect(await page.evaluate(() => galleryDiagnostics().space)).toBe(
    "projects",
  );
});
