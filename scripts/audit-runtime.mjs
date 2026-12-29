import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
const base = process.env.AUDIT_URL || 'http://127.0.0.1:4178';
const label = process.argv[2] || 'sample';
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
const results = [];
try {
  for (let trial = 0; trial < 3; trial++) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(base + '/#room/cabinet');
    await page.waitForFunction(() => window.galleryDiagnostics?.().webgl);
    for (const room of ['cabinet', 'optics']) {
      if (room !== 'cabinet') await page.evaluate(() => location.hash = '#room/optics');
      await page.waitForTimeout(1500);
      const metrics = await page.evaluate(() => new Promise(resolve => {
        const samples = []; let previous; const start = performance.now();
        function frame(now) {
          if (previous) samples.push(now - previous); previous = now;
          if (now - start < 2000) return requestAnimationFrame(frame);
          const gl = document.querySelector('#scene').getContext('webgl2');
          const ext = gl.getExtension('WEBGL_debug_renderer_info');
          const sorted = [...samples].sort((a,b) => a-b);
          const d = galleryDiagnostics();
          resolve({ samples, medianMs: sorted[Math.floor(sorted.length*.5)], p95Ms: sorted[Math.floor(sorted.length*.95)],
            mainLoopFps: d.averageFps, mirror: d.mirror, rendering: d.rendering, drawCallsLastFrame: d.drawCalls, trianglesLastFrame: d.triangles,
            gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unavailable',
            jsHeap: performance.memory?.usedJSHeapSize ?? null,
            resources: performance.getEntriesByType('resource').map(r => ({url:r.name,transferBytes:r.transferSize,decodedBytes:r.decodedBodySize})) });
        } requestAnimationFrame(frame);
      }));
      results.push({trial, room, ...metrics, errors:[...errors]});
    }
    await page.close();
  }
} finally { await browser.close(); }
await mkdir('artifacts/audit', {recursive:true});
await writeFile(`artifacts/audit/performance-${label}.json`, JSON.stringify({
  label, viewport:[1440,900], deviceScaleFactor:1, mode:'headless Chrome; no CPU/GPU throttling; not real-device acceptance', results
},null,2));
console.log(results.map(({trial,room,medianMs,p95Ms,gpu})=>({trial,room,medianMs,p95Ms,gpu})));
