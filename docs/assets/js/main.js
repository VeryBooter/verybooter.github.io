import {
  spaces as allSpaces,
  roomsForCollection,
  collectionForRoom,
} from "./space-catalogue.js";
import { mountProjector } from "./projector.js";
import { projects, getProject, projectFromHash } from "./catalogue.js";
import { GalleryController } from "./controller.js";
import { safeRead, safeWrite, readPreferences } from "./preferences.js";

const $ = (selector) => document.querySelector(selector);
const collection = location.pathname.startsWith("/personal-website")
  ? "personal"
  : "career";
const spaces = roomsForCollection(collection);
document.body.dataset.collection = collection;
if (collection === "personal") {
  document.title = "Kevin Li · Personal collection";
  $("#open-map").textContent = "Personal rooms";
  $("#map-title").textContent = "Personal collection";
  $("#house-map .eyebrow").textContent = "ARTS, HOME & EVERYDAY LIFE";
}
function routeToRoomCollection(id) {
  // Public navigation must never lead into the direct-URL personal warehouse.
  if (collectionForRoom(id) === collection) return false;
  $("#scene-status").textContent = "That room is not part of this collection.";
  history.replaceState(null, "", location.pathname);
  return true;
}
mountProjector();
const filmSource = new URL("../video/lens-dwellers.mp4", import.meta.url).href;
let local, session;
try {
  local = localStorage;
} catch {}
try {
  session = sessionStorage;
} catch {}
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const preferences = readPreferences(local, reduced.matches);
const dialog = $("#project-dialog");
const entrance = $("#entrance");
const index = $("#project-index");
const gallery = $("#gallery");
let scene;
let locationProgress = 0;
let entranceTimer;
let entranceHideTimer;
let previousFocus;
let routeOwned = false;
let cabinetOpen = false;
let fallback = false;
let directStory = false;
let actionTimer;
let attendant = ["roman", "butler", "fox"].includes(
  safeRead(local, "gallery.attendant"),
)
  ? safeRead(local, "gallery.attendant")
  : "roman";
const controller = new GalleryController({
  onChange(state, id) {
    document.body.dataset.state = state;
    $("#transition").hidden =
      state !== "transition" || ["cooking", "lamp"].includes(id);
    if (state === "transition") {
      $("#transition-title").textContent = getProject(id).title;
      scene?.select(id, preferences.motion, getProject(id).duration);
      if (!$("#transition").hidden)
        $("#skip-transition").focus({ preventScroll: true });
    }
    if (state === "detail") {
      $("#transition").hidden = true;
      const project = getProject(id);
      if (project.presentation === "effect") {
        $("#scene-status").textContent = `${project.title} animation complete.`;
        if (projectFromHash(location.hash)?.id === id)
          history.replaceState(null, "", "#gallery");
        routeOwned = false;
        controller.back();
        return;
      }
      if (
        project.presentation === "display" ||
        (project.presentation === "interactive" && !directStory)
      ) {
        if (scene?.active?.id !== id) scene?.select(id, false);
        showPreview(project);
        return;
      }
      openStory(project);
    }
    if (state === "gallery") {
      if (dialog.open) dialog.close();
      scene?.reset();
      clearTimeout(actionTimer);
      $("#exhibit-actions").hidden = true;
      $("#object-label").hidden = true;
      if (previousFocus?.isConnected)
        previousFocus.focus({ preventScroll: true });
    }
  },
});

