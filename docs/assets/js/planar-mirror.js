import { Reflector } from "three/addons/objects/Reflector.js";

export function createPlanarMirror(geometry) {
  const mirror = new Reflector(geometry, {
    textureWidth: 1, textureHeight: 1, color: 0xffffff,
    clipBias: 0.003, multisample: 4,
  });
  const stats = {
    mode: "planar-realtime", ticks: 0, captures: 0, baked: false,
    dirty: true, lastReason: "initial", lastCaptureMs: null,
    updateLatencyMs: null, lastPublishedAt: null,
    resolution: { width: 1, height: 1, views: 1 },
  };
  let invalidatedAt = performance.now();
  const renderReflection = mirror.onBeforeRender;
  mirror.onBeforeRender = function (renderer, ...args) {
    const width = renderer.domElement.width;
    const height = renderer.domElement.height;
    const target = mirror.getRenderTarget();
    if (target.width !== width || target.height !== height) target.setSize(width, height);
    stats.resolution = { width, height, views: 1 };
    const started = performance.now();
    const scene = args[0];
    const fog = scene.fog;
    try {
      // Interior reflections stay clear over the longer virtual-camera distance.
      scene.fog = null;
      renderReflection.call(this, renderer, ...args);
    } finally {
      scene.fog = fog;
    }
    stats.lastCaptureMs = performance.now() - started;
    stats.lastPublishedAt = performance.now();
    if (stats.dirty) stats.updateLatencyMs = stats.lastPublishedAt - invalidatedAt;
    stats.dirty = false;
    stats.baked = true;
    stats.captures++;
  };
  Object.assign(mirror.userData, {
    stats,
    capture() { stats.ticks++; },
    invalidate(reason) {
      if (!stats.dirty) invalidatedAt = performance.now();
      stats.dirty = true;
      stats.lastReason = reason;
    },
    dispose() { mirror.dispose(); },
  });
  return mirror;
}
