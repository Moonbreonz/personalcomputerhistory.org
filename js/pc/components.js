// Procedural, detailed PC components. Units: 1 = 10 cm.
// Every builder returns a THREE.Group in its own local frame; build.js places them.
import * as THREE from "three";
import { M, glow, decal } from "./materials.js";
import * as T from "./textures.js";
import { mesh, box, rbox, cyl, planeX, planeY, planeNegY, planeNegZ, planeZ, instanced, roundedRect } from "./util.js";

const RGB = 0x38bdf8;

/* ------------------------------------------------------------------ */
/* Fan: square 120 mm case fan or frameless ring fan (graphics card)   */
/* Faces +z. The spinning part is in fan.userData.rotor.               */
/* ------------------------------------------------------------------ */
export function makeFan({ size = 1.2, depth = 0.25, blades = 7, rgb = null, ring = false } = {}) {
  const fan = new THREE.Group();
  const r = size * 0.47;
  const hubR = size * 0.17;

  const frame = new THREE.Shape();
  if (ring) frame.absarc(0, 0, size / 2, 0, Math.PI * 2, false);
  else roundedRect(frame, -size / 2, -size / 2, size, size, size * 0.09);
  const hole = new THREE.Path();
  hole.absarc(0, 0, r, 0, Math.PI * 2, true);
  frame.holes.push(hole);
  const frameGeo = new THREE.ExtrudeGeometry(frame, { depth, bevelEnabled: false, curveSegments: 48 });
  frameGeo.translate(0, 0, -depth / 2);
  mesh(frameGeo, M.plastic, 0, 0, 0, fan);

  // Screw holes on the corners of square fans
  if (!ring) {
    const c = size / 2 - size * 0.075;
    for (const [x, y] of [[c, c], [-c, c], [c, -c], [-c, -c]]) {
      mesh(cyl(size * 0.025, 0.01, "z", 12), M.rubber, x, y, depth / 2 + 0.002, fan);
    }
  }

  // Stator: rear struts and motor housing (static)
  for (let i = 0; i < 4; i++) {
    const a = (Math.PI / 2) * i + Math.PI / 4;
    const len = r - hubR;
    const s = mesh(box(len, size * 0.025, 0.02), M.plastic, Math.cos(a) * (hubR + len / 2), Math.sin(a) * (hubR + len / 2), -depth / 2 + 0.012, fan);
    s.rotation.z = a;
  }
  mesh(cyl(hubR * 0.92, 0.03, "z", 32), M.plastic, 0, 0, -depth / 2 + 0.02, fan);

  // Rotor
  const rotor = new THREE.Group();
  mesh(cyl(hubR, depth * 0.65, "z", 40), M.plastic, 0, 0, 0, rotor);
  const sticker = T.textTexture([{ text: "PCE", size: 90 }], { w: 256, h: 256, bg: "#15171b", color: "#9aa4b1" });
  mesh(new THREE.CircleGeometry(hubR * 0.97, 40), new THREE.MeshStandardMaterial({ map: sticker, roughness: 0.4 }), 0, 0, depth * 0.325 + 0.001, rotor);

  const bladeMat = rgb
    ? new THREE.MeshStandardMaterial({ color: 0xdfe7ef, transparent: true, opacity: 0.6, roughness: 0.3, emissive: rgb, emissiveIntensity: 0.5 })
    : M.plastic;
  const ri = hubR * 0.95;
  const ro = r - size * 0.012;
  const span = ((Math.PI * 2) / blades) * 0.78;
  const sweep = 0.5;
  const N = 10;
  const pt = (rad, a) => [rad * Math.cos(a), rad * Math.sin(a)];
  const s = new THREE.Shape();
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const p = pt(ri + (ro - ri) * t, -span / 2 + sweep * t * t);
    i ? s.lineTo(...p) : s.moveTo(...p);
  }
  for (let i = 1; i <= N; i++) s.lineTo(...pt(ro, -span / 2 + sweep + (span * i) / N));
  for (let i = N - 1; i >= 0; i--) {
    const t = i / N;
    s.lineTo(...pt(ri + (ro - ri) * t, span / 2 + sweep * t * t));
  }
  for (let i = N - 1; i >= 1; i--) s.lineTo(...pt(ri, -span / 2 + (span * i) / N));
  const bladeGeo = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false });
  bladeGeo.translate(0, 0, -0.006);
  const axis = new THREE.Vector3(Math.cos(sweep * 0.4), Math.sin(sweep * 0.4), 0);
  for (let i = 0; i < blades; i++) {
    const pivot = new THREE.Group();
    pivot.rotation.z = (i * Math.PI * 2) / blades;
    const b = mesh(bladeGeo, bladeMat, 0, 0, 0, pivot);
    b.quaternion.setFromAxisAngle(axis, 0.5);
    rotor.add(pivot);
  }
  fan.add(rotor);
  fan.userData.rotor = rotor;

  if (rgb) {
    mesh(new THREE.TorusGeometry(r - 0.006, size * 0.011, 8, 80), glow(rgb, 3), 0, 0, depth / 2 - 0.004, fan);
    mesh(new THREE.TorusGeometry(r - 0.006, size * 0.011, 8, 80), glow(rgb, 3), 0, 0, -depth / 2 + 0.004, fan);
  }
  return fan;
}

