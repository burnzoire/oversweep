import type { MfdDisplay } from '../types';
import { poly, w } from './mfd-had.ts';
import { HOME, bugged, cata, fcr, fcrBox, fromStpt, local, pad, rect, scope, searchTarget, stptReadout, type FcrState, type Scale } from './mfd-fcr.ts';
import { FCR_SHOT, NP_SHOT, type SrmMoment, type SrmView } from './aim9-scene.ts';

/**
 * F-16C FCR air-to-air format with AIM-9 symbology (p. 577), for the shared MFD (`mfd.ts`): the radar procedures' format
 * (`mfd-fcr.ts`) with one bandit of the AIM-9 scenes. The MFD missile scale is sized between the quarter and
 * three-quarter range marks and carries no RMIN1 and no time until impact (p. 577).
 */
type Page = MfdDisplay['pages'][number];
type P = [number, number];
const DLZ_X = 513.3, DLZ_0 = 436.7, DLZ_H = 210;
function srmMarks(v: SrmView, scale: Scale) {
  const words: Page['words'] = v.rdy ? [w(v.rdy, 332, 511)] : [];
  if (v.nm === undefined || !v.dlz) return { words, marks: '' };
  const y = (nm: number) => DLZ_0 - (Math.min(nm, scale) / scale) * DLZ_H, d = v.dlz;
  const marks = poly([[DLZ_X, y(d.max1)], [DLZ_X, y(d.min2)]]) + poly([[DLZ_X, y(d.max1)], [531.7, y(d.max1)]]) + rect(DLZ_X, y(d.max2), 531.7, y(d.min2)) +
    poly([[514, y(d.aero)], [527, y(d.aero) - 6], [527, y(d.aero) + 6]], true);
  words.push(w(`${v.closure}>`, 512.5, y(v.nm), 'end'));
  if (v.tof) words.push(w(v.tof, 537, DLZ_0 + 10, 'end'));
  return { words, marks };
}

interface Bandit { az: number; nm: number; hot: boolean }
interface Spec {
  soi?: boolean;
  scale: Scale;
  hdg?: number;
  cursor?: 'home' | 'free' | 'on';
  rdy?: boolean;
  bandit: Bandit;
  /** The radar's track on the bandit, with its data and the missile scale. */
  shot?: SrmMoment;
}
const ALT = 28;
function srmPage(id: string, s: Spec): Page {
  const shot = s.shot, stt = shot?.track === 'STT', at: P = scope(s.bandit.az, s.bandit.nm, s.scale);
  const state: FcrState = {
    soi: s.soi ?? true, scale: s.scale, sub: shot ? shot.track : 'RWS', az: 'A6', ant: shot ? s.bandit.az : -12.5, hdg: s.hdg ?? 360, scene: 'none', noStpt: !!shot,
    cursor: stt ? null : s.cursor === 'free' ? 'free' : s.cursor === 'on' || shot ? at : HOME,
  };
  const base = fcr(id, state);
  const words = [...base.words];
  let marks = base.marks ?? '', fills = base.fills ?? '';
  if (shot) {
    const b = bugged(at, parseInt(shot.trk, 10) - shot.hdg);
    marks += b.marks; fills += b.fills + (stt ? '' : cata(scope(s.bandit.az, s.bandit.nm, s.scale)));
    words.push(w(pad(ALT, 2), at[0], at[1] + 28), w(shot.aspect, 128, 136.5, 'start'), w(shot.trk, 186, 136.5, 'start'), w(shot.kcas, 405, 136.5), w(`+${shot.view.closure}K`, 513.5, 136.5, 'end'));
    if (stt) {
      const p = fromStpt(s.bandit.az, s.bandit.nm, s.hdg);
      words.push(...stptReadout(pad(p.brg, 3), pad(p.nm, 2)));
    }
  } else {
    fills += searchTarget(at, s.bandit.hot);
    if (s.cursor === 'on') words.push(w(pad(ALT, 2), at[0], at[1] + 28));
  }
  const m = srmMarks(shot ? shot.view : { rdy: s.rdy ? 'RDY' : '' }, s.scale);
  words.push(...m.words);
  return { ...base, words, marks: marks + m.marks, fills };
}

const LM: Bandit = { az: 20, nm: 12, hot: true }, NP: Bandit = { az: 5, nm: 4, hot: false };
const search = (set: string, scale: Scale, bandit: Bandit): Record<string, Spec> => ({
  [`${set}-msl`]: { soi: false, scale, bandit },
  [`${set}-rdy`]: { soi: false, scale, bandit, rdy: true },
  [`${set}-soi`]: { scale, bandit, rdy: true },
  [`${set}-free`]: { scale, bandit, rdy: true, cursor: 'free' },
  [`${set}-on`]: { scale, bandit, rdy: true, cursor: 'on' },
});
const tracked = (set: string, shots: Record<string, SrmMoment>, hot: boolean): Record<string, Spec> =>
  Object.fromEntries(Object.entries(shots).map(([id, m]) => [`${set}-${id}`, { scale: m.scale, hdg: m.hdg, bandit: { az: m.az, nm: m.nm, hot }, shot: m }]));
const SPECS: Record<string, Spec> = {
  ...search('sw', 20, LM), ...tracked('sw', FCR_SHOT, true),
  ...search('swp', 10, NP), ...tracked('swp', NP_SHOT, false),
};
export const srmPages: Page[] = Object.entries(SPECS).map(([id, s]) => srmPage(id, s));
export const srmPageLabels: Record<string, string> = Object.fromEntries(Object.entries(SPECS).map(([id, s]) => [id,
  `FCR AIM-9, ${s.shot ? `bandit in ${s.shot.track} at ${s.bandit.nm} NM` : `${s.scale} NM search, ${s.cursor === 'on' ? 'cursor on the bandit' : s.soi === false ? 'not SOI' : 'SOI'}`} (${id})`]));

/** Slewing the cursor from home onto the bandit. */
const slew = (bandit: Bandit, scale: Scale) => ({
  start: local(HOME), target: local(scope(bandit.az, bandit.nm, scale)), reach: +(9 / 4.8).toFixed(3), speed: +(140 / 4.8).toFixed(3),
  box: [...local([125, 125]), ...local([537, 500])] as [number, number, number, number],
});
export const SRM_SLEW = { lm: slew(LM, 20), np: slew(NP, 10) };
const spot = ([x, y]: P, r: number) => fcrBox(x - r, y - r, x + r, y + r);
export const srmContact = (set: 'sw' | 'swp', r = 14) => spot(set === 'sw' ? scope(LM.az, LM.nm, 20) : scope(NP.az, NP.nm, 10), r);
export const srmTarget = (m: SrmMoment, r = 16) => spot(scope(m.az, m.nm, m.scale), r);
export const SRM_FCR_SCALE = fcrBox(470, 212, 545, 458);
