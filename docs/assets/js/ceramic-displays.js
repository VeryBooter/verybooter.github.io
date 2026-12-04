import * as T from "three";
import { box, cylinder, mesh } from "./models.js";
import { ceramicGlaze, addEnamelPainting } from "./ceramic-materials.js";

export function buildCeramicDisplays(root) {
  const wood = new T.MeshStandardMaterial({ color: "#38251d", roughness: 0.55 });
  const trim = new T.MeshStandardMaterial({ color: "#b59b62", metalness: 0.7, roughness: 0.3 });
  const profiles = {
    enamel: [[0, 0], [0.28, 0], [0.3, 0.09], [0.48, 0.3], [0.59, 0.65], [0.55, 0.97], [0.29, 1.21], [0.18, 1.42], [0.2, 1.65], [0.26, 1.72], [0.23, 1.75], [0.15, 1.65], [0.13, 1.42], [0.24, 1.21], [0.49, 0.97], [0.53, 0.65], [0.42, 0.3], [0.24, 0.16], [0, 0.16]],
    ru: [[0, 0], [0.44, 0], [0.46, 0.08], [0.65, 0.15], [0.87, 0.35], [0.95, 0.52], [0.93, 0.55], [0.9, 0.51], [0.83, 0.37], [0.62, 0.2], [0.43, 0.14], [0, 0.14]],
    guan: [[0, 0], [0.31, 0], [0.33, 0.11], [0.49, 0.29], [0.63, 0.65], [0.61, 0.96], [0.45, 1.19], [0.22, 1.32], [0.19, 1.7], [0.27, 1.98], [0.25, 2.02], [0.21, 1.97], [0.14, 1.7], [0.17, 1.32], [0.4, 1.19], [0.55, 0.96], [0.57, 0.65], [0.43, 0.29], [0, 0.17]],
    jun: [[0, 0], [0.37, 0], [0.4, 0.1], [0.65, 0.28], [0.78, 0.65], [0.75, 0.97], [0.6, 1.2], [0.42, 1.35], [0.44, 1.49], [0.4, 1.52], [0.37, 1.47], [0.36, 1.35], [0.54, 1.2], [0.69, 0.97], [0.72, 0.65], [0.59, 0.28], [0, 0.17]],
  };
  const displays = [
    { kind: "enamel", name: "珐琅彩 · Painted enamel", x: -9, z: -2.8 },
    { kind: "ru", name: "汝窑 · Ru ware", x: -9, z: 2.8 },
    { kind: "guan", name: "官窑 · Guan ware", x: -9, z: 8.6 },
    { kind: "jun", name: "钧窑 · Jun ware", x: 9, z: -2.8 },
    { kind: "diamond", name: "钻石 · Diamond", x: 9, z: 2.8 },
  ];
  for (const { kind, name, x, z } of displays) {
    const stand = new T.Group();
    stand.name = name;
    stand.userData.exhibitTitle = name;
    stand.position.set(x, 1.65, z);
    root.add(stand);
    box(root, 2.1, 1.5, 1.7, wood, [x, 0.7, z]);
    box(root, 2.18, 0.08, 1.78, trim, [x, 1.49, z]);
    cylinder(stand, 0.8, 0.85, 0.08, wood, [0, -0.04, 0]);
    if (kind === "diamond") {
      const stone = new T.MeshPhysicalMaterial({
        color: "#edfbff", transmission: 1, thickness: 1.4, ior: 2.417,
        roughness: 0, metalness: 0, dispersion: 0.05, flatShading: true, side: T.DoubleSide,
      });
      const crown = mesh(stand, new T.CylinderGeometry(0.48, 0.85, 0.45, 8, 1, false), stone, [0, 1, 0]);
      const pavilion = mesh(stand, new T.ConeGeometry(0.85, 0.95, 8), stone, [0, 0.3, 0], [Math.PI, 0, 0]);
      crown.castShadow = pavilion.castShadow = false;
    } else {
      const curve = new T.CatmullRomCurve3(profiles[kind].map(([r, h]) => new T.Vector3(r, h, 0)));
      const profile = curve.getPoints(256).map((point) => new T.Vector2(Math.max(0, point.x), point.y));
      const vessel = mesh(stand, new T.LatheGeometry(profile, 192), ceramicGlaze(kind));
      vessel.name = kind + "-ceramic-vessel";
      if (kind === "enamel") addEnamelPainting(stand, profiles.enamel.slice(0, 11));
      if (kind === "guan") {
        const rim = new T.MeshStandardMaterial({ color: "#63534d", roughness: 0.42 });
        mesh(stand, new T.TorusGeometry(0.255, 0.012, 12, 128), rim, [0, 2, 0], [Math.PI / 2, 0, 0]);
        cylinder(stand, 0.32, 0.32, 0.035, rim, [0, 0.018, 0]);
      }
    }
    const light = new T.SpotLight("#f7f4eb", 48, 10, 0.55, 0.85, 2);
    light.position.set(x * 0.8, 6, z + 0.5);
    light.target.position.set(x, 2.5, z);
    root.add(light, light.target);
  }
}
