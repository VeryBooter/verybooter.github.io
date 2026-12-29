// Counts are per top-level frame, including nested render passes.
// GPU queries are asynchronous and only run during opt-in sampling.
export function createRenderMonitor(renderer, sun) {
  const gl = renderer.getContext();
  const ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
  const pending = [],
    transmission = new Set(),
    intervals = [];
  const info = renderer.info;
  info.autoReset = false;
  const setTarget = renderer.setRenderTarget;
  let activeMirror;
  let running = false,
    drawing = false,
    query,
    start,
    room,
    previous;
  const totals = {
    ticks: 0,
    renders: 0,
    skipped: 0,
    shadowPasses: 0,
    transmissionPasses: 0,
    reflections: 0,
  };
  const last = { gpuMs: null, gpuFrameId: null, cpuSubmissionMs: null, cpuTickMs: null };
  const recent = [];
  // Three r180 creates a mipmapped multisample target per transmission camera.
  // Count the first binding of each target in a frame, not restorations after recursion.
  const bound = new Set();
  renderer.setRenderTarget = function (target, ...args) {
    if (drawing && target && !bound.has(target)) {
      bound.add(target);
      if (target === sun.shadow.map) last.shadowPasses++;
      if (target.texture.generateMipmaps && target.samples && !target.resolveDepthBuffer) {
        transmission.add(target);
        last.transmissionPasses++;
      }
    }
    const result = setTarget.call(this, target, ...args);
    if (running && drawing && activeMirror && target === activeMirror.getRenderTarget()) {
      const stats = activeMirror.userData.stats;
      // Only probe on allocation or when sampling starts, never read back pixels.
      if (
        stats.framebufferStatus == null ||
        stats.resolution.width !== target.width ||
        stats.resolution.height !== target.height
      ) {
        const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
        stats.framebufferStatus = status === gl.FRAMEBUFFER_COMPLETE ? "complete" : status;
      }
    }
    return result;
  };
  function clearQueries() {
    for (const item of pending) gl.deleteQuery(item.query);
    pending.length = 0;
  }
  function poll() {
    if (!pending.length) return;
    if (gl.getParameter(ext.GPU_DISJOINT_EXT)) {
      clearQueries();
      last.gpuMs = last.gpuFrameId = null;
      return;
    }
    while (pending.length && gl.getQueryParameter(pending[0].query, gl.QUERY_RESULT_AVAILABLE)) {
      const item = pending.shift();
      last.gpuMs = gl.getQueryParameter(item.query, gl.QUERY_RESULT) / 1e6;
      last.gpuFrameId = item.frame;
      gl.deleteQuery(item.query);
    }
  }
  function prune(now) {
    while (recent.length && recent[0].at <= now - 1000) recent.shift();
  }
  return {
    totals,
    enable(value) {
      running = value;
      if (!value) clearQueries();
    },
    tick(now) {
      totals.ticks++;
      if (previous !== undefined && now > previous) {
        intervals.push(now - previous);
        if (intervals.length > 180) intervals.shift();
      }
      previous = now;
      poll();
    },
    begin(mirror) {
      activeMirror = mirror;
      info.reset();
      bound.clear();
      last.shadowPasses = last.transmissionPasses = 0;
      start = performance.now();
      if (running && ext && pending.length < 8 && !gl.getQuery(ext.TIME_ELAPSED_EXT, gl.CURRENT_QUERY)) {
        query = gl.createQuery();
        if (query) gl.beginQuery(ext.TIME_ELAPSED_EXT, query);
      }
      drawing = true;
    },
    end(reflections) {
      drawing = false;
      activeMirror = null;
      if (query) {
        gl.endQuery(ext.TIME_ELAPSED_EXT);
        pending.push({ query, frame: totals.ticks });
        query = null;
      }
      const at = performance.now();
      last.cpuSubmissionMs = at - start;
      totals.renders++;
      totals.reflections += reflections;
      totals.shadowPasses += last.shadowPasses;
      totals.transmissionPasses += last.transmissionPasses;
      last.reflections = reflections;
      last.drawCalls = info.render.calls;
      last.triangles = info.render.triangles;
      last.frameId = totals.ticks;
      recent.push({ at, reflections });
      prune(at);
    },
    finish(started, rendered) {
      if (!rendered) totals.skipped++;
      last.cpuTickMs = performance.now() - started;
    },
    leave(nextRoom) {
      room = nextRoom;
      // Three retains these objects internally. Release their GPU attachments now.
      for (const target of transmission) target.setSize(1, 1);
      transmission.clear();
      bound.clear();
      clearQueries();
      recent.length = intervals.length = 0;
      previous = undefined;
      last.gpuMs = last.gpuFrameId = null;
      for (const key of Object.keys(totals)) totals[key] = 0;
      for (const key of Object.keys(last)) last[key] = null;
    },
    snapshot() {
      prune(performance.now());
      const times = intervals.slice().sort((a, b) => a - b);
      const percentile = (p) => times[Math.ceil(p * times.length) - 1] ?? null;
      const rate = (values) =>
        values.length ? (1000 * values.length) / values.reduce((a, b) => a + b, 0) : null;
      return {
        room: room ?? "gallery",
        ...totals,
        last: { ...last },
        mainFps: recent.length,
        reflectionFps: recent.reduce((n, row) => n + row.reflections, 0),
        loopFps: rate(times),
        frameTimeMs: intervals.at(-1) ?? null,
        p95Ms: percentile(0.95),
        p99Ms: percentile(0.99),
        low1Fps: rate(times.slice(-Math.ceil(times.length * 0.01))),
        intervalSamples: times.length,
        gpuTimerSupported: !!ext,
        jsHeapBytes: performance.memory?.usedJSHeapSize ?? null,
        ...info.memory,
        sunIntensity: sun.intensity,
      };
    },
    dispose() {
      clearQueries();
      renderer.setRenderTarget = setTarget;
    },
  };
}
