import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutlinePass } from "three/addons/postprocessing/OutlinePass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { computeBoundsTree, disposeBoundsTree, acceleratedRaycast } from "/vendor/three-mesh-bvh/build/index.module.js";
import { parts as partInfo } from "./parts-data.js";
import { buildPC, PART_ORDER } from "./pc/build.js";
import { buildRealPC } from "./pc/realbuild.js";
import { contactShadow } from "./pc/textures.js";

const canvas = document.getElementById("scene");
const panel = document.getElementById("part-panel");
const loading = document.getElementById("loading");
const partList = document.getElementById("part-list");
const explodeBtn = document.getElementById("btn-explode");
const resetBtn = document.getElementById("btn-reset");
const params = new URLSearchParams(location.search);

// ---------- Quality: phones get lighter models + rendering ----------
// force with ?quality=mobile or ?quality=desktop
const isPhone = matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) <= 900;
const quality = ["mobile", "desktop"].includes(params.get("quality")) ? params.get("quality") : isPhone ? "mobile" : "desktop";
const lite = quality === "mobile";

// ---------- Renderer ----------
// no AA: the composer renders to its own buffers so canvas MSAA did nothing
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
const maxPixelRatio = Math.min(window.devicePixelRatio, lite ? 1.5 : 2);
let pixelRatio = maxPixelRatio; // can drop if fps is low
renderer.setPixelRatio(pixelRatio);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
renderer.shadowMap.enabled = !lite;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// light never moves, so only redraw shadows when something moves (render loop)
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;

// BVH for picking, the motherboard alone is ~800k tris
THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
THREE.BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree;
THREE.Mesh.prototype.raycast = acceleratedRaycast;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0d12);
scene.fog = new THREE.Fog(0x0a0d12, 16, 38);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;

const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 200);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.minDistance = 1.5;
controls.maxDistance = 30;
controls.maxPolarAngle = Math.PI * 0.495;

// ---------- Lights ----------
const key = new THREE.DirectionalLight(0xffffff, 1.6);
key.position.set(-7, 10, 6);
key.castShadow = !lite;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = key.shadow.camera.bottom = -8;
key.shadow.camera.right = key.shadow.camera.top = 8;
key.shadow.bias = -0.0005;
key.shadow.normalBias = 0.02;
scene.add(key);
const rim = new THREE.DirectionalLight(0x8fa8ff, 0.45);
rim.position.set(6, 5, -7);
scene.add(rim);
const interior = new THREE.PointLight(0xbfe3ff, 3, 6, 2);
scene.add(interior);

// ---------- Floor ----------
const floor = new THREE.Mesh(
  new THREE.CircleGeometry(40, 64).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0x07090c, roughness: 0.9, metalness: 0 })
);
floor.receiveShadow = true;
scene.add(floor);
const contact = new THREE.Mesh(
  new THREE.PlaneGeometry(3.6, 6).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ map: contactShadow(), transparent: true, depthWrite: false })
);
contact.position.y = 0.002;
scene.add(contact);

// ---------- Post-processing: outline highlight + bloom for RGB ----------
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const outline = new OutlinePass(new THREE.Vector2(1, 1), scene, camera);
outline.visibleEdgeColor.set(0xff6a2b);
outline.hiddenEdgeColor.set(0x6b2a10);
outline.edgeStrength = 4;
outline.edgeThickness = 1.2;
outline.edgeGlow = 0.4;
composer.addPass(outline);
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.55, 0.5, 1.0);
composer.addPass(bloom);
composer.addPass(new OutputPass());

function resize() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(w, h, false);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);
resize();

// buttons show before the models load
partList.innerHTML = PART_ORDER.map((id) => `<button data-id="${id}">${partInfo[id].name}</button>`).join("");

// ---------- Load the PC: real models, or the built-in model as a fallback ----------
let pc;
if (params.has("builtin")) {
  pc = buildPC();
} else {
  try {
    pc = await buildRealPC({
      quality,
      onProgress: (p) => (loading.textContent = `Loading 3D models… ${Math.round(p * 100)}%`),
    });
  } catch (err) {
    console.warn("Real models failed to load, using the built-in personal computer instead.", err);
    pc = buildPC();
  }
}
if (lite) pc.root.traverse((o) => o.isMesh && (o.castShadow = o.receiveShadow = false));
scene.add(pc.root);
const view = pc.view;
// for debugging
window.pcExplorer = { pc, scene, camera, controls, renderer, THREE };

