import type { MfdDisplay } from '../types';
import { tracer } from '../trace.ts';
import { f, poly } from './mfd-had.ts';
import { hsd, hsdBox } from './mfd-hsd.ts';
import { DL, DL_MKPT, DL_SEAD, DL_STPT, donor, friendly, hostile, lockLine, markX, member, octagon, seadSymbol, unknown, type Ink } from './datalink-scene.ts';

/**
 * HSD pages for the datalink (TNDL) procedures, on the HSD base page (`mfd-hsd.ts`, 60 NM depressed, heading up): the
 * flight's PPLI, a donor, AWACS surveillance tracks, the flight's lock lines, the PDLT octagon and received markpoints and
 * SEAD targets. Symbols follow the guide's key (p. 457) and HSD figures (pp. 474-476, 481, 483), all on the p. 122 MFD
 * pixel grid; the scene is `datalink-scene.ts`.
 */
type Page = MfdDisplay['pages'][number];
type P = [number, number];
const { mm } = tracer(4.8);

const OWN: P = [332.5, 421];
const K = 276.6 / 60;
/** Where a scene point (NM east, north of the jet) is drawn at 60 NM depressed, heading 360. */
export const hsdDl = ([e, n]: P): P => [OWN[0] + e * K, OWN[1] - n * K];

/**
 * SOI frame round the HSD (as p. 475 shows it): a thin line round the format, broken for the option labels. The breaks
 * are placed round each label here rather than traced one by one.
 */
const FRAME = (() => {
  const top = [[186, 3], [259.5, 4], [332.5, 4], [405, 3], [477.5, 4]], bottom = [[186, 4], [259, 3], [332, 3], [405, 3], [477.5, 4]];
  const gaps = (words: number[][]) => words.map(([x, n]) => [x - (n * 12.65) / 2 - 8, x + (n * 12.65) / 2 + 8]);
  const runs = (from: number, to: number, cut: number[][]) => {
    const out: [number, number][] = [];
    let a = from;
    for (const [g0, g1] of [...cut].sort((p, q) => p[0] - q[0])) { if (g0 > a) out.push([a, g0]); a = Math.max(a, g1); }
    if (a < to) out.push([a, to]);
    return out;
  };
  const x0 = 111, x1 = 553, y0 = 108, y1 = 548;
  return [
    ...runs(x0, x1, gaps(top)).map(([a, b]) => poly([[a, y0], [b, y0]])),
    ...runs(x0, x1, gaps(bottom)).map(([a, b]) => poly([[a, y1], [b, y1]])),
    ...runs(y0, y1, [[185, 262]]).map(([a, b]) => poly([[x0, a], [x0, b]])),
    ...runs(y0, y1, [[166, 206], [248, 268], [382, 418]]).map(([a, b]) => poly([[x1, a], [x1, b]])),
  ].join('');
})();

/** HSD cursor (p. 476, p. 481): a cross with a small gap at its centre, arms 3-13 px, about its own origin (mm). */
const CURSOR = (() => {
  const q = (x: number, y: number) => `${f(mm(x))} ${f(mm(y))}`;
  return `M${q(-13, 0)}L${q(-3, 0)}M${q(3, 0)}L${q(13, 0)}M${q(0, -13)}L${q(0, -3)}M${q(0, 3)}L${q(0, 13)}`;
})();
/** Cursor home: the middle of the format. The guide does not show where the HSD cursor starts. */
export const HSD_CURSOR_HOME: P = [329.5, 330];
const local = ([x, y]: P): [number, number] => [f(mm(x - 329.5)), f(mm(y - 330))];

