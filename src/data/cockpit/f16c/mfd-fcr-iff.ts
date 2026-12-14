import type { MfdDisplay } from '../types';
import { c, poly, w } from './mfd-had.ts';
import { FT_NM, HOME, OWN_ALT, bugged, cata, fcr, fcrBox, pad, ring, samCrosses, scope, searchTarget } from './mfd-fcr.ts';

/**
 * FCR air-to-air pages for the identification procedures: AIFF interrogations (pp. 433-435) and NCTR on a bugged
 * target (pp. 431-432). The format is the radar procedures' RWS, 40 NM, A6 4B (`mfd-fcr.ts`), on the same combat air
 * patrol at 28,000 ft heading 360°; each procedure has its own contacts (`scene: 'none'` hides the radar scene's).
 *
 * Measured on the p. 434 and p. 435 images (same 660 px grid): the interrogation status (SCAN, LOS) starts at x 112.5,
 * 19 px under M4 (y 481.5). A Mode 4 reply is a green ring (r 9 to the stroke's middle) with a 4 about 0.8 of the
 * display's character size in it; the p. 435 reply sits 20 px right of and 5 px below its radar return. The expanded
 * target data (p. 431) puts the aircraft type in the top row starting at x 313; the NCTR hostile symbol (p. 432) is a
 * filled red triangle inside the white bug ring (circumradius 9, p. 431), the heading stub and altitude red with it.
 */
type Page = MfdDisplay['pages'][number];
type P = [number, number];

/* ------------------------------------------------------------------- AIFF */

interface Contact { az: number; nm: number; alt: number; hot: boolean }
/**
 * The IFF scene (an illustration, not traced). The friendly left of the nose is a CAP flying north; the friendly right
 * is outside the radar's detection, seen only by its reply; the unknown never answers. The unknown is 36° from the
 * friendly and 26° from the undetected one, so a LOS interrogation (±15° about the cursor) on it reaches neither.
 */
export const IFF = {
  friend: { az: -20, nm: 27, alt: 24, hot: false },
  ghost: { az: 42, nm: 35, alt: 30, hot: true },
  unknown: { az: 16, nm: 25, alt: 31, hot: true },
} satisfies Record<string, Contact>;
const at = (t: Contact): P => scope(t.az, t.nm, 40);
/** A reply is placed off its radar return (p. 434: IFF is less precise than the radar). */
const REPLY_OFFSET: P = [20, 5];
const friendReply: P = [at(IFF.friend)[0] + REPLY_OFFSET[0], at(IFF.friend)[1] + REPLY_OFFSET[1]];
const ghostReply = at(IFF.ghost);

type Status = 'SCAN' | 'LOS';
const STATUS: P = [112.5, 481.5];
const status = (s?: Status) => (s ? [w(s, STATUS[0], STATUS[1], 'start')] : []);

function reply(p: P): { d: string; words: Page['words'] } {
  return { d: ring(p, 9), words: [{ ...c(w('4', p[0], p[1]), 'green'), s: 0.8 }] };
}

function iffPage(id: string, o: { onUnknown?: boolean; status?: Status; replies?: boolean }): Page {
  const u = at(IFF.unknown);
  const base = fcr(id, { soi: true, scale: 40, sub: 'RWS', az: 'A6', cursor: o.onUnknown ? u : HOME, ant: 8, scene: 'none' });
  let fills = base.fills ?? '';
  const words = [...base.words, ...status(o.status)];
  const paths = [...(base.paths ?? [])];
  fills += searchTarget(at(IFF.friend), IFF.friend.hot) + searchTarget(u, IFF.unknown.hot);
  if (o.onUnknown) words.push(w(pad(IFF.unknown.alt, 2), u[0], u[1] + 28));
  if (o.replies) {
    const r = [reply(friendReply), reply(ghostReply)];
    paths.push({ d: r.map(x => x.d).join(''), c: 'green' });
    words.push(...r.flatMap(x => x.words));
  }
  return { ...base, fills, words, paths };
}

