import * as T from "three";
import { box, cylinder, mesh, sphere } from "./models.js";

const finish = (color, roughness = 0.72, metalness = 0) =>
  new T.MeshStandardMaterial({ color, roughness, metalness });
const wall = finish("#bdbbb0");
const ceiling = finish("#b7b8b2");
const grid = finish("#74756e");
const rubber = finish("#292a2a");
const steel = finish("#858c8e", 0.36, 0.56);
const laminate = finish("#53423b");
const plywood = finish("#b08253");
const white = finish("#d8d9d3");
const clearBin = finish("#939e9e", 0.37);
const cardboard = finish("#96754e");
const blue = finish("#315886");
const red = finish("#a33926");
const gold = finish("#d3a52f");
const diffuser = new T.MeshBasicMaterial({ color: "#f4f6f5" });

export const sailbotObstacles = [
  [-11.5, -7.85, -6.7, 8.5],
  [-8.1, 7.8, -8, -4.65],
  [6.75, 11.5, -5.5, 4.9],
  [5.9, 11.5, 6.5, 10.95],
  [2.65, 4.65, 8.45, 10.45],
];

function group(parent, name, position, yaw = 0) {
  const node = new T.Group();
  node.name = name;
  node.position.set(...position);
  node.rotation.y = yaw;
  parent.add(node);
  return node;
}

function panel(parent, width, height, position, url, surface = finish("#ecebe5", 0.58)) {
  new T.TextureLoader().load(url, (texture) => {
    if (parent.userData.disposed) { texture.dispose(); return; }
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 4;
    surface.map = texture;
    surface.needsUpdate = true;
  });
  return mesh(parent, new T.PlaneGeometry(width, height), surface, position);
}

function rod(parent, start, end, radius, material) {
  const a = new T.Vector3(...start);
  const b = new T.Vector3(...end);
  const direction = b.clone().sub(a);
  const part = cylinder(parent, radius, radius, direction.length(), material, a.lerp(b, 0.5).toArray(), undefined, 8);
  part.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), direction.normalize());
}

function floorMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const paint = canvas.getContext("2d");
  let seed = 57;
  const random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 2 ** 32);
  for (let x = 0; x < 256; x += 32) {
    const offset = (x % 64) * 2;
    for (let y = -128 + offset; y < 256; y += 128) {
      const tone = 93 + Math.floor(random() * 16);
      paint.fillStyle = `rgb(${tone + 9},${tone + 4},${tone})`;
      paint.fillRect(x, y, 32, 128);
    }
  }
  for (let i = 0; i < 19000; i++) {
    paint.fillStyle = random() > 0.5 ? "#ddd1bb37" : "#29282235";
    paint.fillRect(random() * 256, random() * 256, 1, 2 + random() * 4);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(2.8, 2.25);
  map.anisotropy = 4;
  return new T.MeshStandardMaterial({ map, roughness: 0.96 });
}

function roomShell(root) {
  box(root, 23, 0.16, 19, floorMaterial(), [0, -0.08, 1.5]);
  box(root, 23, 0.16, 19, ceiling, [0, 6.85, 1.5]);
  for (const z of [-8, 11]) {
    box(root, 23, 6.8, 0.18, wall, [0, 3.4, z]);
    box(root, 23, 0.23, 0.1, grid, [0, 0.12, z + (z < 0 ? 0.1 : -0.1)]);
  }
  for (const x of [-11.5, 11.5]) {
    box(root, 0.18, 6.8, 19, wall, [x, 3.4, 1.5]);
    box(root, 0.1, 0.23, 19, grid, [x * 0.988, 0.12, 1.5]);
  }
  for (let x = -10; x <= 10; x += 2)
    box(root, 0.032, 0.022, 19, grid, [x, 6.76, 1.5]);
  for (let z = -6; z <= 10; z += 2)
    box(root, 23, 0.022, 0.032, grid, [0, 6.76, z]);
  for (const x of [-5, 5]) {
    for (const z of [-3.8, 5.6]) {
      box(root, 0.6, 0.08, 5.4, white, [x, 6.71, z]);
      box(root, 0.42, 0.045, 5.2, diffuser, [x, 6.65, z]);
      const light = new T.PointLight("#f6f5ed", 21, 13, 2);
      light.position.set(x, 6.38, z);
      root.add(light);
    }
  }
  box(root, 1.55, 0.028, 1.48, white, [-1, 6.74, 7]);
  for (let i = 0; i < 9; i++)
    box(root, 1.35, 0.022, 0.042, grid, [-1, 6.72, 6.42 + i * 0.145]);
}

