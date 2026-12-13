import type { MfdDisplay } from '../types';
import { w } from './mfd-had.ts';
import { HOME, fcr, fcrBox, scope } from './mfd-fcr.ts';
import { DL, DL_OWN_ALT, azRange, donor, friendly, hostile, member, octagon, unknown, type Ink, type Track } from './datalink-scene.ts';

/**
 * FCR air-to-air pages for the datalink (TNDL) procedures: the RWS format (`mfd-fcr.ts`, 80 NM, A6 4B) with offboard
 * tracks over it, decluttered by the setting shown bottom left (p. 478: ALL, FTR+, TGTS, NONE). The scene is
 * `datalink-scene.ts`; the radar itself has no returns of its own in this picture, so only datalink tracks show.
 * Member 1 has bugged the lead hostile ("1" over it) and members 3 and 4 the trail ("M"), p. 473.
 */
type Page = MfdDisplay['pages'][number];
type P = [number, number];
type Declutter = 'ALL' | 'FTR+' | 'TGTS' | 'NONE';

export const fcrDl = (t: Track): P => { const { az, nm } = azRange(t.at); return scope(az, nm, 80); };
/** The declutter setting's word, where the FCR pages print NONE (p. 478: bottom left, above SWAP). */
const LABEL: P = [180, 518];

function dlFcr(id: string, d: Declutter, pdlt = false, soi = true): Page {
  const base = fcr(id, { soi, scale: 80, sub: 'RWS', az: 'A6', cursor: HOME, ant: 0, scene: 'none', ownAlt: DL_OWN_ALT });
  const ink: Ink = { paths: [], words: [] };
  // Per p. 478: PPLI in ALL and FTR+; Air Target tracks (the hostiles, bugged by the flight) in all but NONE; surveillance-only tracks in ALL.
  if (d === 'ALL' || d === 'FTR+') { member(ink, fcrDl(DL.m1), 1, DL.m1); donor(ink, fcrDl(DL.donor), DL.donor); }
  if (d !== 'NONE') { hostile(ink, fcrDl(DL.lead), DL.lead, '1'); hostile(ink, fcrDl(DL.trail), DL.trail, 'M'); }
  if (d === 'ALL') { unknown(ink, fcrDl(DL.unknown), DL.unknown); friendly(ink, fcrDl(DL.friendly), DL.friendly); }
  if (pdlt) ink.paths.push({ d: octagon(fcrDl(DL.lead)), c: 'red' });
  const words = base.words.filter(x => x.t !== 'NONE').concat(w(d, ...LABEL), ink.words);
  return { ...base, words, paths: [...(base.paths ?? []), ...ink.paths] };
}

export const fcrDlPages: Page[] = [
  dlFcr('fcr-dl-all', 'ALL'), dlFcr('fcr-dl-ftr', 'FTR+'), dlFcr('fcr-dl-tgts', 'TGTS'), dlFcr('fcr-dl-none', 'NONE'), dlFcr('fcr-dl-pdlt', 'ALL', true, false), dlFcr('fcr-dl-all-off', 'ALL', false, false),
];
export const fcrDlPageLabels: Record<string, string> = {
  'fcr-dl-all': 'FCR (RWS, 80 NM), datalink declutter ALL: PPLI, Air Target and surveillance tracks',
  'fcr-dl-ftr': 'FCR, declutter FTR+: Air Target and PPLI tracks, surveillance removed',
  'fcr-dl-tgts': 'FCR, declutter TGTS: Air Target tracks only',
  'fcr-dl-none': 'FCR, declutter NONE: no datalink tracks',
  'fcr-dl-all-off': 'FCR, declutter ALL, the HSD being the sensor of interest',
  'fcr-dl-pdlt': 'FCR, declutter ALL: lead hostile designated PDLT (octagon)',
};

const around = (p: P, r: number) => fcrBox(p[0] - r, p[1] - r, p[0] + r, p[1] + r);
export const FCR_DL_SPOTS = {
  fcrLead: (() => { const [x, y] = fcrDl(DL.lead); return fcrBox(x - 14, y - 38, x + 14, y + 34); })(),
  fcrTrail: (() => { const [x, y] = fcrDl(DL.trail); return fcrBox(x - 14, y - 38, x + 14, y + 34); })(),
  fcrPpli: (() => { const a = fcrDl(DL.m1), b = fcrDl(DL.donor); return fcrBox(Math.min(a[0], b[0]) - 16, Math.min(a[1], b[1]) - 16, Math.max(a[0], b[0]) + 16, Math.max(a[1], b[1]) + 36); })(),
  fcrDeclutter: fcrBox(LABEL[0] - 30, LABEL[1] - 11, LABEL[0] + 30, LABEL[1] + 11),
  fcrLeadSymbol: around(fcrDl(DL.lead), 14),
};