for (const project of projects) {
  const button = document.createElement("button");
  button.className = "project-item";
  button.dataset.project = project.id;
  button.title = `${project.number} · ${project.title}`;
  button.setAttribute(
    "aria-label",
    `Open ${project.title}: ${project.subtitle}`,
  );
  const number = document.createElement("span");
  number.className = "project-number";
  number.textContent = project.number;
  const name = document.createElement("span");
  name.className = "project-name";
  name.textContent = project.title;
  const subtitle = document.createElement("small");
  subtitle.textContent = project.subtitle;
  name.append(subtitle);
  const arrow = document.createElement("span");
  arrow.className = "project-arrow";
  arrow.textContent = "↗";
  arrow.setAttribute("aria-hidden", "true");
  button.append(number, name, arrow);
  button.addEventListener("click", () => openProject(project.id));
  button.addEventListener("focus", () => showLabel(project.id));
  button.addEventListener("blur", () => showLabel(null));
  button.addEventListener("pointerenter", () => showLabel(project.id));
  button.addEventListener("pointerleave", () => showLabel(null));
  if (project.id === "kichua") {
    button.classList.add("research-entry");
    $("#research-index").append(button);
  } else index.append(button);
}
function showLabel(id) {
  const label = $("#object-label");
  label.hidden = !id;
  if (id)
    label.textContent = `${getProject(id).number} / ${getProject(id).title}`;
}
function openStory(project) {
  dialog.dataset.presentation = "standard";
  $("#exhibit-actions").hidden = true;
  scene?.reset();
  renderDetail(project);
  dialog.classList.toggle("controller-story", project.id === "games");
  if (!dialog.open) dialog.showModal();
  $("#close-detail").focus({ preventScroll: true });
}
function showPreview(project) {
  $("#exhibit-actions").hidden = false;
  $("#preview-title").textContent = project.title;
  $("#end-exhibit").hidden = project.id === "drawing";
  $("#inspect-chip").hidden = project.id !== "house";
  $("#inspect-chip").textContent = "Inspect chip";
  $("#inspect-chip").setAttribute("aria-pressed", "false");
  $("#read-story").hidden = project.id !== "house";
  $("#game-buttons").hidden = project.id !== "games";
  if (project.id === "games") {
    const buttons = [...$("#game-buttons").children];
    for (let i = buttons.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [buttons[i], buttons[j]] = [buttons[j], buttons[i]];
    }
    $("#game-buttons").append(...buttons);
  }
  $(project.id === "drawing" ? "#close-inspection" : "#end-exhibit").focus({
    preventScroll: true,
  });
}
function pressGameButton(index) {
  if (controller.activeId !== "games" || $("#exhibit-actions").hidden) return;
  scene?.pressGameButton(index);
  clearTimeout(actionTimer);
  actionTimer = setTimeout(
    () => openStory(getProject("games")),
    preferences.motion ? 280 : 0,
  );
}
$("#end-exhibit").addEventListener("click", closeProject);
$("#close-inspection").addEventListener("click", closeProject);
$("#read-story").addEventListener("click", () =>
  openStory(getProject(controller.activeId)),
);
$("#inspect-chip").addEventListener("click", () => {
  const chip = $("#inspect-chip").getAttribute("aria-pressed") !== "true";
  $("#inspect-chip").setAttribute("aria-pressed", String(chip));
  $("#inspect-chip").textContent = chip ? "Inspect house" : "Inspect chip";
  scene?.showHousePhase(chip ? "chip" : "house");
});
$("#game-buttons")
  .querySelectorAll("button")
  .forEach((button) =>
    button.addEventListener("click", () =>
      pressGameButton(Number(button.dataset.button)),
    ),
  );