/* ------------------------------------------------------------------- NCTR */

/**
 * The bugged hostile, hot at 26,000 ft: a MiG-29 flying 160° at 530 KTAS (369 KCAS), the jet holding 360° at 550 KTAS.
 * It closes at about 1,050 kt, 32 NM to 23 NM in 31 s, drifting from 2.8° left onto the nose; the jet stays 17° to 20°
 * right of its nose, so the aspect reads 16R throughout. Closure is the two speeds along the line of sight. The CATA
 * lies where the jet's speed across the line of sight matches the target's. 23 NM rather than 22 keeps the cursor's
 * lower altitude limit clear of the horizon line.
 */
const NCTR = {
  far: { az: -2.8, nm: 32, closure: 1056, cata: 13.8 },
  close1: { az: -2.05, nm: 29, closure: 1054, cata: 15.2 },
  close2: { az: -1.15, nm: 26, closure: 1051, cata: 17 },
  near: { az: 0, nm: 23, closure: 1048, cata: 19.25 },
};
const BANDIT = { alt: 26, aspect: '16R', trk: 160, track: '160°', kcas: '369' };
/** The symbol's turn on the B-scope: the ground track less the jet's heading. */
const TH = BANDIT.trk - 360;
type Range = keyof typeof NCTR;
const nctrAt = (r: Range): P => scope(NCTR[r].az, NCTR[r].nm, 40);
/** The aircraft type's place in the expanded target data (p. 431: MG29 starts at x 313, between the track and airspeed). */
const TYPE: P = [313, 136.5];

const toward = ([x, y]: P, deg: number, r: number): P => [x + r * Math.sin((deg * Math.PI) / 180), y - r * Math.cos((deg * Math.PI) / 180)];
/** NCTR hostile (p. 432): a filled triangle, apex along the ground track, circumradius 9; its stem leaves the ring from the apex. */
const hostileTriangle = (p: P) => poly([toward(p, TH, 9), toward(p, TH + 120, 9), toward(p, TH - 120, 9)], true);

/** SAM (p. 417): A3 about the target, the cursor snapped onto it. */
function nctrPage(id: string, r: Range, o: { status?: Status; type?: string; hostile?: boolean } = {}): Page {
  const t = NCTR[r], p = nctrAt(r);
  const base = fcr(id, { soi: true, scale: 40, sub: 'SAM', az: 'A3', cursor: p, ant: t.az, scanAz: t.az, scene: 'none', samCross: true });
  let fills = base.fills ?? '', marks = base.marks ?? '';
  const words = [...base.words, ...status(o.status)];
  const paths = [...(base.paths ?? [])];
  if (o.hostile) {
    marks += ring(p, 12.5);
    paths.push({ d: hostileTriangle(p), c: 'red', fill: true }, { d: poly([toward(p, TH, 9), toward(p, TH, 18)]), c: 'red' });
    words.push(c(w(pad(BANDIT.alt, 2), p[0], p[1] + 28), 'red'));
  } else {
    const b = bugged(p, TH);
    marks += b.marks; fills += b.fills;
    words.push(w(pad(BANDIT.alt, 2), p[0], p[1] + 28));
  }
  fills += cata(scope(t.cata, t.nm, 40));
  words.push(w(BANDIT.aspect, 128, 136.5, 'start'), w(BANDIT.track, 186, 136.5, 'start'), w(BANDIT.kcas, 405, 136.5), w(`+${t.closure}K`, 513.5, 136.5, 'end'));
  if (o.type) words.push(w(o.type, TYPE[0], TYPE[1], 'start'));
  const el = (Math.atan2((BANDIT.alt * 1000 - OWN_ALT) / FT_NM, t.nm) * 180) / Math.PI;
  paths.push({ d: samCrosses(el, t.az), c: 'cyan' });
  return { ...base, fills, marks, words, paths };
}

/* ------------------------------------------------------------------ pages */

