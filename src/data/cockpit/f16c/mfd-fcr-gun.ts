import type { MfdDisplay } from '../types';
import { poly, w } from './mfd-had.ts';
import { bugged, fcr, fcrBox, fromStpt, pad, scope, stptReadout, type FcrState } from './mfd-fcr.ts';
import { GUN_RADAR } from './gun-scene.ts';
import { AIR, AIR_ASPECT } from './helmet.ts';

/**
 * The FCR for the gun shots, for the shared MFD (`mfd.ts`): a CRM search before the merge, then Air Combat Mode (ACM) as
 * dogfight enters it, 30×20 not yet radiating, and the single-target track it takes at once (pp. 423-425). ACM shows no
 * search symbols, and its range scale arrows go outside BORE (p. 424). The track's data are laid out as the radar
 * procedures' STT.
 */
type Page = MfdDisplay['pages'][number];
const BASE: FcrState = { soi: true, scale: 10, sub: 'RWS', az: 'A6', ant: 0, cursor: null, scene: 'none', noStpt: true };
const ARROWS = poly([[129, 192], [145, 208], [113, 208]], true) + poly([[113, 237], [145, 237], [129, 254]], true);
function acm(id: string, soi: boolean): Page {
  const base = fcr(id, { ...BASE, soi });
  return {
    ...base, marks: (base.marks ?? '').replace(ARROWS, ''),
    words: base.words.map(x => (x.t === 'CRM' ? { ...x, t: 'ACM' } : x.t === 'RWS' ? { ...x, t: '20' } : x.t === 'A' || x.t === '6' || x.t === '4' || x.t === 'B' || x.t === 'NONE' ? { ...x, t: '' } : x)),
  };
}
const TRACK_AZ = 3;
/** The bandit's bearing in the AWACS call and the radar's picture, which with the aspect gives its ground track. */
const BEARING = 93;
const nmOf = (ft: number) => ft / 6076.1;
function track(id: string, ft: number, closure: number, aspect: number): Page {
  const base = acm(id, true), at = scope(TRACK_AZ, nmOf(ft), 10), b = bugged(at, TRACK_AZ + aspect), p = fromStpt(TRACK_AZ, nmOf(ft));
  return {
    ...base,
    marks: (base.marks ?? '') + b.marks, fills: (base.fills ?? '') + b.fills,
    words: [
      ...base.words,
      w(`${Math.round(Math.abs(aspect) / 10)}${aspect < 0 ? 'L' : 'R'}`, 128, 136.5, 'start'), w(`${pad(BEARING + aspect, 3)}°`, 186, 136.5, 'start'), w('380', 405, 136.5), w(`+${closure}K`, 513.5, 136.5, 'end'),
      w('15', at[0], at[1] - 24), ...stptReadout(pad(p.brg, 3), pad(p.nm, 2)),
    ],
  };
}
const locked = Object.entries(GUN_RADAR).flatMap(([id, m]) => ('lock' in m ? [track(`gun-stt-${id}`, m.ft, m.lock.closure, m.lock.aspect)] : []));
/** ACM BORE for the helmet-cued lock: the antenna fixed at the nose, then following the helmet, then the track (p. 428). */
// `cued`: where the head rests when the radar is handed to it; unslewed, BORE looks 3° below the nose (p. 423).
const HMCS = { nose: [0, -3], cued: [24, 2], az: AIR.target[0], el: AIR.target[1], ft: AIR.range, kcas: 380, closure: 520 };
function bore(id: string, [ant, el]: number[]): Page {
  const base = fcr(id, { ...BASE, scale: 20, ant, el });
  return { ...base, words: base.words.map(x => (x.t === 'CRM' ? { ...x, t: 'ACM' } : x.t === 'RWS' ? { ...x, t: 'BORE' } : x.t === 'A' || x.t === '6' || x.t === '4' || x.t === 'B' || x.t === 'NONE' ? { ...x, t: '' } : x)) };
}
function helmetTrack(): Page {
  const base = fcr('hmcs-stt', { ...BASE, ant: HMCS.az, el: HMCS.el }), at = scope(HMCS.az, nmOf(HMCS.ft), 10), b = bugged(at, HMCS.az + AIR_ASPECT);
  return { ...base, marks: (base.marks ?? '').replace(ARROWS, '') + b.marks, fills: (base.fills ?? '') + b.fills, words: [
    ...base.words.map(x => (x.t === 'CRM' ? { ...x, t: 'ACM' } : x.t === 'RWS' ? { ...x, t: 'BORE' } : x.t === 'A' || x.t === '6' || x.t === '4' || x.t === 'B' || x.t === 'NONE' ? { ...x, t: '' } : x)),
    w(`${Math.round(Math.abs(AIR_ASPECT) / 10)}${AIR_ASPECT < 0 ? 'L' : 'R'}`, 128, 136.5, 'start'), w(`${pad(AIR.heading + AIR.target[0] + AIR_ASPECT, 3)}°`, 186, 136.5, 'start'),
    w(String(HMCS.kcas), 405, 136.5), w(`+${HMCS.closure}K`, 513.5, 136.5, 'end'), w('28', at[0], at[1] - 24),
  ] };
}
export const HMCS_FCR_TRACK = (() => { const [x, y] = scope(HMCS.az, nmOf(HMCS.ft), 10); return 'left-mfd.display' + fcrBox(x - 18, y - 30, x + 18, y + 20); })();
const hmcsPages = [bore('hmcs-bore', HMCS.nose), bore('hmcs-bore-cued', HMCS.cued), helmetTrack()];

