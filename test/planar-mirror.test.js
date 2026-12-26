import test from 'node:test';
import assert from 'node:assert/strict';
import { PlaneGeometry, Scene, PerspectiveCamera, Fog } from 'three';
import { createPlanarMirror } from '../docs/assets/js/planar-mirror.js';

test('back-facing reflection is skipped without reporting a successful capture', () => {
  const mirror = createPlanarMirror(new PlaneGeometry());
  const scene = new Scene(), camera = new PerspectiveCamera();
  scene.fog = new Fog('#fff', 26, 65);
  camera.position.z = -5; camera.updateMatrixWorld(); mirror.updateMatrixWorld();
  mirror.onBeforeRender({}, scene, camera);
  assert.equal(mirror.userData.stats.captures, 0);
  assert.equal(mirror.userData.stats.skippedBackFacing, 1);
  assert.equal(mirror.userData.stats.baked, false);
  assert.equal(scene.fog.near, 26);
  mirror.geometry.dispose(); mirror.dispose();
});

test('front reflection submits once, restores fog and never claims GPU validation', () => {
  const mirror = createPlanarMirror(new PlaneGeometry());
  const scene = new Scene(), camera = new PerspectiveCamera();
  scene.fog = new Fog('#fff', 26, 65);
  camera.position.z = 5; camera.updateMatrixWorld(); mirror.updateMatrixWorld();
  let submissions = 0;
  const renderer = {domElement:{width:800,height:600}, xr:{enabled:false}, shadowMap:{autoUpdate:false},
    autoClear:true, getRenderTarget:()=>null, setRenderTarget(){}, state:{buffers:{depth:{setMask(){}}}},
    render(){submissions++; assert.equal(scene.fog.near, 1000000);}};
  mirror.onBeforeRender(renderer, scene, camera);
  assert.equal(submissions, 1);
  assert.equal(mirror.userData.stats.captures, 1);
  assert.equal(mirror.userData.stats.gpuValidated, false);
  assert.deepEqual(mirror.userData.stats.resolution, {width:800,height:600,views:1});
  assert.equal(scene.fog.near,26); assert.equal(scene.fog.far,65);
  mirror.geometry.dispose(); mirror.dispose();
});