interface DlState {
  xmt?: 'SMDL' | 'TNDL';
  ppli?: boolean;
  surv?: boolean;
  lock?: boolean;
  /** Member 1 has fired an AIM-120 at the lead: the line to it is a shot line, flashing until the missile's time to impact runs out (p. 474). */
  shot?: boolean;
  soi?: boolean;
  cursor?: P;
  pdlt?: boolean;
  mkpt?: boolean;
  mkptLine?: boolean;
  sead?: boolean;
  /** The steering is toward a received point made the selected steerpoint (steerpoint 4 then drawn hollow). */
  sel?: 'mkpt' | 'sead';
}

function dlPage(id: string, s: DlState): Page {
  const steerTo = s.sel === 'mkpt' ? DL_MKPT : s.sel === 'sead' ? DL_SEAD : undefined;
  const base = hsd(id, { jet: [0, 0], sel: 3, mark: false, scale: 60, xmt: s.xmt, steerTo, nav: { heading: 360, route: [{ p: DL_STPT, selected: !s.sel }] } });
  const ink: Ink = { paths: [], words: [] };
  const m1 = hsdDl(DL.m1.at);
  if (s.ppli) {
    member(ink, m1, 1, DL.m1);
    member(ink, hsdDl(DL.m3.at), 3, DL.m3);
    member(ink, hsdDl(DL.m4.at), 4, DL.m4);
    donor(ink, hsdDl(DL.donor.at), DL.donor);
  }
  if (s.surv) {
    hostile(ink, hsdDl(DL.lead.at), DL.lead);
    hostile(ink, hsdDl(DL.trail.at), DL.trail);
    unknown(ink, hsdDl(DL.unknown.at), DL.unknown);
    friendly(ink, hsdDl(DL.friendly.at), DL.friendly);
  }
  if (s.lock || s.shot) {
    ink.paths.push({ d: lockLine(m1, hsdDl(DL.lead.at), 11), c: 'cyan', dash: true, ...(s.shot ? { blink: true } : {}) });
    // Members 3 and 4 have bugged the trail (the FCR's M).
    ink.paths.push({ d: lockLine(hsdDl(DL.m3.at), hsdDl(DL.trail.at), 11) + lockLine(hsdDl(DL.m4.at), hsdDl(DL.trail.at), 11), c: 'cyan', dash: true });
  }
  if (s.pdlt) ink.paths.push({ d: octagon(hsdDl(DL.lead.at)), c: 'red' });
  if (s.mkpt) {
    ink.paths.push({ d: markX(hsdDl(DL_MKPT)), c: 'white' });
    if (s.mkptLine) ink.paths.push({ d: lockLine(m1, hsdDl(DL_MKPT), 8), c: 'cyan', dash: true });
  }
  if (s.sead) {
    seadSymbol(ink, hsdDl(DL_SEAD), '6');
    ink.paths.push({ d: lockLine(m1, hsdDl(DL_SEAD), 11), c: 'cyan', dash: true });
  }
  const page: Page = { ...base, words: [...base.words, ...ink.words], paths: [...(base.paths ?? []), ...ink.paths] };
  if (s.soi) {
    page.fine = FRAME;
    page.cursor = { d: CURSOR, at: local(s.cursor ?? HSD_CURSOR_HOME) };
  }
  return page;
}

