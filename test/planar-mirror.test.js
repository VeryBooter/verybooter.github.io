import test from "node:test";
import assert from "node:assert/strict";
import { PlaneGeometry, Scene, PerspectiveCamera, Fog } from "three";
import { createPlanarMirror } from "../docs/assets/js/planar-mirror.js";

test("back-facing reflection is skipped without reporting a successful capture", () => {
  const mirror = createPlanarMirror(new PlaneGeometry());
  const scene = new Scene(),
    camera = new PerspectiveCamera();
  scene.fog = new Fog("#fff", 26, 65);
  camera.position.z = -5;
  camera.updateMatrixWorld();
  mirror.updateMatrixWorld();
  mirror.onBeforeRender({}, scene, camera);
  assert.equal(mirror.userData.stats.captures, 0);
  assert.equal(mirror.userData.stats.skippedBackFacing, 1);
  assert.equal(mirror.userData.stats.baked, false);
  assert.equal(scene.fog.near, 26);
  mirror.geometry.dispose();
  mirror.dispose();
});

test("front reflection submits once, restores fog and never claims GPU validation", () => {
  const mirror = createPlanarMirror(new PlaneGeometry());
  const scene = new Scene(),
    camera = new PerspectiveCamera();
  scene.fog = new Fog("#fff", 26, 65);
  camera.position.z = 5;
  camera.updateMatrixWorld();
  mirror.updateMatrixWorld();
  let submissions = 0;
  const renderer = {
    domElement: { width: 800, height: 600 },
    xr: { enabled: false },
    shadowMap: { autoUpdate: false },
    autoClear: true,
    getRenderTarget: () => null,
    setRenderTarget() {},
    state: { buffers: { depth: { setMask() {} } } },
    render() {
      submissions++;
      assert.equal(scene.fog.near, 1000000);
    },
  };
  mirror.onBeforeRender(renderer, scene, camera);
  assert.equal(submissions, 1);
  assert.equal(mirror.userData.stats.captures, 1);
  assert.equal(mirror.userData.stats.gpuValidated, false);
  assert.deepEqual(mirror.userData.stats.resolution, { width: 192, height: 192, views: 1 });
  assert.equal(scene.fog.near, 26);
  assert.equal(scene.fog.far, 65);
  mirror.geometry.dispose();
  mirror.dispose();
});

test("cropped target retains horizontal pixel density for an off-centre reflection", () => {
  const mirror = createPlanarMirror(new PlaneGeometry(2, 2));
  const scene = new Scene(),
    camera = new PerspectiveCamera(60, 2, 0.1, 100);
  camera.position.z = 6;
  camera.updateMatrixWorld();
  mirror.position.x = 3;
  mirror.updateMatrixWorld();
  const original = camera.projectionMatrix.clone();
  const renderer = {
    domElement: { width: 1200, height: 600 },
    xr: { enabled: false },
    shadowMap: { autoUpdate: false },
    autoClear: true,
    getRenderTarget: () => null,
    setRenderTarget() {},
    state: { buffers: { depth: { setMask() {} } } },
    render() {},
  };
  const render = (frame) => {
    mirror.userData.beginFrame(frame);
    mirror.onBeforeRender(renderer, scene, camera);
  };
  render(1);
  const matrix = mirror.material.uniforms.textureMatrix.value;
  const a = mirror.position.clone().set(-1, 0, 0).applyMatrix4(matrix);
  const b = mirror.position.clone().set(1, 0, 0).applyMatrix4(matrix);
  assert.ok(a.x <= 1 && b.x >= 0 && a.x > b.x);
  assert.ok(
    Math.abs((a.x - b.x) * mirror.getRenderTarget().width - (1200 * original.elements[0]) / 6) < 1e-6,
  );
  assert.ok(original.equals(camera.projectionMatrix));
  render(1);
  render(2);
  const stats = mirror.userData.stats;
  assert.deepEqual([stats.captures, stats.duplicates, stats.cacheHits], [1, 1, 1]);
  camera.position.x = 0.2;
  camera.updateMatrixWorld();
  render(3);
  assert.equal(stats.captures, 2);
  mirror.userData.invalidate("lights");
  render(4);
  assert.equal(stats.captures, 3);
  mirror.userData.release();
  assert.equal(mirror.getRenderTarget().width, 1);
  render(5);
  assert.equal(stats.captures, 4);
  mirror.geometry.dispose();
  mirror.dispose();
});
