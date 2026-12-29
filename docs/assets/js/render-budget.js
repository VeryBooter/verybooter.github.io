import { Matrix4, Frustum } from "three";

// Keep a snapshot per visible object. Newly visible / removed meshes and
// parent motion count as changes even when their local transforms stay fixed.
export function createRenderBudget() {
  const records = new WeakMap(),
    view = new Matrix4(),
    projection = new Matrix4();
  const screen = new Frustum(),
    screenMatrix = new Matrix4();
  let steamOnScreen = false,
    previouslyOnScreen = false;
  const lightProjection = new Matrix4(),
    lightTarget = new Matrix4();
  let tick = 0,
    count = 0,
    casters = 0,
    lastCount = 0,
    lastCasters = 0;
  let redraw,
    shadows,
    reflected,
    mirror,
    steam,
    steamVisible = false,
    wasVisible = false;
  let previousRoom, previousTheme, previousSize;
  function visit(node) {
    if (!node.isLight && !node.geometry && !node.isCSS3DObject) return;
    count++;
    if (node.castShadow) casters++;
    let prev = records.get(node);
    if (!prev) {
      prev = { world: new Matrix4() };
      records.set(node, prev);
    }
    const mat = node.material;
    // Three increments material.version twice per double-sided transparent
    // draw. Track visual inputs instead, or every pass invalidates the next.
    const changed =
      prev.tick !== tick - 1 ||
      !prev.world.equals(node.matrixWorld) ||
      prev.geometry !== node.geometry ||
      prev.positions !== node.geometry?.attributes.position?.version ||
      prev.instances !== node.instanceMatrix?.version ||
      prev.material !== mat ||
      prev.map !== mat?.map ||
      prev.texture !== mat?.map?.version ||
      prev.emission !== mat?.emissiveIntensity ||
      prev.opacity !== mat?.opacity ||
      prev.intensity !== node.intensity ||
      prev.cast !== node.castShadow;
    prev.tick = tick;
    const strand = node.parent === steam;
    if (strand) {
      if (mirror?.userData.reflects(node)) steamVisible = true;
      if (screen.intersectsObject(node)) steamOnScreen = true;
    }
    if (!changed) return;
    if (node.castShadow || prev.cast) shadows = true;
    if (!strand || steamOnScreen || previouslyOnScreen) redraw = true;
    if (!strand && !node.isCSS3DObject) reflected = true;
    prev.world.copy(node.matrixWorld);
    prev.geometry = node.geometry;
    prev.positions = node.geometry?.attributes.position?.version;
    prev.instances = node.instanceMatrix?.version;
    prev.material = mat;
    prev.map = mat?.map;
    prev.texture = mat?.map?.version;
    prev.emission = mat?.emissiveIntensity;
    prev.opacity = mat?.opacity;
    prev.intensity = node.intensity;
    prev.cast = node.castShadow;
  }
  const result = {};
  return (engine, activeMirror, force) => {
    const { scene, camera, sun, space, preferences } = engine;
    tick++;
    mirror = activeMirror;
    steam = engine.collection.exhibits.get("cooking").userData.parts.steam;
    steamVisible = steamOnScreen = false;
    screen.setFromProjectionMatrix(
      screenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    const shadow = sun.shadow;
    const size = shadow.mapSize.x;
    if (shadow.map && (shadow.map.width !== size || shadow.map.height !== shadow.mapSize.y)) {
      shadow.map.dispose();
      shadow.map = null;
    }
    const roomChanged = space !== previousRoom || preferences.theme !== previousTheme;
    shadows =
      roomChanged ||
      size !== previousSize ||
      !lightProjection.equals(shadow.camera.projectionMatrix) ||
      !lightTarget.equals(sun.target.matrixWorld);
    previousRoom = space;
    previousTheme = preferences.theme;
    previousSize = size;
    lightProjection.copy(shadow.camera.projectionMatrix);
    lightTarget.copy(sun.target.matrixWorld);
    count = casters = 0;
    reflected = false;
    redraw = force || !view.equals(camera.matrixWorld) || !projection.equals(camera.projectionMatrix);
    view.copy(camera.matrixWorld);
    projection.copy(camera.projectionMatrix);
    scene.traverseVisible(visit);
    shadows ||= casters !== lastCasters || count !== lastCount;
    reflected ||= count !== lastCount || shadows || (preferences.motion && (steamVisible || wasVisible));
    wasVisible = steamVisible;
    previouslyOnScreen = steamOnScreen;
    lastCount = count;
    lastCasters = casters;
    if (reflected && mirror && !mirror.userData.stats.dirty) mirror.userData.invalidate("scene-change");
    result.shadows = shadows;
    result.draw = !!(redraw || reflected);
    return result;
  };
}

// The room has been detached. Never dispose geometry/materials still in the museum.
export function disposeRoom(root, scene) {
  root.removeFromParent();
  const live = new Set(),
    owned = new Set();
  function collect(node, set) {
    if (node.geometry) set.add(node.geometry);
    if (!node.material) return;
    for (const material of [node.material].flat()) {
      set.add(material);
      for (const value of Object.values(material)) if (value?.isTexture) set.add(value);
    }
  }
  scene.traverse((node) => collect(node, live));
  root.traverse((node) => {
    node.userData.disposed = true;
    if (node.isInstancedMesh) node.dispose();
    if (node.isReflector) node.getRenderTarget().dispose();
    collect(node, owned);
  });
  for (const resource of owned) if (!live.has(resource)) resource.dispose();
  root.clear();
}
