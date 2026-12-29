import * as T from "three";
import { box, cylinder, mesh, sphere } from "./models.js";
import { columnArtwork, ceilingArtwork, beamArtwork } from "./palace-art.js";
import { vectorArtwork, placeVectorArtwork } from "./vector-art.js";

const surface = (color, metalness = 0, roughness = 0.65) =>
  new T.MeshStandardMaterial({ color, metalness, roughness });
// Bake a small, analytic contact-occlusion approximation at wall vertices.
// No texture atlas, file, or per-frame lighting pass. The uprights repeat at
// the same pitch as the corresponding lattice loops below.
function wall(root, material, side, z) {
  const lateral = side !== 0;
  const geometry = lateral ? new T.BoxGeometry(.2, 9.2, 24, 1, 24, 120)
    : new T.BoxGeometry(23, 9.3, .2, 115, 24, 1);
  const pos = geometry.attributes.position;
  const colors = new T.BufferAttribute(new Uint8Array(pos.count * 3), 3, true);
  const pitch = lateral ? 2.7 : 2.5;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) + 4.5;
    const distance = lateral ? pos.getZ(i) + 7 : pos.getX(i) + 10;
    const pillar = Math.max(0, Math.min(lateral ? 5 : 8, Math.round(distance / pitch)));
    const gap = Math.abs(distance - pitch * pillar);
    const value = 1 - .16 * Math.exp(-gap * gap * 6) - .12 * Math.exp(-Math.max(0,y)*2);
    colors.setXYZ(i, value, value, value);
  }
  geometry.setAttribute("color", colors);
  return mesh(root, geometry, material, [side * 11.4, 4.5, z]);
}

// Only batch the static architectural primitives created in this function.
// SVG ornaments already use instances. Named features and exhibits stay separate.
export function batchArchitecture(root, start) {
  const groups = new Map();
  for (const part of root.children.slice(start)) {
    if (!part.isMesh || part.isInstancedMesh || part.name || part.children.length ||
        part.material.transparent || Object.keys(part.userData).length) continue;
    const key = [part.geometry.id, part.material.id, part.castShadow, part.receiveShadow].join("/");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(part);
  }
  let primitives = 0, batches = 0;
  for (const parts of groups.values()) {
    if (parts.length < 3) continue;
    const first = parts[0];
    const batch = new T.InstancedMesh(first.geometry, first.material, parts.length);
    batch.castShadow = first.castShadow;
    batch.receiveShadow = first.receiveShadow;
    parts.forEach((part, index) => {
      part.updateMatrix();
      batch.setMatrixAt(index, part.matrix);
      part.removeFromParent();
    });
    batch.computeBoundingSphere();
    batch.matrixAutoUpdate = false;
    root.add(batch);
    primitives += parts.length;
    batches++;
  }
  root.userData.architecture = { primitives, batches };
}