// build the BVHs a few at a time so loading isn't blocked
{
  const queue = [];
  pc.root.traverse((o) => o.isMesh && !o.geometry.boundsTree && queue.push(o.geometry));
  const idle = window.requestIdleCallback
    ? (f) => requestIdleCallback(f, { timeout: 250 })
    : (f) => setTimeout(() => f({ timeRemaining: () => 8 }), 50);
  const step = (deadline) => {
    // idle time, or ~6ms if the page is never idle
    const until = performance.now() + Math.max(6, deadline.timeRemaining() - 2);
    do {
      const g = queue.pop();
      if (g && !g.boundsTree) g.computeBoundsTree();
    } while (queue.length && performance.now() < until);
    if (queue.length) idle(step);
  };
  idle(step);
}
camera.position.copy(view.cameraStart);
controls.target.copy(view.target);
interior.position.copy(view.interiorLight);
if (view.envIntensity) scene.environmentIntensity = view.envIntensity;
if (view.interiorIntensity) {
  interior.intensity = view.interiorIntensity;
  interior.distance = 8;
}

// ---------- RGB lighting: one colour for every LED, saved between visits ----------
const rgb = pc.rgb || { materials: [] };
const rgbLight = new THREE.PointLight(0xffffff, 0, 5, 2); // tints the inside of the case
if (rgb.glow) rgbLight.position.copy(rgb.glow);
scene.add(rgbLight);
const rgbPresets = [
  ["#38d9ff", "Cyan"], ["#8b5cf6", "Purple"], ["#ff2d6f", "Pink"], ["#ff3b30", "Red"],
  ["#ff9f1a", "Orange"], ["#22e36b", "Green"], ["#ffffff", "White"],
];
const rgbColor = new THREE.Color();
// white by default, choice saved. mode = hex colour, "rainbow" or "off"
let rgbMode = localStorage.getItem("pc-led") || "#ffffff";

function applyRGB(color) {
  const on = !!color;
  for (const m of rgb.materials) {
    if (on) m.emissive.copy(color);
    m.emissiveIntensity = on ? m.userData.rgbStrength : 0;
  }
  if (on) rgbLight.color.copy(color);
  rgbLight.userData.full = on ? 3 : 0; // render loop eases to this
}
function setRGBMode(mode, save = true) {
  rgbMode = mode;
  if (save) localStorage.setItem("pc-led", mode);
  if (mode === "off") applyRGB(null);
  else if (mode !== "rainbow") applyRGB(rgbColor.set(mode));
  swatches.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
  customColor.parentElement.classList.toggle("active", mode.startsWith("#") && !rgbPresets.some(([c]) => c === mode));
}
const swatches = document.getElementById("rgb-swatches");
swatches.innerHTML =
  rgbPresets.map(([c, name]) => `<button data-mode="${c}" title="${name}" aria-label="${name}"></button>`).join("") +
  `<button data-mode="rainbow" class="rainbow" title="Rainbow" aria-label="Rainbow"></button>` +
  `<label class="custom" title="Pick any colour"><input type="color" value="#ffffff" aria-label="Custom colour"></label>` +
  `<button data-mode="off" class="off" title="Lights off" aria-label="Lights off">&times;</button>`;
swatches.querySelectorAll("button[data-mode^='#']").forEach((b) => b.style.setProperty("--sw", b.dataset.mode));
const customColor = swatches.querySelector("input[type=color]");
swatches.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (b) setRGBMode(b.dataset.mode);
});
customColor.addEventListener("input", () => setRGBMode(customColor.value));
if (rgbMode.startsWith("#")) customColor.value = rgbMode;
if (!rgb.materials.length) document.getElementById("rgb-control").hidden = true;
setRGBMode(rgbMode, false);

const state = {};
for (const id of PART_ORDER) {
  const group = pc.parts[id];
  const box = new THREE.Box3().setFromObject(group);
  state[id] = {
    group,
    home: group.position.clone(),
    target: group.position.clone(),
    center: box.getCenter(new THREE.Vector3()),
    size: box.getSize(new THREE.Vector3()).length(),
    base: group.position.clone(), // position without the spin
    spin: new THREE.Quaternion(), // rotation from dragging
  };
  // spin around the part's centre
  state[id].pivot = state[id].center.clone().sub(state[id].home);
}
const isSpun = (group) => Math.abs(group.quaternion.w) < 0.9995;