/* ------------------------------------------------------------------ */
/* Motherboard (ATX). Local frame: x = out of the board, y = up,       */
/* z = toward the case front. Origin is the board centre.              */
/* ------------------------------------------------------------------ */
const MB_D = 2.44; // width along z
const MB_H = 3.05; // height along y
export const MB_SURFACE = 0.008;

function motherboardTexture() {
  const W = 1600;
  const H = 2000;
  const px = (y, z) => [((MB_D / 2 - z) / MB_D) * W, ((MB_H / 2 - y) / MB_H) * H];
  const sz = (v) => (v / MB_D) * W;
  return T.canvasTexture(W, H, (g) => {
    g.fillStyle = "#14171c";
    g.fillRect(0, 0, W, H);
    T.drawTraces(g, W, H, T.rng(7), 1500, "rgba(74,86,100,0.32)");

    // Mounting holes
    for (const [y, z] of [[1.45, -1.12], [1.45, 0.3], [1.45, 1.12], [0.1, -1.12], [0.1, 1.12], [-1.45, -1.12], [-1.45, 0.3], [-1.45, 1.12]]) {
      const [x, yy] = px(y, z);
      g.fillStyle = "#b8bcc2";
      g.beginPath();
      g.arc(x, yy, 22, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#050506";
      g.beginPath();
      g.arc(x, yy, 12, 0, Math.PI * 2);
      g.fill();
    }

    // Socket keep-out outline
    g.strokeStyle = "rgba(220,224,230,0.7)";
    g.lineWidth = 3;
    const [sx, sy] = px(0.75 + 0.34, -0.2 + 0.4);
    g.strokeRect(sx, sy, sz(0.8), sz(0.68));

    // Silkscreen labels
    g.fillStyle = "rgba(215,219,225,0.85)";
    const label = (t, y, z, size = 22, rot = 0) => {
      const [x, yy] = px(y, z);
      g.save();
      g.translate(x, yy);
      g.rotate(rot);
      g.font = `600 ${size}px monospace`;
      g.fillText(t, 0, 0);
      g.restore();
    };
    label("PCIEX16_1", -0.12, -0.3);
    label("PCIEX1_1", -0.45, -0.62);
    label("M.2_1 (SOCKET 3)", -0.78, -0.1);
    label("PCIEX16_2", -1.17, -0.3);
    ["DIMM_A1", "DIMM_A2", "DIMM_B1", "DIMM_B2"].forEach((t, i) => label(t, 1.45, 0.42 + 0.08 * i, 18, Math.PI / 2));
    label("ATX_24P", 0.95, 1.16, 22, Math.PI / 2);
    label("CPU_FAN", 1.5, 0.22);
    label("EPS_12V", 1.36, -0.62);
    label("SATA6G", -0.3, 1.16, 20, Math.PI / 2);
    label("AUDIO", -1.05, -1.0);
    label("F_PANEL", -1.38, 0.78);
    label("BIOS", -1.08, 0.88);
    g.font = "800 56px system-ui, sans-serif";
    g.fillStyle = "rgba(215,219,225,0.55)";
    const [lx, ly] = px(-1.32, 0.1);
    g.fillText("PCE Z990 AURORA", lx, ly);
  });
}

/** Block heatsink with grooves: fins run along y or z. */
function finBlock(sizeY, sizeZ, height, along, count) {
  const g = new THREE.Group();
  const baseH = height * 0.35;
  mesh(rbox(baseH, sizeY, sizeZ, 0.01), M.gunmetal, baseH / 2, 0, 0, g);
  const finH = height - baseH;
  const len = along === "z" ? sizeZ : sizeY;
  const t = (len / count) * 0.55;
  for (let i = 0; i < count; i++) {
    const p = -len / 2 + (len / count) * (i + 0.5);
    const geo = along === "z" ? box(finH, sizeY, t) : box(finH, t, sizeZ);
    mesh(geo, M.gunmetal, baseH + finH / 2, along === "y" ? p : 0, along === "z" ? p : 0, g);
  }
  // Brushed cap strip across the fins
  const capGeo = along === "z" ? box(0.012, sizeY * 0.35, sizeZ) : box(0.012, sizeY, sizeZ * 0.35);
  mesh(capGeo, M.aluminum, height + 0.006, 0, 0, g);
  return g;
}

export function makeMotherboard() {
  const g = new THREE.Group();
  const S = MB_SURFACE;
  mesh(box(0.016, MB_H, MB_D), M.pcb, 0, 0, 0, g);
  mesh(planeX(MB_D, MB_H), new THREE.MeshStandardMaterial({ map: motherboardTexture(), roughness: 0.6, metalness: 0.2 }), S + 0.0005, 0, 0, g);

  // Rear I/O shroud with RGB accent
  mesh(rbox(0.36, 1.2, 0.27, 0.03), M.gunmetal, S + 0.18, 0.85, -1.07, g);
  mesh(box(0.006, 0.9, 0.018), glow(RGB, 2.5), S + 0.362, 0.85, -0.99, g);
  const ioTex = T.textTexture([{ text: "AURORA", size: 64 }], { w: 512, h: 128, color: "#c9ced6" });
  const ioDecal = mesh(planeX(0.95, 0.24), decal(ioTex), S + 0.361, 0.8, -1.1, g);
  ioDecal.rotation.x = Math.PI / 2;

  // VRM heatsinks around the socket
  const vrmTop = finBlock(0.28, 0.83, 0.32, "z", 12);
  vrmTop.position.set(S, 1.26, -0.265);
  g.add(vrmTop);
  const vrmRear = finBlock(1.0, 0.22, 0.32, "y", 12);
  vrmRear.position.set(S, 0.62, -0.82);
  g.add(vrmRear);

  // Power-stage chokes and capacitors
  const chokes = [];
  for (let i = 0; i < 9; i++) chokes.push([S + 0.035, 1.06, -0.6 + i * 0.085]);
  for (let i = 0; i < 8; i++) chokes.push([S + 0.035, 0.22 + i * 0.1, -0.66]);
  g.add(instanced(box(0.07, 0.075, 0.075), M.choke, chokes));

  // CPU socket and loading frame
  mesh(box(0.02, 0.48, 0.55), M.plasticGrey, S + 0.01, 0.75, -0.2, g);
  for (const [y, h] of [[0.75 + 0.255, 0.03], [0.75 - 0.255, 0.03]]) mesh(box(0.012, h, 0.58), M.aluminum, S + 0.026, y, -0.2, g);
  for (const z of [-0.2 - 0.29, -0.2 + 0.29]) mesh(box(0.012, 0.54, 0.03), M.aluminum, S + 0.026, 0.75, z, g);
  mesh(cyl(0.008, 0.5, "y", 10), M.aluminum, S + 0.02, 0.75, 0.13, g);

  // DIMM slots with latches
  for (let i = 0; i < 4; i++) {
    const z = 0.38 + 0.08 * i;
    mesh(box(0.07, 1.33, 0.05), i % 2 ? M.plasticGrey : M.plastic, S + 0.035, 0.7, z, g);
    for (const y of [0.7 - 0.69, 0.7 + 0.69]) mesh(box(0.09, 0.05, 0.055), M.plasticGrey, S + 0.045, y, z, g);
  }

  // Power connectors
  mesh(box(0.12, 0.52, 0.1), M.plastic, S + 0.06, 0.6, 1.1, g);
  mesh(box(0.12, 0.1, 0.22), M.plastic, S + 0.06, 1.47, -0.8, g);
  // Fan headers
  for (const z of [0.25, 0.4]) mesh(box(0.05, 0.05, 0.1), M.white, S + 0.025, 1.46, z, g);

  // PCIe slots: reinforced x16, x1, plastic x16
  mesh(box(0.11, 0.075, 0.89), M.aluminum, S + 0.055, -0.25, -0.6, g);
  mesh(box(0.11, 0.06, 0.25), M.plastic, S + 0.055, -0.55, -0.9, g);
  mesh(box(0.11, 0.075, 0.89), M.plastic, S + 0.055, -1.3, -0.6, g);

  // M.2 socket
  mesh(box(0.03, 0.22, 0.06), M.plastic, S + 0.015, -0.95, -0.63, g);

  // Chipset heatsink with logo
  mesh(rbox(0.08, 0.55, 0.55, 0.02), M.gunmetal, S + 0.04, -0.85, 0.75, g);
  const chipTex = T.textTexture([{ text: "PCE", size: 120 }, { text: "Z990", size: 48, color: "#7dd3fc" }], { w: 256, h: 256 });
  mesh(planeX(0.4, 0.4), decal(chipTex), S + 0.0805, -0.85, 0.75, g);

  // SATA ports
  for (let i = 0; i < 4; i++) mesh(box(0.1, 0.07, 0.13), M.plastic, S + 0.05, -0.2 - 0.1 * i, 1.13, g);

  // CMOS battery
  mesh(cyl(0.1, 0.03, "x", 32), M.nickel, S + 0.015, -1.08, 0.25, g);

  // Front-panel and USB headers on the bottom edge
  for (const z of [-0.8, -0.3, 0.2, 0.75]) mesh(box(0.06, 0.05, 0.2), M.plastic, S + 0.03, -1.47, z, g);

  // ICs: audio codec, super I/O, BIOS chip, LAN
  for (const [y, z, s] of [[-1.2, -1.0, 0.1], [-0.6, 0.98, 0.13], [-1.05, 1.0, 0.08], [0.25, -0.95, 0.09]]) {
    mesh(box(0.012, s, s), M.chip, S + 0.006, y, z, g);
  }

  // Audio capacitors (gold) and solid caps by the 24-pin
  const audioCaps = [];
  for (let i = 0; i < 6; i++) audioCaps.push([S + 0.04, -1.32 + (i % 2) * 0.08, -1.12 + Math.floor(i / 2) * 0.09, 0, 0, Math.PI / 2]);
  g.add(instanced(cyl(0.028, 0.08, "y", 16), M.gold, audioCaps));
  const caps = [];
  for (let i = 0; i < 6; i++) caps.push([S + 0.04, 0.2 + i * 0.09, 0.98, 0, 0, Math.PI / 2]);
  g.add(instanced(cyl(0.022, 0.08, "y", 16), M.darkMetal, caps));

  // Hundreds of tiny surface-mount parts
  const rand = T.rng(42);
  const smd = [];
  for (let i = 0; i < 520; i++) {
    smd.push([S + 0.005, (rand() - 0.5) * (MB_H - 0.1), (rand() - 0.5) * (MB_D - 0.1), 0, 0, 0, rand() > 0.5 ? Math.PI / 2 : 0]);
  }
  g.add(instanced(box(0.01, 0.018, 0.034), M.chip, smd.map(([x, y, z, , , , r]) => [x, y, z, r, 0, 0])));

  return g;
}

/* ------------------------------------------------------------------ */
/* CPU: substrate + nickel heat spreader. Origin on the socket, +x up. */
/* ------------------------------------------------------------------ */
export function makeCPU() {
  const g = new THREE.Group();
  mesh(box(0.02, 0.375, 0.45), M.pcbGreen, 0.01, 0, 0, g);
  const smd = [];
  for (let i = 0; i < 10; i++) smd.push([0.023, -0.16 + i * 0.035, 0.205]);
  for (let i = 0; i < 10; i++) smd.push([0.023, -0.16 + i * 0.035, -0.205]);
  g.add(instanced(box(0.006, 0.012, 0.022), M.choke, smd));
  mesh(rbox(0.035, 0.31, 0.385, 0.012), M.nickel, 0.0375, 0, 0, g);
  const tex = T.textTexture(
    [
      { text: "PCE CORE X9", size: 54, color: "rgba(60,62,66,0.9)" },
      { text: "14C / 28T  ·  5.8 GHz", size: 34, color: "rgba(60,62,66,0.9)", weight: 500 },
      { text: "ENG SAMPLE  2026", size: 30, color: "rgba(60,62,66,0.9)", weight: 500 },
    ],
    { w: 512, h: 400 }
  );
  mesh(planeX(0.3, 0.24), decal(tex), 0.0556, 0, 0, g);
  return g;
}

/* ------------------------------------------------------------------ */
/* Tower air cooler. Origin on top of the CPU, tower extends along +x. */
/* ------------------------------------------------------------------ */
export function makeCooler() {
  const g = new THREE.Group();
  mesh(box(0.06, 0.4, 0.4), M.nickel, 0.03, 0, 0, g);
  mesh(box(0.04, 0.75, 0.12), M.plastic, 0.08, 0, 0, g);

  // U-shaped heat pipes
  for (let i = 0; i < 3; i++) {
    const z = (i - 1) * 0.13;
    const s = 0.16 + i * 0.12;
    const pts = [
      [1.66, -s], [0.8, -s], [0.22, -s], [0.07, -s * 0.45], [0.05, 0], [0.07, s * 0.45], [0.22, s], [0.8, s], [1.66, s],
    ].map(([x, y]) => new THREE.Vector3(x, y, z));
    const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
    mesh(new THREE.TubeGeometry(curve, 96, 0.03, 12, false), M.nickel, 0, 0, 0, g);
    for (const y of [-s, s]) mesh(cyl(0.032, 0.04, "x", 16), M.nickel, 1.7, y, z, g);
  }

  // Aluminium fin stack
  const fins = [];
  for (let i = 0; i < 52; i++) fins.push([0.36 + i * 0.025, 0, 0]);
  g.add(instanced(box(0.006, 1.25, 0.5), M.aluminum, fins));

  // Top cover with logo
  mesh(rbox(0.04, 1.27, 0.52, 0.015), M.plastic, 1.66, 0, 0, g);
  const tex = T.textTexture(
    [{ text: "PCE", size: 110 }, { text: "FROST", size: 70, color: "#7dd3fc" }, { text: "TOWER", size: 46, weight: 500, color: "#9aa4b1" }],
    { w: 256, h: 640, color: "#d9dde3" }
  );
  mesh(planeX(0.46, 1.15), decal(tex), 1.6805, 0, 0, g);

  // 120 mm fan on the front of the tower
  const fan = makeFan({ size: 1.2, depth: 0.25, rgb: RGB });
  fan.position.set(0.98, 0, 0.38);
  g.add(fan);
  g.userData.fans = [fan];
  return g;
}

/* ------------------------------------------------------------------ */
/* DDR5 RAM kit (two sticks). x = height off the board, y = length.    */
/* ------------------------------------------------------------------ */
function makeDimm(gradient) {
  const g = new THREE.Group();
  mesh(box(0.32, 1.33, 0.012), M.pcbGreen, 0.16, 0, 0, g);
  mesh(box(0.03, 1.28, 0.014), M.gold, 0.015, 0, 0, g);

  const prof = new THREE.Shape();
  [[0.04, -0.665], [0.41, -0.665], [0.45, -0.625], [0.45, 0.2], [0.42, 0.25], [0.42, 0.665], [0.04, 0.665]].forEach(([x, y], i) =>
    i ? prof.lineTo(x, y) : prof.moveTo(x, y)
  );
  const spreader = new THREE.ExtrudeGeometry(prof, { depth: 0.012, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 });
  mesh(spreader, M.darkMetal, 0, 0, 0.008, g);
  mesh(spreader, M.darkMetal, 0, 0, -0.02, g);

  const tex = T.textTexture(
    [{ text: "PCE  VORTEX RGB", size: 40 }, { text: "DDR5-6000  ·  16 GB  ·  CL30", size: 26, weight: 500, color: "#9aa4b1" }],
    { w: 1024, h: 160 }
  );
  const label = mesh(planeZ(1.1, 0.17), decal(tex), 0.23, 0, 0.0245, g);
  label.rotation.z = Math.PI / 2;

  // Diffused light bar
  const bar = mesh(box(0.05, 1.26, 0.03), glow(0xffffff, 2.2, gradient), 0.47, 0, 0, g);
  bar.rotation.x = 0;
  return g;
}

export function makeRAM() {
  const g = new THREE.Group();
  const gradient = T.rgbGradient();
  for (const z of [0, 0.16]) {
    const d = makeDimm(gradient);
    d.position.z = z;
    g.add(d);
  }
  return g;
}

/* ------------------------------------------------------------------ */
/* Graphics card. Origin: PCB edge at the slot, rear bracket end.      */
/* x = toward the glass (card height), z = length, y = down is cooler. */
/* ------------------------------------------------------------------ */
export function makeGPU() {
  const g = new THREE.Group();
  const L = 3.0;
  const W = 1.25;

  // PCB, gold fingers and backplate
  mesh(box(1.16, 0.012, 2.7), M.pcb, 0.58, 0.006, 1.35, g);
  mesh(box(0.1, 0.012, 0.89), M.gold, -0.05, 0.006, 0.665, g);
  mesh(box(W - 0.01, 0.02, L - 0.02), M.darkMetal, W / 2, 0.022, L / 2, g);
  const bpTex = T.canvasTexture(1500, 620, (c, w, h) => {
    c.fillStyle = "#202226";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#08090a";
    for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) c.fillRect(1180 + i * 32, 140 + j * 90, 14, 70);
    c.strokeStyle = "#3a3e44";
    c.lineWidth = 6;
    c.strokeRect(30, 30, w - 60, h - 60);
    c.fillStyle = "#cfd4db";
    c.font = "800 120px system-ui, sans-serif";
    c.fillText("PCE", 120, 330);
    c.font = "500 54px system-ui, sans-serif";
    c.fillStyle = "#7dd3fc";
    c.fillText("RT 9080  ·  24 GB", 120, 420);
  });
  const bpGeo = new THREE.PlaneGeometry(L - 0.06, W - 0.06).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2);
  mesh(bpGeo, new THREE.MeshStandardMaterial({ map: bpTex, metalness: 0.8, roughness: 0.35 }), W / 2, 0.0325, L / 2, g);

  // Power connector on the top edge
  mesh(box(0.06, 0.07, 0.22), M.plastic, 1.12, 0.067, 2.1, g);

  // Heatsink fins and heat pipes
  const fins = [];
  for (let i = 0; i < 92; i++) fins.push([0.62, -0.26, 0.15 + i * 0.03]);
  g.add(instanced(box(1.12, 0.38, 0.006), M.aluminum, fins));
  for (const x of [0.2, 0.45, 0.7, 0.95]) mesh(cyl(0.025, 2.8, "z", 12), M.nickel, x, -0.05, 1.5, g);

  // Shroud: bottom plate with three fan cut-outs
  const shape = new THREE.Shape();
  [[0.02, 0.06], [1.24, 0.06], [1.24, 2.85], [1.1, 2.99], [0.02, 2.99]].forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  const fanZ = [0.6, 1.53, 2.46];
  for (const z of fanZ) {
    const h = new THREE.Path();
    h.absarc(0.63, z, 0.43, 0, Math.PI * 2, true);
    shape.holes.push(h);
  }
  const shroudGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: false, curveSegments: 48 }).rotateX(Math.PI / 2);
  mesh(shroudGeo, M.gunmetal, 0, -0.49, 0, g);
  for (const z of fanZ) {
    mesh(new THREE.TorusGeometry(0.435, 0.012, 8, 64).rotateX(Math.PI / 2), M.aluminum, 0.63, -0.552, z, g);
  }

  // Side skirts, logo and RGB strip on the visible edge
  mesh(box(0.03, 0.5, 2.94), M.gunmetal, W - 0.015, -0.27, 1.52, g);
  mesh(box(0.03, 0.5, 2.94), M.darkMetal, 0.035, -0.27, 1.52, g);
  mesh(box(W - 0.03, 0.55, 0.03), M.gunmetal, W / 2, -0.27, 2.985, g);
  const sideTex = T.textTexture([{ text: "PCE  GRAPHICS   ·   RT 9080 OC", size: 64 }], { w: 1600, h: 128, color: "#d9dde3" });
  mesh(planeX(2.2, 0.18), decal(sideTex), W + 0.0005, -0.2, 1.6, g);
  mesh(box(0.012, 0.03, 2.6), glow(0xffffff, 2.2, T.rgbGradient()), W + 0.006, -0.42, 1.55, g);

  // Three ring fans facing down
  g.userData.fans = fanZ.map((z) => {
    const f = makeFan({ size: 0.84, depth: 0.08, blades: 11, ring: true });
    f.rotation.x = Math.PI / 2;
    f.position.set(0.63, -0.47, z);
    g.add(f);
    return f;
  });

  // I/O bracket with display ports and vents
  mesh(box(1.2, 0.64, 0.015), M.aluminum, 0.55, -0.27, -0.02, g);
  for (const x of [0.2, 0.42, 0.64, 0.86]) mesh(box(0.16, 0.05, 0.012), M.rubber, x, -0.06, -0.03, g);
  for (const y of [-0.25, -0.35, -0.45]) mesh(box(0.9, 0.03, 0.012), M.rubber, 0.55, y, -0.03, g);
  return g;
}

