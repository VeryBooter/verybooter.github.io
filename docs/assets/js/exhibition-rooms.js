import * as T from "three";
import { box, cylinder, sphere, mesh } from "./models.js";
import { createPlanarMirror } from "./planar-mirror.js";
import { buildCeramicDisplays } from "./ceramic-displays.js";
import { buildPalace } from "./palace.js";

const material = (color, roughness = 0.6, metalness = 0) =>
  new T.MeshStandardMaterial({ color, roughness, metalness });
const oak = material("#755236", 0.42);
const steel = material("#a8adb0", 0.25, 0.9);
const dark = material("#24282c");
const gold = material("#c49a43", 0.3, 0.8);
const glass = new T.MeshPhysicalMaterial({
  color: "#e4f3ef", transmission: 0.95, thickness: 0.35,
  roughness: 0.04, ior: 1.5, transparent: true,
});
function prepareWood() {
  if (oak.userData.procedural) return;
  oak.userData.procedural = true;
  oak.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vWoodUv;")
      .replace("#include <uv_vertex>", "#include <uv_vertex>\nvWoodUv=uv;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vWoodUv;")
      .replace("#include <color_fragment>", `#include <color_fragment>
        float grain=sin(vWoodUv.y*850.0+sin(vWoodUv.x*12.0)*3.0);
        float aa=fwidth(vWoodUv.y*850.0);
        diffuseColor.rgb*=0.94+0.06*grain/(1.0+aa);
      `);
  };
  oak.customProgramCacheKey = () => "analytic-wood";
}
function item(root, name, position, build) {
  const group = new T.Group();
  group.name = name;
  group.userData.exhibitTitle = name;
  group.position.set(...position);
  build(group);
  root.add(group);
  return group;
}
function desk(root, x, z, width = 5, surface = oak) {
  box(root, width, 0.16, 2.5, surface, [x, 2.1, z]);
  for (const dx of [-width / 2 + 0.2, width / 2 - 0.2])
    for (const dz of [-1, 1])
      box(root, 0.1, 2.1, 0.1, dark, [x + dx, 1, z + dz]);
}
export function buildRenderExhibition(root) {
  prepareWood();
  buildPalace(root);
  desk(root, 0, -1, 10);
  const profiles = [
    [0.18, 0], [0.36, 0.08], [0.38, 0.7], [0.28, 1], [0.13, 1.15], [0.13, 1.55],
  ].map(([x, y]) => new T.Vector2(x, y));
  for (let i = 0; i < 3; i++)
    item(root, ["Clear glass bottle", "Green glass bottle", "Frosted glass bottle"][i],
      [-3.8 + i * 1.05, 2.2, -1], (g) => {
        const surface = glass.clone();
        surface.color.set(["#e4f3ef", "#83bba0", "#c4d9e3"][i]);
        surface.roughness = i === 2 ? 0.36 : 0.04;
        const bottle = mesh(g, new T.LatheGeometry(profiles, 48), surface);
        bottle.castShadow = false;
        mesh(g, new T.TorusGeometry(0.13, 0.025, 12, 48), surface, [0, 1.55, 0], [Math.PI / 2, 0, 0]);
      });
  item(root, "Convex lens", [0, 3.05, -1], (g) => {
    mesh(g, new T.SphereGeometry(0.65, 48, 32), glass).scale.set(1, 1, 0.18);
    cylinder(g, 0.05, 0.05, 0.8, steel, [0, -0.5, 0]);
  });
  item(root, "Steel plate", [1.8, 2.3, -1], (g) =>
    box(g, 1.4, 0.09, 1.2, steel));
  item(root, "Jade", [3.6, 2.7, -1], (g) =>
    mesh(g, new T.TorusGeometry(0.45, 0.18, 24, 64), new T.MeshPhysicalMaterial({
      color: "#5c967b", roughness: 0.22, transmission: 0.22, thickness: 0.5,
    })));
  item(root, "Plastic sample", [3.5, 2.45, 0], (g) =>
    box(g, 0.8, 0.45, 0.6, material("#d47c55", 0.3)));
  item(root, "Study desk", [-6, 0, -5], (g) => {
    desk(g, 0, 0, 4);
    box(g, 1, 0.04, 0.8, material("#eee8d5"), [-1.3, 2.22, 0.5]);
    cylinder(g, 0.02, 0.02, 0.65, dark, [-0.6, 2.25, 0.5]).rotation.z = Math.PI / 2;
    box(g, 1.2, 0.5, 0.9, oak, [0, 1.65, 0.2]);
  });
  const reflection = createPlanarMirror(new T.PlaneGeometry(2, 2.8));
  reflection.position.set(5.8, 3.7, -5);
  reflection.name = "optics-mirror";
  root.userData.mirror = reflection;
  root.add(reflection);
  buildCeramicDisplays(root);
  for (const x of [4.76, 6.84]) box(root, 0.06, 2.9, 0.08, steel, [x, 3.7, -4.99]);
  for (const y of [2.26, 5.14]) box(root, 2.14, 0.06, 0.08, steel, [5.8, y, -4.99]);
  const lamp = new T.PointLight("#ffd39a", 70, 20, 2);
  lamp.position.set(2, 5, -1);
  root.add(lamp);
  cylinder(root, 0.22, 0.5, 0.7, gold, [2, 5.1, -1]);
  cylinder(root, 0.035, 0.035, 2.3, steel, [2, 3.5, -1]);
  cylinder(root, 0.35, 0.35, 0.07, gold, [2, 2.23, -1]);
  const bulb = sphere(root, 0.12, new T.MeshStandardMaterial({
    color: "#fff2c8", emissive: "#ffcf80", emissiveIntensity: 0,
  }), [2, 4.8, -1]);
  root.userData.configure = ({ lighting }, hour) => {
    lamp.intensity = ["night", "both"].includes(lighting) ? 90 : 0;
    if (lighting === "time") lamp.intensity = hour < 7 || hour >= 18 ? 90 : 0;
    bulb.material.emissiveIntensity = lamp.intensity > 0 ? 3 : 0;
  };
}
