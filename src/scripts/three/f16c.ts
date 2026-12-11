/**
 * The F-16C Block 50, airframe and cockpit, untextured with line-drawing outlines.
 *
 * Positions are traced in feet as station (aft of the pitot tip), waterline (above the reference line of NASA's
 * figure) and buttline (right of the centreline).
 *
 * - Wing, tail and overall size: NASA TP-3355 (1993) figure 2, the F-16C three-view of a 1/15-scale model
 *   (span 30 ft between the launcher rails, length 49.3 ft, 40° leading-edge sweep, fin 47.5°).
 * - Fuselage, strake, canopy and nozzle outlines: the Wikimedia Commons "General Dynamics F-16 Fighting Falcon 3-view
 *   line drawing" (US government work), its span stretched about 6 % to agree with NASA's.
 * - Instrument panel and console layout: Lockheed Martin's "F-16C Block 50/52 Cockpit Arrangement (Typical)".
 *
 * The cross-sections between those outlines, the aerofoil thickness, the seat and the heights of the panel and
 * consoles are drawn by eye.
 */
import * as THREE from 'three';
import { addSolid, aerofoil, loft, outline, solid } from './kit.ts';

/** The pilot's eye: it sees about 15° down over the nose and 40° down over the sides. */
export const EYE = { station: 15, waterline: 2.85 };

/** The point at a station, waterline and buttline, in feet about the eye: x right, y up, z aft. */
export const at = (s: number, w: number, b = 0) => new THREE.Vector3(b, w - EYE.waterline, s - EYE.station);

const PAINT = { skin: 0xa9aeb4, radome: 0x8b9097, dark: 0x2a2d31, white: 0xe4e6e8 };
/** Inside the canopy everything is near black, so that the helmet symbols and the outside carry the picture. */
const CABIN = { shell: 0x0b0c0d, panel: 0x090a0b, bezel: 0x050506, screen: 0x060a08, frame: 0x0e0f11, strap: 0x0e0f09, warn: 0x2e260c };
/** No highlights: a glossy black reads as grey under the daylight outside. */
const matt = (color: number, extra: THREE.MeshLambertMaterialParameters = {}) => new THREE.MeshLambertMaterial({ color, ...extra });

/** [station, top waterline, bottom waterline, body half-width, strake or shelf edge half-width] */
type Station = [number, number, number, number, number];
const STATIONS: Station[] = [
  [2.9, -0.36, -0.5, 0.07, 0.07], [3.8, 0.08, -0.68, 0.52, 0.52], [5.8, 0.66, -0.88, 1.08, 1.08],
  [8.9, 1.37, -1.0, 1.6, 1.62], [10.9, 1.7, -1.0, 1.72, 1.8],
  [11.9, 1.52, -1.0, 1.75, 1.98], [13.3, 1.55, -0.98, 1.78, 2.32], [16.5, 1.75, -0.95, 1.85, 2.75],
  [19.2, 2.3, -1.1, 1.9, 3.2], [20.8, 2.7, -1.25, 2.1, 3.76], [21.8, 2.95, -1.35, 2.2, 4.0],
  [22.8, 2.78, -1.5, 2.3, 4.37], [24.6, 2.52, -1.7, 2.4, 4.6], [27, 2.34, -2.0, 2.5, 4.4],
  [31.7, 2.28, -2.4, 2.5, 3.65], [36.6, 2.22, -2.35, 2.4, 3.6], [40, 2.2, -2.2, 2.2, 3.6],
  [43.6, 2.15, -1.97, 1.75, 3.6], [45.5, 1.9, -1.7, 1.6, 3.6],
];

/** The canopy sill: [station, waterline, half-width]. The fuselage is open inside it. */
export const SILL: [number, number, number][] = [
  [11, 1.45, 0.12], [11.5, 1.27, 0.72], [12.2, 1.3, 1.08], [13, 1.36, 1.3], [14, 1.46, 1.42], [15.5, 1.65, 1.47],
  [16.5, 1.84, 1.45], [17.5, 2.06, 1.38], [19, 2.34, 1.12], [20.5, 2.66, 0.72], [21.8, 2.95, 0.08],
];
const FIRST = SILL[0][0], LAST = SILL[SILL.length - 1][0];