for (const button of document.querySelectorAll("[data-attendant]")) {
  button.setAttribute(
    "aria-pressed",
    String(button.dataset.attendant === attendant),
  );
  button.addEventListener("click", () => {
    if (["transition", "detail"].includes(controller.state)) closeProject();
    attendant = button.dataset.attendant;
    safeWrite(local, "gallery.attendant", attendant);
    scene?.setAttendant(attendant);
    document
      .querySelectorAll("[data-attendant]")
      .forEach((option) =>
        option.setAttribute(
          "aria-pressed",
          String(option.dataset.attendant === attendant),
        ),
      );
  });
}
function renderDetail(project) {
  $("#detail-number").textContent = project.number;
  $("#detail-category").textContent = `${project.number} / ${project.category}`;
  $("#detail-title").textContent = project.title;
  $("#detail-summary").textContent = project.summary;
  $("#detail-body").textContent = project.description;
  $("#placeholder-label").hidden = !project.placeholder;
  $("#detail-links").replaceChildren();
  for (const link of project.links) {
    try {
      const url = new URL(link.href, location.origin);
      if (!["https:", "http:", "mailto:"].includes(url.protocol)) continue;
      const a = document.createElement("a");
      a.href = url.href;
      a.textContent = `${link.label} ↗`;
      $("#detail-links").append(a);
    } catch {}
  }
}
function projectRoom(id) {
  return (
    {
      voxelcraft: "projects",
      drawing: "gallery",
      hackathon: "art",
      games: "art",
      house: "art",
      sailbot: "work",
      kichua: "work",
      rocket: "work",
      drone: "work",
    }[id] || "gallery"
  );
}
function openProject(id, { fromRoute = false } = {}) {
  if (id === "drawing") {
    openArtwork("drawing");
    return;
  }
  const project = getProject(id);
  if (!project) return;
  previousFocus = document.activeElement;
  directStory = true;
  if (!fromRoute) {
    history.pushState({ galleryProject: true }, "", `#project/${id}`);
    routeOwned = true;
  }
  controller.select(id, false, 180);
}
function openArtwork(id) {
  const source =
    id === "portrait"
      ? new URL(
          "../images/Fuller-black-hair-in-oil-portrait.png",
          import.meta.url,
        ).href
      : new URL("../images/face-drawing.svg", import.meta.url).href;
  $("#artwork-image").src = source;
  $("#artwork-image").alt =
    id === "portrait" ? "Portrait of Kevin Li" : "Face drawing";
  if (!$("#artwork-dialog").open) $("#artwork-dialog").showModal();
}
let suppressArtworkClick = false;
document.addEventListener(
  "pointerdown",
  (event) => {
    suppressArtworkClick = false;
    if ($("#artwork-dialog").open) {
      event.preventDefault();
      event.stopImmediatePropagation();
      $("#artwork-dialog").close();
      suppressArtworkClick = true;
    }
  },
  true,
);
document.addEventListener(
  "click",
  (event) => {
    if (suppressArtworkClick) {
      event.preventDefault();
      event.stopImmediatePropagation();
      suppressArtworkClick = false;
    }
  },
  true,
);
function closeProject() {
  controller.back();
  if (routeOwned && projectFromHash(location.hash)) {
    routeOwned = false;
    history.back();
  } else if (projectFromHash(location.hash))
    history.replaceState(null, "", "#gallery");
}
function applyRoute() {
  const room = /^#room\/([a-z-]+)$/.exec(location.hash)?.[1];
  if (room) {
    visitSpace(room, true);
    return;
  }
  const project = projectFromHash(location.hash);
  if (project) {
    if (scene?.space !== projectRoom(project.id))
      visitSpace(projectRoom(project.id), true);
    openProject(project.id, { fromRoute: true, animate: false });
  } else if (["transition", "detail"].includes(controller.state))
    controller.back();
}
window.addEventListener("popstate", applyRoute);
window.addEventListener("hashchange", () => {
  if (projectFromHash(location.hash)?.id !== controller.activeId) applyRoute();
});
dialog.addEventListener("cancel", (e) => {
  e.preventDefault();
  closeProject();
});
dialog.addEventListener("click", (e) => {
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      closeProject();
  }
});
$("#close-detail").addEventListener("click", closeProject);
$("#skip-transition").addEventListener("click", () => controller.finish());
$("#cancel-transition").addEventListener("click", closeProject);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    document.querySelectorAll("dialog[open]").forEach((d) => d.close());
    if (
      controller.state === "detail" ||
      controller.state === "transition" ||
      !$("#exhibit-actions").hidden
    )
      closeProject();
    $("#atmosphere").classList.remove("open");
    $(".settings-toggle").setAttribute("aria-expanded", "false");
  }
});
function applyPreferences() {
  document.body.dataset.theme = preferences.theme;
  document.body.dataset.motion = preferences.motion ? "on" : "off";
  document.documentElement.style.scrollBehavior = preferences.motion
    ? "smooth"
    : "auto";
  document.querySelector('meta[name="theme-color"]').content =
    preferences.theme === "dark" ? "#202822" : "#eee9df";
  document.querySelectorAll("[data-theme]").forEach((button) => {
    if (button.tagName === "BUTTON")
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.theme === preferences.theme),
      );
  });
  for (const button of document.querySelectorAll("[data-condition]"))
    button.setAttribute(
      "aria-pressed",
      String(preferences[button.dataset.condition]),
    );
  $("#sky-phase").setAttribute(
    "aria-pressed",
    String(preferences.theme === "dark"),
  );
  $("#sky-phase").setAttribute(
    "aria-label",
    preferences.theme === "dark" ? "Switch to sunlight" : "Switch to moonlight",
  );
  $("#sky-phase span").textContent = preferences.theme === "dark" ? "☾" : "☀";
  $("#motion").textContent = preferences.motion ? "On" : "Off";
  $("#motion").setAttribute("aria-pressed", String(preferences.motion));
  scene?.setPreferences(preferences);
  if (!preferences.motion) {
    finishEntrance();
    if (controller.state === "transition") controller.finish();
  }
}
document.querySelectorAll("button[data-theme]").forEach((button) =>
  button.addEventListener("click", () => {
    preferences.theme = button.dataset.theme;
    safeWrite(local, "gallery.theme", preferences.theme);
    applyPreferences();
  }),
);
$("#sky-phase").addEventListener("click", () => {
  preferences.theme = preferences.theme === "dark" ? "light" : "dark";
  safeWrite(local, "gallery.theme", preferences.theme);
  applyPreferences();
});
for (const button of document.querySelectorAll("[data-condition]"))
  button.addEventListener("click", () => {
    const condition = button.dataset.condition;
    preferences[condition] = !preferences[condition];
    safeWrite(
      local,
      `gallery.${condition}`,
      preferences[condition] ? "on" : "off",
    );
    preferences.weather = preferences.rain
      ? "storm"
      : preferences.clouds
        ? "cloudy"
        : "clear";
    safeWrite(local, "gallery.weather", preferences.weather);
    applyPreferences();
  });
