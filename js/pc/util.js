// Small geometry helpers shared by the PC component builders.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const dummy = new THREE.Object3D();

/** Create a mesh at (x, y, z) and optionally add it to a parent. */
export function mesh(geo, mat, x = 0, y = 0, z = 0, parent = null) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (parent) parent.add(m);
  return m;
}

export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

export function rbox(w, h, d, r) {
  const radius = Math.min(r, Math.min(w, h, d) / 2 - 1e-4);
  return new RoundedBoxGeometry(w, h, d, 3, radius);
}

/** Cylinder whose axis runs along x, y or z. */
export function cyl(r, len, axis = "y", seg = 24) {
  const g = new THREE.CylinderGeometry(r, r, len, seg);
  if (axis === "x") g.rotateZ(Math.PI / 2);
  if (axis === "z") g.rotateX(Math.PI / 2);
  return g;
}

// Planes facing a given direction. Width/height describe the plane before rotation.
export const planeX = (wz, hy) => new THREE.PlaneGeometry(wz, hy).rotateY(Math.PI / 2); // faces +x, width runs along -z
export const planeZ = (wx, hy) => new THREE.PlaneGeometry(wx, hy); // faces +z
export const planeNegZ = (wx, hy) => new THREE.PlaneGeometry(wx, hy).rotateY(Math.PI); // faces -z
export const planeY = (wx, hz) => new THREE.PlaneGeometry(wx, hz).rotateX(-Math.PI / 2); // faces +y
export const planeNegY = (wx, hz) => new THREE.PlaneGeometry(wx, hz).rotateX(Math.PI / 2); // faces -y

/** Many copies of one geometry: transforms are [x, y, z, rx?, ry?, rz?]. */
export function instanced(geo, mat, transforms) {
  const im = new THREE.InstancedMesh(geo, mat, transforms.length);
  transforms.forEach((t, i) => {
    dummy.position.set(t[0], t[1], t[2]);
    dummy.rotation.set(t[3] || 0, t[4] || 0, t[5] || 0);
    dummy.updateMatrix();
    im.setMatrixAt(i, dummy.matrix);
  });
  im.instanceMatrix.needsUpdate = true;
  im.computeBoundingSphere();
  im.computeBoundingBox();
  return im;
}

/** Trace a rounded rectangle into a Shape or Path. */
export function roundedRect(path, x, y, w, h, r) {
  path.moveTo(x + r, y);
  path.lineTo(x + w - r, y);
  path.quadraticCurveTo(x + w, y, x + w, y + r);
  path.lineTo(x + w, y + h - r);
  path.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  path.lineTo(x + r, y + h);
  path.quadraticCurveTo(x, y + h, x, y + h - r);
  path.lineTo(x, y + r);
  path.quadraticCurveTo(x, y, x + r, y);
  return path;
}

/** Mark every mesh under obj as not clickable (glass, cables...). */
export function noPick(obj) {
  obj.traverse((o) => (o.userData.noPick = true));
  return obj;
}