function between<T extends number[]>(table: T[], s: number): number[] {
  const i = Math.max(1, table.findIndex(row => row[0] >= s) === -1 ? table.length - 1 : table.findIndex(row => row[0] >= s));
  const a = table[i - 1], b = table[i], k = Math.max(0, Math.min(1, (s - a[0]) / (b[0] - a[0])));
  return a.map((v, j) => v + (b[j] - v) * k);
}

/**
 * Half of a cross-section from the keel up to the spine, or to the sill where the cockpit is open. The point counts
 * are the same at every station, so neighbouring sections loft together.
 */
function section(s: number) {
  const [, top, bot, body, edge] = between(STATIONS, s);
  const lower: [number, number][] = [[0, bot], [body * 0.62, bot + (0 - bot) * 0.08], [body * 0.93, bot * 0.55], [Math.min(body, edge), bot * 0.25], [edge, -0.1]];
  const open = s > FIRST && s < LAST;
  const [, sw, sb] = between(SILL, s);
  const lip = Math.min(sb + 0.1, body * 0.98);
  // The strake's concave shoulder up to the body side, then over the spine or in to the sill.
  const shoulder: [number, number][] = [[edge, 0.02], [edge + (body - edge) * 0.6, 0.12], [body * 0.96, Math.min(top, sw) * 0.42]];
  const over: [number, number][] = open
    ? [[(body * 0.96 + lip) / 2, (Math.min(top, sw) * 0.42 + sw) * 0.55], [lip, sw - 0.03], [sb, sw]]
    : [[body * 0.74, top * 0.8], [body * 0.42, top * 0.96], [0, top]];
  return [...lower, ...shoulder, ...over];
}

/** A surface through rows of equal point counts. */
function sheet(rows: THREE.Vector3[][], flip = false) {
  const n = rows[0].length, pos: number[] = [], idx: number[] = [];
  for (const row of rows) for (const p of row) pos.push(p.x, p.y, p.z);
  for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < n - 1; i++) {
    const a = k * n + i, b = a + 1, c = a + n, d = c + 1;
    if (flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const dense = (from: number, to: number, step: number) => {
  const n = Math.ceil((to - from) / step);
  return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
};

/** Lines drawn on the skin: panel breaks, hinge lines and the like, which carry the illustration. */
const ink = new THREE.LineBasicMaterial({ color: 0x1d1f22, transparent: true, opacity: 0.6 });
const draw = (parent: THREE.Object3D, points: THREE.Vector3[]) => parent.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), ink));

/** A flat surface lofted from [station of leading edge, chord, buttline, waterline, thickness ratio] sections. */
function wing(sections: [number, number, number, number, number][]) {
  return loft(sections.map(([le, chord, b, w, t]) => aerofoil(t, 10).map(([u, v]) => at(le + u * chord, w + v * chord, b))));
}
/** The same, standing: [station of leading edge, chord, waterline, buttline, thickness ratio]. */
function fin(sections: [number, number, number, number, number][]) {
  return loft(sections.map(([le, chord, w, b, t]) => aerofoil(t, 10).map(([u, v]) => at(le + u * chord, w, b + v * chord))));
}

/** A body of revolution from [station, radius] pairs, along a waterline and buttline. */
function spindle(profile: [number, number][], w: number, b: number, sides = 16) {
  const g = new THREE.LatheGeometry(profile.map(([s, r]) => new THREE.Vector2(r, s - profile[0][0])), sides);
  return g.rotateX(Math.PI / 2).translate(b, w - EYE.waterline, profile[0][0] - EYE.station);
}

export const WING = { rootLe: 24.57, rootB: 4.4, tipB: 14.72, te: 36.6, waterline: -0.1, railB: 15.05 };
const SWEEP = Math.tan((40 * Math.PI) / 180);
const wingLe = (b: number) => WING.rootLe + (b - WING.rootB) * SWEEP * ((32.86 - WING.rootLe) / ((WING.tipB - WING.rootB) * SWEEP));

