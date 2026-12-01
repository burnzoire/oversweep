import { AOA as AOA_DEG, type Fl } from './strike-flight.ts';

/**
 * The country seen through the HUD in the unguided bomb procedures: grass, tilled fields, dirt, roads, tree lines,
 * villages, a ridge and the target's yard, drawn in true angular scale from the jet's position, heading, pitch and bank,
 * in the HUD frame (mm about the boresight cross, 25.9 px a degree in the guide figure's 3 px a mm), and redrawn for
 * each frame. Everything here is made up: a seeded generator lays out the fields, trees and buildings. The vehicles
 * are drawn about two and a half times their true size so that they can be seen at a few miles.
 *
 * World frame: feet, the target at the origin, x to the right of the approach, y along it, z up.
 */
const MM_DEG = 25.9 / 3;
const NEAR = 12;
type P3 = [number, number, number];
export interface Cam { fl: Fl; /** Boresight climb angle (the pitch the HUD reads). */ pitch: number; /** Where the flight path marker sits, mm. */ fpm: [number, number]; ridge?: boolean; /** A bomb in flight, and seconds since the target was hit. */ bomb?: P3; since?: number }

let seed = 7;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
const hex = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a: string, b: string, k: number) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * k).toString(16).padStart(2, '0')).join('');
const HAZE = '#a5b0a0';
/** The colour as seen through `d` feet of haze, dimmed a little so the HUD's green stays readable over it. */
const fog = (c: string, d: number) => mix(mix(c, '#000000', 0.26), HAZE, 1 - Math.exp(-d / 52000));

const GRASS = '#5d8239', FIELDS = ['#6b9440', '#7da048', '#8c9c4c', '#a09a52', '#8a6f4b', '#6e5a3d', '#587e3a', '#9aa656'];
interface Patch { pts: [number, number][]; fill: string }
interface Solid { x: number; y: number; kind: 'tree' | 'box' | 'tank'; w: number; l: number; h: number; fill: string; roof: string }
const patches: Patch[] = [], roads: { pts: [number, number][]; w: number; fill: string }[] = [], solids: Solid[] = [];

const cell = (x0: number, y0: number, s: number) => {
  const j = () => (rnd() - 0.5) * s * 0.1;
  patches.push({ pts: [[x0 + j(), y0 + j()], [x0 + s + j(), y0 + j()], [x0 + s + j(), y0 + s + j()], [x0 + j(), y0 + s + j()]], fill: pick(FIELDS) });
};
for (let x = -6000; x < 6000; x += 1000) for (let y = -14000; y < 8000; y += 1000) cell(x, y, 1000);
for (let x = -14000; x < 14000; x += 2600) for (let y = -40000; y < -14000; y += 2600) if (Math.abs(x) >= 6000 || y < -14000) cell(x, y, 2600);
for (let x = -14000; x < 14000; x += 7000) for (let y = -80000; y < -40000; y += 7000) cell(x, y, 7000);
for (const [x, y] of [[-14000, -14000], [8000, -14000]] as [number, number][]) for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) cell(x + i * 2000, y + j * 3000, 2000);

const road = (pts: [number, number][], w: number, fill = '#6d6a64') => roads.push({ pts, w, fill });
road([[2200, -80000], [2600, -50000], [1900, -30000], [2300, -12000], [1800, -3000], [2000, 8000]], 34);
road([[-14000, -4200], [-6000, -3900], [0, -4000], [6000, -4300], [14000, -4100]], 30);
road([[2000, -3000], [900, -1200], [0, -300]], 18, '#8f7f5e');
road([[-14000, -25000], [-5000, -26500], [2400, -24500], [14000, -26000]], 28);
road([[-5000, -9500], [-3500, -9000], [-3500, -6000]], 14, '#8f7f5e');

