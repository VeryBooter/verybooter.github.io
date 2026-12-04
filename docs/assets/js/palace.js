import * as T from "three";
import { box, cylinder, mesh, sphere } from "./models.js";
import { columnArtwork, ceilingArtwork, beamArtwork } from "./palace-art.js";

const surface = (color, metalness = 0, roughness = 0.65) =>
  new T.MeshStandardMaterial({ color, metalness, roughness });
function vectorTexture(source) {
  const texture = new T.TextureLoader().load("data:image/svg+xml;charset=utf-8," + encodeURIComponent(source));
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
export function buildPalace(root) {
  const gold = surface("#b99b58", 0.7, 0.36);
  const lacquer = surface("#512721", 0.12, 0.4);
  const timber = surface("#292f28");
  const jade = surface("#294943");
  const stone = surface("#323a37", 0.1, 0.25);
  const columns = surface("#c4a66c", 0.48, 0.48);
  columns.map = vectorTexture(columnArtwork);
  columns.bumpMap = columns.map;
  columns.bumpScale = 0.025;
  const coffers = surface("#b8ad85", 0.12, 0.65);
  coffers.map = vectorTexture(ceilingArtwork);
  const beams = surface("#c2b38c", 0.12, 0.58);
  beams.map = vectorTexture(beamArtwork);

  box(root, 23, 0.15, 24, stone, [0, -0.18, 1]);
  box(root, 23, 0.2, 24, timber, [0, 9.25, 1]);
  for (let x = -10; x <= 10; x += 2)
    for (let z = -7; z <= 11; z += 2)
      box(root, 1.98, 0.035, 1.98, stone, [x, -0.075, z]);

  // Lacquered wall bays and lattice screens replace the former white room shell.
  for (const side of [-1, 1]) {
    box(root, 0.2, 9.2, 24, timber, [side * 11.4, 4.5, 1]);
    for (let z = -6; z <= 10; z += 2.7) {
      cylinder(root, 0.17, 0.2, 8, lacquer, [side * 11.1, 4, z]);
      box(root, 0.12, 1.4, 2.3, jade, [side * 11.2, 0.8, z + 1.3]);
      for (let y = 2; y <= 7; y += 0.55)
        box(root, 0.12, 0.045, 2.3, gold, [side * 11.15, y, z + 1.3]);
      for (let offset = 0.2; offset < 2.4; offset += 0.4)
        box(root, 0.12, 5.3, 0.04, lacquer, [side * 11.12, 4.5, z + offset]);
    }
  }
  box(root, 23, 9.3, 0.2, timber, [0, 4.5, -8]);
  box(root, 23, 9.3, 0.2, timber, [0, 4.5, 12]);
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
      cylinder(root, 0.78, 0.84, 0.2, stone, [x, 0.06, z]);
      for (const y of [0.3, 8.45])
        cylinder(root, 0.65, 0.65, 0.12, gold, [x, y, z]);
    }
  for (const z of [-5.7, 0, 5.7, 10.5]) {
    box(root, 22.5, 0.85, 0.65, beams, [0, 8.1, z]);
    for (let x = -9; x <= 9; x += 3)
      for (let tier = 0; tier < 3; tier++) {
        box(root, 1.2 - tier * 0.22, 0.18, 0.5 + tier * 0.25,
          tier % 2 ? lacquer : jade, [x, 7.35 + tier * 0.22, z]);
        for (const side of [-1, 1])
          box(root, 0.12, 0.22, 0.32, gold, [x + side * (0.46 - tier * 0.07), 7.35 + tier * 0.22, z]);
      }
  }
  for (const x of [-7.8, 0, 7.8])
    box(root, 0.55, 0.7, 23, beams, [x, 8.45, 1]);
  for (let x = -10; x <= 10; x += 2)
    for (let z = -6; z <= 10; z += 2) {
      box(root, 1.9, 0.15, 1.9, coffers, [x, 9.05, z]);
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

  const carpetTexture = new T.TextureLoader().load(new URL("../images/palace-carpet.svg", import.meta.url).href);
  carpetTexture.colorSpace = T.SRGBColorSpace;
  carpetTexture.anisotropy = 8;
  const carpet = mesh(root, new T.PlaneGeometry(6, 11.5),
    new T.MeshStandardMaterial({ map: carpetTexture, roughness: 0.97, side: T.DoubleSide }),
    [0, -0.035, 4.2], [-Math.PI / 2, 0, 0]);
  carpet.name = "hand-drawn-dragon-carpet";
  for (const x of [-7, 7])
    for (const z of [-4.5, 5]) {
      const lamp = new T.PointLight("#ffcf82", 100, 13, 2);
      lamp.position.set(x, 6, z);
      root.add(lamp);
      cylinder(root, 0.22, 0.3, 0.55, gold, [x, 6.2, z]);
      sphere(root, 0.1, new T.MeshBasicMaterial({ color: "#ffe2a1" }), [x, 5.9, z]);
    }
}
