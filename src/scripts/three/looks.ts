/**
 * The paint of the models by role, for daylight and for each sensor. A sensor sees temperature, not paint: `hot` and
 * `warm` parts (engines, exhausts, a tank in the sun) are what stands out in white-hot, and black-hot is its negative.
 */
import * as THREE from 'three';
import type { Sensor } from '../../data/cockpit/world';
import { outline, solid } from './kit';

export type Role = 'paint' | 'trim' | 'canvas' | 'dark' | 'tyre' | 'glass' | 'metal' | 'warm' | 'hot' | 'red' | 'yellow' | 'white' | 'wall' | 'roof' | 'brick' | 'foliage' | 'trunk';

const DAY: Record<Role, number> = {
  paint: 0x66704a, trim: 0x4f583a, canvas: 0x8a8663, dark: 0x2a2d31, tyre: 0x222427, glass: 0x1a1d22, metal: 0xc4c8cd, warm: 0x66704a, hot: 0x3f4234,
  red: 0xa8392e, yellow: 0xe0b021, white: 0xdedcd3, wall: 0xc4b9a0, roof: 0x8c5a44, brick: 0x9a6a50, foliage: 0x3c6030, trunk: 0x5a4632,
};
/** Infrared greys, white-hot. */
const WHOT: Record<Role, number> = {
  paint: 0xaaaaa4, trim: 0x92928b, canvas: 0x74746e, dark: 0x55554f, tyre: 0xa2a29c, glass: 0x34342f, metal: 0xb0b0aa, warm: 0xc8c8c2, hot: 0xf6f6f2,
  red: 0x8a8a84, yellow: 0x9a9a94, white: 0xb6b6b0, wall: 0x66665f, roof: 0x7a7a74, brick: 0x8a8a83, foliage: 0x2c2c29, trunk: 0x2a2a27,
};

const grey = (hex: number, f: (v: number) => number) => {
  const v = Math.round(Math.max(0, Math.min(255, f(((hex >> 16) + ((hex >> 8) & 255) + (hex & 255)) / 3))));
  return (v << 16) | (v << 8) | v;
};

export type View = 'day' | Sensor | 'mono';
/** Daylight colours by how bright the infrared grey is: shadow and trees, fields, soil, concrete, metal. */
const DAYLIGHT: [number, number[]][] = [
  [0.1, [30, 44, 24]], [0.2, [70, 98, 46]], [0.28, [128, 134, 76]], [0.36, [150, 134, 92]], [0.45, [138, 136, 130]], [0.65, [182, 178, 164]], [1, [240, 236, 224]],
];
function daylight(hex: number) {
  const l = ((hex >> 16) + ((hex >> 8) & 255) + (hex & 255)) / 765, hi = DAYLIGHT.findIndex(([at]) => l <= at);
  const [a, ca] = DAYLIGHT[Math.max(0, hi - 1)], [b, cb] = DAYLIGHT[Math.max(0, hi)], t = a === b ? 0 : (l - a) / (b - a);
  const [r, g, bl] = ca.map((v, i) => Math.round(Math.max(0, Math.min(255, v + (cb[i] - v) * t))));
  return (r << 16) | (g << 8) | bl;
}
const luma = (hex: number) => {
  const v = Math.round(0.3 * (hex >> 16) + 0.59 * ((hex >> 8) & 255) + 0.11 * (hex & 255));
  return (v << 16) | (v << 8) | v;
};
/** A colour given in white-hot grey (or, for `day` and `mono`, as paint) as the view shows it: the pod's TV camera sees it by daylight, without colour. */
export function shade(view: View, hex: number) {
  if (view === 'tv') return luma(daylight(hex));
  if (view === 'bhot') return grey(hex, v => 70 + (255 - v) * 0.5);
  if (view === 'mono') return grey(hex, v => v * 1.15);
  return hex;
}

export interface Look { view: View; mat(role: Role): THREE.Material; paint(color: number): THREE.Material; edges?: THREE.LineBasicMaterial }

/** `day` paints the parts, `mono` (a black-and-white TV seeker) and `tv` (the pod's camera) show that paint in grey, and the infrared views use heat. */
export function look(view: View, edges = true): Look {
  const infrared = view === 'whot' || view === 'bhot';
  const cache = new Map<string, THREE.Material>();
  const made = (key: string, make: () => THREE.Material) => cache.get(key) ?? (cache.set(key, make()), cache.get(key)!);
  return {
    view,
    mat: role => made(role, () => {
      const color = infrared ? shade(view, WHOT[role]) : view === 'mono' ? shade(view, DAY[role]) : view === 'tv' ? luma(DAY[role]) : DAY[role];
      if (!infrared) return solid(color);
      // Heat shows whichever side the sun is on, so infrared parts glow of themselves as well.
      return role === 'hot' ? new THREE.MeshBasicMaterial({ color }) : solid(color, { emissive: color, emissiveIntensity: role === 'warm' ? 0.75 : role === 'paint' || role === 'tyre' ? 0.55 : 0.12 });
    }),
    paint: color => made(String(color), () => solid(shade(view, color))),
    ...(edges ? { edges: outline(infrared ? 0.35 : 0.55) } : {}),
  };
}