const box = (x: number, y: number, w: number, l: number, h: number, fill: string, roof: string) => solids.push({ x, y, kind: 'box', w, l, h, fill, roof });
const WALLS = ['#c4b9a0', '#b3a98f', '#cfc6b0', '#a89c82'], ROOFS = ['#8c5a44', '#7b7468', '#a0674c', '#6e6a62'];
const village = (cx: number, cy: number, n: number, spread: number) => { for (let i = 0; i < n; i++) box(cx + (rnd() - 0.5) * spread, cy + (rnd() - 0.5) * spread, 40 + rnd() * 60, 30 + rnd() * 40, 20 + rnd() * 25, pick(WALLS), pick(ROOFS)); };
village(-3600, -7500, 9, 700); village(4200, -30000, 14, 1400); village(-2600, 2800, 7, 600); village(3400, -14500, 8, 800); village(-6000, -26000, 10, 1000);
// The target's yard: a dirt compound with sheds, a warehouse, tanks and the truck column along its access road.
patches.push({ pts: [[-420, -380], [380, -420], [420, 260], [-380, 300]], fill: '#8a7550' });
box(-210, 170, 150, 70, 34, '#b8b2a2', '#7d786d'); box(140, 130, 70, 40, 24, '#a8a090', '#6e6a62'); box(-300, -60, 60, 36, 20, '#b3a98f', '#8c5a44');
solids.push({ x: 230, y: -120, kind: 'tank', w: 44, l: 44, h: 26, fill: '#9a9c92', roof: '#b9bcb2' }, { x: 290, y: -140, kind: 'tank', w: 44, l: 44, h: 26, fill: '#9a9c92', roof: '#b9bcb2' });
for (let i = 0; i < 5; i++) box(-80 + i * 52, i === 2 ? 0 : -250, 24, 66, 20, i === 2 ? '#d8d4c6' : '#9b8d6a', i === 2 ? '#c8382b' : '#b5a780');
const tree = (x: number, y: number, r: number) => solids.push({ x, y, kind: 'tree', w: r, l: r, h: r * 2.2, fill: pick(['#2f5a2a', '#3a6a30', '#284d26']), roof: '#4f8040' });
for (let i = 0; i < 700; i++) { const near = i < 320; tree((rnd() - 0.5) * (near ? 12000 : 28000), near ? -16000 + rnd() * 24000 : -45000 + rnd() * 30000, 14 + rnd() * 12); }
for (const [x, y, n] of [[-600, -600, 14], [700, 400, 12], [-900, 300, 10]] as number[][]) for (let i = 0; i < n; i++) tree(x + (rnd() - 0.5) * 500, y + (rnd() - 0.5) * 400, 16 + rnd() * 8);
for (let y = -14000; y < 7000; y += 140) { tree(2200 - 60 + (rnd() - 0.5) * 20, y + rnd() * 60, 14 + rnd() * 6); tree(2200 + 64 + (rnd() - 0.5) * 20, y + rnd() * 60, 14 + rnd() * 6); }

const RIDGE_Y = [-8200, -6800, -5400, -4600];
const ridgeZ = (x: number) => 380 + 170 * Math.sin(x / 2300) + 90 * Math.sin(x / 700);
const n2 = (v: number) => +v.toFixed(2);
const quad = (a: P3, b: P3, c: P3, d: P3): P3[] => [a, b, c, d];

