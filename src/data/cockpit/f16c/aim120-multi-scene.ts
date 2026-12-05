import { DLZ, scaleFor } from './aim120-scene.ts';
import { SHIPS, geo, type Key } from './mfd-fcr-two.ts';
import type { MrmView } from './mrm.ts';

/**
 * The AIM-120 shots at more than one target (two-target and TWS), in the radar procedures' scene (`mfd-fcr-two.ts`):
 * the CAP at 28,000 ft and 550 KTAS, the contacts flying straight, the jet turning toward each target in turn and then
 * cranking. Launch zone, missile speed and time to active are the single-target shot's illustration
 * (`aim120-scene.ts`); times, poles and steering follow from the geometry.
 */
const MSL = 0.557, ACTIVE = 10, JET = 550, TURN = 6, DT = 0.05, END = 160;
const rad = (d: number) => (d * Math.PI) / 180;
const n180 = (d: number) => ((d + 540) % 360) - 180;

interface Fix { x: number; y: number; hdg: number }
type Command = (t: number, fix: Fix) => number;

/** The jet's path under a heading command, turning at no more than `TURN` degrees a second. */
function fly(command: Command) {
  const out: Fix[] = [];
  let x = 0, y = 0, hdg = 360;
  for (let i = 0; i <= END / DT; i++) {
    out.push({ x, y, hdg });
    const t = i * DT, turn = n180(command(t, { x, y, hdg }) - hdg);
    hdg = (hdg + Math.max(-TURN * DT, Math.min(TURN * DT, turn)) + 360) % 360 || 360;
    x += (JET * DT * Math.sin(rad(hdg))) / 3600;
    y += (JET * DT * Math.cos(rad(hdg))) / 3600;
  }
  return (t: number) => out[Math.min(out.length - 1, Math.round(t / DT))];
}

export function look(k: Key, t: number, fix: Fix) {
  return geo(k, t, fix.hdg, [fix.x, fix.y]);
}
const cataHeading = (k: Key, t: number, fix: Fix) => (fix.hdg + look(k, t, fix).cataAz + 360) % 360;

export interface Missile { key: Key; t: number; nm: number }
export interface Moment {
  id: string;
  t: number;
  hdg: number;
  jet: [number, number];
  /** The FCR target of interest, once one is bugged. */
  toi: Key;
  scale: 40 | 80;
  fired: Missile[];
  view: MrmView;
}

interface Plan { id: string; t: number; toi: Key }

const tActive = (m: Missile) => m.t + (m.nm - ACTIVE) / MSL;
const tHit = (m: Missile) => m.t + m.nm / MSL;

function aspectOf(k: Key, brg: number) {
  const rel = n180(brg + 180 - SHIPS[k].trk);
  return Math.sign(rel || 1) * (180 - Math.abs(rel));
}

function moment(path: ReturnType<typeof fly>, missiles: Missile[], p: Plan, scale: 40 | 80): Moment {
  const fix = path(p.t), g = look(p.toi, p.t, fix);
  const nm = Math.round(g.nm * 10) / 10;
  const fired = missiles.filter(m => m.t < p.t);
  const flight = (g.nm - ACTIVE) / MSL;
  const pre: [string, string] | undefined = g.nm <= DLZ.aero
    ? [`${Math.round(g.nm - (flight * g.closure) / 3600)}M`, `A${Math.round(flight)}`] : undefined;
  // The missile of interest (p. 596): the one with the longest left to go active, or once all are, to impact.
  const flying = fired.filter(m => p.t < tHit(m));
  const waiting = flying.filter(m => p.t < tActive(m));
  const moi = (waiting.length ? waiting : flying).sort((a, b) => tHit(b) - tHit(a))[0];
  let post: [string, string] | undefined;
  if (moi) {
    const active = p.t >= tActive(moi), then = active ? tHit(moi) : tActive(moi);
    post = [`${Math.round(look(moi.key, then, path(then)).nm)}${active ? 'F' : 'M'}`, `${active ? 'T' : 'A'}${Math.round(then - p.t)}`];
  }
  const asc: [number, number] = [Math.max(-1.6, Math.min(1.6, g.cataAz / 8)), g.nm <= DLZ.pi ? 0.6 : 0];
  return {
    id: p.id, t: p.t, hdg: Math.round(fix.hdg) || 360, jet: [fix.x, fix.y], toi: p.toi, scale, fired,
    view: {
      rdy: 'RDY', nm, closure: g.closure, dlz: DLZ, pre, post, asc,
      asec: Math.min(1, Math.max(0, (DLZ.opt - g.nm) / (DLZ.opt - DLZ.pi))),
      aspect: aspectOf(p.toi, g.brg),
    },
  };
}

/** The AIM-120 marks on each target fired at, at a moment. */
export const marksAt = (m: Moment) => Object.fromEntries(m.fired.filter(s => m.t < tHit(s) + 5).map(s => [s.key, {
  tail: m.t < tActive(s) ? 'on' as const : 'flash' as const,
  ...(m.t >= tHit(s) - 8 ? { x: m.t > tHit(s) ? 'flash' as const : 'on' as const } : {}),
}]));

/**
 * One engagement: bug the first target at the start, turn onto its collision course and fire at RPI; for each further
 * target, step the bug, turn onto its collision course and fire once inside RPI; then crank, holding the leftmost
 * target 50° left, until every missile is active.
 */
function engagement(order: Key[], leftmost: Key) {
  const missiles: Missile[] = [];
  const phases: { from: number; command: Command }[] = [{ from: 0, command: () => 360 }];
  const command: Command = (t, fix) => [...phases].reverse().find(p => t >= p.from)!.command(t, fix);
  const plans: Plan[] = [{ id: 'bugged', t: 0, toi: order[0] }];
  let t = 0;
  order.forEach((key, i) => {
    if (i) { t += 2; plans.push({ id: `swap-${i}`, t, toi: key }); t += 1; }
    phases.push({ from: t, command: (at, fix) => cataHeading(key, at, fix) });
    t += 5;
    plans.push({ id: `turned-${i + 1}`, t, toi: key });
    let path = fly(command);
    while (look(key, t, path(t)).nm > DLZ.pi) t += 0.5;
    plans.push({ id: `rpi-${i + 1}`, t, toi: key });
    missiles.push({ key, t: t + 0.5, nm: look(key, t, path(t)).nm });
    t += 1;
    plans.push({ id: `fox-${i + 1}`, t, toi: key });
  });
  const last = order[order.length - 1];
  const crank = t + 2;
  phases.push({ from: crank, command: (at, fix) => (look(leftmost, at, fix).brg + 50) % 360 });
  plans.push({ id: 'cranked', t: crank + 7, toi: last });
  plans.push({ id: 'first-active', t: Math.ceil(tActive(missiles[0])), toi: last });
  plans.push({ id: 'all-active', t: Math.ceil(tActive(missiles[missiles.length - 1])), toi: last });
  const path = fly(command);
  // The radar steps down once the bugged target is inside 40% of 80 NM, and back up only past 90% of 40 NM (p. 405).
  let scale: 40 | 80 = 80;
  const moments = plans.map(p => {
    const nm = look(p.toi, p.t, path(p.t)).nm;
    if (nm > 36) scale = 80; else if (scale === 80) scale = scaleFor(nm);
    return moment(path, missiles, p, scale);
  });
  return Object.fromEntries(moments.map(m => [m.id, m])) as Record<string, Moment>;
}

export const DT_SHOT = engagement(['lead', 'wing'], 'lead');
export const TWS_SHOT = engagement(['lead', 'wing', 'trail'], 'lead');