function bench(parent, width, depth = 2.15, surface = laminate) {
  box(parent, width, 0.16, depth, surface, [0, 2.06, 0]);
  for (const x of [-width / 2 + 0.17, width / 2 - 0.17])
    for (const z of [-depth / 2 + 0.16, depth / 2 - 0.16])
      box(parent, 0.1, 2, 0.1, rubber, [x, 1, z]);
}

function chair(parent, x, z, yaw = 0) {
  const seat = group(parent, "Workshop chair", [x, 0, z], yaw);
  sphere(seat, 1, rubber, [0, 1.15, 0], [0.67, 0.12, 0.57]);
  sphere(seat, 1, rubber, [0, 1.8, 0.47], [0.63, 0.6, 0.11]);
  for (const dx of [-0.55, 0.55]) {
    rod(seat, [dx, 0, 0.54], [dx, 1.83, 0.36], 0.045, steel);
    rod(seat, [dx, 0, -0.51], [dx, 1.49, -0.32], 0.045, steel);
    box(seat, 0.14, 0.095, 0.8, plywood, [dx * 1.14, 1.56, 0.02], [-0.12, 0, 0]);
  }
}

function binStack(parent, count, x, z, base = 0) {
  const frame = group(parent, "Plastic parts drawers", [x, base, z]);
  box(frame, 1.3, count * 0.42 + 0.13, 1.3, white, [0, count * 0.21, 0]);
  for (let i = 0; i < count; i++) {
    box(frame, 1.18, 0.339, 1.25, clearBin, [0, 0.24 + i * 0.42, 0.06]);
    box(frame, 0.39, 0.065, 0.05, white, [0, 0.26 + i * 0.42, 0.714]);
  }
}

function spool(parent, x, y, z, color) {
  cylinder(parent, 0.38, 0.38, 0.19, color, [x, y, z]);
  for (const offset of [-0.105, 0.105])
    cylinder(parent, 0.42, 0.42, 0.035, rubber, [x, y + offset, z]);
}

function printerAndRig(root) {
  const station = group(root, "06:45–08:45 · fabrication and rigging", [-10.12, 0, 4.1], Math.PI / 2);
  station.scale.x = -1;
  bench(station, 8.6);
  const printer = group(station, "3D printer", [2.35, 2.14, 0.04]);
  box(printer, 1.72, 0.18, 1.55, rubber, [0, 0.1, 0]);
  for (const x of [-0.76, 0.76])
    box(printer, 0.11, 1.79, 0.14, rubber, [x, 0.98, -0.17]);
  box(printer, 1.63, 0.12, 0.14, rubber, [0, 1.88, -0.17]);
  box(printer, 1.55, 0.09, 0.13, steel, [0, 1.1, -0.17]);
  box(printer, 0.3, 0.32, 0.22, rubber, [-0.18, 1.05, -0.04]);
  box(printer, 1.26, 0.09, 1.16, steel, [0, 0.31, 0.05]);
  box(printer, 0.35, 0.11, 0.29, red, [0.68, 0.21, 0.69]);
  spool(printer, 0.24, 2.02, -0.17, blue);
  binStack(station, 4, 3.03, -0.01);
  binStack(station, 3, 0.8, -0.36, 2.14);
  const sail = new T.Shape();
  sail.moveTo(0, 0);
  sail.lineTo(1.32, 0.05);
  sail.lineTo(0.1, 2.65);
  sail.closePath();
  const cloth = finish("#dddeda");
  cloth.side = T.DoubleSide;
  mesh(station, new T.ShapeGeometry(sail), cloth, [-2.68, 2.72, -0.23]);
  rod(station, [-2.71, 2.46, -0.23], [-2.71, 5.48, -0.23], 0.03, rubber);
  rod(station, [-2.72, 2.69, -0.23], [-1.31, 2.73, -0.23], 0.025, rubber);
  sphere(station, 1, white, [-2.31, 2.47, -0.17], [1.22, 0.15, 0.22]);
  for (let i = 0; i < 13; i++) {
    const x = -3.97 + (i % 4) * 0.28;
    const y = 3.28 + Math.floor(i / 4) * 0.47;
    box(station, 0.31, 0.052, 0.025, blue, [x, y, -1.26], [0, 0, i % 2 ? 0.22 : -0.1]);
    box(station, 0.051, 0.32, 0.025, blue, [x - 0.13, y + 0.12, -1.26], [0, 0, -0.12]);
  }
  cylinder(station, 0.35, 0.26, 0.68, red, [3.73, 0.34, 1.15]);
  cylinder(station, 0.35, 0.26, 0.68, red, [2.9, 0.34, 1.36]);
  box(station, 0.17, 3.78, 0.25, blue, [4.28, 1.89, -0.75], [0, 0, -0.07]);
  box(station, 0.12, 3.38, 0.24, gold, [4.52, 1.69, -0.87], [0, 0, 0.11]);
}

