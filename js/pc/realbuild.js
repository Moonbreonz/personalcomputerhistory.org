// Builds the PC from real 3D models (models/desktop or models/mobile).
// World frame: x points out of the glass side (glass at -x), y up, z toward the case front.
// Each model is rotated into that frame, scaled to real-world size (1 unit = 10 cm),
// then lined up with features on the motherboard model (socket, slots, M.2).
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { makePSU, makeCable } from "./components.js";
import { noPick } from "./util.js";

export const MODEL_IDS = ["case", "motherboard", "cpu", "cooler", "ram", "gpu", "storage"];

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const basis = (cx, cy, cz) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(cx, cy, cz));
const flipX = (pose) => Object.fromEntries(Object.entries(pose).map(([k, [x, y, z]]) => [k, [-x, y, z]]));

function boxOf(obj) {
  obj.updateWorldMatrix(true, true);
  return new THREE.Box3().setFromObject(obj);
}

function find(root, rawName) {
  const name = THREE.PropertyBinding.sanitizeNodeName(rawName);
  const node = root.getObjectByName(name);
  if (!node) throw new Error(`Model node not found: ${rawName}`);
  return node;
}

/**
 * Rotate, scale and move a model.
 * fit:   { ref, axis, size } scales so that ref's extent along a world axis equals size.
 * align: { x: ["min" | "max" | "center", value], ... } moves ref's box to those values.
 */
function place(model, { quat = new THREE.Quaternion(), scale = 1, fit = null, ref = model, align = {} }) {
  model.quaternion.copy(quat);
  model.position.set(0, 0, 0);
  model.scale.setScalar(1);
  if (fit) {
    const b = boxOf(fit.ref || ref);
    scale = fit.size / (b.max[fit.axis] - b.min[fit.axis]);
  }
  model.scale.setScalar(scale);
  const b = boxOf(ref);
  for (const axis of ["x", "y", "z"]) {
    if (!align[axis]) continue;
    const [mode, value] = align[axis];
    const cur = mode === "min" ? b.min[axis] : mode === "max" ? b.max[axis] : (b.min[axis] + b.max[axis]) / 2;
    model.position[axis] += value - cur;
  }
  model.updateWorldMatrix(true, true);
  return model;
}

/** Group objects under a pivot at their centre so they can spin around their thinnest axis. */
function makeSpinner(objects, parent) {
  const box = new THREE.Box3();
  objects.forEach((o) => box.expandByObject(o));
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const axisW = size.x <= size.y && size.x <= size.z ? V(1, 0, 0) : size.y <= size.z ? V(0, 1, 0) : V(0, 0, 1);
  const pivot = new THREE.Group();
  parent.add(pivot);
  parent.updateWorldMatrix(true, false);
  pivot.position.copy(parent.worldToLocal(center.clone()));
  pivot.updateWorldMatrix(true, false);
  objects.forEach((o) => pivot.attach(o));
  const q = pivot.getWorldQuaternion(new THREE.Quaternion()).invert();
  return { obj: pivot, axis: axisW.applyQuaternion(q).normalize() };
}

