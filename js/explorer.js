import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { parts } from "./parts-data.js";

const canvas = document.getElementById("scene");
const panel = document.getElementById("part-panel");

// ---------- Renderer / scene / camera ----------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0d1117);

const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
camera.position.set(6, 4, 7);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.target.set(0, 1.5, 0);
controls.minDistance = 3;
controls.maxDistance = 20;

scene.add(new THREE.HemisphereLight(0xffffff, 0x223344, 1.2));
const sun = new THREE.DirectionalLight(0xffffff, 1.5);
sun.position.set(5, 10, 7);
scene.add(sun);

// ---------- Placeholder PC model ----------
// Each clickable part is a group with userData.partId matching a key in parts-data.js.
// To use real models later: load a .glb with GLTFLoader and set userData.partId
// on each part's node (e.g. by node name), then push it into `clickable`.
const clickable = [];

function box(w, h, d, color, opts = {}) {
  return new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, metalness: 0.3, roughness: 0.6, ...opts })
  );
}

function addPart(id, mesh, position, popDirection) {
  const group = new THREE.Group();
  group.add(mesh);
  group.position.copy(position);
  group.userData = {
    partId: id,
    home: position.clone(),
    popped: position.clone().add(popDirection),
    target: position.clone(),
  };
  scene.add(group);
  clickable.push(group);
}

// Case shell (not clickable), see-through so the inside is visible.
const shell = box(2.2, 4, 4.4, 0x8899aa, { transparent: true, opacity: 0.12, depthWrite: false });
shell.position.set(0, 2, 0);
scene.add(shell);
const edges = new THREE.LineSegments(
  new THREE.EdgesGeometry(shell.geometry),
  new THREE.LineBasicMaterial({ color: 0x4fa3ff, transparent: true, opacity: 0.4 })
);
edges.position.copy(shell.position);
scene.add(edges);

const out = new THREE.Vector3(2.5, 0, 0); // "pop out" sideways from the open panel
addPart("motherboard", box(0.08, 3.2, 3.2, 0x1f6f43), new THREE.Vector3(-0.95, 2.3, -0.3), new THREE.Vector3(-2.5, 0, 0));
addPart("cpu", box(0.15, 0.5, 0.5, 0xc0c0c0), new THREE.Vector3(-0.83, 3.0, -0.6), out);
addPart("ram", box(0.4, 1.0, 0.08, 0x2a2a6a), new THREE.Vector3(-0.7, 3.0, 0.2), out);
addPart("gpu", box(0.9, 0.35, 2.6, 0x333333), new THREE.Vector3(-0.4, 1.9, -0.2), out);
addPart("storage", box(0.7, 0.12, 1.0, 0x555555), new THREE.Vector3(0.3, 0.9, 1.4), out);
addPart("psu", box(1.6, 0.8, 1.4, 0x222222), new THREE.Vector3(0, 0.45, -1.4), new THREE.Vector3(0, 0, -2.5));

// Floor grid for orientation.
const grid = new THREE.GridHelper(20, 20, 0x30363d, 0x1c2128);
scene.add(grid);

// ---------- Interaction ----------
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let selected = null;
let hovered = null;
let downAt = null;

function partFromEvent(e) {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(clickable, true)[0];
  if (!hit) return null;
  let obj = hit.object;
  while (obj && !obj.userData.partId) obj = obj.parent;
  return obj;
}

function setEmissive(group, hex) {
  group.traverse((o) => o.material?.emissive?.setHex(hex));
}

function select(group) {
  if (selected) {
    selected.userData.target.copy(selected.userData.home);
    setEmissive(selected, 0x000000);
  }
  selected = group;
  if (!group) return closePanel();
  group.userData.target.copy(group.userData.popped);
  setEmissive(group, 0x113355);
  openPanel(group.userData.partId);
}

function openPanel(id) {
  const p = parts[id];
  panel.querySelector("h2").textContent = p.name;
  panel.querySelector(".summary").textContent = p.summary;
  panel.querySelector(".history").innerHTML = p.history
    .map((h) => `<li><span class="year">${h.year}</span><h3>${h.title}</h3><p>${h.text}</p></li>`)
    .join("");
  panel.classList.add("open");
}

function closePanel() {
  panel.classList.remove("open");
}

// Distinguish a click from an orbit drag: only treat it as a click if the pointer barely moved.
canvas.addEventListener("pointerdown", (e) => (downAt = { x: e.clientX, y: e.clientY }));
canvas.addEventListener("pointerup", (e) => {
  if (!downAt || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 5) return;
  const group = partFromEvent(e);
  select(group === selected ? null : group);
});
canvas.addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse") return;
  const group = partFromEvent(e);
  if (hovered && hovered !== selected) setEmissive(hovered, 0x000000);
  hovered = group;
  if (hovered && hovered !== selected) setEmissive(hovered, 0x0a1a2a);
  canvas.style.cursor = group ? "pointer" : "grab";
});
panel.querySelector(".close").addEventListener("click", () => select(null));

// ---------- Resize + render loop ----------
function resize() {
  const { clientWidth: w, clientHeight: h } = canvas;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);
resize();

renderer.setAnimationLoop(() => {
  for (const g of clickable) g.position.lerp(g.userData.target, 0.12);
  controls.update();
  renderer.render(scene, camera);
});