export const fcrIffPages: Page[] = [
  iffPage('fcr-iff-ready', {}),
  iffPage('fcr-iff-scan', { status: 'SCAN' }),
  iffPage('fcr-iff-replies', { replies: true }),
  iffPage('fcr-iff-cursor', { onUnknown: true }),
  iffPage('fcr-iff-los', { onUnknown: true, status: 'LOS' }),
  iffPage('fcr-iff-los-reply', { onUnknown: true }),
  nctrPage('fcr-nctr-far', 'far'),
  nctrPage('fcr-nctr-far-los', 'far', { status: 'LOS' }),
  nctrPage('fcr-nctr-invl', 'far', { status: 'LOS', type: 'INVL' }),
  nctrPage('fcr-nctr-close-1', 'close1'),
  nctrPage('fcr-nctr-close-2', 'close2'),
  nctrPage('fcr-nctr-near', 'near'),
  nctrPage('fcr-nctr-near-los', 'near', { status: 'LOS' }),
  nctrPage('fcr-nctr-id', 'near', { status: 'LOS', type: 'MG29', hostile: true }),
];
export const fcrIffPageLabels: Record<string, string> = {
  'fcr-iff-ready': 'FCR (RWS, 40 NM), AIFF mode M4: a contact left, an unknown right, no interrogation',
  'fcr-iff-scan': 'FCR, AIFF SCAN interrogation (±60° about the nose)',
  'fcr-iff-replies': 'FCR, Mode 4 replies: one by the left contact, one with no radar return',
  'fcr-iff-cursor': 'FCR, cursor on the unknown contact, its altitude shown',
  'fcr-iff-los': 'FCR, AIFF LOS interrogation along the cursor (±15°)',
  'fcr-iff-los-reply': 'FCR, cursor on the unknown: no reply to the LOS interrogation',
  'fcr-nctr-far': 'FCR SAM, hostile bugged at 32 NM, aspect 16R',
  'fcr-nctr-far-los': 'FCR SAM, NCTR and LOS interrogation at 32 NM',
  'fcr-nctr-invl': 'FCR SAM, NCTR result INVL (outside 25 NM)',
  'fcr-nctr-close-1': 'FCR SAM, the bugged target closing, 29 NM',
  'fcr-nctr-close-2': 'FCR SAM, the bugged target closing, 26 NM',
  'fcr-nctr-near': 'FCR SAM, the bugged target at 23 NM',
  'fcr-nctr-near-los': 'FCR SAM, NCTR and LOS interrogation at 23 NM',
  'fcr-nctr-id': 'FCR SAM, NCTR result MG29: hostile triangle',
};

/* ------------------------------------------------------------------ spots */

const around = ([x, y]: P, r: number) => fcrBox(x - r, y - r, x + r, y + r);
/** A contact with its altitude under it. */
const target = ([x, y]: P) => fcrBox(x - 12.5, y - 17, x + 12.5, y + 36);
const DATA_Y = [127, 146] as const;
export const FCR_IFF_SPOTS = {
  mode: fcrBox(108, 453, 141, 472),
  status: fcrBox(108, 472, 166, 491),
  friend: (() => { const [x, y] = at(IFF.friend); return fcrBox(x - 12, y - 18, friendReply[0] + 13, friendReply[1] + 13); })(),
  ghost: around(ghostReply, 14),
  unknown: (() => { const [x, y] = at(IFF.unknown); return fcrBox(x - 18, y - 18, x + 18, y + 37); })(),
  bug: target(nctrAt('far')),
  near: target(nctrAt('near')),
  nearSymbol: (() => { const [x, y] = nctrAt('near'); return fcrBox(x - 12.5, y - 14, x + 12.5, y + 19); })(),
  data: fcrBox(122, DATA_Y[0], 520, DATA_Y[1]),
  aspect: fcrBox(122, DATA_Y[0], 166, DATA_Y[1]),
  type: fcrBox(TYPE[0] - 5, DATA_Y[0], TYPE[0] + 54, DATA_Y[1]),
  scale: fcrBox(113, 190, 146, 256),
};
