import {
  spaces as allSpaces,
  roomsForCollection,
  collectionForRoom,
} from "./space-catalogue.js";
import { mountVoxelcraft } from "./voxelcraft-embed.js";
import { mountProjector } from "./projector.js";
import { projects, getProject, projectFromHash } from "./catalogue.js";
import { GalleryController } from "./controller.js";
import { safeRead, safeWrite, readPreferences } from "./preferences.js";

import { mapTerrain, mapLandmark } from "./map-art.js";
import { enablePanelDrag } from "./panel-drag.js";
const $ = (selector) => document.querySelector(selector);
enablePanelDrag($(".collection-index"), $(".collection-index"));
const topNavigation = $("#room-navigation");
topNavigation.prepend($("#roof-about"), document.querySelector('.nav-pair a[href="#gallery"]'));
topNavigation.append($("#sky-phase"));
const layoutButton = document.createElement("button");
layoutButton.id = "open-sailbot-layout";
layoutButton.textContent = "Lab layout";
layoutButton.hidden = true;
topNavigation.insertBefore(layoutButton, $("#sky-phase"));
layoutButton.addEventListener("click", () => $("#sailbot-layout").showModal());
topNavigation.append($("#render-controls"));
$("#roof-about").textContent = "General Info ▾";
document.querySelector('#room-navigation a[href="#gallery"]').innerHTML = 'Gallery ▾<span class="nav-count" hidden></span>';
function toggleNavigationMenu(id, trigger) {
  const menu = $(id);
  const wasOpen = menu.open;
  for (const other of document.querySelectorAll("#general-info, #gallery-menu"))
    other.close();
  if (wasOpen) return;
  const bounds = trigger.getBoundingClientRect();
  menu.style.left = Math.min(bounds.left, innerWidth - 290) + "px";
  menu.style.top = bounds.bottom + 10 + "px";
  menu.show();
}
document.addEventListener("click", (event) => {
  if (event.target.closest("#general-info, #gallery-menu, #roof-about, #room-navigation a")) return;
  $("#general-info").close();
  $("#gallery-menu").close();
});
const collection = location.pathname.startsWith("/personal-website")
  ? "personal"
  : "career";
const spaces = roomsForCollection(collection);
document.body.dataset.collection = collection;
const collectionLink = $("#other-collection");
collectionLink.hidden = collection === "career";
collectionLink.href = collection === "personal" ? "/" : "/personal-website/";
collectionLink.textContent =
  collection === "personal"
    ? "House of Curiosities ↗"
    : "Personal collection ↗";