$("#motion").addEventListener("click", () => {
  preferences.motion = !preferences.motion;
  safeWrite(local, "gallery.motion", preferences.motion ? "on" : "off");
  applyPreferences();
});
reduced.addEventListener("change", (e) => {
  if (safeRead(local, "gallery.motion") === null) {
    preferences.motion = !e.matches;
    applyPreferences();
  }
});
$(".settings-toggle").addEventListener("click", () => {
  const open = $("#atmosphere").classList.toggle("open");
  $(".settings-toggle").setAttribute("aria-expanded", String(open));
});
document.addEventListener("click", (e) => {
  if (!e.target.closest("#atmosphere,.settings-toggle")) {
    $("#atmosphere").classList.remove("open");
    $(".settings-toggle").setAttribute("aria-expanded", "false");
  }
});
function updateDoors() {
  scene?.setDoors(cabinetOpen);
  $("#doors").setAttribute("aria-pressed", String(cabinetOpen));
  $("#doors").firstChild.textContent = cabinetOpen
    ? "Close the cabinet "
    : "Open the cabinet ";
}
$("#doors").addEventListener("click", () => {
  cabinetOpen = !cabinetOpen;
  updateDoors();
});
function arriveInside() {
  scene?.openSpace("cabinet");
  $("#space-panel").hidden = true;
  document.body.dataset.space = "gallery";
  document.body.dataset.roomView = "cabinet";
  document
    .querySelectorAll("button[data-room-view]")
    .forEach((button) =>
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.roomView === "cabinet"),
      ),
    );
  setLocationProgress(1);
  scene?.snapInside();
  scene?.setView("cabinet", false);
  cabinetOpen = true;
  updateDoors();
  if (scene) {
    scene.doorAngle = 1;
    document.body.dataset.location = "interior";
  }
  controller.change("gallery");
  $("#doors").focus({ preventScroll: true });
}
function enterGallery() {
  visitSpace("gallery");
}
$("#enter-room").addEventListener("click", enterGallery);
function changeRoomView(view) {
  if (view === "cabinet") {
    visitSpace("projects");
    return;
  }
  $("#film-video").pause();
  scene?.openSpace("cabinet");
  $("#space-panel").hidden = true;
  document.body.dataset.space = "gallery";
  if (controller.activeId) closeProject();
  setLocationProgress(1);
  scene?.snapInside();
  scene?.setView(view);
  document.body.dataset.roomView = view;
  document
    .querySelectorAll("button[data-room-view]")
    .forEach((button) =>
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.roomView === view),
      ),
    );
  $("#map-location").textContent =
    `You are at the ${view === "bulletin" ? "bulletin board" : view}.`;
}
for (const button of document.querySelectorAll("button[data-room-view]"))
  button.addEventListener("click", () =>
    changeRoomView(button.dataset.roomView),
  );
for (const link of document.querySelectorAll('a[href="#contact"]'))
  link.addEventListener("click", (event) => {
    event.preventDefault();
    $("#visit-courtyard").click();
  });