/**
 * The ACM sub-modes on their own (pp. 423-428): NO RAD, then 30×20 (20), 10×60 (60), SLEW and BORE scanning, each going
 * to STT on its first detection. Only BORE is pictured (p. 424): its range scale and arrows stay, A 0 and 1 B stand on
 * the left, the elevation caret is 3° down and the format row has no TEST or DTE. The other sub-modes take the range arrows off (p. 424) and are drawn as
 * the gun pages draw ACM, with the azimuth and bar fields blank, which is assumed. While scanning, the azimuth and
 * elevation carets follow the antenna through the sub-mode's volume (p. 424); the bar layout and the antenna's sweep rate
 * (60° a second) are assumed, the volumes are the guide's.
 */
export type AcmSub = 'norad' | '20' | '60' | 'slew' | 'bore';
const ACM_LABEL: Record<AcmSub, string> = { norad: '20', 20: '20', 60: '60', slew: 'SLEW', bore: 'BORE' };
export interface AcmLock { az: number; el: number; nm: number; heading: number; kcas: number; closure: number }
/** Where each sub-mode finds the bandit: in 30×20 ahead and low, in 10×60 high over the nose, in BORE on the bore cross, in SLEW out to the left where the scan was slewed. */
export const ACM_LOCKS: Record<Exclude<AcmSub, 'norad'>, AcmLock> = {
  20: { az: 6, el: -5, nm: 2.5, heading: 320, kcas: 360, closure: 140 },
  60: { az: 0, el: 30, nm: 2.5, heading: 350, kcas: 330, closure: 60 },
  bore: { az: 0, el: -3, nm: 4, heading: 200, kcas: 400, closure: 690 },
  slew: { az: -20, el: 2, nm: 4, heading: 60, kcas: 380, closure: 420 },
};
const OWN_FT = 15000;
/** Aspect in tens of degrees off the bandit's tail, L or R for the side of it the jet is on (p. 405). */
/** Degrees off the bandit's tail, negative when the jet is on its left. */
export function acmAspect(az: number, heading: number) {
  const toJet = az + 180, off = ((toJet - heading + 540) % 360) - 180, tail = 180 - Math.abs(off);
  return off > 0 ? tail : -tail;
}
function aspectOf(az: number, heading: number) {
  const a = acmAspect(az, heading), tens = Math.round(Math.abs(a) / 10);
  return tens >= 18 ? '18' : tens === 0 ? '0' : `${tens}${a > 0 ? 'R' : 'L'}`;
}
function acmPage(id: string, sub: AcmSub, ant: number, el: number, soi = true, lock?: AcmLock): Page {
  const bore = sub === 'bore', scale = bore ? 20 : 10;
  const base = fcr(id, { ...BASE, soi, scale, ant, el });
  const side = (t: string) => (t === 'A' || t === 'B' ? (bore ? t : '') : t === '6' ? (bore ? '0' : '') : t === '4' ? (bore ? '1' : '') : t);
  let marks = base.marks ?? '', fills = base.fills ?? '';
  const words = base.words.filter(x => x.t !== 'TEST' && x.t !== 'DTE').map(x => (x.t === 'CRM' ? { ...x, t: 'ACM' } : x.t === 'RWS' ? { ...x, t: ACM_LABEL[sub] } : { ...x, t: side(x.t) }));
  if (!bore) marks = marks.replace(ARROWS, '');
  if (lock) {
    const at = scope(lock.az, lock.nm, scale), b = bugged(at, lock.heading - 360), alt = Math.round((OWN_FT + lock.nm * 6076.1 * Math.tan((lock.el * Math.PI) / 180)) / 1000);
    marks += b.marks; fills += b.fills;
    words.push(w(aspectOf(lock.az, lock.heading), 128, 136.5, 'start'), w(`${pad(lock.heading, 3)}°`, 186, 136.5, 'start'), w(String(lock.kcas), 405, 136.5), w(`+${lock.closure}K`, 513.5, 136.5, 'end'), w(pad(alt, 2), at[0], at[1] + 28));
  }
  return { ...base, marks, fills, words };
}
/** Seconds the antenna takes over one frame of each scan, and where it is at `t` seconds into one. */
const SWEEP = 60;
const BARS_20 = [2, -3, -8, -13], COLUMNS_60 = [-3.3, 0, 3.3], BARS_SLEW = [3.1, 1, -1, -3.1];
export const ACM_FRAME_SECS: Record<'20' | '60' | 'slew', number> = { 20: (BARS_20.length * 30) / SWEEP, 60: (COLUMNS_60.length * 60) / SWEEP, slew: (BARS_SLEW.length * 60) / SWEEP };
/** Raster: `n` sweeps of `span` degrees, alternating direction, stepping through `steps`. */
function raster(t: number, steps: number[], span: number) {
  const per = span / SWEEP, k = Math.floor(t / per) % steps.length, u = (t % per) / per;
  return { step: steps[k], along: (k % 2 ? 1 - u : u) * span - span / 2 };
}
/** Antenna azimuth and elevation `t` seconds into a sub-mode's scan; SLEW scans about `centre` (azimuth, elevation). */
export function acmAntenna(sub: AcmSub, t: number, centre: [number, number] = [0, 0]): [number, number] {
  if (sub === '20') { const r = raster(t, BARS_20, 30); return [r.along, r.step]; }
  if (sub === '60') { const r = raster(t, COLUMNS_60, 60); return [r.step, r.along + 23]; }
  if (sub === 'slew') { const r = raster(t, BARS_SLEW, 60); return [centre[0] + r.along, centre[1] + r.step]; }
  return sub === 'bore' ? [0, -3] : [0, 0];
}
/** The FCR page `t` seconds into a scan, for a playback to draw (`renderMfdPage`) over the sub-mode's own page. */
export const acmScanPage = (sub: AcmSub, t: number, centre?: [number, number]) => { const [a, e] = acmAntenna(sub, t, centre); return acmPage(`acm-${sub}`, sub, a, e); };
const ACM_PAGES: [string, string, Page][] = [
  ['acm-norad', 'ACM 30×20, not radiating (NO RAD)', acmPage('acm-norad', 'norad', 0, 0)],
  ['acm-norad-not-soi', 'ACM 30×20, not radiating, not SOI', acmPage('acm-norad-not-soi', 'norad', 0, 0, false)],
  ['acm-20', 'ACM 30×20 scanning', acmPage('acm-20', '20', ...acmAntenna('20', 0))],
  ['acm-60', 'ACM 10×60 scanning', acmPage('acm-60', '60', ...acmAntenna('60', 0))],
  ['acm-slew', 'ACM SLEW scanning', acmPage('acm-slew', 'slew', ...acmAntenna('slew', 0))],
  ['acm-bore', 'ACM BORE: antenna fixed 3° below the nose', acmPage('acm-bore', 'bore', 0, -3)],
  ...(Object.entries(ACM_LOCKS) as [Exclude<AcmSub, 'norad'>, AcmLock][]).map(([sub, l]): [string, string, Page] =>
    [`acm-stt-${sub}`, `ACM ${ACM_LABEL[sub]}: single-target track`, acmPage(`acm-stt-${sub}`, sub, l.az, l.el, true, l)]),
];
/** A hint box round the bandit an ACM sub-mode locks, and one round the antenna carets. */
export const acmTrack = (sub: Exclude<AcmSub, 'norad'>) => { const l = ACM_LOCKS[sub], [x, y] = scope(l.az, l.nm, sub === 'bore' ? 20 : 10); return fcrBox(x - 18, y - 30, x + 18, y + 20); };
export const ACM_SPOTS = { azimuth: fcrBox(270, 498, 392, 544), elevation: fcrBox(130, 120, 172, 540), submode: fcrBox(235, 106, 282, 129) };

export const gunFcrPages: Page[] = [...hmcsPages, fcr('gun-crm', { ...BASE, soi: false, scale: 20, cursor: scope(0, 10, 20) }), acm('gun-norad', false), acm('gun-soi', true), ...locked, ...ACM_PAGES.map(([, , p]) => p)];
export const gunFcrPageLabels: Record<string, string> = Object.fromEntries(gunFcrPages.filter(p => !p.id.startsWith('acm-')).map(p => [p.id,
  `FCR ${p.id.startsWith('hmcs') ? 'helmet lock' : 'gun'}, ${p.id.startsWith('hmcs-bore') ? 'ACM BORE' : p.id === 'hmcs-stt' ? 'ACM single-target track' : p.id === 'gun-crm' ? 'CRM search before the merge' : p.id.startsWith('gun-stt') ? 'ACM single-target track' : 'ACM 30×20 not radiating'} (${p.id})`]));
for (const [id, label] of ACM_PAGES) gunFcrPageLabels[id] = `FCR ${label} (${id})`;
export const gunFcrTrack = (ft: number) => { const [x, y] = scope(TRACK_AZ, nmOf(ft), 10); return fcrBox(x - 18, y - 30, x + 18, y + 20); };