export function airframe() {
  const group = new THREE.Group();
  const edges = outline(0.55);
  const skin = solid(PAINT.skin, { side: THREE.DoubleSide }), radome = solid(PAINT.radome, { side: THREE.DoubleSide }), dark = solid(PAINT.dark);
  const add = (g: THREE.BufferGeometry, m: THREE.Material = skin, lines = true) => addSolid(group, g, m, lines ? edges : undefined);

  const stations = [...new Set([...STATIONS.map(r => r[0]), ...SILL.map(r => r[0]), ...dense(2.9, 45.5, 0.6), FIRST + 0.001, LAST - 0.001])].sort((a, b) => a - b);
  const radomeEnd = 8.9;
  for (const side of [1, -1]) {
    const rows = (list: number[]) => list.map(s => section(s).map(([b, w]) => at(s, w, b * side)));
    add(sheet(rows([...stations.filter(s => s < radomeEnd), radomeEnd]), side < 0), radome, false);
    add(sheet(rows(stations.filter(s => s >= radomeEnd)), side < 0), skin, false);
    // The strake's sharp edge, running into the wing root and aft along the shelf.
    draw(group, stations.filter(s => s >= 8.9).map(s => at(s, -0.04, between(STATIONS, s)[4] * side)));
  }
  const ring = (s: number) => {
    const half = section(s);
    return [...half.map(([b, w]) => at(s, w, b)), ...half.slice().reverse().map(([b, w]) => at(s, w, -b))];
  };
  // Panel breaks: the radome joint and a few frames, kept clear of the cockpit opening.
  for (const s of [radomeEnd, 10.6, 24.6, 28, 31.7, 36.6, 40, 43.6]) draw(group, ring(s));

  // Pitot boom.
  add(spindle([[0, 0.03], [1.7, 0.04], [2.9, 0.09]], -0.43, 0, 8), dark, false);

  // Intake: the raked lip under the forward fuselage and the duct aft of it.
  const duct = (station: (up: number) => number, w: number, b: number, drop: number) => Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * 2 * Math.PI;
    return at(station(Math.sin(a)), w + Math.sin(a) * drop, Math.cos(a) * b);
  });
  const lip = (up: number) => 16.55 - 0.65 * up;
  add(loft([duct(lip, -1.9, 1.35, 0.9), duct(() => 19.5, -1.9, 1.6, 0.9), duct(() => 26, -1.85, 1.8, 0.87), duct(() => 31.4, -1.55, 1.9, 0.95)]));
  add(loft([duct(up => lip(up) - 0.03, -1.9, 1.2, 0.72), duct(up => lip(up) - 0.01, -1.9, 1.2, 0.72)]), dark, false);

  // Nozzle.
  add(spindle([[43.6, 1.9], [45.5, 1.75], [48, 1.2]], 0.1, 0, 20), solid(0x6d7177, { side: THREE.DoubleSide }));

  for (const side of [1, -1]) {
    const b = (v: number) => v * side;
    // Wing.
    const span: [number, number, number, number, number][] = [3.5, 7, 10, 12.5, WING.tipB].map(v =>
      [wingLe(v), WING.te - wingLe(v), b(v), WING.waterline, 0.04]);
    add(wing(span));
    const top = (s: number, v: number) => at(s, WING.waterline + 0.02 + (WING.te - wingLe(v)) * 0.021, b(v));
    // Leading-edge flap hinge, flaperon and the root of the wing.
    draw(group, [top(26.9, 4.5), top(34.2, WING.tipB - 0.05)]);
    draw(group, [at(34.2, WING.waterline + 0.13, b(3.65)), at(35.2, WING.waterline + 0.11, b(11.4)), at(36.6, WING.waterline + 0.03, b(11.4))]);
    // Wingtip launcher rail and the missile on it.
    add(spindle([[29.3, 0.02], [29.9, 0.16], [37.4, 0.16], [37.45, 0.02]], WING.waterline, b(WING.tipB + 0.14), 8), skin);
    const round = solid(PAINT.white);
    add(spindle([[28.2, 0.02], [28.9, 0.2], [29.4, 0.29], [39.8, 0.29], [39.85, 0.02]], WING.waterline + 0.02, b(WING.railB + 0.3), 14), round);
    for (const [le, chord, reach] of [[30.2, 1.1, 0.75], [38.2, 1.6, 0.95]]) {
      for (const roll of [45, 135, 225, 315]) {
        const c = Math.cos((roll * Math.PI) / 180), d = Math.sin((roll * Math.PI) / 180);
        const p = (s: number, r: number) => at(s, WING.waterline + 0.02 + d * r, b(WING.railB + 0.3) + c * r);
        add(sheet([[p(le, 0.28), p(le + chord, 0.28)], [p(le + chord * 0.6, reach), p(le + chord, reach)]]), solid(PAINT.white, { side: THREE.DoubleSide }), false);
        draw(group, [p(le, 0.28), p(le + chord * 0.6, reach), p(le + chord, reach), p(le + chord, 0.28)]);
      }
    }
    // All-moving tailplane, 10° anhedral.
    const droop = (v: number) => -0.1 - (v - 3.55) * Math.tan((10 * Math.PI) / 180);
    add(wing([[40, 7.8, b(3.55), droop(3.55), 0.04], [44.7, 2.9, b(9.15), droop(9.15), 0.035]]));
    // Speed brakes beside the nozzle, and the ventral fin.
    add(wing([[45.3, 2.1, b(2), -0.15, 0.06], [45.3, 2.1, b(3.55), -0.15, 0.05]]));
    add(fin([[36, 5.2, -2.2, b(1.35), 0.03], [37.2, 3.6, -3.9, b(1.85), 0.025]]));
  }

  // Fin: the dorsal fairing, the fin itself, and the housing at its trailing edge root.
  add(fin([[31.7, 15, 2.2, 0, 0.03], [38.65, 7.9, 4.1, 0, 0.04]]));
  add(fin([[38.65, 7.9, 4.05, 0, 0.045], [45.7, 3.5, 10.5, 0, 0.035]]));
  add(spindle([[43.8, 0.3], [46, 0.34], [46.8, 0.14]], 3.35, 0, 10), skin);
  draw(group, [at(41.2, 4.1, 0.22), at(47.4, 10.4, 0.08)]);

  // Gun port in the left strake, and the refuelling receptacle on the spine.
  const port = new THREE.CircleGeometry(1, 16).scale(0.14, 0.75, 1).rotateX(-Math.PI / 2);
  add(port.translate(-2.25, 0.2 - EYE.waterline, 19.4 - EYE.station), dark, false);
  draw(group, [at(24.9, 2.55, -0.45), at(26.6, 2.42, -0.45), at(26.6, 2.42, 0.45), at(24.9, 2.55, 0.45), at(24.9, 2.55, -0.45)]);

  return group;
}