/** Split meshes into one piece per centre (e.g. a single mesh holding two fan rotors). */
function splitByNearest(node, centers) {
  const pieces = centers.map(() => []);
  const meshes = [];
  node.traverse((o) => o.isMesh && meshes.push(o));
  const v = new THREE.Vector3();
  const c = new THREE.Vector3();
  for (const mesh of meshes) {
    mesh.updateWorldMatrix(true, false);
    const geo = mesh.geometry;
    const pos = geo.attributes.position;
    const idx = geo.index ? geo.index.array : null;
    const tris = idx ? idx.length / 3 : pos.count / 3;
    const buckets = centers.map(() => []);
    for (let t = 0; t < tris; t++) {
      c.set(0, 0, 0);
      for (let k = 0; k < 3; k++) c.add(v.fromBufferAttribute(pos, idx ? idx[t * 3 + k] : t * 3 + k));
      c.multiplyScalar(1 / 3).applyMatrix4(mesh.matrixWorld);
      let best = 0;
      let bestD = Infinity;
      centers.forEach((p, j) => {
        const d = p.distanceToSquared(c);
        if (d < bestD) [bestD, best] = [d, j];
      });
      for (let k = 0; k < 3; k++) buckets[best].push(idx ? idx[t * 3 + k] : t * 3 + k);
    }
    buckets.forEach((ids, j) => {
      const g = new THREE.BufferGeometry();
      for (const [name, attr] of Object.entries(geo.attributes)) g.setAttribute(name, attr);
      g.setIndex(ids);
      // Bounds must cover only this piece's triangles (the attributes are shared with the other pieces).
      const bb = new THREE.Box3();
      for (const id of ids) bb.expandByPoint(v.fromBufferAttribute(pos, id));
      g.boundingBox = bb;
      g.boundingSphere = bb.getBoundingSphere(new THREE.Sphere());
      const m = new THREE.Mesh(g, mesh.material);
      mesh.parent.add(m);
      m.position.copy(mesh.position);
      m.quaternion.copy(mesh.quaternion);
      m.scale.copy(mesh.scale);
      pieces[j].push(m);
    });
    mesh.removeFromParent();
  }
  return pieces;
}

const center = (b) => b.getCenter(new THREE.Vector3());

/** Split a mesh so only triangles facing dir (world) keep its material; the rest get darkMat. */
function litTopOnly(mesh, dir, darkMat) {
  const geo = mesh.geometry;
  if (!geo.userData.topSplit) {
    mesh.updateWorldMatrix(true, false);
    const pos = geo.attributes.position;
    const idx = geo.index ? Array.from(geo.index.array) : [...Array(pos.count).keys()];
    const nm = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const top = [], rest = [];
    for (let t = 0; t < idx.length; t += 3) {
      a.fromBufferAttribute(pos, idx[t]);
      b.fromBufferAttribute(pos, idx[t + 1]);
      c.fromBufferAttribute(pos, idx[t + 2]);
      const n = b.sub(a).cross(c.sub(a)).applyMatrix3(nm).normalize();
      (Math.abs(n.dot(dir)) > 0.6 ? top : rest).push(idx[t], idx[t + 1], idx[t + 2]);
    }
    geo.setIndex([...top, ...rest]);
    geo.clearGroups();
    geo.addGroup(0, top.length, 0);
    geo.addGroup(top.length, rest.length, 1);
    geo.userData.topSplit = true;
  }
  mesh.material = [mesh.material, darkMat];
}

/** Copy a texture with its colours replaced by brightness. */
function greyscale(tex) {
  const img = tex.image;
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  const ctx = c.getContext("2d");
  ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = Math.max(d.data[i], d.data[i + 1], d.data[i + 2]);
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
  }
  ctx.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c);
  for (const k of ["flipY", "wrapS", "wrapT", "colorSpace", "channel"]) t[k] = tex[k];
  t.repeat.copy(tex.repeat);
  t.offset.copy(tex.offset);
  return t;
}

