import { test, expect } from '@playwright/test';
async function ready(page, route='/#room/cabinet') {
  await page.goto(route); await page.waitForFunction(()=>window.galleryDiagnostics?.().webgl);
}
async function index(page) {
  await page.locator('#room-navigation a[href="#gallery"]').click();
  await page.locator('#open-project-index').click();
  await expect(page.locator('#text-index')).toBeVisible();
}
test('text index, project dossier, Back, and keyboard focus remain available', async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await ready(page,'/#gallery');
  await expect.poll(()=>page.evaluate(()=>galleryDiagnostics().location)).toBe('interior');
  await index(page);
  await expect(page.locator('[data-index-project]')).toHaveCount(13);
  await page.locator('[data-index-project="rocket"]').click();
  await expect(page.locator('#project-dialog')).toBeVisible();
  await expect(page.locator('#project-dossier dd')).toHaveCount(5);
  await page.goBack();
  await expect(page.locator('#project-dialog')).toBeHidden();
  await expect(page.locator('#room-navigation a[href="#gallery"]')).toBeFocused();
  expect(errors).toEqual([]);
});
test('public VoxelCraft avoids unsolicited loopback access',async({page})=>{
  const loopback=[];
  page.on('request',r=>{if(r.url().startsWith('http://127.0.0.1:4173'))loopback.push(r.url())});
  // Serve the real local app at a public origin; this verifies hostname behavior without deployment.
  await page.route('https://gallery-audit.test/**', async route=>{
    const url=new URL(route.request().url());
    const response=await page.request.get('http://127.0.0.1:5174'+url.pathname+url.search);
    await route.fulfill({response});
  });
  await page.goto('https://gallery-audit.test/#project/voxelcraft');
  await expect(page.locator('.voxelcraft-computer')).toContainText('Public deployment mode');
  await expect(page.locator('.voxelcraft-computer iframe')).toHaveCount(0);
  expect(loopback).toEqual([]);
  // The browser may still request a favicon during fixture teardown.
  await page.unrouteAll({ behavior: "ignoreErrors" });
});
for(const [width,height] of [[1440,900],[390,844]]){
  test(`map, menus and index at ${width}x${height}`,async({page})=>{
    await page.setViewportSize({width,height}); await ready(page,'/');
    await page.locator('#sky-phase').click();
    await expect.poll(()=>page.evaluate(()=>galleryDiagnostics().preferences.theme)).toBe('dark');
    await page.locator('#open-map').click();
    await page.locator('#map-rooms [data-space="optics"]').click();
    await expect.poll(()=>page.evaluate(()=>galleryDiagnostics().space)).toBe('optics');
    await index(page);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const box=await page.locator('#text-index').boundingBox();expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(width+1);
    await page.keyboard.press('Escape');
    await page.screenshot({path:`artifacts/audit/acceptance-${width}.png`});
  });
}

test('touch drag changes room view without adding a movement UI', async({browser})=>{
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  try {
    const page=await context.newPage(); await ready(page,'/#room/optics');
    await page.waitForTimeout(500);
    const before=await page.evaluate(()=>galleryDiagnostics().cameraRotation);
    const client=await context.newCDPSession(page);
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:150,y:400}]});
    for(let i=1;i<=8;i++) await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:150+i*10,y:400+i*3}]});
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await expect.poll(()=>page.evaluate(()=>galleryDiagnostics().cameraRotation[1])).not.toBe(before[1]);
  } finally { await context.close(); }
});
