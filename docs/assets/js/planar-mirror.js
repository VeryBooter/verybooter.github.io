import { Vector3, Vector4, Matrix4, Frustum } from "three";
import { Reflector } from "three/addons/objects/Reflector.js";

// Reflector reverses the camera's horizontal basis. Crop its projection BEFORE
// it constructs the projective UV matrix and oblique near plane, never the main camera.
export function createCrop(geometry) {
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  const mvp = new Matrix4(),
    crop = new Matrix4(),
    point = new Vector4();
  const result = { width: 0, height: 0, projectionMatrix: new Matrix4() };
  return (camera, world, width, height) => {
    mvp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(world);
    let x0 = width,
      y0 = height,
      x1 = 0,
      y1 = 0;
    for (let i = 0; i < 4; i++) {
      point.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, 0, 1).applyMatrix4(mvp);
      // A rectangle crossing the eye plane has unbounded perspective coordinates.
      if (point.w <= 0.00001) {
        x0 = y0 = 0;
        x1 = width;
        y1 = height;
        break;
      }
      const x = (width * (1 - point.x / point.w)) / 2;
      const y = (height * (1 + point.y / point.w)) / 2;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
    if (x1 <= x0 || y1 <= y0) return null;
    // Integer texel alignment, guard band for filtering, bucketed allocation while walking.
    const w = Math.min(width, Math.ceil((x1 - x0 + 6) / 64) * 64);
    const h = Math.min(height, Math.ceil((y1 - y0 + 6) / 64) * 64);
    const left = Math.max(0, Math.min(width - w, Math.floor((x0 + x1 - w) / 2)));
    const bottom = Math.max(0, Math.min(height - h, Math.floor((y0 + y1 - h) / 2)));
    crop.set(
      width / w,
      0,
      0,
      (width - 2 * left - w) / w,
      0,
      height / h,
      0,
      (height - 2 * bottom - h) / h,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      1,
    );
    result.width = w;
    result.height = h;
    result.projectionMatrix.multiplyMatrices(crop, camera.projectionMatrix);
    result.matrixWorld = camera.matrixWorld;
    result.far = camera.far;
    result.viewport = camera.viewport;
    return result;
  };
}

export function createPlanarMirror(geometry) {
  const mirror = new Reflector(geometry, {
    textureWidth: 1,
    textureHeight: 1,
    color: 0xffffff,
    clipBias: 0.003,
    multisample: 4,
  });
  const stats = {
    mode: "planar-realtime",
    ticks: 0,
    captures: 0,
    attempts: 0,
    skippedBackFacing: 0,
    baked: false,
    duplicates: 0,
    cacheHits: 0,
    lastCaptureFrame: null,
    frameId: 0,
    framebufferStatus: null,
    gpuValidated: false,
    timingSource: "cpu-submission",
    dirty: true,
    lastReason: "initial",
    lastCaptureMs: null,
    updateLatencyMs: null,
    lastPublishedAt: null,
    resolution: { width: 1, height: 1, views: 1 },
  };
  let invalidatedAt = performance.now();
  const renderReflection = mirror.onBeforeRender;
  const normal = new Vector3(),
    view = new Vector3(),
    cameraPosition = new Vector3();
  const rotation = new Matrix4(),
    lastView = new Matrix4(),
    lastWorld = new Matrix4();
  const lastProjection = new Matrix4(),
    frustum = new Frustum();
  const crop = createCrop(geometry),
    target = mirror.getRenderTarget();
  function invalidate(reason) {
    if (!stats.dirty) invalidatedAt = performance.now();
    stats.dirty = true;
    stats.lastReason = reason;
  }
  mirror.onBeforeRender = function (renderer, scene, camera) {
    stats.attempts++;
    normal.set(0, 0, 1).applyMatrix4(rotation.extractRotation(this.matrixWorld));
    cameraPosition.setFromMatrixPosition(camera.matrixWorld);
    view.setFromMatrixPosition(this.matrixWorld).sub(cameraPosition);
    if (view.dot(normal) > 0 && !this.forceUpdate) {
      stats.skippedBackFacing++;
      return;
    }
    const projection = crop(
      camera,
      this.matrixWorld,
      renderer.domElement.width,
      renderer.domElement.height,
    );
    if (!projection) return;
    const { width, height } = projection;
    if (
      !stats.dirty &&
      !this.forceUpdate &&
      stats.baked &&
      target.width === width &&
      target.height === height &&
      lastView.equals(camera.matrixWorld) &&
      lastWorld.equals(this.matrixWorld) &&
      lastProjection.equals(projection.projectionMatrix)
    ) {
      if (stats.lastCaptureFrame === stats.frameId) stats.duplicates++;
      else stats.cacheHits++;
      return;
    }
    if (!stats.dirty) invalidate("projection");
    if (target.width !== width || target.height !== height) stats.framebufferStatus = null;
    target.setSize(width, height);
    const started = performance.now();
    const fog = scene.fog,
      near = fog?.near,
      far = fog?.far;
    const previous = renderer.getRenderTarget(),
      xr = renderer.xr.enabled;
    const auto = renderer.shadowMap.autoUpdate;
    try {
      if (fog) {
        fog.near = 1000000;
        fog.far = 2000000;
      }
      renderReflection.call(this, renderer, scene, projection);
    } finally {
      if (fog) {
        fog.near = near;
        fog.far = far;
      }
      if (!this.visible) {
        this.visible = true;
        renderer.xr.enabled = xr;
        renderer.shadowMap.autoUpdate = auto;
        renderer.setRenderTarget(previous);
      }
    }
    lastView.copy(camera.matrixWorld);
    lastWorld.copy(this.matrixWorld);
    lastProjection.copy(projection.projectionMatrix);
    frustum.setFromProjectionMatrix(
      rotation.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse),
    );
    stats.resolution = { width, height, views: 1 };
    stats.lastPublishedAt = performance.now();
    stats.lastCaptureMs = stats.lastPublishedAt - started;
    stats.updateLatencyMs = stats.lastPublishedAt - invalidatedAt;
    stats.lastCaptureFrame = stats.frameId;
    stats.dirty = false;
    stats.baked = true;
    stats.captures++;
  };
  Object.assign(mirror.userData, {
    stats,
    invalidate,
    beginFrame(id) {
      stats.frameId = id;
      stats.ticks++;
    },
    reflects(object) {
      return stats.baked && frustum.intersectsObject(object);
    },
    release() {
      target.setSize(1, 1);
      stats.framebufferStatus = null;
      stats.baked = false;
      stats.resolution = { width: 0, height: 0, views: 1 };
      invalidate("released");
    },
    dispose() {
      mirror.dispose();
    },
  });
  return mirror;
}