// ---------- State: selection, explode, camera focus ----------
let selected = null;
let solo = false; // 2nd click = view on its own
let hovered = null;
const soloBtn = panel.querySelector(".solo-btn");
let exploded = false;
let camAnim = null;

const offsetOf = (pose, id) => new THREE.Vector3(...(pose[id] || [0, 0, 0]));
const currentPose = () => (exploded ? view.explode : selected ? view.select[selected] || {} : {});

function updateOutline() {
  // no outline when solo
  outline.selectedObjects = solo ? [] : [selected && state[selected].group, hovered && hovered !== selected && state[hovered].group].filter(Boolean);
}

function applyState() {
  const pose = currentPose();
  for (const id of PART_ORDER) state[id].target.copy(state[id].home).add(offsetOf(pose, id));

  if (selected && selected !== "case") {
    const s = state[selected];
    // closer when solo
    const dist = solo ? Math.max(1.6, Math.min(s.size * 1.7, 10)) : Math.max(3.2, Math.min(s.size * 2.4, 12));
    focus(s.center.clone().add(offsetOf(pose, selected)), dist);
  } else if (exploded) {
    focus(view.explodeTarget, 17);
  } else {
    focus(view.target, selected === "case" ? 13 : 12);
  }

  updateOutline();
  soloBtn.textContent = solo ? "Show the whole computer" : "View on its own";
  soloBtn.hidden = !selected || selected === "case";
  partList.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.id === selected));
  explodeBtn.classList.toggle("active", exploded);
  explodeBtn.textContent = exploded ? "Assemble" : "Explode view";
}

function focus(target, dist) {
  camAnim = { target: target.clone(), dist };
}
controls.addEventListener("start", () => (camAnim = null));

function select(id) {
  if (selected && selected !== id) state[selected].spin.identity(); // reset the old part's spin
  if (selected !== id) solo = false;
  selected = id;
  if (id) openPanel(id);
  else panel.classList.remove("open");
  applyState();
}

function openPanel(id) {
  const p = partInfo[id];
  const years = p.history.map((h) => h.year);
  panel.querySelector(".era").textContent = `${Math.min(...years)} – 2026`;
  panel.querySelector("h2").textContent = p.name;
  panel.querySelector(".summary").textContent = p.summary;
  // PLACEHOLDER = draft badge, missing source = "Source needed"
  const tk = (s) => (s.startsWith("PLACEHOLDER:") ? `<span class="placeholder">${s.slice(12).trim()}</span>` : s);
  panel.querySelector(".history").innerHTML = p.history
    // quotes (`by` set) get quote marks + credit
    .map((h) => `<li><span class="year">${h.year}</span><h3>${h.title}</h3>${
      h.by ? `<blockquote>&ldquo;${h.text}&rdquo;</blockquote>` : `<p>${tk(h.text)}</p>`
    }${
      h.source
        ? `<a class="src" href="${h.source}" target="_blank" rel="noopener">${h.by ? `&mdash; ${h.by}` : "Source"} &rarr;</a>`
        : `<span class="src missing">Source needed</span>`
    }</li>`)
    .join("");
  panel.classList.add("open");
}

partList.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (b) select(selected === b.dataset.id ? null : b.dataset.id);
});
explodeBtn.addEventListener("click", () => {
  exploded = !exploded;
  applyState();
});
resetBtn.addEventListener("click", () => {
  for (const id of PART_ORDER) state[id].spin.identity();
  exploded = false;
  select(null);
  camera.position.copy(view.cameraStart);
  controls.target.copy(view.target);
});
function setSolo(on) {
  solo = on && !!selected && selected !== "case";
  if (!solo && selected) state[selected].spin.identity(); // eases back into place
  applyState();
}
soloBtn.addEventListener("click", () => setSolo(!solo));
panel.querySelector(".close").addEventListener("click", () => select(null));
// Esc: leave solo first, then deselect
window.addEventListener("keydown", (e) => e.key === "Escape" && (solo ? setSolo(false) : select(null)));

// ---------- Picking ----------
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const pickRoots = PART_ORDER.map((id) => state[id].group);

