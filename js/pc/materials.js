// Shared PBR materials. Highlighting uses an outline pass, so sharing is safe.
import * as THREE from "three";

const std = (color, metalness, roughness, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });

export const M = {
  pcb: std(0x15181d, 0.2, 0.65),
  pcbGreen: std(0x1f4a31, 0.15, 0.55),
  steel: std(0x17181b, 0.65, 0.45), // black powder-coated case steel
  gunmetal: std(0x3a3e44, 0.85, 0.3),
  darkMetal: std(0x222429, 0.85, 0.38),
  aluminum: std(0xbfc4ca, 1, 0.28),
  nickel: std(0xdde0e3, 1, 0.15),
  copper: std(0xc77a4a, 1, 0.26),
  gold: std(0xd9a83d, 1, 0.25),
  plastic: std(0x0d0e10, 0, 0.55),
  plasticGrey: std(0x3a3d42, 0, 0.5),
  white: std(0xd8dadd, 0, 0.5),
  rubber: std(0x050506, 0, 0.9),
  chip: std(0x111214, 0.1, 0.4),
  choke: std(0x55585e, 0.6, 0.45),
};

/** Self-lit material for RGB lighting; values above 1 trigger bloom. */
export function glow(color, intensity = 3, map = null) {
  return new THREE.MeshStandardMaterial({
    color: 0x000000,
    emissive: color,
    emissiveIntensity: intensity,
    emissiveMap: map,
    roughness: 0.4,
  });
}

/** Transparent sticker/print material for text and logos. */
export function decal(map, extra = {}) {
  return new THREE.MeshStandardMaterial({
    map,
    transparent: true,
    roughness: 0.55,
    metalness: 0,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    ...extra,
  });
}