if (collection === "personal") {
  document.title = "Kevin Li · Personal collection";
  $("#open-map").textContent = "Personal rooms";
  $("#map-title").textContent = "Personal collection";
  $("#house-map .eyebrow").textContent = "ARTS, HOME & EVERYDAY LIFE";
}
function routeToRoomCollection(id) {
  const destination = collectionForRoom(id);
  if (destination === collection) return false;
  location.replace(
    `${destination === "personal" ? "/personal-website/" : "/"}#room/${id}`,
  );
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
      if (previousFocus?.isConnected) {
        const parentDialog = previousFocus.closest("dialog");
        const target = parentDialog && !parentDialog.open
          ? document.querySelector('#room-navigation a[href="#gallery"]')
          : previousFocus;
        target.focus({ preventScroll: true });
        // Hash history traversal can reset focus after popstate listeners return.
        window.requestAnimationFrame(() => {
          if (controller.state === "gallery" && target.isConnected && !document.querySelector("dialog[open]"))
            target.focus({ preventScroll: true });
        });
      }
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
function openTextIndex(event) {
  event?.preventDefault();
  $("#gallery-menu").close();
  if (!$("#text-index").open) $("#text-index").showModal();
}
$("#open-project-index").addEventListener("click", openTextIndex);
$(".skip-link").addEventListener("click", openTextIndex);
$("#focus-scene").addEventListener("click", () => {
  $("#text-index").close();
  $("#scene").focus({ preventScroll: true });
});
for (const project of projects) {
  const button = document.createElement("button");
  button.dataset.indexProject = project.id;
  button.textContent = `${project.number} · ${project.title} — ${project.subtitle}`;
  button.addEventListener("click", () => {
    button.focus({ preventScroll: true });
    openProject(project.id);
    $("#text-index").close();
  });
  $("#text-project-list").append(button);
}
function showLabel(id) {
  const label = $("#object-label");
  label.hidden = !id;
  if (id)
    label.textContent = `${getProject(id).number} / ${getProject(id).title}`;
}
function openStory(project) {
  dialog.dataset.presentation = ["voxelcraft", "sailbot", "kichua"].includes(
    project.id,
  )
    ? attendant
    : "standard";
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
let disposeComputer;
function removeComputer() {
  disposeComputer?.();
  disposeComputer = null;
  $(".voxelcraft-computer")?.remove();
}
function renderDetail(project) {
  removeComputer();
  $("#detail-number").textContent = project.number;
  $("#detail-category").textContent = `${project.number} / ${project.category}`;
  $("#detail-title").textContent = project.title;
  $("#detail-summary").textContent = project.summary;
  $("#detail-body").textContent = project.id === "voxelcraft" ? "" : project.description;
  if (project.id === "voxelcraft") {
    const computer = document.createElement("section");
    computer.className = "voxelcraft-computer";
    disposeComputer = mountVoxelcraft(computer);
    $("#detail-body").append(computer);
  }
  $("#placeholder-label").hidden = !project.placeholder;
  if (project.id === "voxelcraft") {
    $("#detail-summary").textContent = "VoxelCraft · Local Java game";
  }
  $("#project-dossier")?.remove();
  const dossier = document.createElement("dl");
  dossier.id = "project-dossier";
  for (const [key, label] of Object.entries({ goal: "Goal", role: "Personal contribution", implementation: "Technical implementation", results: "Actual results", status: "Development status" })) {
    const term = document.createElement("dt"), value = document.createElement("dd");
    term.textContent = label;
    value.textContent = project.dossier[key] || "Awaiting verified information from the author.";
    dossier.append(term, value);
  }
  $("#detail-body").after(dossier);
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
function openProject(id, { fromRoute = false, animate = true } = {}) {
  const project = getProject(id);
  if (!project) return;
  if (id === "sailbot") {
    visitSpace("sailbot", fromRoute);
    return;
  }
  if (scene?.space) scene.openSpace("cabinet");
  $("#space-panel").hidden = true;
  document.body.dataset.space = "gallery";
  scene?.setView("cabinet", false);
  document.body.dataset.roomView = "cabinet";
  finishEntrance();
  clearTimeout(actionTimer);
  $("#exhibit-actions").hidden = true;
  directStory = fromRoute && !animate;
  if (dialog.open) dialog.close();
  if (controller.state !== "transition")
    previousFocus = document.activeElement?.matches("[data-project], [data-index-project]")
      ? document.activeElement
      : document.querySelector(`[data-project="${id}"]`);
  if (!["lamp", "satellite", "drawing"].includes(id)) {
    cabinetOpen = true;
    updateDoors();
  }
  setLocationProgress(1);
  updateScroll();
  if (!fromRoute && project.presentation !== "effect") {
    history.pushState({ galleryProject: true }, "", `#project/${id}`);
    routeOwned = true;
  } else routeOwned = false;
  controller.select(
    id,
    animate && preferences.motion && !fallback,
    project.duration,
  );
}
function closeProject() {
  removeComputer();
  controller.back();
  if (routeOwned && projectFromHash(location.hash)) {
    routeOwned = false;
    history.back();
  } else if (projectFromHash(location.hash))
    history.replaceState(null, "", "#gallery");
}
function applyRoute() {
  if (location.hash === "#gallery") {
    if (controller.activeId) controller.back();
    if (scene?.space || locationProgress !== 1) arriveInside();
    return;
  }
  const room = /^#room\/([a-z-]+)$/.exec(location.hash)?.[1];
  if (room) {
    visitSpace(room, true);
    return;
  }
  if (scene?.space) {
    scene.openSpace("cabinet");
    $("#space-panel").hidden = true;
    document.body.dataset.space = "gallery";
  }
  const project = projectFromHash(location.hash);
  if (project) {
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
dialog.addEventListener("close", () => {
  if (!dialog.open) removeComputer();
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
    if (controller.state === "transition" || !$("#exhibit-actions").hidden)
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
  $("#sky-phase span").innerHTML = preferences.theme === "dark"
    ? '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M24 25A13 13 0 0 1 13 3a12 12 0 1 0 11 22Z"/></svg>'
    : '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="6"/><path d="M16 1v5m0 20v5M1 16h5m20 0h5M5 5l4 4m14 14 4 4M5 27l4-4M23 9l4-4"/></svg>';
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
  $("#sky-phase").click();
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
  document.querySelector('[data-attendant][aria-pressed="true"]').focus({ preventScroll: true });
}
function enterGallery() {
  setLocationProgress(1);
  updateScroll();
  scene?.setProgress(1);
  if (scene) document.body.dataset.location = "entering";
}
$("#enter-room").addEventListener("click", enterGallery);
function changeRoomView(view) {
  layoutButton.hidden = true;
  $("#render-controls").hidden = true;
  $("#gallery-menu").close();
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
  layoutButton.hidden = true;
  $("#render-controls").hidden = true;
  scene?.beginExit();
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
$("#view-portrait").addEventListener("click", () => changeRoomView("portrait"));
$("#close-map").addEventListener("click", () => $("#house-map").close());
for (const window of document.querySelectorAll("dialog")) {
  window.addEventListener("click", (event) => {
    if (event.target !== window) return;
    const bounds = window.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom)
      window === dialog ? closeProject() : window.close();
  });
}
document.addEventListener("pointerdown", (event) => {
  for (const menu of document.querySelectorAll("#general-info[open], #gallery-menu[open]"))
    if (!menu.contains(event.target) && !event.target.closest("#room-navigation")) menu.close();
  if (!$("#atmosphere").contains(event.target) && !event.target.closest(".settings-toggle"))
    $("#atmosphere").classList.remove("open");
  if (!$("#exhibit-actions").hidden &&
      !event.target.closest("#exhibit-actions, #project-dialog, .collection-index, #room-navigation"))
    closeProject();
  if (!$("#space-panel").hidden &&
      !event.target.closest("#space-panel, #room-navigation, #house-map"))
    $("#space-panel").hidden = true;
}, true);
let travelTimer;
function visitSpace(id, fromRoute = false) {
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
  $("#space-panel").hidden = ["cabinet", "sailbot", "optics"].includes(id);
  layoutButton.hidden = id !== "sailbot";
  document
    .querySelectorAll("button[data-room-view]")
    .forEach((button) => button.setAttribute("aria-pressed", "false"));
  const space = spaces.find((item) => item.id === id);
  $("#space-title").textContent = space.title;
  $("#space-note").textContent = space.note;
  $("#render-controls").hidden = true;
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
    () => visitSpace("sailbot"),
    preferences.motion ? 650 : 0,
  );
}
$("#enter-sailbot").addEventListener("click", enterSailbot);
function configureRenderRoom() {
  if (!scene) return;
  scene.renderSettings = {
    background: $("#render-background").value,
    lighting: $("#render-lighting").value,
  };
}
$("#render-background").addEventListener("change", configureRenderRoom);
$("#render-lighting").addEventListener("change", configureRenderRoom);
$("#map-rooms").innerHTML = mapTerrain;
for (const space of spaces) {
  if (["museum", "benedum", "bellefield"].includes(space.id)) continue;
  const button = document.createElement("button");
  button.dataset.space = space.id;
  button.dataset.zone = space.zone;
  const title = document.createElement("strong");
  title.textContent = space.title;
  const note = document.createElement("small");
  note.textContent = space.note;
  const landmark = document.createElement("span");
  landmark.className = "map-landmark";
  landmark.setAttribute("aria-hidden", "true");
  landmark.innerHTML = mapLandmark(space.id);
  button.append(landmark, title, note);
  button.addEventListener("click", () => visitSpace(space.id));
  $("#map-rooms").append(button);
}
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
    toggleNavigationMenu("#gallery-menu", event.currentTarget);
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
    toggleNavigationMenu("#general-info", event.currentTarget);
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
  $("#exhibit-fallback").hidden = false;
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
const initialRoom = allSpaces.find(
  (space) => `#room/${space.id}` === location.hash,
)?.id;
const initialProject = projectFromHash(location.hash);
if (initialProject && collection === "personal")
  location.replace(`/#project/${initialProject.id}`);
if (initialProject && initialProject.id !== "sailbot")
  openProject(initialProject.id, { fromRoute: true, animate: false });

try {
  const { GalleryScene } = await import("./scene.js");
  scene = new GalleryScene($("#scene"), projects, {
    onSelect: (id) => openProject(id),
    onVisitSpace: (id) =>
      scene?.space === "benedum" && id === "sailbot"
        ? enterSailbot()
        : visitSpace(id),
    onSpaceObject: (name) => {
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
  scene.renderer.compile(scene.scene, scene.camera);
  scene.setPreferences(preferences);
  if (initialProject) scene.snapInside();
  updateDoors();
  updateScroll();
} catch (error) {
  console.warn("Gallery fallback:", error);
  handleFailure();
}
// The opening is sealed for safekeeping. Start directly on the courtyard.
if (initialProject?.id === "sailbot") visitSpace("sailbot", true);
else if (initialRoom) visitSpace(initialRoom, true);
else if (location.hash === "#gallery") arriveInside();
else if (collection === "personal") visitSpace("library", true);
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
  cabinetDoors: scene?.collection.doors.map(({ hinge, sign }) => {
    const knob = hinge.getObjectByName("cabinet-door-knob");
    const point = knob.getWorldPosition(knob.position.clone()).project(scene.camera);
    const rect = scene.canvas.getBoundingClientRect();
    return { sign, angle: hinge.rotation.y, x: rect.left + (point.x + 1) * rect.width / 2,
      y: rect.top + (1 - point.y) * rect.height / 2 };
  }),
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
  rendering: scene ? { ...scene.monitor.snapshot(), architecture: scene.spaceRoots.get(scene.space)?.userData.architecture ?? null } : null,
  mirror: scene?.activeMirror
    ? (() => {
        const mirror = scene.activeMirror;
        const metrics = scene.monitor.snapshot();
        return {
          room: metrics.room, name: mirror.name,
          position: mirror.getWorldPosition(mirror.position.clone()).toArray(),
          visible: mirror.visible && mirror.parent.visible,
          ...mirror.userData.stats,
          fps: metrics.reflectionFps, mainFps: metrics.mainFps,
          rendererResolution: [scene.canvas.width, scene.canvas.height],
        };
      })()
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

// Bounded, opt-in samples for developer tools or automated performance capture.
window.mirrorMonitor = {
  samples: [],
  timer: null,
  start(intervalMs = 1000) {
    this.stop();
    scene?.monitor.enable(true);
    this.timer = setInterval(() => {
      const { mirror, rendering } = window.galleryDiagnostics();
      this.samples.push({ timestamp: new Date().toISOString(), ...mirror, rendering });
      if (this.samples.length > 600) this.samples.shift();
    }, Math.max(100, Number(intervalMs) || 1000));
  },
  stop() { scene?.monitor.enable(false); clearInterval(this.timer); this.timer = null; },
  clear() { this.samples.length = 0; },
  snapshot() { return window.galleryDiagnostics().mirror; },
};