function partAt(e) {
  const rect = canvas.getBoundingClientRect();
  pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const hits = [];
  for (const hit of raycaster.intersectObjects(pickRoots, true)) {
    if (hit.object.userData.noPick || !hit.object.visible) continue;
    let o = hit.object;
    while (o && !o.userData.partId) o = o.parent;
    if (o && o.visible) hits.push({ id: o.userData.partId, distance: hit.distance });
  }
  if (!hits.length) return null;
  // SSD sits just under the board surface: if it's within ~1cm behind, pick it
  if (hits[0].id === "motherboard") {
    const under = hits.find((h) => h.id !== "motherboard" && h.distance - hits[0].distance < 0.1);
    if (under) return under.id;
  }
  return hits[0].id;
}

// ---------- Spin the selected part ----------
// drag the selected part to spin it, drag anywhere else to orbit
// capture phase so OrbitControls can be turned off first
let spinDrag = null;
const camRight = new THREE.Vector3();
const camUp = new THREE.Vector3();
const dq = new THREE.Quaternion();
canvas.parentElement.addEventListener("pointerdown", (e) => {
  if (e.target !== canvas || e.button !== 0 || !selected || selected === "case" || (exploded && !solo)) return;
  if (partAt(e) !== selected) return;
  controls.enabled = false;
  spinDrag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  canvas.setPointerCapture(e.pointerId);
  canvas.style.cursor = "grabbing";
}, true);
canvas.addEventListener("pointermove", (e) => {
  if (!spinDrag || e.pointerId !== spinDrag.id) return;
  const dx = e.clientX - spinDrag.x;
  const dy = e.clientY - spinDrag.y;
  spinDrag.x = e.clientX;
  spinDrag.y = e.clientY;
  // rotate around the camera's axes
  camRight.setFromMatrixColumn(camera.matrixWorld, 0);
  camUp.setFromMatrixColumn(camera.matrixWorld, 1);
  const s = state[selected].spin;
  s.premultiply(dq.setFromAxisAngle(camUp, dx * 0.01));
  s.premultiply(dq.setFromAxisAngle(camRight, dy * 0.01));
  s.normalize();
});
const endSpin = (e) => {
  if (!spinDrag || e.pointerId !== spinDrag.id) return;
  spinDrag = null;
  controls.enabled = true;
  canvas.style.cursor = "grab";
};
canvas.addEventListener("pointerup", endSpin);
canvas.addEventListener("pointercancel", endSpin);

let downAt = null;
canvas.addEventListener("pointerdown", (e) => (downAt = { x: e.clientX, y: e.clientY }));
canvas.addEventListener("pointerup", (e) => {
  if (!downAt || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 5) return;
  const id = partAt(e);
  if (solo) {
    if (id !== selected) setSolo(false); // click empty space = whole pc back
  } else if (id && id === selected && id !== "case") {
    setSolo(true); // 2nd click = solo
  } else {
    select(id);
  }
});
let hoverQueued = false;
canvas.addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse" || e.buttons || hoverQueued) return;
  // raycasting is slow on big models, max once per frame
  hoverQueued = true;
  requestAnimationFrame(() => {
    hoverQueued = false;
    const id = partAt(e);
    if (id !== hovered) {
      hovered = id;
      updateOutline();
    }
    canvas.style.cursor = id && id === selected && id !== "case" && (!exploded || solo) ? "move" : id ? "pointer" : "grab";
  });
});

// deep links: ?part=gpu, ?explode=1
exploded = params.has("explode");
if (Object.hasOwn(state, params.get("part") ?? "")) select(params.get("part"));
else applyState();

// ---------- Render loop ----------
const clock = new THREE.Clock();
const tmp = new THREE.Vector3();
// shift the view so the panel doesn't cover the part
const viewOffset = { x: 0, y: 0 };
function updateViewOffset(dt) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const open = panel.classList.contains("open");
  const mobile = w <= 700;
  const tx = open && !mobile ? panel.offsetWidth / 2 : 0;
  const ty = open && mobile ? h * 0.27 : 0;
  const k = 1 - Math.pow(0.002, dt);
  viewOffset.x += (tx - viewOffset.x) * k;
  viewOffset.y += (ty - viewOffset.y) * k;
  if (Math.abs(viewOffset.x) < 0.5 && Math.abs(viewOffset.y) < 0.5 && !tx && !ty) camera.clearViewOffset();
  else camera.setViewOffset(w, h, viewOffset.x, viewOffset.y, w, h);
}