/* ---------------------------------------------------------------- cockpit */

/** The canopy arch at a station: from sill to sill over the head. */
function arch(s: number, apex: number, n = 28) {
  const [, w, b] = between(SILL, s);
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * Math.PI;
    return at(s, w + (apex - w) * Math.sin(a) ** 0.85, -Math.cos(a) * b);
  });
}
const tube = (points: THREE.Vector3[], r: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), points.length * 3, r, 8);

/** The panel diagram's pixels (of its 1800 px high preview) to buttline and waterline on the instrument panel. */
const PX = 270, MID = 732, HUD_FOOT = { px: 300, waterline: 2.38 };
const pb = (px: number) => (px - MID) / PX;
const pw = (py: number) => HUD_FOOT.waterline - (py - HUD_FOOT.px) / PX;
const PANEL_STATION = 12.75;

/** A raised shape on the panel from diagram pixels, `proud` feet toward the pilot. */
function plate(points: [number, number][], proud: number, depth: number, station = PANEL_STATION) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(pb(x), pw(y) - EYE.waterline))), { depth, bevelEnabled: false });
  return g.translate(0, 0, station + proud - depth - EYE.station);
}
const rect = (x0: number, y0: number, x1: number, y1: number): [number, number][] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const round = (x: number, y: number, r: number): [number, number][] => Array.from({ length: 24 }, (_, i) => [x + r * Math.cos((i / 24) * 2 * Math.PI), y + r * Math.sin((i / 24) * 2 * Math.PI)]);

