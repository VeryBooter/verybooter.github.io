import { buildSpace, animateSpace } from "./spaces.js";
import { roomViewPose } from "./room-views.js";
import { buildCartoonClouds, animateClouds } from "./weather.js";
import {
  buildAttendant,
  poseAttendant,
  reachAttendant,
  crouchAttendant,
} from "./attendants.js";
import { buildInteriorFeatures, buildProjector } from "./interior.js";
import { buildDaylight, updateDaylight } from "./daylight.js";
import { animateHouse } from "./house-sequence.js";
import * as T from "three";
import {
  CSS3DRenderer,
  CSS3DObject,
} from "three/addons/renderers/CSS3DRenderer.js";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { buildRoom, buildCabinet, palette, positionRobot, withRoomGeometry } from "./models.js";
import { cameraPose } from "./camera.js";
import { drawingPosition } from "./exhibit-layout.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createRoomWalk } from "./room-walk.js";
import { sailbotObstacles } from "./sailbot-room.js";

import { createRenderBudget, disposeRoom } from "./render-budget.js";
import { createRenderMonitor } from "./render-monitor.js";

const galleryObstacles = [
        [-5.85, 1.45, -28.8, -24.3], // Cabinet, including open doors.
        [1.0, 7.2, -31.8, -31.1], // Mirror surface.
        [-5.4, -3.6, -28.7, -26.7], // Lamp pedestal.
        [1.7, 3.3, -29.0, -27.4], // Standing exhibit.
      ];
const opticsObstacles = [[-5, 5, -2.25, 0.25], [-8, -4, -6.25, -3.75], [-3, 3, -7.5, -5],
           ...[[-9, -2.8], [-9, 2.8], [-9, 8.6], [9, -2.8], [9, 2.8]].map(([x, z]) => [x - 1.05, x + 1.05, z - 0.85, z + 0.85]),
           ...[-7.8, 7.8].flatMap((x) => [-5.7, 0, 5.7].map((z) => [x - 0.65, x + 0.65, z - 0.65, z + 0.65]))];