export function strikeGround(cam: Cam): string {
  const { fl } = cam, yaw = fl.hdg * Math.PI / 180, th = cam.pitch * Math.PI / 180;
  const fx = Math.sin(yaw), fy = Math.cos(yaw), rx = Math.cos(yaw), ry = -Math.sin(yaw);
  const c = Math.cos(th), s = Math.sin(th);
  const proj = ([x, y, z]: P3): P3 => {
    const dx = x - fl.x, dy = y - fl.y, hz = dx * fx + dy * fy, dz = z - fl.h;
    return [hz * c + dz * s, dx * rx + dy * ry, -hz * s + dz * c];
  };
  const mm = ([pf, pr, pu]: P3) => `${n2(Math.atan2(pr, pf) * 180 / Math.PI * MM_DEG)} ${n2(-Math.atan2(pu, pf) * 180 / Math.PI * MM_DEG)}`;
  const depth = (x: number, y: number) => Math.hypot(x - fl.x, y - fl.y);
  const polygon = (pts: P3[], fill: string) => {
    let q = pts.map(proj);
    if (q.every(p => p[0] < NEAR)) return '';
    const out: P3[] = [];
    q.forEach((a, i) => {
      const b = q[(i + 1) % q.length], ain = a[0] >= NEAR, bin = b[0] >= NEAR;
      if (ain) out.push(a);
      if (ain !== bin) { const k = (NEAR - a[0]) / (b[0] - a[0]); out.push([NEAR, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]); }
    });
    if (out.length < 3) return '';
    const ch: P3[] = [];
    out.forEach((a, i) => {
      const b = out[(i + 1) % out.length], len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), near = Math.max(NEAR, Math.min(a[0], b[0]));
      const k = Math.min(16, Math.max(1, Math.ceil(len / (near * 0.4))));
      for (let j = 0; j < k; j++) ch.push([a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k, a[2] + (b[2] - a[2]) * j / k]);
    });
    const path = ch.map(mm).join('L');
    return /NaN|Infinity/.test(path) ? '' : `<path d="M${path}Z" fill="${fill}"/>`;
  };
  const flat = (pts: [number, number][], fill: string) => polygon(pts.map(([x, y]) => [x, y, 0] as P3), fill);
  const horizon = n2(cam.pitch * MM_DEG);
  let svg = `<g stroke="none"><path d="M-400 ${horizon}H400V400H-400Z" fill="${fog(GRASS, 70000)}"/>`;
  svg += [[0.3, 0.55], [0.8, 0.4], [1.6, 0.28], [3, 0.16]].map(([deg, op]) => `<rect x="-400" y="${horizon}" width="800" height="${n2(deg * MM_DEG)}" fill="${HAZE}" fill-opacity="${op}"/>`).join('');
  const seen = (x: number, y: number, r: number) => { const d = depth(x, y); return d > 1 && d - r < 90000; };
  const dist = (p: Patch) => { const [x, y] = p.pts[0]; return depth(x, y); };
  svg += patches.filter(p => seen(...p.pts[0], 8000)).sort((a, b) => dist(b) - dist(a)).map(p => flat(p.pts, fog(p.fill, dist(p)))).join('');
  for (const r of roads) {
    for (let i = 1; i < r.pts.length; i++) {
      const [ax, ay] = r.pts[i - 1], [bx, by] = r.pts[i], len = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / len * r.w / 2, ny = (bx - ax) / len * r.w / 2;
      const d = depth((ax + bx) / 2, (ay + by) / 2);
      if (d - len > 90000) continue;
      svg += flat([[ax + nx, ay + ny], [bx + nx, by + ny], [bx - nx, by - ny], [ax - nx, ay - ny]], fog(r.fill, d));
    }
  }
  // Solids from far to near.
  type Draw = { d: number; svg: string };
  const draws: Draw[] = [];
  for (const o of solids) {
    const d = depth(o.x, o.y);
    if (d < 25 || d > 40000) continue;
    const [pf, pr, pu] = proj([o.x, o.y, o.h / 2]);
    if (pf < NEAR) continue;
    if (o.kind === 'tree') {
      const r = Math.atan2(o.w, pf) * 180 / Math.PI * MM_DEG;
      if (r < 0.1) continue;
      const [cx, cy] = mm([pf, pr, pu]).split(' ').map(Number);
      draws.push({ d, svg: `<ellipse cx="${cx}" cy="${n2(cy)}" rx="${n2(r)}" ry="${n2(r * 1.15)}" fill="${fog(o.fill, d)}"/><ellipse cx="${n2(cx - r * 0.25)}" cy="${n2(cy - r * 0.35)}" rx="${n2(r * 0.55)}" ry="${n2(r * 0.55)}" fill="${fog(o.roof, d)}"/>` });
    } else if (o.kind === 'tank') {
      draws.push({ d, svg: polygon(Array.from({ length: 12 }, (_, k): P3 => [o.x + Math.cos(k * Math.PI / 6) * o.w / 2, o.y + Math.sin(k * Math.PI / 6) * o.w / 2, o.h]), fog(o.roof, d)) });
    } else {
      const x0 = o.x - o.w / 2, x1 = o.x + o.w / 2, y0 = o.y - o.l / 2, y1 = o.y + o.l / 2;
      const faces: [P3[], string, number][] = [
        [quad([x0, y0, 0], [x1, y0, 0], [x1, y0, o.h], [x0, y0, o.h]), mix(o.fill, '#000000', 0.12), depth(o.x, y0)],
        [quad([x0, y1, 0], [x1, y1, 0], [x1, y1, o.h], [x0, y1, o.h]), mix(o.fill, '#000000', 0.12), depth(o.x, y1)],
        [quad([x0, y0, 0], [x0, y1, 0], [x0, y1, o.h], [x0, y0, o.h]), mix(o.fill, '#000000', 0.28), depth(x0, o.y)],
        [quad([x1, y0, 0], [x1, y1, 0], [x1, y1, o.h], [x1, y0, o.h]), mix(o.fill, '#000000', 0.28), depth(x1, o.y)],
        [quad([x0, y0, o.h], [x1, y0, o.h], [x1, y1, o.h], [x0, y1, o.h]), o.roof, d - 0.5],
      ];
      for (const [pts, fill, dd] of faces) draws.push({ d: dd, svg: polygon(pts, fog(fill, d)) });
    }
  }
  if (cam.ridge) {
    for (let x = -14000; x < 14000; x += 1000) {
      const z0 = ridgeZ(x), z1 = ridgeZ(x + 1000), col = (k: number) => mix('#6f7a45', '#4d5a33', k);
      const parts: [P3[], string][] = [
        [quad([x, RIDGE_Y[0], 0], [x + 1000, RIDGE_Y[0], 0], [x + 1000, RIDGE_Y[1], z1], [x, RIDGE_Y[1], z0]), col(0.1)],
        [quad([x, RIDGE_Y[1], z0], [x + 1000, RIDGE_Y[1], z1], [x + 1000, RIDGE_Y[2], z1], [x, RIDGE_Y[2], z0]), col(0.35)],
        [quad([x, RIDGE_Y[2], z0], [x + 1000, RIDGE_Y[2], z1], [x + 1000, RIDGE_Y[3], 0], [x, RIDGE_Y[3], 0]), col(0.6)],
      ];
      const d = depth(x + 500, RIDGE_Y[1]);
      parts.forEach(([pts, fill], i) => draws.push({ d: d + 8000 - i * 2000, svg: polygon(pts, fog(fill, d)) }));
    }
  }
  svg += draws.sort((a, b) => b.d - a.d).map(d => d.svg).join('');
  if (cam.bomb) {
    const [pf, pr, pu] = proj(cam.bomb);
    if (pf > NEAR) { const [x, y] = mm([pf, pr, pu]).split(' ').map(Number); svg += `<ellipse cx="${x}" cy="${y}" rx="1.1" ry="0.6" fill="#1d2118"/>`; }
  }
  if (cam.since !== undefined && cam.since >= 0) {
    const k = cam.since, ball = Math.min(1, k / 0.6), p = proj([0, 0, 25 + 160 * ball]);
    if (p[0] > NEAR) {
      const [cx, cy] = mm(p).split(' ').map(Number), r = (v: number) => n2(Math.atan2(v, p[0]) * 180 / Math.PI * MM_DEG);
      const smoke = Math.min(1, k / 5);
      svg += `<ellipse cx="${cx}" cy="${n2(cy - Number(r(260 * smoke)))}" rx="${r(70 + 160 * smoke)}" ry="${r(120 + 330 * smoke)}" fill="#3b3b38" fill-opacity="${n2(0.85 - 0.4 * smoke)}"/>`;
      if (k < 2.5) svg += `<ellipse cx="${cx}" cy="${cy}" rx="${r(70 + 110 * ball)}" ry="${r(60 + 100 * ball)}" fill="#f3b23a" fill-opacity="${n2(1 - k / 3)}"/><ellipse cx="${cx}" cy="${cy}" rx="${r(35 + 60 * ball)}" ry="${r(30 + 50 * ball)}" fill="#fff0b0" fill-opacity="${n2(1 - k / 2)}"/>`;
    }
  }
  svg += '</g>';
  const [fx0, fy0] = cam.fpm;
  return `<g transform="rotate(${n2(-fl.roll)} ${n2(fx0)} ${n2(fy0)})">${svg}</g>`;
}

/** A world point on the HUD: degrees right of and below the boresight cross, or undefined behind the jet. */
export function onHud(fl: Fl, pitch: number, [x, y, z]: P3): [number, number] | undefined {
  const yaw = fl.hdg * Math.PI / 180, th = pitch * Math.PI / 180, dx = x - fl.x, dy = y - fl.y, dz = z - fl.h;
  const hz = dx * Math.sin(yaw) + dy * Math.cos(yaw), rr = dx * Math.cos(yaw) - dy * Math.sin(yaw);
  const pf = hz * Math.cos(th) + dz * Math.sin(th), pu = -hz * Math.sin(th) + dz * Math.cos(th);
  if (pf < NEAR) return undefined;
  const az = Math.atan2(rr, pf) * 180 / Math.PI, up = AOA_DEG - -Math.atan2(pu, pf) * 180 / Math.PI, bank = fl.roll * Math.PI / 180;
  return [az * Math.cos(bank) - up * Math.sin(bank), AOA_DEG - (az * Math.sin(bank) + up * Math.cos(bank))];
}
export const RIDGE = { front: RIDGE_Y[0], top: RIDGE_Y[1] };
