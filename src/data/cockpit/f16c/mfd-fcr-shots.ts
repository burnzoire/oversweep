import type { MfdDisplay } from '../types';
import { HOME, fcrBox, scope } from './mfd-fcr.ts';
import { geo, pos, slewBetween, two, type Key, type Spec, type Sym } from './mfd-fcr-two.ts';
import { DT_SHOT, TWS_SHOT, look, marksAt, type Moment } from './aim120-multi-scene.ts';

/** FCR pages of the two-target and TWS AIM-120 shots: the radar procedures' symbols with the missile's (p. 598). */
type Page = MfdDisplay['pages'][number];
const syms = (keys: Key[], sym: Sym) => Object.fromEntries(keys.map(k => [k, sym])) as Partial<Record<Key, Sym>>;
const PAIR: Key[] = ['lead', 'wing'], THREE: Key[] = ['lead', 'wing', 'trail'];
const RDY = { view: { rdy: 'RDY' as const } };
const RWS = { sub: 'RWS', az: 'A6', bars: 4, scale: 80, shot: RDY } as const;
const TWS = { sub: 'TWS', az: 'A6', bars: 4, scale: 80, shot: RDY } as const;
const A2 = { sub: 'TWS', az: 'A2', bars: 3, scale: 80, shot: RDY, lim: 'cursor' } as const;
const shot = (m: Moment) => ({ view: m.view, marks: marksAt(m) });
const at = (m: Moment) => ({ t: m.t, hdg: m.hdg, jet: m.jet, scale: m.scale, shot: shot(m) });

/** Before the bug: the radar as it is left in NAV at 40 NM, then the SOI at 40 and 80 NM, for a group of `keys`. */
const search = (keys: Key[]): Record<string, Spec> => ({
  msl: { ...RWS, scale: 40, soi: false, shot: { view: { rdy: '' } }, syms: syms(keys, 'search'), cursor: 'home', ant: -12 },
  rdy: { ...RWS, scale: 40, soi: false, syms: syms(keys, 'search'), cursor: 'home', ant: -12 },
  soi: { ...RWS, scale: 40, syms: syms(keys, 'search'), cursor: 'home', ant: 20 },
  80: { ...RWS, syms: syms(keys, 'search'), cursor: 'home', ant: 22 },
});

const dtSpecs: Record<string, Spec> = {
  ...search(PAIR),
  free: { ...RWS, syms: syms(PAIR, 'search'), cursor: 'free', ant: -8 },
  lead: { ...RWS, syms: syms(PAIR, 'search'), cursor: 'lead', ant: -20 },
  sam: { ...RWS, syms: { lead: 'bugd', wing: 'search' }, cursor: 'lead', sam: ['lead'], ant: -18, shot: shot(DT_SHOT.bugged) },
  'sam-free': { ...RWS, syms: { lead: 'bugd', wing: 'search' }, cursor: 'free', sam: ['lead'], ant: 3, shot: shot(DT_SHOT.bugged) },
  'sam-wing': { ...RWS, syms: { lead: 'bugd', wing: 'search' }, cursor: 'wing', sam: ['lead'], ant: -9, shot: shot(DT_SHOT.bugged) },
  ...Object.fromEntries(Object.values(DT_SHOT).map(m => [m.id, {
    ...RWS, ...at(m), syms: { ...syms(PAIR, 'second'), [m.toi]: 'bugd' }, cursor: 'wing', sam: PAIR, ant: -6,
  } satisfies Spec])),
};

const twsSpecs: Record<string, Spec> = {
  ...search(THREE),
  vsr: { ...RWS, sub: 'VSR', syms: syms(THREE, 'search'), cursor: 'home', ant: -15 },
  search: { ...TWS, syms: syms(THREE, 'search'), cursor: 'home', ant: 30 },
  tracks: { ...TWS, syms: syms(THREE, 'track'), cursor: 'home', ant: -25 },
  'lead-free': { ...TWS, syms: syms(THREE, 'track'), cursor: 'free', ant: 10 },
  lead: { ...TWS, syms: syms(THREE, 'track'), cursor: 'lead', ant: -18 },
  'sys-lead': { ...A2, syms: { ...syms(THREE, 'track'), lead: 'system' }, cursor: 'lead', ant: -12 },
  'wing-free': { ...TWS, syms: { ...syms(THREE, 'track'), lead: 'system' }, cursor: 'free', ant: 6 },
  wing: { ...TWS, syms: { ...syms(THREE, 'track'), lead: 'system' }, cursor: 'wing', ant: -4 },
  'sys-wing': { ...A2, syms: { ...syms(PAIR, 'system'), trail: 'track' }, cursor: 'wing', ant: -8 },
  'trail-free': { ...TWS, syms: { ...syms(PAIR, 'system'), trail: 'track' }, cursor: 'free', ant: 12 },
  trail: { ...TWS, syms: { ...syms(PAIR, 'system'), trail: 'track' }, cursor: 'trail', ant: -10 },
  'sys-trail': { ...A2, syms: syms(THREE, 'system'), cursor: 'trail', ant: -6 },
  ...Object.fromEntries(Object.values(TWS_SHOT).map(m => [m.id, {
    ...A2, ...at(m), syms: { ...syms(THREE, 'system'), [m.toi]: 'bug' }, cursor: 'trail', lim: m.toi, ant: -6,
  } satisfies Spec])),
};

const SETS = { dtx: ['two-target shot', dtSpecs], twx: ['TWS shot', twsSpecs] } as const;
export const shotPages: Page[] = Object.entries(SETS).flatMap(([set, [, specs]]) => Object.entries(specs).map(([id, s]) => two(`${set}-${id}`, s)));
export const shotPageLabels: Record<string, string> = Object.fromEntries(Object.entries(SETS).flatMap(([set, [name, specs]]) => Object.keys(specs).map(id => [`${set}-${id}`, `FCR AIM-120 ${name}: ${id}`])));

/* ------------------------------------------------------------------- helpers */


/** Cursor slews: from home onto the lead, then target to target, before the bug. */
export const SHOT_SLEW = { lead: slewBetween(HOME, pos('lead')), wing: slewBetween(pos('lead'), pos('wing')), trail: slewBetween(pos('wing'), pos('trail')) };
/** A hint ring round a contact, or (`cata`) round its collision cross, at a moment of a shot. */
export const shotSpot = (m: Moment, k: Key, cata = false, r = cata ? 10 : 14) => {
  const g = look(k, m.t, { x: m.jet[0], y: m.jet[1], hdg: m.hdg }), [x, y] = scope(cata ? g.cataAz : g.az, g.nm, m.scale);
  return fcrBox(x - r, y - r, x + r, y + r);
};
export const startSpot = (k: Key, scale: 40 | 80 = 80, r = 14) => { const g = geo(k), [x, y] = scope(g.az, g.nm, scale); return fcrBox(x - r, y - r, x + r, y + r); };
