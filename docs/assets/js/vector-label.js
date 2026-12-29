import * as T from "three";
import { FontLoader } from "three/addons/loaders/FontLoader.js";

let fontPromise;
export function vectorLabel(parent, text, position, width, color) {
  const group = new T.Group();
  group.position.set(...position);
  parent.add(group);
  const background = new T.Mesh(new T.PlaneGeometry(width, width / 6),
    new T.MeshBasicMaterial({ color, side: T.DoubleSide }));
  group.add(background);
  fontPromise ||= new FontLoader().loadAsync(
    new URL("../fonts/helvetiker_regular.typeface.json", import.meta.url).href);
  fontPromise.then((font) => {
    if (group.userData.disposed) return;
    const geometry = new T.ShapeGeometry(font.generateShapes(text, 1), 8);
    geometry.computeBoundingBox();
    const bounds = geometry.boundingBox;
    const size = bounds.getSize(new T.Vector3());
    const scale = Math.min(width * 0.9 / Math.max(size.x, 0.01), width * 0.085 / Math.max(size.y, 0.01));
    geometry.translate(-(bounds.min.x + bounds.max.x) / 2, -(bounds.min.y + bounds.max.y) / 2, 0);
    const lettering = new T.Mesh(geometry, new T.MeshBasicMaterial({ color: "#263e34", side: T.DoubleSide }));
    lettering.scale.setScalar(scale);
    lettering.position.z = 0.005;
    group.add(lettering);
  });
  return group;
}