const ALL: DlState = { ppli: true, surv: true, lock: true };
const MKPT: DlState = { ppli: true, mkpt: true, mkptLine: true };
const SEAD: DlState = { ppli: true, mkpt: true, sead: true, sel: 'mkpt', soi: true, cursor: hsdDl(DL_MKPT) };
export const HSD_DL_STATES: Record<string, [DlState, string]> = {
  'hsd-dl-smdl': [{ xmt: 'SMDL' }, 'HSD (60 NM, depressed): XMT SMDL, no datalink tracks'],
  'hsd-dl-tndl': [{}, 'HSD: XMT TNDL, no datalink tracks yet'],
  'hsd-dl-ppli': [{ ppli: true }, 'HSD: flight members 1, 3 and 4 and a donor (PPLI)'],
  'hsd-dl-all': [ALL, 'HSD: PPLI, AWACS surveillance tracks and the flight\'s lock lines'],
  'hsd-dl-shot': [{ ppli: true, surv: true, lock: true, shot: true }, 'HSD: member 1 has fired an AIM-120 at the lead hostile, the shot line flashing'],
  'hsd-dl-soi': [{ ...ALL, soi: true }, 'HSD: SOI, cursor in the middle'],
  'hsd-dl-cursor': [{ ...ALL, soi: true, cursor: hsdDl(DL.lead.at) }, 'HSD: cursor on the lead hostile'],
  'hsd-dl-pdlt': [{ ...ALL, soi: true, cursor: hsdDl(DL.lead.at), pdlt: true }, 'HSD: lead hostile designated PDLT (octagon)'],
  'hsd-dl-mkpt': [MKPT, 'HSD: markpoint received from member 1 (white X, lock line)'],
  'hsd-dl-mkpt-soi': [{ ...MKPT, soi: true }, 'HSD: SOI, cursor in the middle, markpoint received'],
  'hsd-dl-mkpt-cursor': [{ ...MKPT, soi: true, cursor: hsdDl(DL_MKPT) }, 'HSD: cursor on the received markpoint'],
  'hsd-dl-mkpt-sel': [{ ...MKPT, soi: true, cursor: hsdDl(DL_MKPT), sel: 'mkpt' }, 'HSD: the received markpoint is the selected steerpoint'],
  'hsd-dl-sead': [SEAD, 'HSD: SEAD target received from member 1 (slashed 6, lock line)'],
  'hsd-dl-sead-sel': [{ ...SEAD, sel: 'sead' }, 'HSD: the SEAD target is the selected steerpoint'],
};
export const hsdDlPages: Page[] = Object.entries(HSD_DL_STATES).map(([id, [s]]) => dlPage(id, s));
export const hsdDlPageLabels: Record<string, string> = Object.fromEntries(Object.entries(HSD_DL_STATES).map(([id, [, label]]) => [id, label]));

/** Hint boxes on these pages. */
const around = (p: P, r: number) => hsdBox(p[0] - r, p[1] - r, p[0] + r, p[1] + r);
const span = (a: P, b: P, pad = 8) => hsdBox(Math.min(a[0], b[0]) - pad, Math.min(a[1], b[1]) - pad, Math.max(a[0], b[0]) + pad, Math.max(a[1], b[1]) + pad);
export const HSD_DL_SPOTS = {
  hsdM1: around(hsdDl(DL.m1.at), 16), hsdM3: around(hsdDl(DL.m3.at), 16), hsdM4: around(hsdDl(DL.m4.at), 16),
  hsdDonor: around(hsdDl(DL.donor.at), 14), hsdHostile: around(hsdDl(DL.lead.at), 16), hsdUnknown: around(hsdDl(DL.unknown.at), 14),
  hsdFriendly: around(hsdDl(DL.friendly.at), 14), hsdLockLine: span(hsdDl(DL.m1.at), hsdDl(DL.lead.at)),
  hsdXmt: hsdBox(500, 168, 556, 205), hsdCursor: around(HSD_CURSOR_HOME, 16), hsdMkpt: around(hsdDl(DL_MKPT), 12),
  hsdMkptLine: span(hsdDl(DL.m1.at), hsdDl(DL_MKPT)), hsdSead: around(hsdDl(DL_SEAD), 14),
};
/** HSD cursor slews (like `HAD_SLEW`): from home onto the lead hostile or the received markpoint, in the page's units. */
const slew = (to: P) => ({ start: local(HSD_CURSOR_HOME), target: local(to), reach: f(mm(9)), speed: f(mm(140)), box: [...local([123, 120]), ...local([541, 518])] as [number, number, number, number] });
export const HSD_DL_SLEW = { lead: slew(hsdDl(DL.lead.at)), mkpt: slew(hsdDl(DL_MKPT)), sead: slew(hsdDl(DL_SEAD)) };
