import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { createRenderBudget, disposeRoom } from "../docs/assets/js/render-budget.js";
import { batchArchitecture } from "../docs/assets/js/palace.js";

test("shadow changes depend on casters and light, independent of viewer motion", () => {
  const scene = new T.Scene(),
    sun = new T.DirectionalLight(),
    camera = new T.PerspectiveCamera();
  sun.castShadow = true;
  scene.add(sun, sun.target);
  const engine = {
    scene,
    camera,
    sun,
    space: "optics",
    preferences: { theme: "light" },
    collection: { exhibits: new Map([["cooking", { userData: { parts: { steam: new T.Group() } } }]]) },
  };
  const budget = createRenderBudget();
  function check(shadows, draw = true) {
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    assert.deepEqual(budget(engine, null, false), { shadows, draw });
  }
  check(true);
  check(false, false);
  camera.position.x++;
  check(false);
  sun.position.y++;
  check(true);
  sun.target.position.x++;
  check(true);
  sun.shadow.camera.left--;
  sun.shadow.camera.updateProjectionMatrix();
  check(true);
  const object = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial());
  object.castShadow = true;
  scene.add(object);
  check(true);
  object.position.z++;
  check(true);
  object.visible = false;
  check(true);
  check(false, false);
  engine.preferences.theme = "dark";
  check(true);
  engine.space = "sailbot";
  check(true);
});

test("static batches preserve named and interactive objects and release only room resources", () => {
  const scene = new T.Scene(),
    room = new T.Group();
  scene.add(room);
  const geometry = new T.BoxGeometry(),
    material = new T.MeshStandardMaterial();
  scene.add(new T.Mesh(geometry, material));
  for (let i = 0; i < 4; i++) {
    const part = new T.Mesh(geometry, material);
    part.position.x = i;
    room.add(part);
  }
  room.children[0].userData.exhibitTitle = "interactive";
  const named = new T.Mesh(geometry, material);
  named.name = "named";
  room.add(named);
  batchArchitecture(room, 0);
  assert.equal(room.children.length, 3);
  assert.equal(room.children[2].count, 3);
  const privateMesh = new T.Mesh(new T.PlaneGeometry(), new T.MeshBasicMaterial({ map: new T.Texture() }));
  room.add(privateMesh);
  const freed = [];
  for (const value of [
    geometry,
    material,
    room.children[2],
    privateMesh.geometry,
    privateMesh.material,
    privateMesh.material.map,
  ])
    value.addEventListener("dispose", () => freed.push(value));
  disposeRoom(room, scene);
  assert.equal(freed.length, 4);
  assert.ok(!freed.includes(material) && !freed.includes(geometry));
  assert.equal(scene.children.length, 1);
});
