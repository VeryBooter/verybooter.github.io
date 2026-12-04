import * as T from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { TessellateModifier } from "three/addons/modifiers/TessellateModifier.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export function vectorArtwork(source, width, height, radius = null) {
  const compatible = source.replace("<svg ", '<svg xmlns:xlink="http://www.w3.org/1999/xlink" ')
    .replaceAll("href=", "xlink:href=").replaceAll("currentColor", "#d3b66f");
  const drawing = new SVGLoader().parse(compatible);
  const view = drawing.xml.viewBox.baseVal;
  const sourceWidth = view.width || Number(drawing.xml.getAttribute("width"));
  const sourceHeight = view.height || Number(drawing.xml.getAttribute("height"));
  const batches = new Map();
  const tessellator = new TessellateModifier(18, 6);
  let layer = 0;
  function append(geometry, color) {
    const depth = 0.002 + layer++ * 0.0002;
    if (radius !== null) {
      const refined = tessellator.modify(geometry);
      geometry.dispose();
      geometry = refined;
    }
    const vertices = geometry.getAttribute("position");
    for (let i = 0; i < vertices.count; i++) {
      const u = vertices.getX(i) / sourceWidth;
      const v = vertices.getY(i) / sourceHeight;
      if (radius === null) vertices.setXYZ(i, (u - 0.5) * width, (0.5 - v) * height, depth);
      else {
        const angle = u * Math.PI * 2;
        const r = radius + (v - 0.5) * 0.08 + depth;
        vertices.setXYZ(i, Math.sin(angle) * r, (0.5 - v) * height, Math.cos(angle) * r);
      }
    }
    const plain = geometry.index ? geometry.toNonIndexed() : geometry;
    if (plain !== geometry) geometry.dispose();
    plain.deleteAttribute("normal"); plain.deleteAttribute("uv");
    plain.computeVertexNormals();
    const key = new T.Color(color).getHexString();
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push(plain);
  }
  for (const path of drawing.paths) {
    const style = path.userData.style;
    if (radius !== null && path.userData.node.nodeName === "rect") continue;
    if (style.fill && style.fill !== "none" && !style.fill.startsWith("url"))
      for (const shape of SVGLoader.createShapes(path))
        append(new T.ShapeGeometry(shape, 18), style.fill);
    if (style.stroke && style.stroke !== "none" && !style.stroke.startsWith("url"))
      for (const subpath of path.subPaths) {
        const geometry = SVGLoader.pointsToStroke(subpath.getPoints(24), style, 10);
        if (geometry) append(geometry, style.stroke);
      }
  }
  return [...batches].map(([color, geometries]) => {
    const geometry = mergeGeometries(geometries);
    geometries.forEach((part) => part.dispose());
    return {
      geometry,
      material: new T.MeshStandardMaterial({
        color: "#" + color, roughness: 0.62, metalness: 0.18,
        side: T.DoubleSide,
      }),
    };
  });
}

export function placeVectorArtwork(root, artwork, placements) {
  const transform = new T.Object3D();
  for (const { geometry, material } of artwork) {
    const instance = new T.InstancedMesh(geometry, material, placements.length);
    placements.forEach(({ position, rotation = [0, 0, 0] }, index) => {
      transform.position.set(...position);
      transform.rotation.set(...rotation);
      transform.updateMatrix();
      instance.setMatrixAt(index, transform.matrix);
    });
    instance.name = "vector-ornament";
    root.add(instance);
  }
}
