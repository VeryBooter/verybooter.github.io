import { Vector3, Matrix4 } from "three";
import { Reflector } from "three/addons/objects/Reflector.js";

export function createPlanarMirror(geometry) {
  const mirror = new Reflector(geometry, {
    textureWidth: 1, textureHeight: 1, color: 0xffffff,
    clipBias: 0.003, multisample: 4,
  });
  const stats = {
    mode: "planar-realtime", ticks: 0, captures: 0, attempts: 0, skippedBackFacing: 0, baked: false,
    gpuValidated: false, timingSource: "cpu-submission",
    dirty: true, lastReason: "initial", lastCaptureMs: null,
    updateLatencyMs: null, lastPublishedAt: null,
    resolution: { width: 1, height: 1, views: 1 },
  };
  let invalidatedAt = performance.now();
  const renderReflection = mirror.onBeforeRender;
  const normal = new Vector3(), view = new Vector3(), cameraPosition = new Vector3();
  const rotation = new Matrix4();
  mirror.onBeforeRender = function (renderer, ...args) {
    stats.attempts++;
    // Reflector returns early on the back side. Do not report that as a capture.
    const camera = args[1];
    normal.set(0, 0, 1).applyMatrix4(rotation.extractRotation(this.matrixWorld));
    cameraPosition.setFromMatrixPosition(camera.matrixWorld);
    view.setFromMatrixPosition(this.matrixWorld).sub(cameraPosition);
    if (view.dot(normal) > 0 && !this.forceUpdate) {
      stats.skippedBackFacing++;
      return;
    }
    const width = renderer.domElement.width;
    const height = renderer.domElement.height;
    const target = mirror.getRenderTarget();
    if (target.width !== width || target.height !== height) target.setSize(width, height);
    stats.resolution = { width, height, views: 1 };
    const started = performance.now();
    const scene = args[0];
    const fog = scene.fog;
    const fogRange = fog ? [fog.near, fog.far] : null;
    try {
      // Reuse the main pass's shader variant while keeping interior reflections clear.
      if (fog) { fog.near = 1000000; fog.far = 2000000; }
      renderReflection.call(this, renderer, ...args);
    } finally {
      if (fogRange) [fog.near, fog.far] = fogRange;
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