/* ------------------------------------------------------------------ */
/* M.2 NVMe SSD. x = off the board, y = width, z = length.             */
/* ------------------------------------------------------------------ */
export function makeSSD() {
  const g = new THREE.Group();
  mesh(box(0.008, 0.22, 0.8), M.pcb, 0.004, 0, 0, g);
  mesh(box(0.009, 0.18, 0.04), M.gold, 0.004, 0, -0.42, g);
  mesh(box(0.012, 0.15, 0.15), M.chip, 0.014, 0, -0.22, g);
  for (const z of [0.03, 0.25]) mesh(box(0.012, 0.17, 0.19), M.chip, 0.014, 0, z, g);
  const tex = T.textTexture(
    [{ text: "PCE  NVMe  SSD", size: 46 }, { text: "Gen4 x4  ·  2 TB", size: 32, weight: 500, color: "#7dd3fc" }],
    { w: 1024, h: 256, bg: "#16181c", border: "#2b2f35" }
  );
  mesh(planeX(0.62, 0.2), decal(tex, { transparent: false }), 0.0205, 0, 0.03, g);
  mesh(cyl(0.025, 0.02, "x", 16), M.nickel, 0.01, 0, 0.4, g);
  return g;
}

/* ------------------------------------------------------------------ */
/* Power supply. Centred origin.                                       */
/* ------------------------------------------------------------------ */
// labelSide: +1 puts the side label on +x, -1 on -x (whichever side faces the glass).
export function makePSU({ labelSide = 1 } = {}) {
  const g = new THREE.Group();
  const [w, h, d] = [1.5, 0.86, 1.4]; // 150 x 86 x 140 mm compact ATX
  g.userData.size = { w, h, d };
  mesh(rbox(w, h, d, 0.03), M.steel, 0, 0, 0, g);

  const label = T.canvasTexture(1024, 512, (c, cw, ch) => {
    c.fillStyle = "#16181c";
    c.fillRect(0, 0, cw, ch);
    c.fillStyle = "#e6e9ee";
    c.font = "800 130px system-ui, sans-serif";
    c.fillText("PCE", 60, 190);
    c.font = "700 90px system-ui, sans-serif";
    c.fillStyle = "#7dd3fc";
    c.fillText("1600W", 60, 310);
    c.font = "500 40px system-ui, sans-serif";
    c.fillStyle = "#9aa4b1";
    c.fillText("80 PLUS TITANIUM  ·  FULLY MODULAR  ·  ATX 3.1", 60, 400);
    c.strokeStyle = "#c9ced6";
    c.lineWidth = 6;
    c.strokeRect(640, 90, 300, 160);
    c.fillStyle = "#c9ced6";
    c.font = "800 44px system-ui, sans-serif";
    c.fillText("TITANIUM", 668, 186);
  });
  const labelGeo = labelSide > 0 ? planeX(1.15, 0.6) : new THREE.PlaneGeometry(1.15, 0.6).rotateY(-Math.PI / 2);
  mesh(labelGeo, decal(label, { transparent: false }), labelSide * (w / 2 + 0.001), 0, 0, g);

  // Rear panel (-z): exhaust grille, IEC C14 power inlet and a rocker switch
  const rz = -d / 2;
  mesh(planeNegZ(0.78, 0.62), new THREE.MeshStandardMaterial({ map: T.honeycomb(8, 8), metalness: 0.5, roughness: 0.5 }), 0.3, 0, rz - 0.001, g);

  /** A raised frame around a rectangular hole, sticking out of the rear panel. */
  const bezel = (outerW, outerH, holeW, holeH, depth, chamfer = 0) => {
    const s = new THREE.Shape();
    roundedRect(s, -outerW / 2, -outerH / 2, outerW, outerH, 0.015);
    const hole = new THREE.Path();
    const [hw, hh, c] = [holeW / 2, holeH / 2, chamfer];
    // IEC inlets have their two top corners cut off
    [[-hw, -hh], [hw, -hh], [hw, hh - c], [hw - c, hh], [-hw + c, hh], [-hw, hh - c], [-hw, -hh]].forEach(([x, y], i) =>
      i ? hole.lineTo(x, y) : hole.moveTo(x, y)
    );
    s.holes.push(hole);
    return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  };

  // Power inlet: the cable plugs in here
  const [ix, iy] = [-0.42, -0.1];
  mesh(bezel(0.3, 0.22, 0.2, 0.13, 0.035, 0.035), M.plastic, ix, iy, rz - 0.035, g);
  mesh(planeNegZ(0.2, 0.13), M.rubber, ix, iy, rz - 0.001, g);
  for (const [px, py] of [[-0.055, 0.015], [0.055, 0.015], [0, -0.035]]) mesh(box(0.016, 0.045, 0.03), M.nickel, ix + px, iy + py, rz - 0.015, g);
  const acTex = T.textTexture([{ text: "AC INPUT  100–240V~  16A", size: 30, weight: 600 }], { w: 512, h: 64, color: "#c9ced6" });
  mesh(planeNegZ(0.36, 0.045), decal(acTex), ix, iy - 0.16, rz - 0.002, g);

  // Rocker switch, shown in the ON position
  const [sx, sy] = [-0.42, 0.18];
  mesh(bezel(0.15, 0.18, 0.11, 0.14, 0.025), M.plastic, sx, sy, rz - 0.025, g);
  const rocker = mesh(box(0.105, 0.135, 0.03), new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.25 }), sx, sy, rz - 0.018, g);
  rocker.rotation.x = -0.2;
  const marks = T.textTexture([{ text: "I", size: 70 }, { text: "O", size: 60 }], { w: 128, h: 220, color: "#e6e9ee" });
  mesh(planeNegZ(0.07, 0.12), decal(marks), 0, 0, -0.0155, rocker);
  // Bottom fan guard
  mesh(planeNegY(1.2, 1.2), decal(T.fanGuard()), 0, -h / 2 - 0.002, 0, g);
  // Front: modular sockets
  const sockets = [];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) sockets.push([-0.55 + i * 0.2, -0.15 + j * 0.25, d / 2 + 0.008]);
  g.add(instanced(box(0.14, 0.12, 0.02), M.rubber, sockets));
  return g;
}

/* ------------------------------------------------------------------ */
/* Sleeved cable bundle along a path of world points.                  */
/* ------------------------------------------------------------------ */
export function makeCable(points, { strands = 6, spread = new THREE.Vector3(0, 0.04, 0), radius = 0.018 } = {}) {
  const g = new THREE.Group();
  const tex = T.braid();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 });
  let repeatSet = false;
  for (let i = 0; i < strands; i++) {
    const off = spread.clone().multiplyScalar(i - (strands - 1) / 2);
    const curve = new THREE.CatmullRomCurve3(points.map((p) => p.clone().add(off)), false, "centripetal");
    if (!repeatSet) {
      tex.repeat.set(curve.getLength() * 25, 1);
      repeatSet = true;
    }
    mesh(new THREE.TubeGeometry(curve, 64, radius, 8, false), mat, 0, 0, 0, g);
  }
  return g;
}

export { planeY, planeZ };
