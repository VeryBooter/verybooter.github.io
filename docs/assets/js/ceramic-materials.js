import * as T from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { TessellateModifier } from "three/addons/modifiers/TessellateModifier.js";

const glazeFunctions = `
varying vec2 vGlazeUv;
vec2 glazeHash(vec2 p) {
  return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);
}
float glazeNoise(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  vec2 u=f*f*(3.0-2.0*f);
  return mix(mix(glazeHash(i).x,glazeHash(i+vec2(1,0)).x,u.x),
             mix(glazeHash(i+vec2(0,1)).x,glazeHash(i+vec2(1,1)).x,u.x),u.y);
}
float crackEdge(vec2 p) {
  vec2 cell=floor(p), f=fract(p);
  float first=20.0, second=20.0;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) {
    vec2 offset=vec2(float(x),float(y));
    vec2 d=offset+glazeHash(cell+offset)-f;
    float distanceSquared=dot(d,d);
    if(distanceSquared<first) { second=first; first=distanceSquared; }
    else second=min(second,distanceSquared);
  }
  return sqrt(second)-sqrt(first);
}
`;
export function ceramicGlaze(kind) {
  const colors = { enamel: "#f0e9d7", ru: "#9dbdb9", guan: "#a3b2a7", jun: "#7e9ab1" };
  const glaze = new T.MeshPhysicalMaterial({
    color: colors[kind], roughness: kind === "ru" ? 0.25 : 0.17,
    clearcoat: 1, clearcoatRoughness: 0.08, ior: 1.52,
  });
  glaze.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vGlazeUv;")
      .replace("#include <uv_vertex>", "#include <uv_vertex>\nvGlazeUv = uv;");
    let color = `
      float clouding=glazeNoise(vGlazeUv*vec2(38.0,27.0));
      diffuseColor.rgb *= 0.97+clouding*0.05;
    `;
    if (kind === "ru" || kind === "guan") color += `
      float edge=crackEdge(vGlazeUv*vec2(${kind === "guan" ? "26.0,19.0" : "40.0,31.0"}));
      float aa=max(fwidth(edge),0.0005);
      float crack=1.0-smoothstep(0.003-aa,0.003+aa,edge);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(0.48,0.46,0.4),crack*${kind === "guan" ? "0.45" : "0.16"});
    `;
    if (kind === "jun") color += `
      vec2 kilnUv=vGlazeUv*vec2(6.0,5.0);
      float warp=glazeNoise(kilnUv*1.7);
      float bloom=glazeNoise(kilnUv+warp*2.0);
      float purple=smoothstep(0.48,0.72,bloom);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.29,0.105,0.20),purple*0.8);
      diffuseColor.rgb+=vec3(0.035,0.025,0.04)*glazeNoise(kilnUv*8.0);
    `;
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\n" + glazeFunctions)
      .replace("#include <color_fragment>", "#include <color_fragment>\n" + color);
  };
  glaze.customProgramCacheKey = () => "ceramic-glaze-" + kind;
  glaze.userData.surfaceSource = "analytic-procedural";
  return glaze;
}

export function addEnamelPainting(parent, outerProfile) {
  const radiusSamples = new T.CatmullRomCurve3(
    outerProfile.map(([r, y]) => new T.Vector3(r, y, 0)),
  ).getPoints(300).sort((a, b) => a.y - b.y);
  const radiusAt = (y) => {
    const index = radiusSamples.findIndex((sample) => sample.y >= y);
    if (index <= 0) return radiusSamples[Math.max(index, 0)].x;
    const a = radiusSamples[index - 1], b = radiusSamples[index];
    return T.MathUtils.lerp(a.x, b.x, (y - a.y) / Math.max(b.y - a.y, 0.00001));
  };
  const loader = new SVGLoader();
  fetch(new URL("../images/enamel-flowers.svg", import.meta.url).href)
    .then((response) => {
      if (!response.ok) throw new Error("Unable to load enamel vector artwork");
      return response.text();
    }).then((source) => {
    if (parent.userData.disposed) return;
    // SVGLoader uses the SVG 1.1 namespace for references.
    const compatible = source.replace("<svg ", '<svg xmlns:xlink="http://www.w3.org/1999/xlink" ')
      .replaceAll("href=", "xlink:href=");
    const drawing = loader.parse(compatible);
    const batches = new Map();
    const tessellator = new TessellateModifier(12, 6);
    let layer = 0;
    const bend = (geometry, color) => {
      const refined = tessellator.modify(geometry);
      geometry.dispose();
      geometry = refined;
      const offset = 0.006 + layer++ * 0.00001;
      const vertices = geometry.getAttribute("position");
      for (let i = 0; i < vertices.count; i++) {
        const angle = vertices.getX(i) / 1024 * Math.PI * 2;
        const height = 0.16 + (1 - vertices.getY(i) / 1024) * 1.45;
        const radius = radiusAt(height) + offset;
        vertices.setXYZ(i, Math.sin(angle) * radius, height, Math.cos(angle) * radius);
      }
      const normalized = geometry.index ? geometry.toNonIndexed() : geometry;
      if (normalized !== geometry) geometry.dispose();
      normalized.deleteAttribute("normal");
      normalized.deleteAttribute("uv");
      normalized.computeVertexNormals();
      const key = color.getHexString();
      if (!batches.has(key)) batches.set(key, []);
      batches.get(key).push(normalized);
    };
    for (const path of drawing.paths) {
      const style = path.userData.style;
      if (style.fill && style.fill !== "none")
        for (const shape of SVGLoader.createShapes(path))
          bend(new T.ShapeGeometry(shape, 24), new T.Color(style.fill));
      if (style.stroke && style.stroke !== "none")
        for (const subpath of path.subPaths) {
          const geometry = SVGLoader.pointsToStroke(subpath.getPoints(32), style, 12);
          if (geometry) bend(geometry, new T.Color(style.stroke));
        }
    }
    for (const [color, geometries] of batches) {
      const geometry = mergeGeometries(geometries);
      geometries.forEach((piece) => piece.dispose());
      const paint = new T.MeshPhysicalMaterial({
        color: "#" + color, roughness: 0.23, clearcoat: 1,
        clearcoatRoughness: 0.09, side: T.DoubleSide,
        polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
      });
      const ornament = new T.Mesh(geometry, paint);
      ornament.name = "enamel-vector-painting";
      parent.add(ornament);
    }
  });
}