const night = { background: "palace", lighting: "night" };
const daylightAndLamp = { background: "palace", lighting: "both" };
const ease = (t) => 1 - Math.pow(1 - t, 3);
const lerp = T.MathUtils.lerp;
export class GalleryScene {
  constructor(
    canvas,
    projects,
    {
      onSelect,
      onHover,
      onFailure,
      onFrame,
      onGameButton,
      onEnterRoom,
      onToggleCabinet,
      onLocationChange,
      onVisitSpace,
      onSpaceObject,
    } = {},
  ) {
    this.canvas = canvas;
    this.projects = projects;
    this.onSelect = onSelect;
    this.onHover = onHover;
    this.onFailure = onFailure;
    this.onFrame = onFrame;
    this.onGameButton = onGameButton;
    this.onLocationChange = onLocationChange;
    this.onEnterRoom = onEnterRoom;
    this.spaceRoots = new Map();
    this.space = null;
    this.walk = createRoomWalk(canvas, () => ["optics", "sailbot"].includes(this.space));
    this.galleryWalk = createRoomWalk(canvas, () => !this.space &&
      this.entryProgress === 1 && this.entryTarget === 1 && !this.active && !this.viewTransition,
      [-12.3, 12.3, -32.1, -6]);
    this.galleryWalkReady = false;
    this.spaceAngle = 0;
    this.onVisitSpace = onVisitSpace;
    this.onSpaceObject = onSpaceObject;
    this.view = "cabinet";
    this.entryProgress = 0;
    this.entryTarget = 0;
    this.entranceAngle = 0;
    this.location = "courtyard";
    this.preferences = { theme: "light", weather: "clear", motion: true };
    this.progress = 0;
    this.open = false;
    this.doorAngle = 0;
    this.active = null;
    this.visible = true;
    this.paused = false;
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(
      Math.min(devicePixelRatio, innerWidth <= 1000 ? 1.35 : 1.75),
    );
    this.renderer.shadowMap.enabled = innerWidth > 1000;
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.renderer.outputColorSpace = T.SRGBColorSpace;
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;
    this.scene = new T.Scene();
    this.scene.background = new T.Color("#eee9df");
    this.scene.fog = new T.Fog("#eee9df", 26, 65);
    this.camera = new T.PerspectiveCamera(38, 1, 0.1, 2000);
    this.raycaster = new T.Raycaster();
    this.room = buildRoom(this.scene);
    new T.TextureLoader().load(
      new URL(
        "../images/Fuller-black-hair-in-oil-portrait.png",
        import.meta.url,
      ).href,
      (texture) => {
        texture.colorSpace = T.SRGBColorSpace;
        // Preserve the image proportions while framing head through belly.
        texture.repeat.set(0.7, 0.6);
        texture.offset.set(0.15, 0.29);
        const material = this.room.getObjectByName(
          "supplied-oil-portrait",
        ).material;
        material.map = texture;
        material.needsUpdate = true;
        this.mirror?.userData.invalidate("portrait-loaded");
        this.renderer.compile(this.scene, this.camera);
      },
    );
    this.collection = buildCabinet(this.scene, projects);
    this.mirror = buildInteriorFeatures(this.scene);
    this.projector = buildProjector(this.scene);
    this.setAttendant("roman");
    this.vectorArtworkLoaded = false;
    new SVGLoader().load(
      new URL("../images/face-drawing.svg", import.meta.url).href,
      (data) => {
        const artwork =
          this.collection.exhibits.get("drawing").userData.parts.artwork;
        const vectors = new T.Group();
        vectors.name = "vector-face-strokes";
        const fit = 1.34 / 95.46283;
        vectors.position.set(-(70.84971 * fit) / 2, 0.67, 0.012);
        vectors.scale.set(fit, -fit, 1);
        for (const path of data.paths) {
          for (const shape of SVGLoader.createShapes(path)) {
            const geometry = new T.ShapeGeometry(shape, 24);
            const stroke = new T.Mesh(
              geometry,
              new T.MeshBasicMaterial({ color: "#000000", side: T.DoubleSide }),
            );
            stroke.userData.projectId = "drawing";
            vectors.add(stroke);
          }
        }
        artwork.add(vectors);
        this.vectorArtworkLoaded = true;
        this.mirror.userData.invalidate("drawing-loaded");
      },
    );
    this.uiRenderer = new CSS3DRenderer();
    this.uiRenderer.domElement.style.pointerEvents = "none";
    document
      .querySelector("#architectural-ui")
      .append(this.uiRenderer.domElement);
    this.roofControls = new CSS3DObject(
      document.querySelector("#roof-controls"),
    );
    this.pedimentName = new CSS3DObject(
      document.querySelector("#pediment-name"),
    );
    this.pedimentName.position.set(0, 10.35, -3.2);
    this.pedimentName.scale.setScalar(0.012);
    this.scene.add(this.pedimentName);
    this.roofControls.name = "navigation-on-rectangular-roof";
    this.roofControls.position.set(0, 9, -2.48);
    this.roofControls.scale.setScalar(0.02);
    this.scene.add(this.roofControls);
    this.wallIndex = new CSS3DObject(
      document.querySelector(".collection-index"),
    );
    this.wallIndex.name = "numbered-exhibits-on-interior-wall";
    this.wallIndex.position.set(8.4, 4.7, -32.65);
    this.wallIndex.scale.setScalar(0.018);
    this.wallIndex.element.dataset.wallMounted = "true";
    document.body.append(this.wallIndex.element);
    this.wallHeading = new CSS3DObject(
      document.querySelector(".gallery-heading"),
    );
    this.wallHeading.position.set(-10.6, 8.25, -32.65);
    this.wallHeading.scale.setScalar(0.011);
    this.scene.add(this.wallHeading);
    this.roadSign = new CSS3DObject(
      document.createElement("div"),
    );
    this.roadSign.position.set(-7.7, 3.4, -0.8);
    this.roadSign.scale.setScalar(0.012);
    this.scene.add(this.roadSign);
    this.futureBoard = new CSS3DObject(document.querySelector("#future-board"));
    this.futureBoard.position.set(8.4, 0.3, -32.65);
    this.futureBoard.scale.setScalar(0.014);
    this.scene.add(this.futureBoard);
    this.doorControl = new CSS3DObject(document.querySelector("#enter-room"));
    this.doorControl.position.set(0.35, 2.75, -4.68);
    this.doorControl.scale.setScalar(0.012);
    this.scene.add(this.doorControl);
    this.roofControls.element.dataset.mounted = "true";
    this.doorControl.element.dataset.mounted = "true";
    this.ambient = new T.HemisphereLight("#fff7e5", "#807561", 2.3);
    this.scene.add(this.ambient);
    this.sun = new T.DirectionalLight("#fff2d2", 3.2);
    this.sun.position.set(-7, 13, 10);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    Object.assign(this.sun.shadow.camera, {
      left: -15,
      right: 15,
      top: 15,
      bottom: -15,
      near: 0.5,
      far: 45,
    });
    this.sun.shadow.bias = -0.001;
    this.scene.add(this.sun);
    this.monitor = createRenderMonitor(this.renderer, this.sun);
    this.renderBudget = createRenderBudget();
    this.posePosition = new T.Vector3();
    this.poseQuaternion = new T.Quaternion();
    this.approachTarget = new T.Vector3(120, 2.2, 1.8);
    this.renderer.shadowMap.autoUpdate = false;
    this.fill = new T.DirectionalLight("#c5d7d3", 1);
    this.sky = buildDaylight(this.scene, this.sun);
    this.fill.position.set(9, 7, -1);
    this.scene.add(this.fill);
    this.clouds = buildCartoonClouds(this.scene);
    const rainPoints = [];
    for (let i = 0; i < 650; i++) {
      const x = (Math.sin(i * 73.7) * 0.5 + 0.5) * 35 - 17;
      const y = (i / 650) * 24;
      const z = (Math.cos(i * 44.3) * 0.5 + 0.5) * 18 - 7;
      rainPoints.push(x, y, z, x - 0.06, y - 0.65, z);
    }
    const rainGeometry = new T.BufferGeometry();
    rainGeometry.setAttribute(
      "position",
      new T.Float32BufferAttribute(rainPoints, 3),
    );
    this.rain = new T.LineSegments(
      rainGeometry,
      new T.LineBasicMaterial({
        color: "#647c7c",
        transparent: true,
        opacity: 0.6,
      }),
    );
    this.scene.add(this.rain);
    this.particles = new T.InstancedMesh(
      new T.BoxGeometry(0.11, 0.11, 0.11),
      palette.brass,
      40,
    );
    this.particles.visible = false;
    this.scene.add(this.particles);
    this.dummy = new T.Object3D();
    this.smoke = new T.InstancedMesh(
      new T.SphereGeometry(0.3, 10, 6),
      new T.MeshBasicMaterial({
        color: "#e9e0cc",
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      }),
      24,
    );
    this.smoke.visible = false;
    this.scene.add(this.smoke);
    this.resize = () => {
      this.forceDraw = true;
      this.mobile = innerWidth <= 1000;
      this.renderer.setPixelRatio(
        Math.min(devicePixelRatio, this.mobile ? 1.35 : 1.75),
      );
      this.renderer.shadowMap.enabled = true;
      this.sun.shadow.mapSize.set(
        this.mobile ? 1024 : 2048,
        this.mobile ? 1024 : 2048,
      );
      this.wallIndex.position.set(
        this.mobile ? 0 : -10.6,
        this.mobile ? 8 : 3.2,
        -32.65,
      );
      this.wallIndex.scale.setScalar(this.mobile ? 0.018 : 0.011);
      this.futureBoard.position.set(6.8, 4.8, -5.5);
      this.futureBoard.rotation.y = Math.PI;
      this.futureBoard.scale.setScalar(innerWidth < 600 ? 0.006 : 0.012);
      this.projector.userData.aim(this.futureBoard.position, false);
      this.mirror.userData.frame.position.set(4.1, 4.5, -31.5);
      this.mirror.userData.frame.rotation.z = Math.PI / 2;
      this.mirror.userData.frame.scale.set(1.8, 2.05, 1.75);
      this.mirror.userData.invalidate("resize", true);
      this.renderer.setSize(innerWidth, innerHeight, false);
      this.uiRenderer.setSize(innerWidth, innerHeight);
      this.room.children
        .filter((child) => child.name === "pediment-slope")
        .forEach((trim) => {
          trim.position.y = trim.userData.baseY + (this.mobile ? 0.5 : 0);
        });
      this.roofControls.element.style.width = this.mobile ? "560px" : "1240px";
      this.roofControls.scale.setScalar(this.mobile ? 0.045 : 0.02);
      this.doorControl.scale.setScalar(this.mobile ? 0.03 : 0.02);
      this.room.userData.roofBar.scale.y = this.mobile ? 2 : 1;
      this.room.getObjectByName("triangular-pediment").position.y = this.mobile
        ? 10.05
        : 9.55;
      this.room.userData.logo.position.y = this.mobile ? 10.85 : 10.35;
      this.pedimentName.position.y = this.room.userData.logo.position.y;
      this.camera.aspect = innerWidth / innerHeight;
      this.camera.fov = this.mobile ? 42 : 38;
      this.camera.updateProjectionMatrix();
      const drawing = this.collection.exhibits.get("drawing");
      drawing.position.set(...drawingPosition(this.mobile));
      drawing.userData.basePosition.copy(drawing.position);
      const lamp = this.collection.exhibits.get("lamp");
      lamp.position.x = this.mobile ? -3.9 : -4.5;
      lamp.userData.basePosition.copy(lamp.position);
    };
    this.resize();
    window.addEventListener("resize", this.resize);
    this.contextLost = (e) => {
      e.preventDefault();
      this.pause();
      onFailure?.(
        "The 3D view was interrupted. Every exhibit is still available in the index.",
      );
    };
    canvas.addEventListener("webglcontextlost", this.contextLost);
    this.handleMove = (e) => {
      if (!this.visible || this.active) return;
      const id = this.pick(e);
      canvas.style.cursor = id || this.pickEntrance(e) ? "pointer" : "default";
      onHover?.(id === "cabinet-knob" ? null : id);
    };
    this.pointerDown = (e) => {
      this.pointerStart = { x: e.clientX, y: e.clientY };
    };
    this.handleClick = (e) => {
      if (this.active?.id === "games" && this.pointerStart) {
        const button = this.pickGameButton(e);
        if (button !== null) this.onGameButton?.(button);
        return;
      }
      if (this.entryProgress < 0.1 && this.pickEntrance(e)) {
        onEnterRoom?.();
        return;
      }
      if (this.active || !this.pointerStart) return;
      if (
        Math.hypot(
          e.clientX - this.pointerStart.x,
          e.clientY - this.pointerStart.y,
        ) > 12
      )
        return;
      if (this.space) {
        const rect = this.canvas.getBoundingClientRect();
        this.raycaster.setFromCamera(
          new T.Vector2(
            ((e.clientX - rect.left) / rect.width) * 2 - 1,
            (-(e.clientY - rect.top) / rect.height) * 2 + 1,
          ),
          this.camera,
        );
        let hit = this.raycaster.intersectObject(
          this.spaceRoots.get(this.space),
          true,
        )[0]?.object;
        while (hit && !hit.userData.destination && !hit.userData.exhibitTitle)
          hit = hit.parent;
        if (hit?.userData.destination)
          this.onVisitSpace?.(hit.userData.destination);
        else if (hit) {
          hit.userData.action?.();
          this.onSpaceObject?.(hit.userData.exhibitTitle);
        }
        return;
      }
      const id = this.pick(e);
      if (id === "cabinet-knob") onToggleCabinet?.();
      else if (id) onSelect?.(id);
    };
    this.leave = () => onHover?.(null);
    canvas.addEventListener("pointermove", this.handleMove);
    canvas.addEventListener("pointerdown", this.pointerDown);
    canvas.addEventListener("pointerup", this.handleClick);
    canvas.addEventListener("pointerleave", this.leave);
    this.frameTimes = [];
    this.look = new T.Vector3();
    this.last = performance.now();
    this.tick = this.tick.bind(this);
    this.resume();
  }
  setAttendant(kind) {
    if (this.attendant) {
      this.attendant.removeFromParent();
      const geometries = new Set(),
        materials = new Set();
      this.attendant.traverse((item) => {
        if (item.geometry) geometries.add(item.geometry);
        if (item.material) materials.add(item.material);
      });
      geometries.forEach((item) => item.dispose());
      materials.forEach((item) => item.dispose());
    }
    this.attendant = buildAttendant(kind);
    this.attendant.visible = false;
    this.collection.cabinet.add(this.attendant);
    this.mirror?.userData.invalidate("attendant");
  }
  setPreferences(preferences) {
    this.mirror?.userData.invalidate("daylight");
    this.forceDraw = true;
    this.preferences = { ...preferences };
    const dark = preferences.theme === "dark";
    const weather = preferences.weather;
    this.scene.background.set(dark ? "#202822" : "#eee9df");
    this.scene.fog.color.copy(this.scene.background);
    this.ambient.intensity = dark ? 0.85 : weather === "clear" ? 2.3 : 1.65;
    this.sun.intensity = dark ? 0.55 : weather === "clear" ? 3.2 : 1.6;
    this.fill.intensity = dark ? 0.5 : 1;
    updateDaylight(this);
  }
  get activeMirror() {
    return this.space ? this.spaceRoots.get(this.space)?.userData.mirror ?? null :
      this.entryProgress > 0.9 ? this.mirror : null;
  }
  releaseSpace() {
    const root = this.spaceRoots.get(this.space);
    if (root) disposeRoom(root, this.scene);
    this.spaceRoots.clear();
    this.scene.environment = null;
    this.studioEnvironmentTarget?.dispose();
    this.studioEnvironmentTarget = null;
    this.renderer.renderLists.dispose();
    this.mirror.userData.release();
  }
  openSpace(id) {
    this.galleryWalk.reset();
    this.galleryWalkReady = false;
    this.walk.reset();
    if (id === "sailbot") this.walk.position.z = 3.8;
    this.reset();
    const next = id === "cabinet" ? null : id;
    this.forceDraw = true;
    if (this.space !== next) {
      this.releaseSpace();
      this.monitor.leave(next ?? "gallery");
      this.frameTimes.length = 0;
    }
    this.space = next;
    if (this.space && !this.spaceRoots.has(id)) {
      if (id === "optics" || id === "sailbot") {
        const environment = new RoomEnvironment();
        const generator = new T.PMREMGenerator(this.renderer);
        try {
          this.studioEnvironmentTarget = generator.fromScene(environment);
          this.scene.environment = this.studioEnvironmentTarget.texture;
        } finally {
          environment.dispose();
          generator.dispose();
        }
      }
      const root = withRoomGeometry(() => buildSpace(id));
      if (id === "cinema") {
        const video = document.querySelector("#film-video");
        const texture = new T.VideoTexture(video);
        texture.colorSpace = T.SRGBColorSpace;
        const screen = root.getObjectByName("cinema-screen");
        screen.material.map = texture;
        screen.material.needsUpdate = true;
      }
      this.spaceRoots.set(id, root);
      this.scene.add(root);
    }

    this.spaceAngle = 0;
    this.viewTransition = null;
    this.spaceApproach = null;
    this.snapInside();
    if (!this.space) this.mirror.userData.invalidate("return-to-gallery");
  }
  spaceObjects() {
    const result = [];
    this.spaceRoots.get(this.space)?.traverse((item) => {
      if (item.userData.exhibitTitle) result.push(item);
    });
    return result;
  }
  inspectSpaceObject(index) {
    const item = this.spaceObjects()[index];
    item?.userData.action?.();
    if (item) this.onSpaceObject?.(item.userData.exhibitTitle);
  }
  approachBenedum() {
    const door = this.spaceRoots
      .get("benedum")
      ?.getObjectByName("campus-entry");
    if (door) door.rotation.y = Math.PI / 2;
    this.spaceApproach = {
      start: performance.now(),
      position: this.camera.position.clone(),
    };
  }
  setView(view, animate = true) {
    this.galleryWalk.reset();
    this.galleryWalkReady = false;
    this.view = view;
    this.viewTransition =
      animate && this.preferences.motion
        ? {
            start: performance.now(),
            position: this.camera.position.clone(),
            quaternion: this.camera.quaternion.clone(),
            fov: this.camera.fov,
          }
        : null;
  }
  beginExit() {
    this.galleryWalk.reset();
    this.galleryWalkReady = false;
    this.exitCamera = {
      position: this.camera.position.clone(),
      quaternion: this.camera.quaternion.clone(),
      fov: this.camera.fov,
      progress: this.entryProgress,
    };
  }
  setProgress(value) {
    this.progress = T.MathUtils.clamp(value, 0, 1);
    this.entryTarget = this.progress > 0.4 ? 1 : 0;
  }
  snapInside() {
    this.entryTarget = 1;
    this.entryProgress = 1;
  }
  pickEntrance(event) {
    if (this.entryProgress > 0.2) return false;
    const rect = this.canvas.getBoundingClientRect();
    this.raycaster.setFromCamera(
      new T.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        (-(event.clientY - rect.top) / rect.height) * 2 + 1,
      ),
      this.camera,
    );
    return this.raycaster
      .intersectObject(this.room.userData.portal, true)
      .some((hit) => hit.object.userData.entranceDoor);
  }
  setDoors(open) {
    this.open = open;
  }
  pick(event) {
    if (this.entryProgress < 0.95 || this.space || this.view !== "cabinet")
      return null;
    const rect = this.canvas.getBoundingClientRect();
    this.raycaster.setFromCamera(
      new T.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        (-(event.clientY - rect.top) / rect.height) * 2 + 1,
      ),
      this.camera,
    );
    const hits = this.raycaster.intersectObjects(
      [...this.collection.exhibits.values()]
        .filter(
          (item) =>
            this.open ||
            ["lamp", "satellite", "drawing"].includes(item.userData.projectId),
        )
        .concat(this.collection.doors.map(({ hinge }) => hinge)),
      true,
    );
    // Glass and door frames have no action. They must not swallow the
    // handle hit when an open door turns its glass towards the camera.
    const hit = hits.find(({ object }) =>
      object.userData.cabinetKnob || object.userData.projectId,
    )?.object;
    return hit?.userData.cabinetKnob
      ? "cabinet-knob"
      : hit?.userData.projectId || null;
  }
  select(id, motion = true, duration = 750) {
    this.reset();
    if (!["lamp", "satellite", "drawing"].includes(id)) this.open = true;
    this.active = { id, start: performance.now(), motion, duration };
    this.collection.cabinet.visible = true;
    this.onHover?.(null);
  }
  reset() {
    this.mirror?.userData.invalidate("exhibit-reset");
    if (this.attendant) this.attendant.visible = false;
    const { exhibits, shoulder, elbow, beam, arm, grip, upper, lower, pad } =
      this.collection;
    for (const object of exhibits.values()) {
      object.visible = true;
      object.position.copy(object.userData.basePosition);
      object.rotation.copy(object.userData.baseRotation);
      object.scale.copy(object.userData.baseScale);
      const parts = object.userData.parts;
      if (parts.flame) parts.flame.visible = false;
      if (parts.light) parts.light.intensity = 0;
      if (parts.neck) parts.neck.rotation.z = 0;
      if (parts.ingredient) parts.ingredient.position.y = 0.65;
      if (parts.arrow) {
        parts.arrow.position.set(0, 0.6, 0.3);
        parts.arrow.rotation.set(0, 0, 0);
      }
      if (parts.drawArm) {
        parts.drawArm.rotation.set(0, 0, 0);
        parts.drawElbow.rotation.set(0, 0, 0);
        parts.bowArm.rotation.set(0, 0, 0);
        parts.bow.rotation.set(0, 0, 0);
        parts.bowString.geometry.attributes.position.setX(1, -0.1);
        parts.bowString.geometry.attributes.position.needsUpdate = true;
      }
      if (parts.satellite) {
        parts.satellite.position.set(0.75, 0.95, 0);
        parts.satellite.scale.setScalar(1);
      }
      if (parts.lines)
        parts.lines.traverse((child) => {
          if (child.isMesh) child.geometry.setDrawRange(0, Infinity);
        });
      if (parts.house) {
        parts.house.visible = false;
        parts.roof.visible = false;
        parts.blueprint.scale.setScalar(1);
        parts.scan.visible = false;
        parts.scanLight.intensity = 0;
        parts.blueprint.visible = true;
        parts.chip.visible = false;
      }
      parts.buttons?.forEach((button) => {
        button.position.z = button.userData.restZ;
        button.scale.setScalar(1);
      });
    }
    arm.rotation.y = 0;
    shoulder.rotation.z = 0.4;
    elbow.rotation.z = -1;
    grip.rotation.set(0, 0, 0);
    upper.scale.y = 1;
    upper.position.y = 0.6;
    elbow.position.set(0, 1.2, 0);
    lower.scale.y = 1;
    lower.position.y = 0.525;
    grip.position.set(0, 1.05, 0);
    pad.visible = false;
    this.collection.thumbsUp.visible = false;
    beam.visible = false;
    this.particles.visible = false;
    this.smoke.visible = false;
    this.active = null;
    this.onFrame?.({ effect: null, strength: 0 });
  }
  presentationTarget(distance = 9) {
    if (!this.camera) return new T.Vector3(-0.5, 3.5, 3);
    this.camera.updateWorldMatrix(true, false);
    const target = this.camera.position
      .clone()
      .addScaledVector(
        this.camera.getWorldDirection(new T.Vector3()),
        distance,
      );
    return this.collection.cabinet.worldToLocal(target);
  }
  showHousePhase(phase) {
    if (this.active?.id === "house") {
      this.active.phase = phase;
      this.active.start = performance.now();
      this.mirror?.userData.invalidate("house-phase");
    }
  }
  pressGameButton(index) {
    if (this.active?.id === "games")
      this.active.pressed = { index, time: performance.now() };
  }
  pickGameButton(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.raycaster.setFromCamera(
      new T.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        (-(event.clientY - rect.top) / rect.height) * 2 + 1,
      ),
      this.camera,
    );
    return (
      this.raycaster.intersectObjects(
        this.collection.exhibits.get("games").userData.parts.buttons,
      )[0]?.object.userData.buttonIndex ?? null
    );
  }
  animate(now) {
    if (!this.active) return;
    const { id, start, motion } = this.active,
      item = this.collection.exhibits.get(id);
    if (!item) return;
    const p = motion
        ? T.MathUtils.clamp((now - start) / (this.active.duration || 750), 0, 1)
        : 1,
      a = ease(Math.min(1, p * 1.7));
    const parts = item.userData.parts,
      base = item.userData.basePosition,
      target = this.presentationTarget();
    item.position.copy(base);
    item.rotation.copy(item.userData.baseRotation);
    item.scale.copy(item.userData.baseScale);
    const present = (scale = 2) => {
      item.position.lerpVectors(base, target, a);
      item.scale.multiplyScalar(1 + a * (scale - 1));
      if (this.camera) item.lookAt(this.camera.position);
      // Models are authored from their bases; center the visible artwork, not its origin.
      item.updateWorldMatrix(true, true);
      const centre = this.collection.cabinet.worldToLocal(
        new T.Box3().setFromObject(item).getCenter(new T.Vector3()),
      );
      item.position.add(target.clone().sub(centre).multiplyScalar(a));
    };
    if (["sailbot", "voxelcraft", "kichua"].includes(id) && this.attendant) {
      const actor = this.attendant;
      actor.visible = true;
      const smooth = T.MathUtils.smoothstep;
      const waiting = new T.Vector3(-4.7, 0, 3.7);
      const pickup = new T.Vector3(base.x + 0.9, 0, base.y < 2 ? 0.85 : 1.1);
      const foreground = this.presentationTarget(15.5).add(
        new T.Vector3(0.7, 0, 0),
      );
      foreground.y = 0;
      actor.position.lerpVectors(waiting, pickup, smooth(p, 0, 0.28));
      if (p > 0.54)
        actor.position.lerpVectors(pickup, foreground, smooth(p, 0.54, 0.82));
      actor.scale.setScalar(1.9);
      const facingCabinet = Math.atan2(
        pickup.x - waiting.x,
        pickup.z - waiting.z,
      );
      const facingViewer = this.camera
        ? Math.atan2(
            this.camera.position.x -
              this.collection.cabinet.position.x -
              foreground.x,
            this.camera.position.z -
              this.collection.cabinet.position.z -
              foreground.z,
          )
        : 0;
      actor.rotation.y = T.MathUtils.lerp(
        facingCabinet,
        Math.PI,
        smooth(p, 0.22, 0.28),
      );
      if (p > 0.5)
        actor.rotation.y = T.MathUtils.lerp(
          Math.PI,
          facingViewer,
          smooth(p, 0.5, 0.62),
        );
      poseAttendant(actor, p);
      if (base.y < 2)
        crouchAttendant(
          actor,
          smooth(p, 0.22, 0.34) * (1 - smooth(p, 0.5, 0.64)),
        );
      const reachWeight = smooth(p, 0.28, 0.39) * (1 - smooth(p, 0.48, 0.57));
      reachAttendant(
        actor,
        this.collection.cabinet.localToWorld(
          base.clone().add(new T.Vector3(0, 0.15, 0.1)),
        ),
        reachWeight,
      );
      if (p > 0.65) {
        const release = smooth(p, 0.68, 0.84);
        actor.userData.arms[1].rotation.x = -0.4 - release * 1.1;
        actor.userData.elbows[1].rotation.x = -1.2 + release;
      }
      actor.updateWorldMatrix(true, true);
      const hand = this.collection.cabinet.worldToLocal(
        actor.userData.hand.getWorldPosition(new T.Vector3()),
      );
      const arrival =
        id === "kichua" ? target.clone().add(new T.Vector3(-12, 6, 0)) : base;
      item.position.copy(arrival);
      if (id === "kichua") {
        item.position.lerpVectors(arrival, base, smooth(p, 0, 0.28));
        parts.wings.forEach((wing, i) => {
          wing.rotation.z =
            (i ? -1 : 1) * Math.sin(p * 85) * (p < 0.28 ? 0.8 : 0.05);
        });
      }
      if (p >= 0.39)
        item.position.lerpVectors(base, hand, smooth(p, 0.39, 0.48));
      item.visible = p < 0.48;
      if (id === "voxelcraft") {
        item.scale.multiplyScalar(1 + Math.sin(p * 45) * 0.08);
        actor.userData.arms[0].rotation.x =
          -T.MathUtils.smoothstep(p, 0.18, 0.29) * 1.45;
        actor.userData.arms[0].rotation.z = -0.25;
        item.visible = p < 0.4;
        this.particles.material = palette.black;
        if (p >= 0.28 && p < 0.4)
          this.animateParticles(item, (p - 0.28) / 0.12);
        else this.particles.visible = false;
        this.onFrame?.({
          effect: p > 0.28 && p < 0.4 ? "tnt-white" : null,
          strength:
            p > 0.28 && p < 0.4 ? Math.sin(((p - 0.28) / 0.12) * Math.PI) : 0,
        });
      }
      if (p >= 0.76) {
        const flight = smooth(p, 0.76, 1);
        const gift = actor.userData.gift;
        const destination = this.camera.position.clone();
        const towardViewer = destination
          .clone()
          .sub(hand.clone().applyMatrix4(this.collection.cabinet.matrixWorld))
          .normalize();
        destination.addScaledVector(towardViewer, -2.8);
        const localDestination = actor.userData.hand.worldToLocal(destination);
        gift.position.copy(localDestination).multiplyScalar(flight);
        gift.position.y += Math.sin(flight * Math.PI) * 1.1;
        gift.rotation.x += Math.sin(flight * Math.PI) * 0.7;
        actor.userData.stage = flight < 1 ? "throwing" : "caught";
      }
      return;
    }
    switch (id) {
      case "rocket": {
        const pad = new T.Vector3(3.4, 0.4, 2.8);
        this.collection.pad.visible = true;
        const carry = T.MathUtils.smoothstep(p, 0.28, 0.6),
          handTarget = base.clone().lerp(pad, carry);
        positionRobot(this.collection, handTarget);
        if (p > 0.28) item.position.copy(handTarget);
        if (p > 0.6) {
          item.position.y += Math.pow((p - 0.6) / 0.4, 2) * 11;
          parts.flame.visible = true;
        }
        this.animateSmoke(item, p);
        const nozzle = parts.nozzle.getWorldPosition(new T.Vector3());
        const screen = this.camera
          ? nozzle.clone().project(this.camera)
          : new T.Vector3();
        this.onFrame?.({
          effect: "exhaust",
          strength: T.MathUtils.smoothstep(p, 0.65, 0.98) * 0.8,
          originX: (screen.x + 1) * 50,
          originY: (1 - screen.y) * 50,
        });
        break;
      }
      case "house":
        this.positionHouseHand = (target) =>
          positionRobot(this.collection, target);
        animateHouse(this, item, p, this.active.phase);
        break;
      case "drone":
        present(3);
        parts.propellers.forEach((prop) => {
          prop.rotation.y = p * 100;
        });
        item.position.y += Math.sin(p * Math.PI) * 0.3;
        break;
      case "cooking":
        this.animateSteam(item, now, true);
        break;
      case "hackathon": {
        present(2.4);
        const draw = T.MathUtils.smoothstep(p, 0.08, 0.48);
        const release = T.MathUtils.smoothstep(p, 0.48, 0.58);
        const tension = draw * (1 - release);
        parts.drawArm.rotation.y = tension * 0.65;
        parts.drawArm.rotation.z = tension * 0.28;
        parts.drawElbow.rotation.y = -tension * 1.1;
        parts.bowArm.rotation.z = -draw * 0.08;
        parts.bow.rotation.z = draw * 0.05;
        const vertices = parts.bowString.geometry.attributes.position;
        vertices.setX(1, -0.1 - tension * 0.38);
        vertices.needsUpdate = true;
        parts.bowString.geometry.computeBoundingSphere();
        parts.arrow.position.set(0.1 - tension * 0.38, 0.62, 0.3);
        parts.arrow.rotation.set(0, 0, 0);
        if (p > 0.5) {
          const flight = T.MathUtils.smoothstep(p, 0.5, 0.94);
          parts.arrow.position.x += flight * 13;
          parts.arrow.position.y += Math.sin(flight * Math.PI) * 0.55;
        }
        this.onFrame?.({ effect: null, strength: 0 });
        break;
      }
      case "photography":
        item.rotation.y = Math.sin(p * Math.PI) * 0.2;
        this.onFrame?.({ effect: "aperture", strength: Math.sin(p * Math.PI) });
        break;
      case "lamp":
        parts.neck.rotation.z = -Math.sin(p * Math.PI) * 0.4;
        parts.light.intensity = Math.sin(p * Math.PI) * 9;
        this.collection.beam.visible = p > 0.2;
        break;
      case "satellite": {
        const orbit = new T.Vector3(
          Math.cos(p * Math.PI * 3) * 0.9,
          0.7 + Math.sin(p * Math.PI * 3) * 0.6,
          Math.sin(p * Math.PI * 3) * 0.5,
        );
        const destination = item.worldToLocal(
          this.collection.cabinet.localToWorld(target.clone()),
        );
        parts.satellite.position
          .copy(orbit)
          .lerp(destination, T.MathUtils.smoothstep(p, 0.55, 1));
        parts.satellite.scale.setScalar(
          1 + T.MathUtils.smoothstep(p, 0.55, 1) * 4,
        );
        break;
      }
      case "drawing":
        present(2.2);
        parts.lines.traverse((child) => {
          if (child.isMesh)
            child.geometry.setDrawRange(
              0,
              Math.floor((child.geometry.index.count * a) / 3) * 3,
            );
        });
        break;
      case "games":
        present(3);
        if (this.active.pressed) {
          const b = parts.buttons[this.active.pressed.index],
            press = Math.max(0, 1 - (now - this.active.pressed.time) / 280);
          b.position.z = b.userData.restZ - press * 0.08;
        }
        break;
    }
  }
  animateParticles(item, p) {
    this.particles.visible = p > 0.3 && p < 0.95;
    const center = item.getWorldPosition(new T.Vector3());
    const t = Math.max(0, (p - 0.3) * 2);
    for (let i = 0; i < 40; i++) {
      const a = i * 2.4;
      this.dummy.position.set(
        center.x + Math.cos(a) * t * (1 + (i % 3)),
        center.y + Math.sin(a) * t * 2 - t * t,
        center.z + Math.sin(i * 7) * t * 2,
      );
      this.dummy.rotation.set(p * i, p * 4, 0);
      this.dummy.scale.setScalar(1 - t * 0.5);
      this.dummy.updateMatrix();
      this.particles.setMatrixAt(i, this.dummy.matrix);
    }
    this.particles.instanceMatrix.needsUpdate = true;
  }
  animateSteam(item, now, motion) {
    item.userData.parts.steam.children.forEach((strand, i) => {
      const t = motion ? (now / 1800 + i * 0.19) % 1 : 0.35 + i * 0.07;
      strand.position.y = 0.72 + t * 0.35;
      strand.position.x = (i - 2) * 0.09 + Math.sin(t * 5 + i) * 0.07;
      strand.material.opacity = Math.sin(t * Math.PI) * 0.55;
      strand.scale.setScalar(0.65 + t * 0.5);
    });
  }
  animateSmoke(rocket, p) {
    this.smoke.visible = p > 0.6;
    if (!this.smoke.visible) return;
    const nozzle = rocket.userData.parts.nozzle.getWorldPosition(
      new T.Vector3(),
    );
    const direction = new T.Vector3(0, -1, 0).applyQuaternion(
      rocket.getWorldQuaternion(new T.Quaternion()),
    );
    this.nozzleWorld = nozzle.clone();
    this.smokeOrigin = nozzle.clone();
    this.smoke.material.color.set("#eee5d1");
    const length = Math.max(0.1, (p - 0.6) * 20);
    for (let i = 0; i < 24; i++) {
      const t = i / 23,
        a = i * 2.4,
        spread = 0.06 + t * 0.7;
      this.dummy.position.copy(nozzle).addScaledVector(direction, t * length);
      this.dummy.position.x += Math.cos(a) * spread;
      this.dummy.position.z += Math.sin(a) * spread;
      this.dummy.position.y = Math.max(-0.05, this.dummy.position.y);
      this.dummy.scale.setScalar(0.15 + t * 0.9);
      this.dummy.updateMatrix();
      this.smoke.setMatrixAt(i, this.dummy.matrix);
    }
    this.smoke.instanceMatrix.needsUpdate = true;
  }
  tick(now) {
    if (this.paused) return;
    const tickStart = performance.now();
    this.monitor.tick(now);
    const elapsed = now - this.last;
    const delta = Math.min(elapsed / 1000, 0.05);
    this.last = now;
    if (elapsed > 0) {
      this.frameTimes.push(elapsed);
      if (this.frameTimes.length > 180) this.frameTimes.shift();
    }
    const mobile = this.mobile;
    // Camera travel follows elapsed time, including on slower software-rendered devices.
    const travel = this.preferences.motion ? Math.max(0, elapsed) / 2200 : 1;
    this.entryProgress =
      this.entryTarget === 1
        ? Math.min(1, this.entryProgress + travel)
        : Math.max(0, this.entryProgress - travel);
    const location =
      this.entryProgress > 0.99
        ? "interior"
        : this.entryProgress < 0.01
          ? "courtyard"
          : "entering";
    if (location !== this.location) {
      this.location = location;
      this.onLocationChange?.(location);
    }
    const opening = this.entryTarget === 1 || this.entryProgress > 0.2 ? 1 : 0;
    const previousEntranceAngle = this.entranceAngle;
    this.entranceAngle = this.preferences.motion
      ? lerp(this.entranceAngle, opening, Math.min(1, delta * 6))
      : opening;
    if (Math.abs(this.entranceAngle - opening) < 0.005)
      this.entranceAngle = opening;
    if (previousEntranceAngle !== this.entranceAngle)
      this.mirror.userData.invalidate("entrance-doors");
    this.room.userData.entranceDoors.forEach(
      ({ hinge, sign }) =>
        (hinge.rotation.y = -sign * this.entranceAngle * 1.65),
    );
    this.roofControls.visible = this.entryProgress < 0.55;
    this.pedimentName.visible = this.roofControls.visible;
    this.wallIndex.visible =
      this.entryProgress > 0.99 && this.view === "cabinet";
    this.wallIndex.element.hidden = !this.wallIndex.visible || !!this.space;
    this.wallHeading.visible = this.wallIndex.visible && !this.mobile;
    this.roadSign.visible = this.entryProgress < 0.2;
    this.futureBoard.visible =
      this.entryProgress > 0.99 && this.view === "presentation";
    if (this.entryProgress <= 0.9 && this.mirror.userData.stats.baked)
      this.mirror.userData.release();
    this.mirror.userData.frame.visible = this.entryProgress > 0.9;
    this.projector.visible = this.entryProgress > 0.9;
    updateDaylight(this);
    if (!this.sun.userData.galleryPosition)
      this.sun.userData.galleryPosition = this.sun.position.clone();
    this.sun.position.copy(this.sun.userData.galleryPosition);
    this.sun.position.x += this.space ? 120 : 0;
    this.sun.target.position.set(this.space ? 120 : 0, 0, this.space ? -2 : 0);
    this.sun.target.updateMatrixWorld();
    if (this.space) {
      const outside = ["garden", "farmland", "benedum", "bellefield"].includes(
        this.space,
      );
      this.sky.visible = outside && this.preferences.theme !== "dark";
      this.clouds.visible = outside && this.preferences.clouds;
      this.rain.visible = outside && this.preferences.rain;
    }
    if (this.space === "cinema") {
      this.ambient.intensity = 0.45;
      this.sun.intensity = 0.3;
      this.fill.intensity = 0.25;
      this.renderer.toneMappingExposure = 1;
    }
    if (this.space === "optics") {
      const settings = this.renderSettings ?? (this.preferences.theme === "dark" ? night : daylightAndLamp);
      const hour = settings.lighting === "time" ? new Date().getHours() : null;
      const daylight = settings.lighting === "time"
        ? hour >= 7 && hour < 18
        : settings.lighting !== "night";
      this.spaceRoots.get("optics").userData.configure(settings, hour);
      this.ambient.intensity = daylight ? 1.3 : 0.12;
      this.sun.intensity = daylight ? 3 : 0;
      this.sun.position.set(112, 7.2, 8);
      if (settings.lighting === "time") {
        const angle = (hour - 6) / 12 * Math.PI;
        this.sun.position.set(120 + Math.cos(angle) * 12, Math.max(0.5, Math.sin(angle) * 14), 8);
      }
      this.sun.target.position.set(120, 0, -3);
      this.sun.target.updateMatrixWorld();
      this.fill.intensity = daylight ? 0.6 : 0.05;
    } else {
      this.sun.target.position.set(0, 0, 0);
      this.sun.target.updateMatrixWorld();
    }
    this.scene.environmentIntensity = this.space === "optics"
      ? (this.sun.intensity > 0 ? 0.45 : 0.06)
      : 0.45;
    this.clouds.position.x = this.space ? 120 : 0;
    this.rain.position.x = this.space ? 120 : 0;
    this.doorControl.visible = this.entryProgress < 0.2;
    let pose = this.entryProgress === 1 ? roomViewPose(this.view, mobile, innerWidth < 600) : cameraPose(
      this.entryProgress,
      mobile,
      true,
      this.camera.aspect < 0.65,
      true,
    );
    if (!this.space && this.entryProgress === 1 && this.entryTarget === 1) {
      if (!this.galleryWalkReady) {
        const [x, y, z] = pose.position;
        const [tx, ty, tz] = pose.target;
        Object.assign(this.galleryWalk.position, {
          x, z, yaw: Math.atan2(x - tx, z - tz),
          pitch: Math.atan2(ty - y, Math.hypot(tx - x, tz - z)),
        });
        this.galleryWalkReady = true;
      }
      this.galleryWalk.update(delta, galleryObstacles);
      const { x, z, yaw, pitch } = this.galleryWalk.position;
      const y = pose.position[1];
      pose = { ...pose, position: [x, y, z], target: [
        x - Math.sin(yaw) * Math.cos(pitch),
        y + Math.sin(pitch), z - Math.cos(yaw) * Math.cos(pitch),
      ] };
    }
    if (this.space) {
      const outdoor = ["garden", "farmland", "benedum", "bellefield"].includes(
        this.space,
      );
      const distance = outdoor
        ? innerWidth < 600
          ? 34
          : 22
        : innerWidth < 600
          ? 18
          : 11;
      pose = {
        position: [
          120 + Math.sin(this.spaceAngle) * distance,
          outdoor ? 8 : 4.8,
          Math.cos(this.spaceAngle) * distance,
        ],
        target: [120, this.space === "bellefield" ? 5 : 3, -4],
        fov: innerWidth < 600 ? 76 : outdoor ? 53 : 66,
      };
      if (this.space === "cinema" && innerWidth >= 600) {
        pose = {
          position: [120 + Math.sin(this.spaceAngle) * 5, 2.6, 3.8],
          target: [120, 4.4, -7.5],
          fov: 53,
        };
      }
      if (this.spaceApproach) {
        const t = T.MathUtils.smoothstep(
          (now - this.spaceApproach.start) / 600,
          0,
          1,
        );
        pose.position = this.posePosition.copy(this.spaceApproach.position)
          .lerp(this.approachTarget, t)
          .toArray();
        pose.target = [120, 2, -3];
      }
    }
    if (["optics", "sailbot"].includes(this.space)) {
      const obstacles = this.space === "optics" ? opticsObstacles : sailbotObstacles;
      this.walk.update(delta, obstacles);
      const { x, z, yaw, pitch } = this.walk.position;
      pose = {
        position: [120 + x, 3.2, z],
        target: [120 + x - Math.sin(yaw) * Math.cos(pitch), 3.2 + Math.sin(pitch), z - Math.cos(yaw) * Math.cos(pitch)],
        fov: 65,
      };
    }
    this.camera.fov = pose.fov;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(...pose.position);
    this.look.set(...pose.target);
    this.camera.lookAt(this.look);
    if (this.exitCamera && this.entryTarget === 0) {
      const start = this.exitCamera;
      const t = T.MathUtils.smoothstep(1 - this.entryProgress / Math.max(start.progress, 0.001), 0, 0.4);
      this.camera.position.lerpVectors(start.position, this.posePosition.copy(this.camera.position), t);
      this.camera.quaternion.slerpQuaternions(start.quaternion, this.poseQuaternion.copy(this.camera.quaternion), t);
      this.camera.fov = T.MathUtils.lerp(start.fov, pose.fov, t);
      this.camera.updateProjectionMatrix();
      if (this.entryProgress === 0) this.exitCamera = null;
    }
    if (this.viewTransition && this.entryProgress === 1) {
      const t = T.MathUtils.smoothstep(
        (now - this.viewTransition.start) / 650,
        0,
        1,
      );
      this.camera.position.lerpVectors(
        this.viewTransition.position,
        this.posePosition.copy(this.camera.position),
        t,
      );
      this.camera.quaternion.slerpQuaternions(
        this.viewTransition.quaternion,
        this.poseQuaternion.copy(this.camera.quaternion),
        t,
      );
      this.camera.fov = T.MathUtils.lerp(this.viewTransition.fov, pose.fov, t);
      this.camera.updateProjectionMatrix();
      if (t === 1) this.viewTransition = null;
    }
    this.collection.cabinet.visible = !this.space;
    this.room.visible = !this.space;
    if (this.space) {
      this.wallIndex.visible = false;
      this.wallHeading.visible = false;
      this.roadSign.visible = false;
      this.futureBoard.visible = false;
      this.projector.visible = false;
      this.mirror.userData.frame.visible = false;
      this.roofControls.visible = false;
      this.pedimentName.visible = false;
    }
    this.room.userData.portrait.visible = this.entryProgress > 0.9;
    const target = this.open ? 1 : 0;
    const previousDoorAngle = this.doorAngle;
    this.doorAngle = this.preferences.motion
      ? T.MathUtils.clamp(
          this.doorAngle + (Math.sign(target - this.doorAngle) * elapsed) / 650,
          0,
          1,
        )
      : target;
    if (Math.abs(this.doorAngle - target) < 0.005) this.doorAngle = target;
    if (previousDoorAngle !== this.doorAngle)
      this.mirror.userData.invalidate("cabinet-doors");
    this.collection.doors.forEach(({ hinge, sign }) => {
      hinge.rotation.y = sign * this.doorAngle * 1.75;
    });
    if (this.preferences.motion && (this.clouds.visible || this.rain.visible)) {
      animateClouds(this.clouds, now, true);
      this.rain.position.y = -(now * 0.003) % 3;
    }
    if (!this.space) this.animateSteam(
      this.collection.exhibits.get("cooking"),
      now,
      this.preferences.motion,
    );
    this.animate(now);
    animateSpace(
      this.spaceRoots.get(this.space),
      now,
      delta,
      this.preferences.motion,
    );
    // A retained inspection (active != null) is not necessarily still moving.
    const exhibitMoving =
      !!this.active &&
      this.active.motion &&
      ((this.active.phase !== "chip" &&
        now <= this.active.start + this.active.duration) ||
        (this.active.pressed && now <= this.active.pressed.time + 280));
    if (exhibitMoving || this.mirrorExhibitMoving)
      this.mirror.userData.invalidate("exhibit-motion");
    this.mirrorExhibitMoving = exhibitMoving;
    const mirror = this.activeMirror;
    mirror?.userData.beginFrame(this.monitor.totals.ticks);
    this.camera.updateMatrixWorld();
    this.scene.updateMatrixWorld();
    const budget = this.renderBudget(this, mirror,
      this.forceDraw || exhibitMoving || this.space === "cinema" ||
      (this.preferences.motion && this.sky.userData.lightning.visible));
    if (budget.draw) {
      this.renderer.shadowMap.needsUpdate = budget.shadows && this.sun.intensity > 0;
      const before = mirror?.userData.stats.captures ?? 0;
      this.monitor.begin(mirror);
      try {
        this.renderer.render(this.scene, this.camera);
      } finally {
        this.monitor.end((mirror?.userData.stats.captures ?? 0) - before);
      }
      this.uiRenderer.render(this.scene, this.camera);
      this.forceDraw = false;
    }
    this.monitor.finish(tickStart, budget.draw);
    this.raf = requestAnimationFrame(this.tick);
  }
  pause() {
    this.paused = true;
    cancelAnimationFrame(this.raf);
  }
  resume() {
    if (this.raf && !this.paused) return;
    this.paused = false;
    this.forceDraw = true;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }
  dispose() {
    this.pause();
    window.removeEventListener("resize", this.resize);
    this.canvas.removeEventListener("webglcontextlost", this.contextLost);
    this.canvas.removeEventListener("pointermove", this.handleMove);
    this.canvas.removeEventListener("pointerdown", this.pointerDown);
    this.canvas.removeEventListener("pointerup", this.handleClick);
    this.canvas.removeEventListener("pointerleave", this.leave);
    this.releaseSpace();
    this.monitor.dispose();
    this.sun.shadow.dispose();
    this.mirror.userData.dispose();
    this.walk.dispose();
    this.galleryWalk.dispose();
    this.renderer.dispose();
  }
}