function electronicsAndTV(root) {
  const station = group(root, "09:00–11:00 · electronics benches", [-10.16, 0, -3.35], Math.PI / 2);
  bench(station, 6.55);
  panel(station, 2.85, 3.8, [0.35, 4.46, -1.23],
    new URL("../images/sailbot/pcb-wall.jpg", import.meta.url).href);
  chair(station, -1.57, 1.72, -0.14);
  chair(station, 1.47, 1.61, 0.18);
  const monitor = finish("#171c20", 0.37);
  box(station, 1.52, 0.91, 0.09, monitor, [0.57, 2.78, -0.41], [0, 0.18, 0]);
  box(station, 0.1, 0.3, 0.1, rubber, [0.57, 2.31, -0.43]);
  box(station, 0.62, 0.045, 0.29, rubber, [0.57, 2.17, -0.4]);
  box(station, 0.85, 0.045, 0.32, rubber, [0.57, 2.17, 0.18]);
  box(station, 0.75, 0.56, 0.48, steel, [-1.55, 2.43, -0.4]);
  box(station, 0.35, 0.13, 0.019, monitor, [-1.66, 2.53, -0.15]);
  box(station, 0.28, 0.48, 0.22, gold, [-2.1, 2.39, 0.01], [-0.2, 0, 0]);
  for (let i = 0; i < 5; i++) {
    const x = -2.55 + i * 0.41;
    box(station, 0.27, 0.04, 0.22, i % 2 ? blue : finish("#37644f"), [x, 2.16, 0.47]);
    rod(station, [x, 2.15, 0.41], [x + 0.24, 2.39, 0.12], 0.013, i % 2 ? red : rubber);
    rod(station, [x + 0.24, 2.39, 0.12], [x + 0.54, 2.17, -0.09], 0.013, i % 2 ? red : rubber);
  }

  const back = group(root, "11:00–13:00 · TV and assembly bench", [-0.7, 0, -6.75]);
  bench(back, 15.7);
  for (const [x, angle] of [[-5.2, -0.1], [-2.26, 0.12], [1, -0.1], [4.45, 0.28]])
    chair(back, x, 1.53, angle);
  box(back, 4.8, 2.65, 0.15, rubber, [0.56, 4.83, -1.05]);
  box(back, 4.62, 2.48, 0.05, monitor, [0.56, 4.83, -0.96]);
  sphere(back, 0.46, red, [3.57, 5.49, -0.99], [1, 0.75, 0.9]);
  box(back, 4.18, 0.78, 0.11, finish("#9b828b"), [-1.68, 2.54, -0.99]);
  box(back, 1.48, 1.01, 0.52, rubber, [-5.35, 2.65, -0.69]);
  for (let row = 0; row < 4; row++)
    for (let col = 0; col < 5; col++)
      box(back, 0.23, 0.16, 0.05, clearBin, [-5.88 + col * 0.26, 2.31 + row * 0.22, -0.4]);
  for (const [x, length, angle] of [[-6.27, 2.4, 0.12], [-6.65, 2.8, -0.15], [-6.98, 1.98, -0.14]])
    box(back, 0.13, length, 0.12, cardboard, [x, 2.12 + length / 2, -0.89], [0, 0, angle]);
  box(back, 1.36, 0.36, 0.92, cardboard, [-1.82, 2.31, 0.21]);
  box(back, 1.1, 0.09, 0.74, cardboard, [-1.9, 2.66, 0.11], [0.6, 0, -0.1]);
  box(back, 1.06, 0.26, 0.47, rubber, [4.27, 2.27, 0.04], [0, 0.24, 0]);
  for (const [x, height, color] of [[-3.9, 0.38, blue], [-3.42, 0.55, white], [5.45, 0.33, white]]) {
    cylinder(back, 0.12, 0.13, height, color, [x, 2.14 + height / 2, -0.48]);
    cylinder(back, 0.075, 0.075, 0.075, rubber, [x, 2.18 + height, -0.48]);
  }
  for (const [x, y, angle] of [[0.39, 2.155, -0.18], [2.69, 2.154, 0.23], [5.53, 2.158, 0.19]])
    box(back, 0.54, 0.023, 0.72, white, [x, y, 0.26], [0, angle, 0]);
  box(back, 0.84, 0.58, 0.78, blue, [0.92, 0.29, 0.43]);
  box(back, 0.94, 0.63, 0.79, cardboard, [-3.37, 0.32, -0.2]);
  box(back, 0.48, 0.12, 0.7, red, [4.49, 2.26, 0.36]);
  binStack(back, 4, 6.65, -0.16);
}