/** Console panels as [station from, station to, inboard, outboard] half-widths on the left then right, from the diagram. */
const CONSOLES = {
  left: [[13.9, 14.5, 0.68, 1.26], [14.52, 15.2, 0.68, 0.96], [14.52, 15.2, 0.98, 1.28], [15.22, 15.8, 0.68, 1.28], [15.82, 16.4, 0.68, 1.26]],
  right: [[13.9, 14.7, 0.68, 1.26], [14.72, 15.35, 0.68, 1.26], [15.37, 16.4, 0.68, 1.26]],
};

export function cockpit() {
  const group = new THREE.Group();
  const edges = new THREE.LineBasicMaterial({ color: 0x3a4047, transparent: true, opacity: 0.3 });
  const both = (color: number) => matt(color, { side: THREE.DoubleSide });
  const m = {
    dark: matt(CABIN.bezel), panel: matt(CABIN.panel), bezel: matt(CABIN.bezel), screen: matt(CABIN.screen),
    wall: both(CABIN.shell), frame: matt(CABIN.frame), strap: matt(CABIN.strap), warn: matt(CABIN.warn),
  };
  const add = (g: THREE.BufferGeometry, mat: THREE.Material, lines = true) => addSolid(group, g, mat, lines ? edges : undefined);
  const light = new THREE.LineBasicMaterial({ color: 0x40454c, transparent: true, opacity: 0.5 });
  const mark = (points: [number, number][], proud: number, material: THREE.LineBasicMaterial = light) =>
    group.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points.map(([x, y]) => at(PANEL_STATION + proud, pw(y), pb(x)))), material));

  // Canopy: the sill frame each side and the bow behind the pilot. The bubble ahead of the bow has no frame.
  for (const side of [-1, 1]) add(tube(SILL.map(([s, w, b]) => at(s, w + 0.03, b * side)), 0.065), m.frame, false);
  const bow = arch(17.5, 3.66).map((p, i, all) => p.clone().setZ(p.z + 0.6 * Math.sin((i / (all.length - 1)) * Math.PI)));
  add(tube(bow, 0.085), m.frame, false);
  draw(group, arch(11.25, 1.9));
  draw(group, [at(18.1, 3.66), at(19, 3.52), at(20.5, 3.14), at(21.8, 2.95)]);

  // Walls and floor inside the sills.
  const floor = -0.35;
  for (const side of [-1, 1]) {
    const rows = SILL.filter(([s]) => s <= 17.5).map(([s, w, b]) => [at(s, w, b * side), at(s, 0.9, b * side), at(s, floor, b * 0.8 * side)]);
    add(sheet(rows, side > 0), m.wall, false);
  }
  // The bulkhead behind the instrument panel.
  add(sheet([[at(12.55, floor, -1.2), at(12.55, floor, 1.2)], [at(12.55, 1.45, -1.2), at(12.55, 1.45, 1.2)]]), both(CABIN.bezel), false);
  add(sheet([[at(12, floor, -1), at(12, floor, 1)], [at(17.5, floor, -1), at(17.5, floor, 1)]]), both(CABIN.bezel), false);
  add(sheet([[at(17.5, floor, -1.38), at(17.5, floor, 1.38)], [at(17.5, 2.12, -1.4), at(17.5, 2.12, 1.4)]]), m.wall, false);
  // The deck behind the seat, under the bow.
  add(sheet([[at(17.4, 2.1, -1.38), at(17.4, 2.1, 1.38)], [at(19, 2.4, -1.12), at(19, 2.4, 1.12)], [at(21.8, 2.95, -0.08), at(21.8, 2.95, 0.08)]]), both(CABIN.panel));

  // Glareshield, its top running forward to the foot of the windscreen.
  const brow: [number, number][] = [[-1.3, 1.45], [-0.69, 2.3], [-0.33, 2.32], [0.33, 2.32], [0.69, 2.3], [1.3, 1.45]];
  const nose: [number, number][] = [[-1.0, 1.3], [-0.55, 1.68], [-0.25, 1.75], [0.25, 1.75], [0.55, 1.68], [1.0, 1.3]];
  add(sheet([brow.map(([b, w]) => at(PANEL_STATION + 0.12, w, b)), nose.map(([b, w]) => at(11.55, w, b))]), both(CABIN.bezel));

  // Instrument panel face and the centre pedestal.
  add(plate([[380, 550], [430, 550], [545, 322], [920, 322], [1045, 550], [1090, 550], [1090, 595], [975, 610], [920, 560], [818, 560], [818, 755], [770, 760], [695, 760], [648, 755], [648, 560], [545, 560], [490, 610], [380, 595]], 0, 0.08), m.panel);
  // The two displays with their option buttons.
  for (const x0 of [505, 825]) {
    add(plate(rect(x0, 415, x0 + 135, 548), 0.05, 0.05), m.bezel);
    add(plate(rect(x0 + 17, 432, x0 + 118, 531), 0.056, 0.006), m.screen);
    for (let i = 0; i < 5; i++) {
      const u = x0 + 32 + i * 16, v = 447 + i * 16;
      for (const r of [rect(u, 419, u + 9, 427), rect(u, 536, u + 9, 544), rect(x0 + 4, v, x0 + 12, v + 9), rect(x0 + 123, v, x0 + 131, v + 9)]) mark(r, 0.052);
    }
  }
  // Integrated control panel and its keypad.
  add(plate(rect(660, 318, 805, 412), 0.1, 0.1), m.bezel);
  for (let i = 0; i < 6; i++) mark(round(678 + i * 22, 328, 7), 0.102);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) mark(rect(682 + c * 21, 343 + r * 19, 696 + c * 21, 357 + r * 19), 0.102);
  // Threat warning display, data entry display and standby attitude.
  add(plate(round(602, 370, 40), 0.04, 0.04), m.bezel);
  for (const r of [34, 20, 6]) mark(round(602, 370, r), 0.045);
  add(plate(rect(822, 319, 905, 352), 0.06, 0.06), m.bezel);
  for (let i = 0; i < 4; i++) mark([[828, 325 + i * 7], [896, 325 + i * 7]], 0.062);
  add(plate(round(868, 385, 28), 0.04, 0.04), m.bezel);
  // Flight instruments on the pedestal and the engine column on the right.
  const dial = (x: number, y: number, r: number) => {
    add(plate(round(x, y, r), 0.03, 0.03), m.bezel);
    mark(round(x, y, r * 0.8), 0.032);
    mark([[x, y], [x + r * 0.45, y - r * 0.55]], 0.033);
  };
  dial(693, 515, 35); dial(771, 515, 38); dial(731, 604, 40); dial(731, 692, 40);
  for (const [x, y, r] of [[983, 437, 13], [987, 470, 19], [993, 523, 22], [1008, 575, 22]]) dial(x, y, r);
  add(plate(rect(660, 566, 683, 640), 0.03, 0.03), m.bezel);
  add(plate(rect(780, 566, 805, 640), 0.03, 0.03), m.bezel);
  // Left auxiliary switches and the eyebrow lights.
  add(plate(rect(436, 465, 496, 590), 0.03, 0.03), m.bezel);
  mark(round(480, 492, 7), 0.032, new THREE.LineBasicMaterial({ color: 0x5a201a }));
  add(plate([[490, 388], [545, 322], [562, 336], [507, 402]], 0.03, 0.03), m.bezel);
  add(plate([[905, 340], [922, 326], [978, 398], [961, 412]], 0.03, 0.03), m.bezel);

  // HUD: the combiner in its side frames, above the control panel, with a little of its symbology.
  const hud = PANEL_STATION - 0.05;
  for (const x of [[640, 662], [803, 825]]) add(plate([[x[0], 318], [x[1], 318], [x[0] < MID ? x[1] - 8 : x[1] - 14, 133], [x[0] < MID ? x[0] + 14 : x[0] + 8, 133]], 0, 0.09, hud), m.frame);
  const glass = new THREE.Mesh(
    plate([[658, 300], [807, 300], [800, 137], [665, 137]], 0, 0.004, hud - 0.04),
    new THREE.MeshBasicMaterial({ color: 0x9fd6b4, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false }));
  group.add(glass);
  const green = new THREE.LineBasicMaterial({ color: 0x35d06b, transparent: true, opacity: 0.9 });
  mark(rect(676, 205, 694, 213), -0.07, green);
  mark(rect(771, 205, 789, 213), -0.07, green);
  mark([[724, 168], [740, 168]], -0.07, green);
  mark([[732, 162], [732, 174]], -0.07, green);
  for (const x of [609, 843]) {
    add(plate(rect(x - 10, 255, x + 10, 300), 0, 0.12), m.frame);
    add(plate(rect(x - 3, 300, x + 3, 330), -0.04, 0.05), m.frame);
  }

  // Consoles either side of the seat, with their panels.
  for (const side of [-1, 1]) {
    const deck = 0.9;
    const slab = (s0: number, s1: number, b0: number, b1: number, w: number, thick: number, mat: THREE.Material) => {
      const g = new THREE.BoxGeometry(b1 - b0, thick, s1 - s0);
      add(g.translate((side * (b0 + b1)) / 2, w - thick / 2 - EYE.waterline, (s0 + s1) / 2 - EYE.station), mat);
    };
    slab(13.4, 16.45, 0.64, 1.34, deck, 0.2, m.panel);
    CONSOLES[side < 0 ? 'left' : 'right'].forEach(([s0, s1, b0, b1]) => {
      slab(s0, s1, b0, b1, deck + 0.015, 0.015, m.bezel);
      for (let s = s0 + 0.12; s < s1 - 0.05; s += 0.17) for (let b = b0 + 0.1; b < b1 - 0.05; b += 0.17) slab(s - 0.025, s + 0.025, b - 0.025, b + 0.025, deck + 0.05, 0.035, m.frame);
    });
    // Auxiliary consoles, sloping up to the instrument panel.
    add(sheet([[at(PANEL_STATION, 1.55, 0.72 * side), at(PANEL_STATION, 1.55, 1.25 * side)], [at(13.9, 0.95, 0.68 * side), at(13.9, 0.95, 1.32 * side)]], side < 0), both(CABIN.panel));
  }
  // Side stick on the right, throttle on the left.
  add(new THREE.CylinderGeometry(0.07, 0.09, 0.5, 10).rotateX(-0.15).translate(0.86, 1.2 - EYE.waterline, 14.1 - EYE.station), m.dark);
  add(new THREE.BoxGeometry(0.16, 0.18, 0.4).translate(-0.9, 1.08 - EYE.waterline, 14.2 - EYE.station), m.dark);

  // ACES II seat, reclined 30°: back, headrest box, parachute risers and the ejection handle.
  const seat = new THREE.Group();
  seat.position.copy(at(15.35, 0.4));
  seat.rotation.x = (30 * Math.PI) / 180;
  group.add(seat);
  const part = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material) => addSolid(seat, new THREE.BoxGeometry(w, h, d).translate(x, y, z), mat, edges);
  part(1.0, 2.0, 0.28, 0, 1.0, 0.28, m.panel);
  part(0.62, 0.55, 0.36, 0, 2.3, 0.3, m.dark);
  part(0.5, 0.2, 0.2, 0, 2.66, 0.34, m.frame);
  for (const x of [-0.32, 0.32]) part(0.1, 1.5, 0.04, x, 1.25, 0.12, m.strap);
  for (const x of [-0.56, 0.56]) part(0.1, 2.5, 0.16, x, 1.15, 0.36, m.frame);
  add(new THREE.TorusGeometry(0.13, 0.035, 8, 16, Math.PI * 2).rotateX(1.2).translate(0, 0.75 - EYE.waterline, 14.65 - EYE.station), m.warn, false);

  return group;
}
