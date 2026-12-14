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

export const gunFcrPages: Page[] = [...hmcsPages, fcr('gun-crm', { ...BASE, soi: false, scale: 20, cursor: scope(0, 10, 20) }), acm('gun-norad', false), acm('gun-soi', true), ...locked];
export const gunFcrPageLabels: Record<string, string> = Object.fromEntries(gunFcrPages.map(p => [p.id,
  `FCR ${p.id.startsWith('hmcs') ? 'helmet lock' : 'gun'}, ${p.id.startsWith('hmcs-bore') ? 'ACM BORE' : p.id === 'hmcs-stt' ? 'ACM single-target track' : p.id === 'gun-crm' ? 'CRM search before the merge' : p.id.startsWith('gun-stt') ? 'ACM single-target track' : 'ACM 30×20 not radiating'} (${p.id})`]));
export const gunFcrTrack = (ft: number) => { const [x, y] = scope(TRACK_AZ, nmOf(ft), 10); return fcrBox(x - 18, y - 30, x + 18, y + 20); };