// shadows: redraw when parts move, otherwise every 3rd frame for the fans
const lastPose = new Map();
let shadowTick = 0;
function sceneMoved() {
  let moved = false;
  for (const id of PART_ORDER) {
    const g = state[id].group;
    let p = lastPose.get(id);
    if (!p) lastPose.set(id, (p = { pos: new THREE.Vector3(), quat: new THREE.Quaternion(), visible: null }));
    if (p.visible !== g.visible || p.pos.distanceToSquared(g.position) > 1e-10 || 1 - Math.abs(p.quat.dot(g.quaternion)) > 1e-9) {
      moved = true;
      p.pos.copy(g.position);
      p.quat.copy(g.quaternion);
      p.visible = g.visible;
    }
  }
  return moved;
}

// drop resolution a bit if under ~40fps (never below 1x, never goes back up)
const perf = { frames: 0, time: 0, slow: 0, warmup: 3 };
function adaptResolution(rawDt) {
  if (document.hidden || rawDt > 0.25) return; // ignore tab switches and stalls
  perf.frames++;
  perf.time += rawDt;
  if (perf.time < 1) return;
  const avg = perf.time / perf.frames;
  perf.frames = perf.time = 0;
  if (perf.warmup > 0) return void perf.warmup--; // skip the first few seconds (shaders compiling)
  perf.slow = avg > 1 / 40 ? perf.slow + 1 : 0;
  const floor = Math.min(1, maxPixelRatio);
  if (perf.slow >= 2 && pixelRatio > floor) {
    pixelRatio = Math.max(floor, pixelRatio - 0.25);
    perf.slow = 0;
    resize();
  }
}

let firstFrame = true;
renderer.setAnimationLoop(() => {
  const rawDt = clock.getDelta();
  const dt = Math.min(rawDt, 0.05);
  adaptResolution(rawDt);

  // ease parts to their targets
  let displaced = false;
  for (const id of PART_ORDER) {
    const s = state[id];
    s.base.lerp(s.target, 1 - Math.pow(0.0015, dt));
    s.group.quaternion.slerp(s.spin, 1 - Math.pow(0.00002, dt));
    // keep the centre fixed while spinning: pos = base + pivot - rot * pivot
    s.group.position.copy(s.pivot).applyQuaternion(s.group.quaternion).negate().add(s.pivot).add(s.base);
    if (s.base.distanceToSquared(s.home) > 0.0004 || isSpun(s.group)) displaced = true;
    s.group.visible = !solo || id === selected || id === "case"; // solo: only the case + the part
  }
  for (const c of pc.cables) {
    const s = state[c.attachedTo];
    c.group.visible = !solo && s.base.distanceToSquared(s.home) < 0.0004 && !isSpun(s.group);
  }
  // fade the glass when parts are out
  const gm = pc.glass.material;
  gm.opacity = THREE.MathUtils.lerp(gm.opacity, displaced ? 0 : 0.22, 1 - Math.pow(0.002, dt));
  for (const m of pc.glass.meshes) m.visible = gm.opacity > 0.005;

  // dim the case lights in solo so the part doesn't blow out
  const lk = 1 - Math.pow(0.01, dt);
  const dim = solo ? 0.3 : 1;
  interior.userData.full ??= interior.intensity;
  interior.intensity = THREE.MathUtils.lerp(interior.intensity, interior.userData.full * dim, lk);
  rgbLight.intensity = THREE.MathUtils.lerp(rgbLight.intensity, (rgbLight.userData.full || 0) * dim, lk);

  for (const s of pc.spinners) s.obj.rotateOnAxis(s.axis, dt * 6);
  if (rgbMode === "rainbow") applyRGB(rgbColor.setHSL((clock.elapsedTime * 0.08) % 1, 1, 0.55));

  // camera focus
  if (camAnim) {
    const k = 1 - Math.pow(0.02, dt);
    controls.target.lerp(camAnim.target, k);
    tmp.copy(camera.position).sub(controls.target);
    tmp.setLength(THREE.MathUtils.lerp(tmp.length(), camAnim.dist, k));
    camera.position.copy(controls.target).add(tmp);
    if (controls.target.distanceTo(camAnim.target) < 0.005 && Math.abs(tmp.length() - camAnim.dist) < 0.01) camAnim = null;
  }

  updateViewOffset(dt);
  controls.update();
  if (renderer.shadowMap.enabled && (sceneMoved() || (pc.spinners.length && ++shadowTick % 3 === 0))) renderer.shadowMap.needsUpdate = true;
  composer.render();
  if (firstFrame) {
    firstFrame = false;
    loading.classList.add("hidden");
  }
});
