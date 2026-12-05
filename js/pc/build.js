// Assembles the full PC and defines how parts move when selected or exploded.
import * as THREE from "three";
import { makeCase } from "./case.js";
import { makeMotherboard, MB_SURFACE, makeCPU, makeCooler, makeRAM, makeGPU, makeSSD, makePSU, makeCable } from "./components.js";
import { noPick } from "./util.js";

export const PART_ORDER = ["case", "motherboard", "cpu", "cooler", "ram", "gpu", "storage", "psu"];
export const DEFAULT_TARGET = new THREE.Vector3(0, 2.4, 0);

// Offsets [x, y, z] applied when a part is selected. Moving one part can also move others,
// e.g. the cooler lifts away so the CPU can come out, and the motherboard takes its parts with it.
const withBoard = (o) => ({ motherboard: o, cpu: o, cooler: o, ram: o, gpu: o, storage: o });
export const SELECT_POSES = {
  case: {},
  motherboard: withBoard([2.6, 0, 0]),
  cpu: { cpu: [2.0, 0.3, 0], cooler: [3.6, 1.4, 0] },
  cooler: { cooler: [2.4, 0.7, 0] },
  ram: { ram: [2.0, 0.4, 0.2] },
  gpu: { gpu: [2.3, -0.3, 0.5] },
  storage: { storage: [2.4, -0.2, 0.6] },
  psu: { psu: [2.8, 0.1, 0] },
};

// Exploded view: every part spread out at once.
export const EXPLODE_POSE = {
  motherboard: [2.4, 0, 0],
  cpu: [4.4, 0.2, 0],
  cooler: [6.2, 0.8, 0],
  ram: [4.2, 0.4, 1.0],
  gpu: [4.0, -0.7, 0.6],
  storage: [3.6, -1.2, 0.4],
  psu: [3.2, -0.4, 0],
};
export const EXPLODE_TARGET = new THREE.Vector3(2.8, 2.4, 0);

export function buildPC() {
  const root = new THREE.Group();
  const parts = {};
  const fans = [];
  const cables = [];

  // Motherboard centre in world space, and a helper for board-relative positions.
  const B = new THREE.Vector3(-0.84, 3.025, -0.83);
  const onBoard = (x, y, z) => new THREE.Vector3(B.x + MB_SURFACE + x, B.y + y, B.z + z);

  const pcCase = makeCase();
  parts.case = pcCase.group;
  fans.push(...pcCase.fans);

  parts.motherboard = makeMotherboard();
  parts.motherboard.position.copy(B);

  parts.cpu = makeCPU();
  parts.cpu.position.copy(onBoard(0.02, 0.75, -0.2));

  parts.cooler = makeCooler();
  parts.cooler.position.copy(onBoard(0.075, 0.75, -0.2));
  fans.push(...parts.cooler.userData.fans);

  parts.ram = makeRAM();
  parts.ram.position.copy(onBoard(0.022, 0.7, 0.46));

  parts.gpu = makeGPU();
  parts.gpu.position.set(B.x + MB_SURFACE + 0.11, B.y - 0.25, -2.1);
  fans.push(...parts.gpu.userData.fans);

  parts.storage = makeSSD();
  parts.storage.position.copy(onBoard(0.03, -0.95, -0.2));

  parts.psu = makePSU();
  parts.psu.position.set(0, 0.58, -1.45);

  for (const id of PART_ORDER) {
    const g = parts[id];
    g.userData.partId = id;
    if (id !== "case") {
      g.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
    }
    root.add(g);
  }

  // Sleeved cables. Each one hides when the part it plugs into moves.
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const cable = (attachedTo, points, opts) => {
    const c = noPick(makeCable(points, opts));
    c.traverse((o) => o.isMesh && (o.castShadow = true));
    root.add(c);
    cables.push({ group: c, attachedTo });
  };
  const atx = onBoard(0.12, 0.6, 1.1);
  cable("motherboard", [atx, V(atx.x + 0.12, atx.y, atx.z + 0.18), V(-0.72, atx.y, atx.z + 0.36), V(-1.0, atx.y, atx.z + 0.38)], {
    strands: 12, spread: V(0, 0.04, 0),
  });
  const eps = onBoard(0.12, 1.47, -0.8);
  cable("motherboard", [eps, V(eps.x, 4.62, eps.z), V(-0.8, 4.7, eps.z + 0.05), V(-1.0, 4.7, eps.z + 0.1)], {
    strands: 4, spread: V(0, 0, 0.05),
  });
  const gp = parts.gpu.position.clone().add(V(1.12, 0.1, 2.1));
  // Routed over the card toward the front, then down into the shroud, so it doesn't hide the card.
  cable("gpu", [gp, V(gp.x, gp.y + 0.1, gp.z + 0.05), V(0.45, 3.0, 0.5), V(0.5, 2.9, 1.05), V(0.5, 2.2, 1.22), V(0.5, 1.3, 1.25), V(0.5, 1.0, 1.25)], {
    strands: 4, spread: V(0, 0, 0.05),
  });

  return {
    root, parts, cables,
    spinners: fans.map((f) => ({ obj: f.userData.rotor, axis: new THREE.Vector3(0, 0, 1) })),
    glass: { material: pcCase.glass.material, meshes: [pcCase.glass] },
    view: {
      cameraStart: new THREE.Vector3(8.5, 5.2, 7.5), target: DEFAULT_TARGET, explodeTarget: EXPLODE_TARGET,
      select: SELECT_POSES, explode: EXPLODE_POSE, interiorLight: new THREE.Vector3(0.4, 4.3, 0.6),
    },
  };
}