$("#visit-courtyard").addEventListener("click", () => {
  document
    .querySelectorAll("button[data-room-view]")
    .forEach((button) => button.setAttribute("aria-pressed", "false"));
  if (controller.activeId) closeProject();
  $("#film-video").pause();
  scene?.openSpace("cabinet");
  $("#space-panel").hidden = true;
  document.body.dataset.space = "gallery";
  scene?.setView("cabinet", false);
  setLocationProgress(0);
  scene?.setProgress(0);
});
$("#open-map").addEventListener("click", () => $("#house-map").showModal());
$("#close-map").addEventListener("click", () => $("#house-map").close());
let travelTimer;
function visitSpace(id, fromRoute = false, throughBenedum = false) {
  if (id === "cabinet") id = "projects";
  if (id === "bellefield") id = "desk";
  if (id === "sailbot" && !throughBenedum) {
    visitSpace("benedum", fromRoute);
    enterSailbot();
    return;
  }
  if (!allSpaces.some((space) => space.id === id) || routeToRoomCollection(id))
    return;
  clearTimeout(travelTimer);
  if (controller.activeId) closeProject();
  $("#house-map").close();
  $("#film-video").pause();
  if (!fromRoute)
    history.pushState(null, "", id === "cabinet" ? "#gallery" : `#room/${id}`);
  setLocationProgress(1);
  scene?.openSpace(id);
  document.body.dataset.space = id === "cabinet" ? "gallery" : id;
  document.body.dataset.location = "interior";
  $("#space-panel").hidden = id === "cabinet";
  document
    .querySelectorAll("button[data-room-view]")
    .forEach((button) => button.setAttribute("aria-pressed", "false"));
  const space = spaces.find((item) => item.id === id);
  $("#space-title").textContent = space.title;
  $("#space-note").textContent = space.note;
  $("#map-location").textContent = `You are in ${space.title}.`;
  $("#space-object-name").textContent = "Select an object to inspect it.";
  $("#cinema-player").hidden = id !== "cinema";
  if (id === "cinema" && !$("#film-video").getAttribute("src")) {
    $("#film-video").src = filmSource;
    $("#film-video").load();
  }
  $("#music-keys").hidden = id !== "music";
  $("#enter-sailbot").hidden = id !== "benedum";
  $("#space-links").replaceChildren();
  $("#room-destinations").replaceChildren();
  for (const child of spaces.filter((room) => room.parent === id)) {
    const button = document.createElement("button");
    const image = document.createElement("img");
    image.src = roomImage(child.id);
    image.alt = child.title;
    const title = document.createElement("span");
    title.textContent = child.title;
    button.append(image, title);
    button.addEventListener("click", () => visitSpace(child.id));
    $("#room-destinations").append(button);
  }
  if (id === "sailbot")
    for (const link of getProject("sailbot").links) {
      const a = document.createElement("a");
      a.href = link.href;
      a.textContent = link.label + " ↗";
      $("#space-links").append(a);
    }
  $("#space-objects").replaceChildren();
  scene?.spaceObjects().forEach((item, index) => {
    const button = document.createElement("button");
    button.textContent = item.userData.exhibitTitle;
    button.addEventListener("click", () => scene.inspectSpaceObject(index));
    $("#space-objects").append(button);
  });
  if (id === "cabinet") changeRoomView("cabinet");
}
function enterSailbot() {
  scene?.approachBenedum();
  travelTimer = setTimeout(
    () => visitSpace("sailbot", false, true),
    preferences.motion ? 660 : 0,
  );
}
$("#enter-sailbot").addEventListener("click", enterSailbot);
let previewRoom = null;
const roomImage = (id) =>
  new URL(`../images/rooms/${id}.png`, import.meta.url).href;