export function buildPalace(root) {
  const start = root.children.length;
  const gold = surface("#b99b58", 0.7, 0.36);
  const lacquer = surface("#512721", 0.12, 0.4);
  const timber = surface("#292f28");
  const walls = timber.clone();
  walls.vertexColors = true;
  const jade = surface("#294943");
  const stone = surface("#323a37", 0.1, 0.25);
  const columns = surface("#92713b", 0.48, 0.48);
  const coffers = surface("#214c45", 0.12, 0.65);
  const beams = surface("#23473e", 0.12, 0.58);
  const columnPlacements = [];
  const ceilingPlacements = [];
  const beamPlacements = [];

  box(root, 23, 0.15, 24, stone, [0, -0.18, 1]);
  box(root, 23, 0.2, 24, timber, [0, 9.25, 1]);
  for (let x = -10; x <= 10; x += 2)
    for (let z = -7; z <= 11; z += 2)
      box(root, 1.98, 0.035, 1.98, stone, [x, -0.075, z]);

  // Lacquered wall bays and lattice screens replace the former white room shell.
  for (const side of [-1, 1]) {
    wall(root, walls, side, 1);
    for (let z = -6; z <= 10; z += 2.7) {
      cylinder(root, 0.17, 0.2, 8, lacquer, [side * 11.1, 4, z]);
      box(root, 0.12, 1.4, 2.3, jade, [side * 11.2, 0.8, z + 1.3]);
      for (let y = 2; y <= 7; y += 0.55)
        box(root, 0.12, 0.045, 2.3, gold, [side * 11.15, y, z + 1.3]);
      for (let offset = 0.2; offset < 2.4; offset += 0.4)
        box(root, 0.12, 5.3, 0.04, lacquer, [side * 11.12, 4.5, z + offset]);
    }
  }
  wall(root, walls, 0, -8);
  wall(root, walls, 0, 12);
  for (let x = -10; x <= 10; x += 2.5) {
    cylinder(root, 0.18, 0.2, 8.8, lacquer, [x, 4.4, 11.8]);
    box(root, 2.2, 1.5, 0.12, jade, [x + 1.2, 0.9, 11.8]);
    for (let y = 2; y <= 7.5; y += 0.5)
      box(root, 2.2, 0.045, 0.12, gold, [x + 1.2, y, 11.72]);
    for (let offset = 0.2; offset < 2.3; offset += 0.4)
      box(root, 0.045, 5.8, 0.12, lacquer, [x + offset, 4.7, 11.65]);
  }
  for (let x = -10; x <= 10; x += 2.5) {
    cylinder(root, 0.18, 0.2, 8.8, lacquer, [x, 4.4, -7.8]);
    box(root, 2.2, 1.5, 0.12, jade, [x + 1.2, 0.9, -7.8]);
    for (let y = 2; y <= 7.5; y += 0.5)
      box(root, 2.2, 0.045, 0.12, gold, [x + 1.2, y, -7.72]);
    for (let offset = 0.2; offset < 2.3; offset += 0.4)
      box(root, 0.045, 5.8, 0.12, lacquer, [x + offset, 4.7, -7.65]);
  }
  for (const x of [-7.8, 7.8])
    for (const z of [-5.7, 0, 5.7]) {
      cylinder(root, 0.58, 0.66, 8.7, columns, [x, 4.4, z]);
      columnPlacements.push({ position: [x, 4.4, z] });
      cylinder(root, 0.78, 0.84, 0.2, stone, [x, 0.06, z]);
      for (const y of [0.3, 8.45])
        cylinder(root, 0.65, 0.65, 0.12, gold, [x, y, z]);
    }
  for (const z of [-5.7, 0, 5.7, 10.5]) {
    box(root, 22.5, 0.85, 0.65, beams, [0, 8.1, z]);
    beamPlacements.push({ position: [0, 8.1, z + 0.33] },
      { position: [0, 8.1, z - 0.33], rotation: [0, Math.PI, 0] });
    for (let x = -9; x <= 9; x += 3)
      for (let tier = 0; tier < 3; tier++) {
        box(root, 1.2 - tier * 0.22, 0.18, 0.5 + tier * 0.25,
          tier % 2 ? lacquer : jade, [x, 7.35 + tier * 0.22, z]);
        for (const side of [-1, 1])
          box(root, 0.12, 0.22, 0.32, gold, [x + side * (0.46 - tier * 0.07), 7.35 + tier * 0.22, z]);
      }
  }
  const lengthwisePlacements = [];
  for (const x of [-7.8, 0, 7.8]) {
    box(root, 0.55, 0.7, 23, beams, [x, 8.45, 1]);
    lengthwisePlacements.push(
      { position: [x + 0.28, 8.45, 1], rotation: [0, Math.PI / 2, 0] },
      { position: [x - 0.28, 8.45, 1], rotation: [0, -Math.PI / 2, 0] });
  }
  for (let x = -10; x <= 10; x += 2)
    for (let z = -6; z <= 10; z += 2) {
      box(root, 1.9, 0.15, 1.9, coffers, [x, 9.05, z]);
      ceilingPlacements.push({ position: [x, 8.97, z], rotation: [Math.PI / 2, 0, 0] });
      // Box UVs on the lower face retain the hand-drawn medallion.
    }
  for (let tier = 0; tier < 4; tier++) {
    const ring = mesh(root, new T.TorusGeometry(2.4 - tier * 0.35, 0.085, 6, 8),
      gold, [0, 8.8 - tier * 0.14, -5.7], [Math.PI / 2, 0, Math.PI / 8]);
    ring.name = "octagonal-caisson";
  }
  sphere(root, 0.21, gold, [0, 8, -5.7]);

  // Raised rear dais, gilded screen and throne silhouette from the supplied views.
  for (let step = 0; step < 3; step++)
    box(root, 6 - step * 0.5, 0.22, 2.5 - step * 0.25, lacquer, [0, step * 0.22 + 0.1, -6.2]);
  for (let panel = -2; panel <= 2; panel++) {
    box(root, 0.95, 3.8 - Math.abs(panel) * 0.35, 0.16, beams, [panel, 2.6, -7.4]);
    box(root, 0.85, 0.05, 0.2, gold, [panel, 4.5 - Math.abs(panel) * 0.17, -7.3]);
  }

  batchArchitecture(root, start);
  placeVectorArtwork(root, vectorArtwork(columnArtwork, 1, 8.7, 0.62), columnPlacements);
  placeVectorArtwork(root, vectorArtwork(ceilingArtwork, 1.9, 1.9), ceilingPlacements);
  placeVectorArtwork(root, vectorArtwork(beamArtwork, 22.5, 0.85), beamPlacements);
  placeVectorArtwork(root, vectorArtwork(beamArtwork, 23, 0.7), lengthwisePlacements);
  const carpet = mesh(root, new T.PlaneGeometry(6, 11.5),
    new T.MeshStandardMaterial({ color: "#d5c5ad", roughness: 0.97, side: T.DoubleSide }),
    [0, -0.035, 4.2], [-Math.PI / 2, 0, 0]);
  carpet.name = "hand-drawn-dragon-carpet";
  fetch(new URL("../images/palace-carpet.svg", import.meta.url).href)
    .then((response) => response.text()).then((source) => {
    if (root.userData.disposed) return;
      const borderPositions = [];
      for (let x = 20; x < 1120; x += 72) borderPositions.push([x, 20], [x, 1708]);
      for (let y = 92; y < 1680; y += 72) borderPositions.push([20, y], [1108, y]);
      const fret = borderPositions.map(([x, y]) =>
        `<path transform="translate(${x} ${y})" d="M0 10H62V62H10V25H47V47H25V37H37" fill="none" stroke="#426b77" stroke-width="5"/>`).join("");
      placeVectorArtwork(root, vectorArtwork(source.replace("</svg>", fret + "</svg>"), 6, 11.5),
        [{ position: [0, -0.03, 4.2], rotation: [-Math.PI / 2, 0, 0] }]);
    });
  for (const x of [-7, 7])
    for (const z of [-4.5, 5]) {
      const lamp = new T.PointLight("#ffcf82", 100, 13, 2);
      lamp.position.set(x, 6, z);
      root.add(lamp);
      cylinder(root, 0.22, 0.3, 0.55, gold, [x, 6.2, z]);
      sphere(root, 0.1, new T.MeshBasicMaterial({ color: "#ffe2a1" }), [x, 5.9, z]);
    }
}