function hullSurface() {
  const stations = [
    [-4.25, 0.53, 0.15], [-3.8, 0.82, 0.38], [-2.4, 0.99, 0.48],
    [-0.8, 1.03, 0.51], [1.05, 0.89, 0.43], [2.6, 0.54, 0.28], [4.25, 0.025, 0.025],
  ];
  const positions = [];
  const faces = [];
  const segments = 12;
  for (const [x, beam, depth] of stations)
    for (let i = 0; i <= segments; i++) {
      const angle = Math.PI * i / segments;
      positions.push(x, -depth * Math.sin(angle), beam * Math.cos(angle));
    }
  for (let i = 0; i < stations.length - 1; i++)
    for (let j = 0; j < segments; j++) {
      const a = i * (segments + 1) + j;
      const b = a + segments + 1;
      faces.push(a, b, a + 1, a + 1, b, b + 1);
    }
  faces.push(0, segments, Math.floor(segments / 2));
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return { geometry, stations };
}

function whiteboardAndHull(root) {
  const wallSide = group(root, "15:00 · whiteboard and hull", [11.37, 0, -0.6], -Math.PI / 2);
  box(wallSide, 10.45, 4.75, 0.09, white, [0, 3.9, 0.035]);
  panel(wallSide, 10.36, 4.62, [0, 3.92, 0.088],
    new URL("../images/sailbot/whiteboard-latex.png", import.meta.url).href,
    new T.MeshBasicMaterial({ color: "#e5e5e0", toneMapped: false }));
  box(wallSide, 10.45, 0.09, 0.2, steel, [0, 1.51, 0.12]);
  binStack(wallSide, 5, -4.28, 0.79);

  const boat = group(wallSide, "SailBot hull on red stands", [0, 2.41, 3.4]);
  const { geometry, stations } = hullSurface();
  const gelcoat = finish("#e1e1d8", 0.37);
  gelcoat.side = T.DoubleSide;
  mesh(boat, geometry, gelcoat);
  const outline = new T.Shape();
  stations.forEach(([x, beam], i) => i ? outline.lineTo(x, beam) : outline.moveTo(x, beam));
  [...stations].reverse().forEach(([x, beam]) => outline.lineTo(x, -beam));
  outline.closePath();
  mesh(boat, new T.ShapeGeometry(outline), white, [0, 0.017, 0], [-Math.PI / 2, 0, 0]);
  box(boat, 2.3, 0.06, 1.14, steel, [-0.12, 0.04, 0]);
  box(boat, 2.15, 0.055, 1, white, [-0.12, 0.075, 0]);
  cylinder(boat, 0.2, 0.22, 0.23, rubber, [-1.71, 0.1, 0]);
  const bag = new T.IcosahedronGeometry(0.7, 1);
  mesh(boat, bag, gold, [-2.76, 0.42, 0.2], [0.45, 0.25, -0.22]).scale.set(1.25, 0.82, 0.88);
  for (const x of [-2.55, 2.12]) {
    box(boat, 0.21, 0.13, 1.9, rubber, [x, -0.48, 0]);
    for (const z of [-1, 1]) {
      rod(boat, [x, -0.55, z * 0.5], [x, -2.35, z], 0.075, red);
      rod(boat, [x, -1.62, -z * 0.8], [x, -1.62, z * 0.8], 0.045, red);
    }
    rod(boat, [x, -0.62, 0], [x + 0.83, -2.35, 0], 0.065, red);
  }
  box(wallSide, 1.23, 0.79, 1.13, blue, [2.91, 0.4, 2.47]);
  box(wallSide, 1.3, 0.09, 1.2, rubber, [2.91, 0.84, 2.47]);
}

