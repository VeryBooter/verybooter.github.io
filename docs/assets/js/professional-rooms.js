import * as T from "three";
import { box, cylinder, mesh, buildObject } from "./models.js";

export const artwork = {
  portrait: new URL(
    "../images/Fuller-black-hair-in-oil-portrait.png",
    import.meta.url,
  ).href,
  drawing: new URL("../images/face-drawing.svg", import.meta.url).href,
};
const loader = new T.TextureLoader();
function caption(root, text, position, width = 3) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 160;
  const g = c.getContext("2d");
  g.fillStyle = "#f3eee2";
  g.fillRect(0, 0, 1024, 160);
  g.fillStyle = "#243c3a";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "500 48px Georgia";
  g.fillText(text, 512, 80, 960);
  const texture = new T.CanvasTexture(c);
  texture.colorSpace = T.SRGBColorSpace;
  return mesh(
    root,
    new T.PlaneGeometry(width, (width * 160) / 1024),
    new T.MeshBasicMaterial({ map: texture, toneMapped: false }),
    position,
  );
}
function frame(root, url, position, w, h, title, id) {
  const group = new T.Group();
  group.position.set(...position);
  root.add(group);
  box(group, w + 0.18, h + 0.18, 0.14, "brass");
  box(group, w, h, 0.16, "cream");
  const material = new T.MeshBasicMaterial({ color: "#ffffff" });
  loader.load(url, (t) => {
    t.colorSpace = T.SRGBColorSpace;
    material.map = t;
    material.needsUpdate = true;
  });
  mesh(group, new T.PlaneGeometry(w - 0.16, h - 0.16), material, [0, 0, 0.1]);
  group.userData.exhibitTitle = title;
  group.userData.artwork = id;
  caption(group, title, [0, -h / 2 - 0.35, 0.12], w);
  return group;
}
function portal(root, title, destination, x) {
  const g = new T.Group();
  g.position.set(x, 0, -6.8);
  root.add(g);
  box(g, 4.7, 5.6, 0.4, "wood", [0, 2.7, 0]);
  box(g, 4.3, 5.2, 0.45, "black", [0, 2.7, 0.02]);
  for (let i = 0; i < 5; i++)
    box(
      g,
      0.1,
      3.5,
      0.05,
      ["blue", "green", "brass"][i % 3],
      [-1.5 + i * 0.75, 2.6, 0.28],
      [0, 0, (i - 2) * 0.15],
    );
  g.userData.destination = destination;
  g.userData.exhibitTitle = title;
  caption(g, title, [0, 5.8, 0.3], 4.5);
}
function projectStand(root, id, title, x, z = -3) {
  const g = new T.Group();
  g.position.set(x, 0, z);
  root.add(g);
  cylinder(g, 1.1, 1.25, 0.22, "brass", [0, 0.1, 0]);
  box(g, 1.8, 1.6, 1.8, "stone", [0, 0.95, 0]);
  const model = id === "voxelcraft" ? new T.Group() : buildObject(id);
  if (id === "voxelcraft") {
    for (let x = -2; x <= 2; x++)
      for (let z = -2; z <= 2; z++) {
        const h = 0.3 + (Math.sin(x * 1.8 + z) * 0.5 + 0.5) * 0.5;
        box(model, 0.35, h, 0.35, "wood", [x * 0.35, h / 2, z * 0.35]);
        box(model, 0.35, 0.07, 0.35, "green", [x * 0.35, h + 0.035, z * 0.35]);
      }
    box(model, 0.13, 0.65, 0.13, "wood", [0.4, 1, 0.3]);
    box(model, 0.65, 0.6, 0.65, "green", [0.4, 1.5, 0.3]);
  }
  model.position.set(0, 2.15, 0);
  model.scale.multiplyScalar(1.5);
  g.add(model);
  const button = cylinder(
    g,
    0.42,
    0.42,
    0.15,
    new T.MeshStandardMaterial({ color: "#b94732", roughness: 0.35 }),
    [0, 0.6, 1.05],
    [Math.PI / 2, 0, 0],
  );
  g.userData.action = () => {
    g.userData.pressedAt = performance.now();
  };
  g.userData.tick = (now) => {
    button.position.z =
      1.05 - (now - (g.userData.pressedAt || -1000) < 180 ? 0.08 : 0);
  };
  g.userData.projectId = id;
  g.userData.exhibitTitle = title;
  caption(g, title, [0, 1.1, 1], 2.4);
  return g;
}
function projects(root) {
  caption(root, "PERSONAL PROJECTS", [0, 6.6, -7.6], 9);
  const g = projectStand(root, "voxelcraft", "VoxelCraft", 0, -3);
  g.scale.setScalar(1.6);
  const podium = new T.Group();
  podium.position.set(0, 0, 2.5);
  root.add(podium);
  cylinder(podium, 1.1, 1.35, 0.3, "brass", [0, 0.15, 0]);
  cylinder(podium, 0.8, 1, 1.5, "stone", [0, 1, 0]);
  const button = cylinder(
    podium,
    0.8,
    0.8,
    0.3,
    new T.MeshStandardMaterial({ color: "#b94732", roughness: 0.3 }),
    [0, 1.95, 0],
  );
  podium.name = "big-project-button";
  podium.userData.projectId = "voxelcraft";
  podium.userData.exhibitTitle = "Open VoxelCraft";
  podium.userData.action = () => {
    podium.userData.pressedAt = performance.now();
  };
  podium.userData.tick = (now) => {
    button.position.y =
      1.95 - (now - (podium.userData.pressedAt || -1000) < 180 ? 0.17 : 0);
  };
  caption(podium, "PRESS TO EXPLORE", [0, 1.1, 0.96], 2);
}
function gallery(root) {
  caption(root, "GALLERY · IMAGE STUDIES", [0, 6.8, -7.7], 10);
  frame(
    root,
    artwork.portrait,
    [-4, 3.8, -7.6],
    3.8,
    4.6,
    "Portrait",
    "portrait",
  );
  frame(
    root,
    artwork.drawing,
    [2, 3.8, -7.6],
    3.8,
    4.6,
    "Face drawing",
    "drawing",
  );
}
function work(root) {
  caption(root, "WORK · ENGINEERING & RESEARCH", [0, 6.7, -7.65], 11);
  [
    ["sailbot", "SailBot"],
    ["kichua", "Kichua"],
    ["rocket", "SOAR"],
    ["drone", "Drone"],
  ].forEach(([id, title], i) =>
    projectStand(root, id, title, -6.6 + i * 4.4, -3),
  );
}
function art(root) {
  caption(root, "ART · COLLABORATION", [0, 6.8, -7.6], 10);
  [
    ["hackathon", "Merry-Men"],
    ["games", "Indie Game"],
    ["house", "House"],
  ].forEach(([id, title], i) =>
    projectStand(root, id, title, -5.2 + i * 5.2, -2),
  );
  portal(root, "LENS DWELLERS · CINEMA", "cinema", 6.5);
  frame(
    root,
    artwork.drawing,
    [-7.5, 4, -7.6],
    2.5,
    3.3,
    "Face drawing",
    "drawing",
  );
}
function desk(root) {
  caption(root, "GAME DEVELOPMENT · AT MY DESK", [0, 6.7, -7.6], 11);
  box(root, 8, 0.22, 3, "wood", [0, 2.5, -3]);
  for (const x of [-3.5, 3.5])
    for (const z of [-4, -2]) box(root, 0.18, 2.5, 0.18, "black", [x, 1.25, z]);
  for (const x of [-2, 2]) {
    box(root, 3.5, 2.2, 0.16, "black", [x, 4.1, -4]);
    const screen = new T.Group();
    screen.position.set(x, 4.1, -3.9);
    root.add(screen);
    box(screen, 3.25, 1.95, 0.04, "blue");
    for (let i = 0; i < 16; i++)
      box(screen, 0.25, 0.12, 0.02, i % 3 ? "green" : "brass", [
        -1.3 + (i % 6) * 0.48,
        -0.7 + Math.floor(i / 6) * 0.3,
        0.03,
      ]);
    box(root, 0.12, 1, 0.12, "black", [x, 2.9, -4]);
  }
  for (let row = 0; row < 4; row++)
    for (let col = 0; col < 12; col++)
      box(root, 0.14, 0.06, 0.13, "cream", [
        -1.1 + col * 0.19,
        2.67,
        -2.6 + row * 0.18,
      ]);
  box(root, 0.28, 0.12, 0.4, "black", [1.7, 2.68, -2.25]);
  // A seated working figure, oriented toward the game screens.
  const person = new T.Group();
  person.position.set(0, 0, -0.7);
  root.add(person);
  box(person, 1.2, 0.18, 1.2, "black", [0, 1.5, 0]);
  box(person, 1.2, 1.5, 0.15, "black", [0, 2.1, 0.55]);
  mesh(person, new T.CapsuleGeometry(0.35, 0.65, 4, 12), "blue", [0, 2.25, 0]);
  mesh(person, new T.SphereGeometry(0.29, 16, 12), "cream", [0, 3.1, 0]);
  for (const x of [-0.4, 0.4]) {
    box(person, 0.17, 0.8, 0.18, "blue", [x, 2.4, -0.3], [0.8, 0, 0]);
    box(person, 0.2, 0.2, 0.7, "wood", [x * 0.7, 1.65, -0.4]);
    box(person, 0.2, 1.1, 0.2, "wood", [x * 0.7, 1, -0.7]);
  }
  projectStand(root, "games", "Indie Game", 6, 0);
}
function lightRoom(root) {
  caption(root, "LIGHT ROOM · REAL-TIME STUDIES", [0, 7, -7.5], 12);
  const uniforms = { uTime: { value: 0 }, uMode: { value: 0 } };
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader:
      "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `
 varying vec2 vUv;uniform float uTime;uniform float uMode;
 void main(){vec2 p=(vUv-.5)*vec2(2.,1.);float r=length(p);vec3 c;
 if(uMode<.5){float rings=sin(38.*length(p-vec2(.28*sin(uTime*.4),0.)) - uTime*2.)+sin(38.*length(p+vec2(.28,0.))-uTime*2.);c=.08+vec3(.16,.55,.7)*(rings*.25+.5);}
 else if(uMode<1.5){float a=atan(p.y,p.x)+uTime*.15;float ring=exp(-pow((r-.25)*55.,2.));float dust=pow(max(0.,sin(a*42.+r*120.-uTime)),8.);c=vec3(.01,.015,.04)+ring*vec3(1.,.66,.28)+dust*.18*step(.26,r);c*=smoothstep(.20,.23,r);}
 else{vec2 z=p*1.7;float n=0.;for(int i=0;i<32;i++){z=vec2(z.x*z.x-z.y*z.y,2.*z.x*z.y)+vec2(-.72,.19+.08*sin(uTime*.2));if(dot(z,z)>16.)break;n+=1.;}c=.5+.5*cos(vec3(0.,2.,4.)+n*.24+uTime*.1);c*=n/32.;}
 gl_FragColor=vec4(c,1.);}`,
  });
  box(root, 17.4, 6.1, 0.2, "black", [0, 3.7, -7.4]);
  mesh(root, new T.PlaneGeometry(17, 5.7), material, [0, 3.7, -7.25]);
  root.userData.renderUniforms = uniforms;
  root.userData.tick = (now) => (uniforms.uTime.value = now * 0.001);
  ["Wave interference", "Gravitational lensing", "Julia fractal"].forEach(
    (name, i) => {
      const g = new T.Group();
      g.position.set(-4 + i * 4, 0, 0);
      root.add(g);
      cylinder(g, 0.7, 0.9, 1.4, "stone", [0, 0.7, 0]);
      cylinder(g, 0.6, 0.6, 0.15, "brass", [0, 1.5, 0]);
      g.userData.exhibitTitle = name;
      g.userData.action = () => {
        uniforms.uMode.value = i;
      };
      caption(g, name, [0, 1, 1], 3.4);
    },
  );
}
export function buildProfessionalRoom(id, root) {
  const builders = {
    projects,
    gallery,
    work,
    art,
    desk,
    optics: lightRoom,
    museum: (r) => {
      caption(r, "MUSEUM", [0, 7, -7.6], 10);
      portal(r, "CONCEPTS", "concepts", -6.5);
      portal(r, "WORK", "work", 0);
      portal(r, "ART & COLLABORATION", "art", 6.5);
    },
  };
  if (!builders[id]) return false;
  builders[id](root);
  return true;
}