for (const space of spaces.filter((room) => !room.parent)) {
  const button = document.createElement("button");
  button.dataset.space = space.id;
  const image = document.createElement("img");
  image.src = roomImage(space.id);
  image.alt = space.title;
  const title = document.createElement("strong");
  title.textContent = space.title;
  button.append(image, title);
  button.addEventListener("click", () => {
    previewRoom = space.id;
    $("#map-preview").hidden = false;
    $("#map-preview-image").src = roomImage(space.id);
    $("#map-preview-image").alt = space.title;
    $("#map-preview-title").textContent = space.title;
    $("#map-preview-note").textContent = space.note;
    $("#map-enter").focus();
  });
  $("#map-rooms").append(button);
}
$("#map-enter").addEventListener("click", () => {
  if (previewRoom) visitSpace(previewRoom);
});
$("#space-left").addEventListener("click", () => {
  if (scene) scene.spaceAngle = Math.max(-0.6, scene.spaceAngle - 0.25);
});
$("#space-right").addEventListener("click", () => {
  if (scene) scene.spaceAngle = Math.min(0.6, scene.spaceAngle + 0.25);
});
$("#play-film").addEventListener("click", () => {
  const video = $("#film-video");
  if (video.paused)
    video.play().catch(() => {
      $("#space-object-name").textContent =
        "Playback could not start. Try the video controls.";
    });
  else video.pause();
});
for (const event of ["play", "pause", "ended"])
  $("#film-video").addEventListener(event, () => {
    $("#play-film").textContent = $("#film-video").paused
      ? "Play film"
      : "Pause film";
  });
let audioContext;
for (const key of document.querySelectorAll("[data-note]"))
  key.addEventListener("click", () => {
    audioContext ||= new AudioContext();
    audioContext.resume();
    const oscillator = audioContext.createOscillator(),
      gain = audioContext.createGain();
    oscillator.type = "triangle";
    oscillator.frequency.value = Number(key.dataset.note);
    gain.gain.setValueAtTime(0.0001, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.12,
      audioContext.currentTime + 0.02,
    );
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      audioContext.currentTime + 0.5,
    );
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.52);
  });

for (const link of document.querySelectorAll('a[href="#gallery"]'))
  link.addEventListener("click", (event) => {
    event.preventDefault();
    history.pushState(null, "", "#gallery");
    enterGallery();
  });
$("#close-atmosphere").addEventListener("click", () => {
  $("#atmosphere").classList.remove("open");
  $(".settings-toggle").setAttribute("aria-expanded", "false");
  $(".settings-toggle").focus();
});
// Navigation changes the scene in one viewport; document scrolling never changes rooms.
function setLocationProgress(progress) {
  locationProgress = progress;
  updateScroll();
}
function updateScroll() {
  scene?.setProgress(locationProgress);
  if (!["entrance", "transition", "detail"].includes(controller.state))
    controller.state = locationProgress === 1 ? "gallery" : "introduction";
}
window.addEventListener("resize", () => {
  if (locationProgress === 1) scene?.snapInside();
});
for (const link of document.querySelectorAll('a[href="#about"]'))
  link.addEventListener("click", (event) => {
    event.preventDefault();
    $("#visit-courtyard").click();
  });
function setEntranceInert(inert) {
  for (const target of [
    $("#room-navigation"),
    $("#roof-controls"),
    $("#enter-room"),
    $("#atmosphere"),
    $(".collection-index"),
    $("main"),
  ])
    target.inert = inert;
}
function finishEntrance() {
  const wasPlaying = controller.state === "entrance";
  clearTimeout(entranceTimer);
  clearTimeout(entranceHideTimer);
  const restoreFocus = entrance.contains(document.activeElement);
  entrance.hidden = true;
  entrance.classList.remove("leaving");
  setEntranceInert(false);
  safeWrite(session, "gallery.entered", "yes");
  if (controller.state === "entrance") controller.change("introduction");
  if (wasPlaying) arriveInside();
  else if (restoreFocus) $("#roof-about").focus({ preventScroll: true });
}
// Archived opening: retain the implementation, but never run it in the live site.
const OPENING_ENABLED = false;
function playEntrance() {
  if (!OPENING_ENABLED || !preferences.motion) return;
  window.scrollTo({ top: 0, behavior: "instant" });
  clearTimeout(entranceTimer);
  clearTimeout(entranceHideTimer);
  entrance.hidden = false;
  entrance.classList.remove("leaving");
  setEntranceInert(true);
  controller.change("entrance");
  // Restart every authored CSS animation, including the clouds and both marks.
  entrance.style.animation = "none";
  for (const animation of entrance.getAnimations?.({ subtree: true }) || []) {
    animation.cancel();
    animation.play();
  }
  $("#skip-entrance").focus({ preventScroll: true });
  entranceTimer = setTimeout(finishEntrance, 450);
}
$("#skip-entrance").addEventListener("click", () => {
  finishEntrance();
});
$("#replay").addEventListener("click", () => {
  $("#atmosphere").classList.remove("open");
  $(".settings-toggle").setAttribute("aria-expanded", "false");
  if (controller.activeId) closeProject();
  window.scrollTo({ top: 0, behavior: "instant" });
  playEntrance();
});
function handleFailure(message) {
  fallback = true;
  document.body.classList.add("no-webgl");
  $("#scene-status").textContent =
    message ||
    "The 3D view is unavailable. Explore every exhibit using the index.";
  $("#doors").hidden = true;
  if (controller.state === "transition") controller.finish();
}
$(".nav-count").textContent = projects.length;
$("#collection-range").textContent = `01 — ${projects.length}`;
applyPreferences();
$("#year").textContent = new Date().getFullYear();
document.body.dataset.location = "courtyard";
const requestedRoom = /^#room\/([a-z-]+)$/.exec(location.hash)?.[1];
const initialRoom = allSpaces.find(
  (space) =>
    space.id ===
    ({ cabinet: "projects", bellefield: "desk" }[requestedRoom] ||
      requestedRoom),
)?.id;
const initialProject = projectFromHash(location.hash);
if (initialProject && collection === "personal")
  location.replace(`/#project/${initialProject.id}`);

