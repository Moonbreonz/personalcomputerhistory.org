// Procedurally drawn canvas textures: PCB traces, labels, grilles, braided sleeving.
import * as THREE from "three";

/** Deterministic random numbers so the model looks identical on every load. */
export function rng(seed = 1) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export function canvasTexture(w, h, draw, { srgb = true, repeat = null } = {}) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

const FONT = `system-ui, "Segoe UI", Roboto, sans-serif`;

/** Stacked lines of text. lines: [{ text, size, color?, weight? }] */
export function textTexture(lines, { w = 512, h = 256, bg = null, color = "#e6e6e6", border = null } = {}) {
  return canvasTexture(w, h, (g) => {
    if (bg) {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
    }
    if (border) {
      g.strokeStyle = border;
      g.lineWidth = 4;
      g.strokeRect(8, 8, w - 16, h - 16);
    }
    const total = lines.reduce((s, l) => s + l.size * 1.3, 0);
    let y = (h - total) / 2;
    g.textAlign = "center";
    g.textBaseline = "top";
    for (const l of lines) {
      g.font = `${l.weight || 700} ${l.size}px ${FONT}`;
      g.fillStyle = l.color || color;
      g.fillText(l.text, w / 2, y + l.size * 0.15);
      y += l.size * 1.3;
    }
  });
}

/** Random 45-degree copper traces with vias, like a real PCB. */
export function drawTraces(g, w, h, rand, count, color) {
  const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1], [0.707, 0.707], [-0.707, 0.707], [0.707, -0.707], [-0.707, -0.707]];
  g.strokeStyle = color;
  g.fillStyle = color;
  g.lineCap = "round";
  g.lineJoin = "round";
  for (let i = 0; i < count; i++) {
    let x = rand() * w;
    let y = rand() * h;
    let d = Math.floor(rand() * 4);
    g.lineWidth = 1 + rand() * 2.5;
    g.beginPath();
    g.moveTo(x, y);
    const segs = 2 + Math.floor(rand() * 4);
    for (let s = 0; s < segs; s++) {
      const len = 20 + rand() * 160;
      x += dirs[d][0] * len;
      y += dirs[d][1] * len;
      g.lineTo(x, y);
      d = s % 2 === 0 ? 4 + Math.floor(rand() * 4) : Math.floor(rand() * 4);
    }
    g.stroke();
    g.beginPath();
    g.arc(x, y, 3.5, 0, Math.PI * 2);
    g.fill();
  }
}

/** Perforated steel mesh (front and top panels). */
export function perforated(rx, ry) {
  return canvasTexture(64, 64, (g) => {
    g.fillStyle = "#1d1e22";
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = "#040405";
    for (const [cx, cy] of [[16, 16], [48, 48], [48, 16], [16, 48]]) {
      g.beginPath();
      g.arc(cx, cy, 10, 0, Math.PI * 2);
      g.fill();
    }
  }, { repeat: [rx, ry] });
}

/** Hexagonal vent pattern (PSU and case rear). */
export function honeycomb(rx, ry) {
  return canvasTexture(128, 74, (g, w, h) => {
    g.fillStyle = "#26282d";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#030304";
    const hex = (cx, cy, r) => {
      g.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        g.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
      }
      g.fill();
    };
    for (const [cx, cy] of [[0, 0], [64, 0], [128, 0], [32, 37], [96, 37], [0, 74], [64, 74], [128, 74]]) hex(cx, cy, 18);
  }, { repeat: [rx, ry] });
}

/** Round fan guard (PSU bottom). */
export function fanGuard() {
  return canvasTexture(512, 512, (g) => {
    g.strokeStyle = "#2e3035";
    g.lineWidth = 7;
    for (let r = 40; r < 250; r += 26) {
      g.beginPath();
      g.arc(256, 256, r, 0, Math.PI * 2);
      g.stroke();
    }
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI / 4) * i;
      g.beginPath();
      g.moveTo(256, 256);
      g.lineTo(256 + 250 * Math.cos(a), 256 + 250 * Math.sin(a));
      g.stroke();
    }
    g.fillStyle = "#2e3035";
    g.beginPath();
    g.arc(256, 256, 60, 0, Math.PI * 2);
    g.fill();
  });
}

/** Braided cable sleeve. */
export function braid(color = "#1c1e23", accent = "#34373e") {
  return canvasTexture(64, 64, (g) => {
    g.fillStyle = color;
    g.fillRect(0, 0, 64, 64);
    g.strokeStyle = accent;
    g.lineWidth = 6;
    for (let i = -64; i < 128; i += 16) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + 64, 64);
      g.stroke();
    }
  }, { repeat: [1, 1] });
}

/** Cyan to purple gradient used by RGB light bars. */
export function rgbGradient() {
  return canvasTexture(256, 8, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, "#22d3ee");
    grad.addColorStop(0.5, "#6366f1");
    grad.addColorStop(1, "#d946ef");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  });
}

/** Soft radial shadow that grounds the case on the floor. */
export function contactShadow() {
  return canvasTexture(256, 256, (g) => {
    const grad = g.createRadialGradient(128, 128, 10, 128, 128, 128);
    grad.addColorStop(0, "rgba(0,0,0,0.75)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
  });
}