export async function buildRealPC({ quality = "desktop", onProgress } = {}) {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const loaded = {};
  const totals = {};
  const report = () => {
    const t = Object.values(totals).reduce((a, b) => a + b, 0);
    const l = Object.values(loaded).reduce((a, b) => a + b, 0);
    onProgress?.(t ? l / t : 0);
  };
  const scenes = Object.fromEntries(
    await Promise.all(
      MODEL_IDS.map(
        (id) =>
          new Promise((resolve, reject) =>
            loader.load(
              `models/${quality}/${id}.glb`,
              (gltf) => resolve([id, gltf.scene]),
              (e) => {
                if (e.total) totals[id] = e.total;
                loaded[id] = e.loaded;
                report();
              },
              reject
            )
          )
      )
    )
  );

  const root = new THREE.Group();
  const parts = {};
  for (const id of ["case", "motherboard", "cpu", "cooler", "ram", "gpu", "storage", "psu"]) {
    parts[id] = new THREE.Group();
    parts[id].userData.partId = id;
    root.add(parts[id]);
  }
  const spinners = [];
  const cables = [];

  // ---------- Case: Corsair 4000D, 47 cm tall ----------
  const pcCase = scenes.case;
  parts.case.add(pcCase);
  place(pcCase, { fit: { axis: "y", size: 4.7 }, align: { x: ["center", 0], y: ["min", 0], z: ["center", 0] } });
  const inside = boxOf(find(pcCase, "inside"));
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0c1218, roughness: 0.02, metalness: 0, transparent: true, opacity: 0.22, envMapIntensity: 1, depthWrite: false,
  });
  const glassMeshes = [];
  find(pcCase, "glass").traverse((o) => {
    if (o.isMesh) {
      o.material = glassMat;
      glassMeshes.push(o);
    }
  });
  noPick(find(pcCase, "glass"));
  for (const n of ["spin", "spin.001", "spin.002", "spin.003"]) spinners.push(makeSpinner([find(pcCase, n)], parts.case));

  // ---------- Motherboard: ASUS ROG Strix B550-F, ATX 30.5 cm ----------
  // Model: board lies flat, components face +y, top edge toward -z, I/O toward -x.
  const qBoard = basis(V(0, 0, 1), V(-1, 0, 0), V(0, -1, 0));
  const mb = scenes.motherboard;
  parts.motherboard.add(mb);
  const pcb = find(mb, "Plane.014_88");
  const trayX = inside.max.x - 0.04;
  place(mb, {
    quat: qBoard, fit: { ref: pcb, axis: "y", size: 3.05 }, ref: pcb,
    align: { x: ["max", trayX], y: ["max", inside.max.y - 0.22], z: ["min", inside.min.z + 0.12] },
  });
  // Uncover the M.2 slot so the SSD is visible
  for (const n of ["Plane.016_10", "Plane.013_87", "Plane.015_9"]) find(mb, n).visible = false;

  const boardFace = boxOf(pcb).min.x; // component side of the PCB
  const socket = boxOf(find(mb, "Solid_94"));
  const ramSlots = boxOf(find(mb, "Cube.021_25"));
  const pcieSlot = boxOf(find(mb, "Cube.028_30"));
  const m2Area = boxOf(find(mb, "Plane.016_10"));
  const atx24 = boxOf(find(mb, "Cube.014_22")); // 24-pin, beside the RAM slots
  const eps = boxOf(find(mb, "Cube.081_89"));
  const socketC = center(socket);

  // ---------- CPU: Ryzen 9 9950X3D, 4 cm square ----------
  const cpu = scenes.cpu;
  parts.cpu.add(cpu);
  place(cpu, {
    // Lid faces away from the board; the extra half-turn keeps the printing the right way up.
    quat: new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2)),
    fit: { axis: "y", size: 0.4 },
    align: { x: ["max", boardFace - 0.06], y: ["center", socketC.y], z: ["center", socketC.z] },
  });
  const cpuTop = boxOf(cpu).min.x;

  // ---------- Cooler: Corsair H150i Elite, split into pump and radiator ----------
  const cooler = scenes.cooler;
  parts.cooler.add(cooler);
  cooler.updateWorldMatrix(true, true);
  const pumpNames = ["Cube.011_35", "Cube.012_38", "Cylinder.002_39", "Cube.015_40", "Cylinder.004_41", "Cylinder.006_42",
    "Cube.018_43", "Cylinder.005_44", "Cylinder.007_45", "Cube.019_46", "Curve.001_61"];
  const tubeNames = ["BezierCurve.002_18", "BezierCurve.003_19"];
  const pump = new THREE.Group();
  const radiator = new THREE.Group();
  parts.cooler.add(pump, radiator);
  const coolerRoot = find(cooler, "GLTF_SceneRootNode");
  for (const n of tubeNames) find(cooler, n).removeFromParent();
  for (const n of pumpNames) pump.attach(find(cooler, n));
  for (const child of [...coolerRoot.children]) radiator.attach(child);
  cooler.removeFromParent();
  const S = 0.95; // model unit is 9.5 cm
  place(pump, {
    quat: new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI), scale: S, ref: find(parts.cooler, "Cube.011_35"),
    align: { x: ["max", cpuTop], y: ["center", socketC.y], z: ["center", socketC.z] },
  });
  // Radiator on the top panel, fans underneath blowing up, tube inlets toward the front.
  place(radiator, {
    quat: basis(V(0, -1, 0), V(-1, 0, 0), V(0, 0, -1)), scale: S, ref: find(parts.cooler, "Cube_20"),
    align: { x: ["max", boardFace - 0.52], y: ["max", inside.max.y - 0.03], z: ["center", (inside.min.z + inside.max.z) / 2 - 0.04] },
  });
  for (const n of ["fan1_0", "fan1.001_14", "fan1.002_15"]) {
    const f = find(parts.cooler, n);
    const kids = f.children;
    spinners.push(makeSpinner([kids[0], kids[2], kids[3]].filter(Boolean), parts.cooler));
  }
  // Black fan blades (the model ships with white ones).
  const blackBlades = new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.75, metalness: 0 });
  for (const n of ["Object_4", "Object_33", "Object_38"]) find(parts.cooler, n).material = blackBlades;
  // Matte fan frames (the model has them half-metallic, which reads as shiny).
  const fanFrame = new THREE.MeshStandardMaterial({ color: 0x0d0d0f, roughness: 0.8, metalness: 0 });
  for (const n of ["Object_5", "Object_34", "Object_39"]) find(parts.cooler, n).material = fanFrame;
  // ---------- RAM: TeamGroup T-Force DDR5, two sticks in slots A2 and B2 ----------
  // The slot block isn't four evenly filled slots: each slot body is ~5.5 mm wide with gaps between.
  // These are the measured slot centres as fractions across the block.
  const slotZ = [0.083, 0.352, 0.618, 0.9]
    .map((f) => ramSlots.min.z + f * (ramSlots.max.z - ramSlots.min.z))
    .sort((p, q) => Math.abs(p - socketC.z) - Math.abs(q - socketC.z));
  const ramSlotC = center(ramSlots);
  for (const z of [slotZ[1], slotZ[3]]) {
    const stick = scenes.ram.clone();
    parts.ram.add(stick);
    place(stick, {
      // Model: stick stands along +y with the gold contacts at the bottom (-y), so -y points into the slot.
      quat: basis(V(0, 0, 1), V(-1, 0, 0), V(0, -1, 0)), fit: { axis: "y", size: 1.33 },
      // Pushed all the way down: the contacts reach the board, the heat spreader sits in the slot.
      align: { x: ["max", boardFace - 0.002], y: ["center", ramSlotC.y], z: ["center", z] },
    });
  }

  // ---------- AIO tubes: pump fittings to radiator inlets, routed around the RAM ----------
  // Each tube first steps out past the top of the RAM and pump, then runs forward and up to the radiator.
  const ramBox = boxOf(parts.ram);
  const clearX = Math.min(ramBox.min.x, boxOf(pump).min.x) - 0.12;
  const tubeOpts = { radius: 0.05, strands: 1 };
  [["Cube.018_43", "Cylinder_33"], ["Cube.019_46", "Cylinder.001_34"]].forEach(([from, to]) => {
    const a = center(boxOf(find(parts.cooler, from)));
    const b = center(boxOf(find(parts.cooler, to)));
    const pts = [
      a,
      V(clearX, a.y + 0.05, a.z + 0.12),
      V(clearX, a.y + 0.2, ramBox.max.z + 0.25),
      V(Math.min(clearX, b.x), b.y - 0.45, b.z - 0.15),
      b,
    ];
    parts.cooler.add(noPick(makeCable(pts, tubeOpts)));
  });

  // ---------- GPU: RTX 5090 Founders Edition, 30.4 cm, in the top x16 slot ----------
  const gpu = scenes.gpu;
  parts.gpu.add(gpu);
  const fingers = find(gpu, "pcie");
  const pcieC = center(pcieSlot);
  place(gpu, {
    quat: qBoard, fit: { ref: gpu, axis: "z", size: 3.04 }, ref: fingers,
    align: { x: ["max", pcieSlot.min.x + 0.07], y: ["center", pcieC.y], z: ["center", pcieC.z] },
  });
  // The model's metal is near-mirror (roughness 0.25), so the case's point lights showed up as
  // blown-out hotspots when the card was spun. A satin finish matches the real brushed aluminium.
  const satin = { cover: 0.55, frame: 0.5, fins: 0.6 };
  gpu.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) if (m.name in satin) m.roughness = satin[m.name];
  });
  // Both fan rotors are one mesh in the model: split them so each spins on its own hub.
  const hubs = [find(gpu, "fan hub"), find(gpu, "fan hub.001")];
  const hubCenters = hubs.map((h) => center(boxOf(h)));
  const blades = splitByNearest(find(gpu, "Blade"), hubCenters);
  const holders = splitByNearest(find(gpu, "blade holder"), hubCenters);
  hubs.forEach((h, i) => spinners.push(makeSpinner([h, ...blades[i], ...holders[i]], parts.gpu)));

  // ---------- SSD: Samsung 980 Pro, M.2 2280 ----------
  const ssd = scenes.storage;
  parts.storage.add(ssd);
  const m2C = center(m2Area);
  place(ssd, {
    quat: basis(V(0, 0, 1), V(0, 1, 0), V(-1, 0, 0)), fit: { axis: "z", size: 0.8 },
    align: { x: ["max", boardFace - 0.02], y: ["center", m2C.y], z: ["center", m2C.z] },
  });

  // ---------- PSU: built-in model under the shroud at the rear ----------
  // Its back sits against the case's PSU opening (about 14 x 7 cm, centred 75 mm up),
  // so the switch and power socket show through the rear panel. Label faces the glass (-x).
  const psu = makePSU({ labelSide: -1 });
  const backInner = boxOf(find(pcCase, "back")).max.z;
  psu.position.set(0.03, 0.754, backInner + psu.userData.size.d / 2);
  parts.psu.add(psu);

  // ---------- Shadows and highlight-friendly materials ----------
  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      // Some downloaded models carry out-of-range values (the GPU's PCIe fingers had metalness 7.5),
      // which reflect several times more light than possible and bloom into a white blob.
      for (const m of [].concat(o.material)) {
        if (m.metalness > 1) m.metalness = 1;
        if (m.roughness > 1) m.roughness = 1;
        // The motherboard's rear I/O shield is near-white bare metal and glows when spun to face the light.
        if (m.name === "IO_Metal.001") { m.color.setHex(0x9a9ea4); m.envMapIntensity = 0.5; }
      }
    }
  });
  // The case is lit by the environment; its panels don't cast shadows into it.
  parts.case.traverse((o) => o.isMesh && (o.castShadow = false));

  // ---------- Cables (hide when the part they plug into moves) ----------
  const addCable = (attachedTo, pts, opts) => {
    const c = noPick(makeCable(pts, opts));
    c.traverse((o) => o.isMesh && (o.castShadow = true));
    root.add(c);
    cables.push({ group: c, attachedTo });
  };
  // 24-pin: two rows of 12 wires out of the connector, curving forward into the grommet beside the board.
  const a24 = center(atx24);
  const rowGap = (atx24.max.z - atx24.min.z) / 4;
  for (const dz of [-rowGap, rowGap]) {
    addCable("motherboard", [
      V(atx24.min.x + 0.01, a24.y, a24.z + dz), V(atx24.min.x - 0.18, a24.y, a24.z + dz),
      V(atx24.min.x - 0.24, a24.y, a24.z + 0.3 + dz), V(atx24.min.x - 0.1, a24.y, a24.z + 0.55 + dz),
      V(trayX + 0.15, a24.y, a24.z + 0.6 + dz),
    ], { strands: 12, spread: V(0, (atx24.max.y - atx24.min.y) / 13, 0) });
  }
  const e8 = center(eps);
  addCable("motherboard", [V(eps.min.x, e8.y, e8.z), V(eps.min.x - 0.08, eps.max.y + 0.08, e8.z), V(trayX - 0.1, inside.max.y - 0.25, e8.z), V(trayX + 0.12, inside.max.y - 0.25, e8.z)], {
    strands: 4, spread: V(0, 0, (eps.max.z - eps.min.z) / 5),
  });
  // GPU 12V-2x6: the socket sits in a pocket on the card's top edge with its 2 x 6 pins facing the glass.
  // The pocket opens toward the front of the case with a ramp, so it takes a sideways (90°) plug:
  // the plug sits flat on the pins and the wires leave toward the front, along the card edge,
  // then bend down into a cutout in the PSU shroud.
  // The port mesh runs on under the card's cover; the visible pin field (measured) is its front part.
  const portBox = boxOf(find(gpu, "power port"));
  const pins = new THREE.Box3(
    V(portBox.min.x + 0.06, portBox.min.y + 0.005, portBox.min.z + 0.058),
    V(portBox.min.x + 0.13, portBox.max.y - 0.005, portBox.max.z - 0.005)
  );
  const pinC = center(pins);
  const cardX = boxOf(gpu).min.x; // glass-side edge of the card
  const rowPitch = (pins.max.y - pins.min.y) / 6;
  const colPitch = 0.04;
  const wireX = cardX - 0.05; // the two wire columns sit just outside the card edge
  const plugX0 = wireX - colPitch / 2 - 0.03;
  const plugZ1 = pins.max.z + 0.06; // plug body covers the pins and the ramp
  const gpuPower = noPick(new THREE.Group());
  const plugMat = new THREE.MeshStandardMaterial({ color: 0x111113, roughness: 0.6 });
  const plugH = pins.max.y - pins.min.y + 0.01;
  const plug = new THREE.Mesh(new THREE.BoxGeometry(pins.min.x - plugX0, plugH, plugZ1 - pins.min.z), plugMat);
  plug.position.set((pins.min.x + plugX0) / 2, pinC.y, (pins.min.z + plugZ1) / 2);
  const latch = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.09), plugMat);
  latch.position.set(plugX0 + 0.04, pins.max.y + 0.012, pins.min.z + 0.07);
  gpuPower.add(plug, latch);

  // Wire path along the bundle's centre line, with its heading: 0 = toward the front (+z), 90° = down.
  const R = 0.2;
  const z0 = plugZ1 + 0.06;
  const dropZ = z0 + R;
  const shroudY = (() => {
    const hit = new THREE.Raycaster(V(wireX, pinC.y, dropZ), V(0, -1, 0)).intersectObject(pcCase, true).find((h) => h.object.visible);
    return hit ? hit.point.y : inside.min.y + 0.9;
  })();
  const path = [
    [plugZ1 - 0.03, pinC.y, 0], [plugZ1, pinC.y, 0], [z0, pinC.y, 0],
    ...[30, 60].map((deg) => {
      const a = THREE.MathUtils.degToRad(deg);
      return [z0 + R * Math.sin(a), pinC.y - R + R * Math.cos(a), a];
    }),
    [dropZ, pinC.y - R, Math.PI / 2],
    [dropZ, (pinC.y - R + shroudY) / 2, Math.PI / 2],
    [dropZ, shroudY - 0.15, Math.PI / 2],
  ];
  // 6 rows stacked in y at the plug; bending from "forward" to "down" turns that stack toward +z,
  // so the bundle stays flat around the bend. The 2 columns sit side by side in x.
  const wires = [];
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 2; c++) {
      const ro = (r - 2.5) * rowPitch;
      const x = wireX + (c - 0.5) * colPitch;
      const pts = path.map(([z, y, a]) => V(x, y + Math.cos(a) * ro, z + Math.sin(a) * ro));
      wires.push(makeCable(pts, { strands: 1, radius: Math.min(rowPitch, colPitch) * 0.46 }));
    }
  }
  gpuPower.add(...wires);
  // Shroud cutout the wires drop into
  const hole = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.006, rowPitch * 6 + 0.08), new THREE.MeshStandardMaterial({ color: 0x020203, roughness: 1 }));
  hole.position.set(wireX, shroudY + 0.002, dropZ);
  gpuPower.add(hole);
  gpuPower.traverse((o) => o.isMesh && (o.castShadow = true));
  root.add(gpuPower);
  cables.push({ group: gpuPower, attachedTo: "gpu" });

  // ---------- RGB: every light-up surface shares one colour the visitor can change ----------
  const rgbMaterials = [];
  const litCopies = new Map();
  const light = (mesh, strength, base) => {
    let m = litCopies.get(mesh.material);
    if (!m) {
      m = mesh.material.clone();
      if (base !== undefined) m.color.set(base); // darker base so the LED colour isn't washed out
      if (m.emissiveMap) {
        // Coloured glow textures (e.g. the pink ROG logo) become greyscale so any colour can tint them.
        m.emissiveMap = greyscale(m.emissiveMap);
        if (m.map === mesh.material.emissiveMap) m.map = m.emissiveMap;
      }
      m.emissive = new THREE.Color(0xffffff);
      m.userData.rgbStrength = strength;
      litCopies.set(mesh.material, m);
      rgbMaterials.push(m);
    }
    mesh.material = m;
  };
  const lightByMaterial = (part, names, strength, base) =>
    part.traverse((o) => o.isMesh && names.includes(o.material.name) && light(o, strength ?? (o.material.emissiveIntensity || 2), base));
  lightByMaterial(parts.motherboard, ["ROG_GLow", "chipset_glow", "GLow"]);
  lightByMaterial(parts.case, ["Material.007"], 2); // power button LED
  // RAM: black sticks, only the diffuser along the top edge lights up.
  const ramBlack = new THREE.MeshStandardMaterial({ color: 0x0c0c0d, roughness: 0.5, metalness: 0.3 });
  parts.ram.traverse((o) => o.isMesh && o.material.name === "Material.002" && (o.material = ramBlack));
  // The light bar mesh wraps over both faces of the stick: only its top-facing triangles glow.
  parts.ram.traverse((o) => {
    if (!o.isMesh || o.material.name !== "Material.005") return;
    light(o, 1.6, 0x1a1a1a);
    litTopOnly(o, V(-1, 0, 0), ramBlack);
  });
  lightByMaterial(parts.gpu, ["GEFORCE LOGO"], 1.6);
  for (const n of ["Object_7", "Object_36", "Object_41"]) light(find(parts.cooler, n), 2.6, 0x202020); // fan hubs
  // Pump cap: dark glass top with the LED layer showing through.
  const darkCap = new THREE.MeshStandardMaterial({ color: 0x0a0a0c, roughness: 0.15, metalness: 0.3, transparent: true, opacity: 0.55 });
  for (const n of ["Object_59", "Object_61"]) find(parts.cooler, n).material = darkCap;
  light(find(parts.cooler, "Object_60"), 1.6, 0x202020);

  // Poses: same ideas as the built-in PC, but parts come out toward -x (the glass side).
  const withBoard = (o) => ({ motherboard: o, cpu: o, cooler: o, ram: o, gpu: o, storage: o });
  const select = {
    case: {},
    motherboard: withBoard([-2.6, 0, 0]),
    cpu: flipX({ cpu: [2.0, 0.3, 0], cooler: [3.6, 1.4, 0] }),
    cooler: flipX({ cooler: [2.4, 0.9, 0] }),
    ram: flipX({ ram: [2.0, 0.4, 0.2] }),
    gpu: flipX({ gpu: [2.3, -0.3, 0.5] }),
    storage: flipX({ storage: [2.4, 0, 0.6] }),
    psu: flipX({ psu: [2.8, 0.1, 0] }),
  };
  const explode = flipX({
    motherboard: [2.4, 0, 0], cpu: [4.4, 0.2, 0], cooler: [6.2, 1.2, 0], ram: [4.2, 0.4, 1.0],
    gpu: [4.0, -0.7, 0.6], storage: [3.6, 0.6, 0.4], psu: [3.2, -0.4, 0],
  });

  return {
    root, parts, spinners, cables,
    rgb: { materials: rgbMaterials, glow: V(-0.35, 3.3, -0.5) },
    glass: { material: glassMat, meshes: glassMeshes },
    view: {
      cameraStart: V(-8.5, 5.2, 7.5), target: V(0, 2.4, 0), explodeTarget: V(-2.8, 2.4, 0),
      select, explode, interiorLight: V(-0.45, 2.9, -0.3), // well below the radiator so the fans get no hot spot
      // The black case needs more fill light than the built-in one.
      envIntensity: 1.0, interiorIntensity: 10,
    },
  };
}