function doorAndStorage(root) {
  const entry = group(root, "17:00–06:00 · entry and storage", [0, 0, 10.82], Math.PI);
  const door = group(entry, "Glass workshop door", [5.4, 0, 0]);
  box(door, 2.56, 5.31, 0.18, laminate, [0, 2.66, 0.03]);
  panel(door, 1.93, 3.43, [0, 2.95, 0.137],
    new URL("../images/sailbot/door-display.jpg", import.meta.url).href);
  for (const x of [-1.08, 1.08])
    box(door, 0.14, 5.43, 0.12, plywood, [x, 2.72, 0.13]);
  box(door, 2.26, 0.12, 0.12, plywood, [0, 5.39, 0.13]);
  box(door, 0.29, 0.11, 0.15, steel, [0.92, 2.3, 0.25]).userData.destination = "cabinet";
  box(door, 2.3, 5.15, 0.015, new T.MeshBasicMaterial({ visible: false }), [0, 2.58, 0.35]).userData.destination = "cabinet";

  const rack = group(entry, "Wire shelving", [-8.8, 0, 2.45], Math.PI / 2);
  for (const x of [-1.78, 1.78])
    for (const z of [-0.83, 0.83])
      cylinder(rack, 0.055, 0.055, 5.42, rubber, [x, 2.71, z]);
  for (const y of [0.42, 1.88, 3.35, 4.87]) {
    for (const z of [-0.83, 0.83])
      box(rack, 3.69, 0.12, 0.08, rubber, [0, y, z]);
    for (let i = 0; i < 19; i++)
      box(rack, 0.032, 0.04, 1.67, steel, [-1.75 + i * 0.195, y + 0.035, 0]);
  }
  for (const [x, y, w, h, mat] of [
    [-0.88, 0.78, 1.34, 0.65, cardboard], [0.93, 0.76, 1.18, 0.61, blue],
    [-0.32, 2.26, 2.17, 0.68, cardboard], [1.23, 2.13, 0.65, 0.42, clearBin],
    [-0.95, 3.78, 1.29, 0.77, cardboard], [0.81, 3.66, 1.63, 0.56, blue],
    [0.82, 5.26, 1.42, 0.69, cardboard],
  ]) box(rack, w, h, 1.29, mat, [x, y, 0.03]);
  const filament = group(entry, "Stacked filament spools", [-6.49, 0, 1.05]);
  [blue, white, blue, rubber, red, white, finish("#3e713d"), red, blue].forEach(
    (color, i) => spool(filament, 0, 0.22 + 0.24 * i, 0, color),
  );

  const appliances = group(entry, "Refrigerator, microwave and coffee maker", [-3.65, 0, 1.38]);
  box(appliances, 1.91, 2.94, 1.81, rubber, [0, 1.47, 0]);
  box(appliances, 1.84, 1.94, 0.08, rubber, [0, 1.03, 0.925]);
  box(appliances, 1.84, 0.81, 0.08, rubber, [0, 2.47, 0.925]);
  box(appliances, 0.91, 0.65, 0.023, white, [0.14, 2.43, 0.983], [0, 0, -0.11]);
  box(appliances, 0.54, 0.72, 0.024, white, [-0.46, 1.23, 0.98], [0, 0, 0.08]);
  for (let i = 0; i < 5; i++)
    box(appliances, 0.36 + (i % 2) * 0.15, 0.011, 0.01, grid, [0.17, 2.59 - i * 0.065, 1.012], [0, 0, -0.11]);
  box(appliances, 1.82, 0.8, 1.5, steel, [0, 3.36, 0]);
  box(appliances, 1.28, 0.59, 0.07, rubber, [-0.18, 3.36, 0.77]);
  for (let i = 0; i < 6; i++)
    box(appliances, 0.19, 0.031, 0.05, rubber, [0.66, 3.23 + i * 0.073, 0.77]);
  box(appliances, 0.75, 1.19, 0.63, rubber, [-0.44, 4.35, -0.22]);
  box(appliances, 0.52, 0.78, 0.45, cardboard, [0.52, 4.15, -0.35]);
  box(appliances, 0.42, 0.6, 0.025, red, [0.52, 4.15, -0.112]);
  cylinder(appliances, 0.19, 0.24, 0.43, blue, [0.53, 4.36, 0.41]);
  cylinder(appliances, 0.24, 0.31, 0.55, steel, [-0.44, 4.05, 0.19]);
  cylinder(appliances, 0.23, 0.27, 0.07, rubber, [-0.44, 4.35, 0.19]);
}

export function buildSailbotRoom(root) {
  roomShell(root);
  printerAndRig(root);
  electronicsAndTV(root);
  whiteboardAndHull(root);
  doorAndStorage(root);
}
