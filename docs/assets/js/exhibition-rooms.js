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
  if (oak.map) return;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const context = canvas.getContext("2d");
  context.fillStyle = "#b18b63";
  context.fillRect(0, 0, 512, 512);
  for (let grain = 0; grain < 600; grain++) {
    context.strokeStyle = `rgba(58,32,16,${0.04 + (grain % 7) * 0.015})`;
    context.beginPath();
    for (let x = 0; x <= 512; x += 8) {
      const y = grain * 0.86 + Math.sin(x * 0.012 + grain * 0.07) * 2.5;
      if (x === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.stroke();
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  oak.map = texture;
  oak.bumpMap = texture;
  oak.bumpScale = 0.012;
  oak.needsUpdate = true;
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
function chair(root, x, z) {
  box(root, 1.4, 0.15, 1.3, dark, [x, 1.1, z]);
  box(root, 1.4, 1.5, 0.15, dark, [x, 1.85, z + 0.6]);
  cylinder(root, 0.08, 0.08, 1, steel, [x, 0.5, z]);
  for (let i = 0; i < 5; i++) {
    const arm = box(root, 0.08, 0.08, 1.4, dark, [x, 0.1, z]);
    arm.rotation.y = i * Math.PI * 2 / 5;
  }
}
export function buildSailbotExhibition(root) {
  prepareWood();
  // Workbench, storage, electronics, boat and filament references from the supplied archive.
  for (const x of [-7, 0, 7]) {
    desk(root, x, -5.5, 5.5, steel);
    chair(root, x, -3);
  }
  item(root, "Electronics bench", [-7, 2.35, -5], (g) => {
    for (let i = 0; i < 3; i++) {
      box(g, 0.7, 0.045, 0.5, material("#25705d"), [i * 0.9, 0.1, 0]);
      for (let j = 0; j < 5; j++)
        box(g, 0.08, 0.07, 0.15, dark, [i * 0.9 - 0.25 + j * 0.12, 0.16, 0]);
    }
  });
  item(root, "SailBot hull", [0, 2.9, 0], (g) => {
    mesh(g, new T.SphereGeometry(1, 48, 24), material("#e5e6df", 0.28)).scale.set(3.7, 0.48, 1);
    box(g, 6.3, 0.08, 1.4, material("#c4c9c2"), [0, 0.3, 0]);
    cylinder(g, 0.055, 0.055, 4.5, steel, [0, 2.3, 0]);
    for (const x of [-1.2, 1.2]) box(g, 0.55, 0.2, 0.6, dark, [x, 0.5, 0]);
    box(g, 0.7, 1.5, 0.08, material("#416077"), [0, -0.9, 0]);
  });
  desk(root, 0, 0, 8, steel);
  item(root, "Filament storage", [8, 0, 1], (g) => {
    for (const x of [-1.4, 1.4]) box(g, 0.09, 5, 1.5, dark, [x, 2.5, 0]);
    for (let shelf = 0; shelf < 3; shelf++) {
      box(g, 3, 0.1, 1.6, dark, [0, 0.6 + shelf * 1.7, 0]);
      for (let i = 0; i < 5; i++) {
        const spool = mesh(g, new T.TorusGeometry(0.45, 0.17, 12, 32),
          material(["#b3443d", "#e2c55d", "#4b7b8f", "#e9e5d6", "#35413d"][i]),
          [-1.1 + i * 0.55, 1.15 + shelf * 1.7, 0]);
        spool.rotation.y = Math.PI / 2;
      }
    }
  });
  item(root, "3D printer", [-8, 0, 1], (g) => {
    box(g, 2.8, 0.3, 2.4, dark, [0, 1, 0]);
    for (const x of [-1.2, 1.2]) box(g, 0.12, 3, 0.12, steel, [x, 2.5, 0]);
    box(g, 2.5, 0.12, 0.12, steel, [0, 4, 0]);
    box(g, 2.1, 0.08, 1.9, dark, [0, 1.6, 0]);
    box(g, 0.4, 0.5, 0.4, material("#b94a3c"), [0, 3.1, 0]);
  });
  box(root, 4, 2.2, 0.1, dark, [0, 5.5, -7.8]);
  const photographs = [
    new URL("../images/sailbot/electronics.jpg", import.meta.url).href,
    new URL("../images/sailbot/hull.jpg", import.meta.url).href,
    new URL("../images/sailbot/laboratory.jpg", import.meta.url).href,
  ];
  photographs.forEach((url, index) => {
    new T.TextureLoader().load(url, (texture) => {
      texture.colorSpace = T.SRGBColorSpace;
      mesh(root, new T.PlaneGeometry(2.7, 2), new T.MeshBasicMaterial({ map: texture }),
        [-6 + index * 6, 5.6, -7.65]);
    });
  });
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
  root.userData.configure = ({ background, lighting, hour }) => {
    lamp.intensity = ["night", "both"].includes(lighting) ? 90 : 0;
    if (lighting === "time") lamp.intensity = hour < 7 || hour >= 18 ? 90 : 0;
    bulb.material.emissiveIntensity = lamp.intensity > 0 ? 3 : 0;
  };
}
