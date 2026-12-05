// Mid-tower ATX case with tempered glass side panel, PSU shroud and RGB fans.
import * as THREE from "three";
import { M, glow, decal } from "./materials.js";
import * as T from "./textures.js";
import { mesh, box, rbox, cyl, planeX, planeY, planeZ, planeNegZ, noPick } from "./util.js";
import { makeFan } from "./components.js";

export const CASE = { W: 2.2, H: 4.7, D: 4.5, Y0: 0.1 };
const RGB = 0x38bdf8;

export function makeCase() {
  const g = new THREE.Group();
  const { W, H, D, Y0 } = CASE;
  const YC = Y0 + H / 2;
  const fans = [];

  // Shell
  mesh(box(W, 0.03, D), M.steel, 0, Y0 + 0.015, 0, g);
  mesh(box(W, 0.04, D), M.steel, 0, Y0 + H - 0.02, 0, g);
  mesh(box(W, H, 0.03), M.steel, 0, YC, -D / 2 + 0.015, g);
  mesh(box(W, H, 0.06), M.steel, 0, YC, D / 2 - 0.03, g);
  mesh(box(0.03, H, D), M.steel, -W / 2 + 0.015, YC, 0, g);

  // Perforated top and front panels
  const meshMat = (rx, ry) => new THREE.MeshStandardMaterial({ map: T.perforated(rx, ry), metalness: 0.6, roughness: 0.5 });
  mesh(planeY(W * 0.8, D * 0.7), meshMat(36, 64), 0, Y0 + H + 0.001, -0.25, g);
  mesh(planeZ(W * 0.86, H * 0.94), meshMat(38, 82), 0, YC, D / 2 + 0.001, g);
  // Front RGB accent strips
  for (const x of [-W / 2 + 0.05, W / 2 - 0.05]) mesh(box(0.025, H * 0.9, 0.01), glow(RGB, 2.5), x, YC, D / 2 + 0.006, g);

  // Rear exhaust vent
  const vent = new THREE.MeshStandardMaterial({ map: T.honeycomb(12, 12), metalness: 0.5, roughness: 0.5, side: THREE.DoubleSide });
  mesh(planeNegZ(1.15, 1.15), vent, 0.2, 3.85, -D / 2 - 0.001, g);
  mesh(planeZ(1.15, 1.15), vent, 0.2, 3.85, -D / 2 + 0.031, g);
  // Motherboard I/O cut-out and expansion slot covers
  mesh(box(0.38, 1.25, 0.01), M.rubber, -0.66, 3.88, -D / 2 - 0.002, g);
  for (let i = 3; i < 7; i++) mesh(box(1.1, 0.15, 0.008), M.darkMetal, -0.1, 2.775 - i * 0.203, -D / 2 + 0.035, g);

  // Motherboard tray with cable grommets
  mesh(box(0.02, H - 0.1, D - 0.1), M.steel, -0.93, YC, 0, g);
  for (const y of [2.6, 3.6]) mesh(box(0.012, 0.6, 0.12), M.rubber, -0.915, y, 0.62, g);
  mesh(box(0.012, 0.08, 0.5), M.rubber, -0.915, 4.68, -1.5, g);

  // Glass frame
  for (const z of [-D / 2 + 0.025, D / 2 - 0.025]) mesh(box(0.03, H, 0.05), M.steel, W / 2 - 0.015, YC, z, g);
  for (const y of [Y0 + 0.025, Y0 + H - 0.025]) mesh(box(0.03, 0.05, D), M.steel, W / 2 - 0.015, y, 0, g);

  // Tempered glass side panel (see-through, not clickable)
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0c1218,
    metalness: 0,
    roughness: 0.02,
    transparent: true,
    opacity: 0.22,
    envMapIntensity: 1.0,
    depthWrite: false,
  });
  const glass = noPick(mesh(box(0.012, H - 0.02, D - 0.02), glassMat, W / 2 + 0.006, YC, 0, g));

  // PSU shroud: top, front, and side with a window onto the PSU label
  mesh(box(2.0, 0.03, 3.72), M.steel, 0.08, 1.05, -0.36, g);
  mesh(box(2.0, 1.065 - Y0, 0.03), M.steel, 0.08, (Y0 + 1.065) / 2, 1.5, g);
  const side = new THREE.Shape();
  [[-2.22, Y0 + 0.03], [1.5, Y0 + 0.03], [1.5, 1.065], [-2.22, 1.065]].forEach(([x, y], i) => (i ? side.lineTo(x, y) : side.moveTo(x, y)));
  const win = new THREE.Path();
  win.moveTo(-2.0, 0.32);
  win.lineTo(-0.75, 0.32);
  win.lineTo(-0.75, 0.88);
  win.lineTo(-2.0, 0.88);
  win.lineTo(-2.0, 0.32);
  side.holes.push(win);
  const sideGeo = new THREE.ExtrudeGeometry(side, { depth: 0.03, bevelEnabled: false }).rotateY(-Math.PI / 2);
  mesh(sideGeo, M.steel, 1.08, 0, 0, g);
  const logo = T.textTexture([{ text: "PERSONAL COMPUTER HISTORY", size: 54 }], { w: 1024, h: 160, color: "#c9ced6" });
  mesh(planeX(1.2, 0.19), decal(logo), 1.081, 0.6, 0.6, g);
  mesh(box(0.3, 0.006, 0.16), M.rubber, 0.5, 1.068, 1.25, g);

  // Three front intake fans and one rear exhaust
  for (const y of [1.0, 2.25, 3.5]) {
    const f = makeFan({ size: 1.2, depth: 0.25, rgb: RGB });
    f.position.set(0.05, y, D / 2 - 0.2);
    g.add(f);
    fans.push(f);
  }
  const rear = makeFan({ size: 1.2, depth: 0.25, rgb: RGB });
  rear.position.set(0.2, 3.85, -D / 2 + 0.16);
  rear.rotation.y = Math.PI;
  g.add(rear);
  fans.push(rear);

  // Feet and top I/O
  for (const x of [-0.8, 0.8]) for (const z of [-1.9, 1.9]) mesh(rbox(0.32, 0.1, 0.5, 0.03), M.rubber, x, 0.05, z, g);
  mesh(cyl(0.07, 0.02, "y", 32), M.nickel, 0.6, Y0 + H + 0.01, 1.95, g);
  mesh(new THREE.TorusGeometry(0.075, 0.008, 8, 40).rotateX(Math.PI / 2), glow(RGB, 3), 0.6, Y0 + H + 0.012, 1.95, g);
  for (const x of [-0.3, 0.0]) mesh(box(0.16, 0.012, 0.06), M.rubber, x, Y0 + H + 0.003, 1.95, g);
  mesh(cyl(0.03, 0.012, "y", 20), M.rubber, 0.25, Y0 + H + 0.003, 1.95, g);

  // The case is lit by the environment; panels don't cast shadows into it.
  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = false;
      o.receiveShadow = true;
    }
  });
  return { group: g, glass, fans };
}