try {
  const { GalleryScene } = await import("./scene.js");
  scene = new GalleryScene($("#scene"), projects, {
    onSelect: (id) => openProject(id),
    onVisitSpace: (id) =>
      scene?.space === "benedum" && id === "sailbot"
        ? enterSailbot()
        : visitSpace(id),
    onSpaceObject: (name, artwork) => {
      if (artwork) openArtwork(artwork);
      $("#space-object-name").textContent = name;
    },
    onHover: showLabel,
    onFailure: handleFailure,
    onGameButton: pressGameButton,
    onEnterRoom: enterGallery,
    onToggleCabinet: () => {
      cabinetOpen = !cabinetOpen;
      updateDoors();
    },
    onLocationChange: (location) => {
      document.body.dataset.location = location;
    },
    onFrame: ({ effect, strength, originX = 50, originY = 80 }) => {
      const overlay = $("#transition-effect");
      overlay.dataset.effect = effect || "";
      overlay.style.setProperty("--exhaust-x", `${originX}%`);
      overlay.style.setProperty("--exhaust-y", `${originY}%`);
      overlay.style.setProperty("--effect", Math.max(0, strength));
    },
  });
  scene.setAttendant(attendant);
  scene.setPreferences(preferences);
  if (initialProject) scene.snapInside();
  updateDoors();
  updateScroll();
} catch (error) {
  console.warn("Gallery fallback:", error);
  handleFailure();
}
// The opening is sealed for safekeeping. Start directly on the courtyard.
if (initialRoom) visitSpace(initialRoom, true);
else if (initialProject) {
  visitSpace(projectRoom(initialProject.id), true);
  openProject(initialProject.id, { fromRoute: true });
} else if (collection === "personal") visitSpace("library", true);
if (!initialProject && !initialRoom && collection === "career") {
  entrance.hidden = true;
  setEntranceInert(false);
  document.body.dataset.location = "courtyard";
}
$("#replay-roof").addEventListener("click", () => $("#replay").click());
document.addEventListener("visibilitychange", () => {
  if (document.hidden) scene?.pause();
  else if (!fallback) scene?.resume();
});
// A small read-only diagnostics surface supports repeatable runtime QA.
window.galleryDiagnostics = () => ({
  collection,
  availableRooms: spaces.map((room) => room.id),
  skyMark: scene?.sky.userData.celestial.userData.moonMark.visible
    ? "crescent-moon"
    : "radiant-sun",
  cameraRotation: scene?.camera.rotation.toArray().slice(0, 3),
  cameraPosition: scene?.camera.position.toArray(),
  viewAnimating: !!scene?.viewTransition,
  renderStudy: scene?.spaceRoots.get(scene.space)?.userData.renderUniforms
    ?.uMode.value,
  bigButton: !!scene?.spaceRoots
    .get("projects")
    ?.getObjectByName("big-project-button"),
  artworkDuration: 220,
  sailbotTravel: scene?.spaceApproach?.stage || null,
  entranceEnabled: OPENING_ENABLED,
  entranceDuration: OPENING_ENABLED ? 450 : 0,
  exhibitDuration: Math.max(...projects.map((project) => project.duration)),
  cloudPositions:
    scene?.clouds.children.map((cloud) => cloud.position.toArray()) || [],
  portraitPosition: scene?.room.userData.portrait.position.toArray(),
  projectionPosition: scene?.futureBoard.position.toArray(),
  cinemaScreenVideo: !!scene?.spaceRoots
    .get("cinema")
    ?.getObjectByName("cinema-screen")?.material.map?.isVideoTexture,
  space: scene?.space || "gallery",
  spaceObjects:
    scene
      ?.spaceObjects()
      .map((item) => ({ name: item.name, open: !!item.userData.open })) || [],
  view: scene?.view || "cabinet",
  state: controller.state,
  activeId: controller.activeId,
  webgl: !!scene && !fallback,
  objects: scene?.collection.exhibits.size || 0,
  preferences: { ...preferences },
  location: scene?.location || "fallback",
  entryProgress: scene?.entryProgress,
  cameraPosition: scene?.camera.position.toArray(),
  shelfPosition: scene?.collection.cabinet.position.toArray(),
  roofNavigation: scene
    ? {
        attached: scene.roofControls.isCSS3DObject,
        position: scene.roofControls.position.toArray(),
        visible: scene.roofControls.visible,
      }
    : null,
  vectorDrawing: scene?.vectorArtworkLoaded || false,
  attendant: scene?.attendant
    ? {
        kind: scene.attendant.userData.kind,
        stage: scene.attendant.userData.stage,
        position: scene.attendant.position.toArray(),
        giftVisible: scene.attendant.userData.gift.visible,
        giftDistance: scene.attendant.userData.gift
          .getWorldPosition(scene.camera.position.clone())
          .distanceTo(scene.camera.position),
        knees: scene.attendant.userData.legs.map((leg) => leg.knee.rotation.x),
        elbows: scene.attendant.userData.elbows.map(
          (elbow) => elbow.rotation.x,
        ),
      }
    : null,
  mirror: scene
    ? {
        position: scene.mirror.parent.position.toArray(),
        visible: scene.mirror.parent.visible,
        ...scene.mirror.userData.stats,
      }
    : null,
  projector: scene
    ? {
        visible: scene.projector.visible,
        lightSegments: scene.projector.children.filter((o) =>
          o.name.startsWith("projector-light-segment"),
        ).length,
      }
    : null,
  archer: scene
    ? {
        draw: scene.collection.exhibits.get("hackathon").userData.parts
          .drawElbow.rotation.y,
        arrow: scene.collection.exhibits
          .get("hackathon")
          .userData.parts.arrow.position.toArray(),
      }
    : null,
  wallIndex: scene
    ? {
        attached: scene.wallIndex.isCSS3DObject,
        position: scene.wallIndex.position.toArray(),
        visible: scene.wallIndex.visible,
      }
    : null,
  sunlight: scene
    ? {
        sky: scene.sky.visible,
        intensity: scene.sun.intensity,
        shadows: scene.renderer.shadowMap.enabled,
      }
    : null,
  nozzleWorld: scene?.nozzleWorld?.toArray() || null,
  smokeOrigin: scene?.smokeOrigin?.toArray() || null,
  effect: $("#transition-effect").dataset.effect,
  houseStage: scene?.houseStage || null,
  houseParts: scene
    ? (() => {
        const p = scene.collection.exhibits.get("house").userData.parts;
        return {
          blueprint: p.blueprint.visible,
          laser: p.scan.visible,
          house: p.house.visible,
          roof: p.roof.visible,
          chip: p.chip.visible,
          components: p.components.filter((c) => c.visible).length,
        };
      })()
    : null,
  frameTimes: scene?.frameTimes.slice() || [],
  drawCalls: scene?.renderer.info.render.calls,
  triangles: scene?.renderer.info.render.triangles,
  averageFps: scene?.frameTimes.length
    ? Math.round(
        1000 /
          (scene.frameTimes.reduce((a, b) => a + b, 0) /
            scene.frameTimes.length),
      )
    : null,
  architecture: scene
    ? {
        columns: scene.room.children.filter(
          (child) => child.name === "outer-column",
        ).length,
        pediment: !!scene.room.getObjectByName("triangular-pediment"),
        ornateFrame: !!scene.room.getObjectByName("ornate-gilt-portrait-frame"),
      }
    : null,
});
