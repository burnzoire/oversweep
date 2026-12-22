import type { MfdDisplay } from '../types';
import { clipCircle, clipSeg, f, poly, w } from './mfd-had.ts';

/**
 * F-16C Horizontal Situation Display (HSD) base page, for the shared MFD (`mfd.ts`). Traced from the guide's
 * "HSD Navigation Information" figure (p. 230, 660 x 660 px, `pdfimages -j -f 230 -l 230`, image 037) and checked
 * against the HSD MFD format figure (p. 358, image 002). Both come from the same square-on camera as the p. 122 MFD
 * image and the HAD figures, so they share the HAD's pixel grid (screen centre 329.5, 330; 4.8 px/mm); values below are
 * pixels on those images.
 *
 * Measured on p. 230 (DEP, 60 NM): the ownship symbol at 332.5, 421 with the HAD's (bar 23 px, stalk 27, tail bar 9);
 * range rings magenta at a third and two thirds of the scale (92.2, 184.4 px) and the full scale (276.6); the inner
 * ring's cardinal marks: north a filled arrow pointing out (15 x 8 px), south a 13 px tick across the ring, east and
 * west 6 px ticks inward (p. 359 item 6). Steerpoints are 6 px circles, the selected one solid, joined by the route
 * line, which stops at each circle. The aircraft reference symbol (p. 358 item 12) at the lower left: arms 112.4-154.4
 * at y 515.6, a W between them and the steering line through x 134.4, y 503-540.
 *
 * One scene, the markpoint procedure's (an illustration, not traced): heading 267° along Abu al-Duhur's runway, the
 * route from steerpoint 2 (behind) to 3 and on to 4, 5 NM south of the airfield. Positions are in NM east and north
 * of the runway midpoint. The page is heading up: a point's bearing from the jet, less the heading, is its angle from
 * straight up. The radar is silent, so no FCR search volume or ghost cursor is drawn (p. 358 items 8-10).
 */
type Page = MfdDisplay['pages'][number];
type P = [number, number];

const OWN: P = [332.5, 421];
const RINGS = [92.2, 184.4, 276.6];
/** Centered format (p. 359 items 6-7): the ownship in the middle of the drawing area, rings at the full scale and half of it. Not traced: the outer ring's radius is chosen to fit the area. */
const CEN_OWN: P = [332, 319], CEN_RINGS = [95, 190];
/** Drawing area, as the HAD's: inside the frame and above the format-select row. */
const BOX = { x0: 113, x1: 551, y0: 110, y1: 528 };
const inBox = ([x, y]: P) => x >= BOX.x0 && x <= BOX.x1 && y >= BOX.y0 && y <= BOX.y1;

/** The scenario's heading (magnetic, and the map is drawn in the same frame). */
export const HSD_HEADING = 267;
const DIR: P = [Math.sin((HSD_HEADING * Math.PI) / 180), Math.cos((HSD_HEADING * Math.PI) / 180)];
/** The jet: 4 NM short of the runway midpoint, over it, and 8 NM on past it. */
export const JET = { start: [-4 * DIR[0], -4 * DIR[1]] as P, over: [0, 0] as P, on: [8 * DIR[0], 8 * DIR[1]] as P };
/** Route steerpoints 2, 3 and 4 and markpoint 26 (stored over the runway midpoint). */
export const SPT = { 2: [14, -6] as P, 3: [-29.7, -4.2] as P, 4: [-46, 9] as P, mark: [0, 0] as P };
/**
 * The navigation update procedures' drift: where the INS puts steerpoint 4 (the runway midpoint), NM east and north of
 * it, after its position error has grown with no GPS to correct it. 0.67 NM, MED system accuracy (300 to 6,000 ft).
 */
export const FIX_DRIFT: P = [-0.65, -0.15];
/** The radar fix's drift, as large but mostly sideways: an error along the runways would not show against them in ground map. */
export const FCR_DRIFT: P = [-0.45, 0.5];
/** Local map coordinates for the manual-entry exercise, centred on the briefed checkpoint. */
export const MANUAL_CHECKPOINT: P = [0, 0];
const MANUAL_JET: P = [-10, 3];

/** Bearing (°, magnetic) and range (NM) from the jet to a point. */
export const bearingRange = (from: P, to: P) => {
  const dx = to[0] - from[0], dy = to[1] - from[1];
  return { brg: ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360, nm: Math.hypot(dx, dy) };
};

export interface HsdState {
  jet: P;
  /** Selected steerpoint: 3 or the markpoint (26). */
  sel: 3 | 26;
  /** Markpoint 26's position when stored (the cyan X shown). */
  mark: P | false;
  /** Range scale (DEP), NM. */
  scale: 10 | 15 | 20 | 30 | 40 | 60 | 80 | 120;
  /** Centered format (OSB 1), ownship in the middle, scales 10-160 NM (p. 359 item 7). */
  cen?: boolean;
  /** Range rings and cardinal marks switched off at RINGS on the Control page (p. 362). */
  noRings?: boolean;
  /** Another scenario's map in place of the markpoint one: its heading and route, the selected steerpoint solid; `type` as planned (p. 205). */
  nav?: { heading: number; route: { p: P; selected?: boolean; type?: 'ip' | 'tgt' }[]; /** Route 1 switched off on the Control page: only the selected steerpoint stays drawn. */ hidden?: boolean };
  /** The HSD Control page, page 1 (p. 362), with route 1's option lit or not. */
  cntl?: { nav1: boolean };
  /** The datalink selected at XMT (OSB 6, p. 479): TNDL unless set. */
  xmt?: 'TNDL' | 'SMDL';
  /** A point the steering is toward in place of the selected route point (a received markpoint or SEAD target made the steerpoint). */
  steerTo?: P;
  /** Bullseye on at the BULL DED page: the bullseye steerpoint's map position (p. 360 items 21, 24, 31). */
  bull?: P;
  /** The HSD is the sensor of interest: the SOI frame and the HSD cursor, at the ownship unless `cursor` (a map point) says where. */
  soi?: boolean;
  cursor?: P;
  /** The cursor is slewed by hand: drawn as the page's `cursor`, which the procedure moves. */
  free?: boolean;
}

/** Where a map point is drawn: heading up about the ownship, at the range scale's px per NM. */
const ownOf = (s: HsdState): P => (s.cen ? CEN_OWN : OWN);
const ringsOf = (s: HsdState) => (s.cen ? CEN_RINGS : RINGS);
const at = (s: HsdState, p: P): P => {
  const OWN = ownOf(s), k = ringsOf(s).at(-1)! / s.scale, dx = p[0] - s.jet[0], dy = p[1] - s.jet[1];
  const a = ((s.nav?.heading ?? HSD_HEADING) * Math.PI) / 180;
  // Rotate the east/north offset so the heading points up the screen (screen y down).
  const rx = dx * Math.cos(a) - dy * Math.sin(a), ry = dx * Math.sin(a) + dy * Math.cos(a);
  return [OWN[0] + rx * k, OWN[1] - ry * k];
};
/** The map point under a screen point: `at` undone. */
const mapOf = (s: HsdState, [x, y]: P): P => {
  const OWN = ownOf(s), k = ringsOf(s).at(-1)! / s.scale, rx = (x - OWN[0]) / k, ry = (OWN[1] - y) / k;
  const a = ((s.nav?.heading ?? HSD_HEADING) * Math.PI) / 180;
  return [s.jet[0] + rx * Math.cos(a) + ry * Math.sin(a), s.jet[1] - rx * Math.sin(a) + ry * Math.cos(a)];
};
/** A point at a screen bearing (° clockwise from up) and radius about a centre. */
const polar = (cx: P, deg: number, r: number): P => [cx[0] + r * Math.sin((deg * Math.PI) / 180), cx[1] - r * Math.cos((deg * Math.PI) / 180)];

/** Fixed labels (p. 230): top row, range scale with its arrows, the right column, and the format-select row (HSD current). */
function labels(scale: number, cen = false, xmt = 'TNDL') {
  return [
    w(cen ? 'CEN' : 'DEP', 186, 117.5), w('DCPL', 259.5, 117.5), w('NORM', 332.5, 117.5), w('MSG', 405, 117.5), w('CNTL', 477.5, 117.5),
    w(String(scale), 128.5, 223),
    w('XMT', 551.5, 178, 'end'), w(xmt, 551.5, 195, 'end'), w('FZ', 551.5, 258, 'end'), w('FR', 551.5, 392, 'end'), w('ON', 551.5, 408.5, 'end'),
    w('SWAP', 186, 538.5), w('SMS', 259, 538.5), w('HSD', 332, 538.5, undefined, true), w('TGP', 405, 538.5), w('DCLT', 477.5, 538.5),
  ];
}
/** The Control page's labels (p. 362 figure: options that are on drawn in reverse video, AIFF off): FCR, PRE and AIFF on the top row; NAV1-3 and RINGS down the left; LINE1-4 and PAGE 1 on the right. */
function cntlLabels(nav1: boolean, rings = true) {
  const row = (k: number) => 188.5 + 71.4 * k, left = (t: string, k: number, inv?: boolean) => w(t, 111.5, row(k), 'start', inv);
  return [
    w('FCR', 186, 117.5, undefined, true), w('PRE', 259.5, 117.5, undefined, true), w('AIFF', 332.5, 117.5), w('CNTL', 477.5, 117.5),
    left('NAV1', 0, nav1), left('NAV2', 1, true), left('NAV3', 2, true), left('RINGS', 3, rings),
    ...[1, 2, 3, 4].map(k => w(`LINE${k}`, 551.5, row(k - 1), 'end', true)), w('PAGE', 551.5, 463, 'end'), w('1', 551.5, 481, 'end'),
    w('SWAP', 186, 538.5), w('SMS', 259, 538.5), w('HSD', 332, 538.5, undefined, true), w('TGP', 405, 538.5), w('DCLT', 477.5, 538.5),
  ];
}
const RANGE_UP = poly([[129, 192], [145, 208], [113, 208]], true);
/** The lowest depressed scale, 15 NM, has no down arrow (p. 359). */
const RANGE_ARROWS = RANGE_UP + poly([[113, 237], [145, 237], [129, 254]], true);

/** The inner ring's cardinal marks (p. 359 item 6), turned with the heading. */
function cardinals(heading: number, OWN: P, r: number) {
  const n = -heading;
  const tick = (deg: number, r0: number, r1: number) => poly([polar(OWN, deg, r0), polar(OWN, deg, r1)]);
  const marks = tick(n + 180, r - 6.5, r + 6.5) + tick(n + 90, r - 6, r) + tick(n - 90, r - 6, r);
  // North: a filled arrow from the ring outward, 15 px long, 8 px across its base.
  const base = polar(OWN, n, r), tip = polar(OWN, n, r + 15), side = (s: number): P => polar(base, n + 90 * s, 4);
  return { marks, fill: poly([side(1), tip, side(-1)], true) };
}

/** Route line between steerpoint circles (stopping at each 6 px circle), clipped to the drawing area. */
function routeLine(pts: P[]) {
  let d = '';
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    if (len <= 12) continue;
    const ux = dx / len, uy = dy / len, s = clipSeg([a[0] + ux * 6, a[1] + uy * 6], [b[0] - ux * 6, b[1] - uy * 6]);
    if (s) d += poly(s);
  }
  return d;
}

/**
 * Aircraft reference symbol (p. 358 item 12): the W watermark and its steering line, offset toward the selected
 * steerpoint. The guide gives no scale for the offset: here 1 px per 2° of relative bearing, pegged at 20 px.
 */
function reference(rel: number) {
  const off = Math.max(-20, Math.min(20, rel / 2)), y = 515.6;
  const wm = poly([[112.4, y], [123, y], [129.6, 528], [134.4, 519], [139.2, 528], [146, y], [154.4, y]]);
  const x = 134.4 + off;
  return wm + poly([[x, 503], [x, 540]]);
}

/**
 * Bullseye symbology, measured on the p. 360 figure (same grid as p. 230): the symbol two cyan rings (9 and 5 px) round a
 * dot; the ownship's bullseye readout where the aircraft reference symbol was, a 16.3 px circle at 135.6, 500.4 with the
 * range inside and the bearing from bullseye under it (y 528.5), and a solid pointer on the circle toward the bullseye
 * from the nose (tip 25.8 px out, 9 px across its base); the HSD cursor's bearing and range from bullseye at the right,
 * ending x 541.5, y 434.5. The readouts are condensed: full height at about 0.74 of the labels' pitch (038 69 is 54 px
 * across, 055 27 px). The SOI frame breaks round the option labels as p. 360 draws it; its right side runs on past the
 * place of CZ, which this art leaves out as p. 356 does.
 */
const LOS: P = [135.6, 500.4], LOS_R = 16.3, NARROW = 0.74;
const CURSOR_READOUT: P = [541.5, 434.5];
const HSD_FRAME = [
  ...[[110, 164], [206, 230], [286, 303], [359, 383], [425, 449], [504, 552.5]].map(([a, b]) => poly([[a, 110.5], [b, 110.5]])),
  ...[[110.5, 191], [257, 477], [541, 549.5]].map(([a, b]) => poly([[110.5, a], [110.5, b]])),
  ...[[110.5, 170], [205, 250], [268, 384], [420, 549.5]].map(([a, b]) => poly([[552.5, a], [552.5, b]])),
  ...[[110.5, 159], [214, 238], [280, 384], [426, 450], [505, 552.5]].map(([a, b]) => poly([[a, 549.5], [b, 549.5]])),
].join('');
/** HSD cursor (p. 360 item 32): a white cross, arms out to 11.5 px from a 1.5 px gap at the centre. */
const CROSS = [[-11.5, 0, -1.5, 0], [1.5, 0, 11.5, 0], [0, -11.5, 0, -1.5], [0, 1.5, 0, 11.5]];
const crossAt = ([x, y]: P) => CROSS.map(([a, b, c, d]) => poly([[x + a, y + b], [x + c, y + d]])).join('');
/** Bearing (°, 001-360) and whole NM from bullseye, as the HSD prints them. */
const fromBull = (bull: P, p: P) => {
  const { brg, nm } = bearingRange(bull, p);
  return { brg: String(Math.round(brg) % 360 || 360).padStart(3, '0'), nm: String(Math.round(nm)) };
};

export function hsd(id: string, s: HsdState): Page {
  const words = s.cntl ? cntlLabels(s.cntl.nav1, !s.noRings) : labels(s.scale, s.cen, s.xmt);
  const OWN = ownOf(s), rings = ringsOf(s);
  let marks = s.cntl ? '' : s.scale === 15 || s.scale === 10 ? RANGE_UP : RANGE_ARROWS, fills = '';
  const paths: NonNullable<Page['paths']> = [];
  const heading = s.nav?.heading ?? HSD_HEADING;
  const card = cardinals(heading, OWN, rings[0]);
  if (!s.noRings) paths.push({ d: rings.map(r => clipCircle(OWN, r)).join('') + card.marks, c: 'magenta' }, { d: card.fill, c: 'magenta', fill: true });
  // The route, white; the selected steerpoint solid.
  const points = s.nav?.route ?? ([2, 3, 4] as const).map(n => ({ p: SPT[n] as P, selected: n === s.sel, type: undefined }));
  const route = points.map(q => at(s, q.p));
  const hidden = s.nav?.hidden ?? false;
  if (!hidden) marks += routeLine(route);
  points.forEach((q, i) => {
    const p = route[i];
    if (!inBox(p) || (hidden && !q.selected)) return;
    const corners = q.type === 'ip' ? [45, 135, 225, 315] : q.type === 'tgt' ? [0, 120, 240] : undefined;
    const shape = corners ? corners.map(d => polar(p, d, 8)) : Array.from({ length: 24 }, (_, j) => polar(p, j * 15, 6));
    if (q.selected) fills += poly(shape, true);
    else marks += corners ? poly(shape, true) : clipCircle(p, 6);
  });
  // Markpoint 26: a small cyan X (p. 205), sized as the X on the p. 358 figure (8 x 9 px).
  if (s.mark) {
    const [x, y] = at(s, s.mark);
    if (inBox([x, y])) paths.push({ d: poly([[x - 4, y - 4.5], [x + 4, y + 4.5]]) + poly([[x + 4, y - 4.5], [x - 4, y + 4.5]]), c: 'cyan' });
  }
  // Ownship (cyan).
  const [ox, oy] = OWN;
  paths.push({ d: poly([[ox, oy - 5], [ox, oy + 22]]) + poly([[ox - 12, oy], [ox + 11, oy]]) + poly([[ox - 4.5, oy + 18], [ox + 4.5, oy + 18]]), c: 'cyan' });
  const target = s.steerTo ?? (s.nav ? s.nav.route.find(q => q.selected)!.p : s.sel === 26 && s.mark ? s.mark : SPT[3]);
  const rel = ((bearingRange(s.jet, target).brg - heading + 540) % 360) - 180;
  if (!s.bull || s.cntl) paths.push({ d: reference(rel), c: 'cyan' });
  if (s.bull && !s.cntl) {
    const b = at(s, s.bull);
    if (inBox(b)) paths.push({ d: clipCircle(b, 9) + clipCircle(b, 5), c: 'cyan' }, { d: poly(Array.from({ length: 12 }, (_, j) => polar(b, j * 30, 1.8)), true), c: 'cyan', fill: true });
    const own = fromBull(s.bull, s.jet), los = bearingRange(s.jet, s.bull).brg - heading;
    const tip = polar(LOS, los, 25.8), base = polar(LOS, los, LOS_R);
    paths.push({ d: clipCircle(LOS, LOS_R), c: 'cyan' }, { d: poly([polar(base, los - 90, 4.5), tip, polar(base, los + 90, 4.5)], true), c: 'cyan', fill: true });
    words.push({ ...w(own.nm, LOS[0] + 0.5, LOS[1]), c: 'cyan', narrow: NARROW }, { ...w(own.brg, LOS[0] + 0.5, 528.5), c: 'cyan', narrow: NARROW });
  }
  const page: Page = { id, words, marks, fills, paths };
  if (s.soi && !s.cntl) {
    page.fine = HSD_FRAME;
    const cur = s.cursor ?? s.jet;
    if (s.free) page.cursor = { d: CROSS.map(([a, b, c, d]) => `M${mmv(a)} ${mmv(b)}L${mmv(c)} ${mmv(d)}`).join(''), at: local(at(s, cur)) };
    else page.marks += crossAt(at(s, cur));
    if (s.bull) { const c = fromBull(s.bull, cur); words.push({ ...w(`${c.brg} ${c.nm}`, ...CURSOR_READOUT, 'end'), narrow: NARROW }); }
  }
  return page;
}

/** A hint ring round a map point on these pages (a `#x0 y0 x1 y1` box in mm about the screen centre). */
const PX = 4.8;
const mmv = (v: number) => f(v / PX);
export const hsdSpot = (s: HsdState, p: P, r = 12) => {
  const [x, y] = at(s, p);
  return `#${[x - r - 329.5, y - r - 330, x + r - 329.5, y + r - 330].map(mmv).join(' ')}`;
};
/** A hint box in p. 230 pixels. */
export const hsdBox = (x0: number, y0: number, x1: number, y1: number) => `#${[x0 - 329.5, y0 - 330, x1 - 329.5, y1 - 330].map(mmv).join(' ')}`;

/** The reference points scenario, NM east and north of its target: the road junction 4.2 NM west of it. */
const REF_JUNCTION: P = [-4.2, 0];
const VRP_PLAN = { heading: 90, route: [{ p: [-16, 3] as P }, { p: [0, 0] as P, selected: true, type: 'tgt' as const }] };
const VIP_PLAN = { heading: 90, route: [{ p: [-16, 3] as P }, { p: REF_JUNCTION, selected: true, type: 'ip' as const }] };

/** The route procedure's scenario, NM east and north of the jet: heading 270°, steerpoints 1 to 4 on route 1, 3 at 40 NM on 285°. */
export const NAV_PTS = { 1: [8, -5] as P, 2: [-22, 0] as P, 3: [-38.637, 10.353] as P, 4: [-70, 5] as P };
const navPlan = (sel: 2 | 3, hidden = false) => ({ heading: 270, hidden, route: ([1, 2, 3, 4] as const).map(n => ({ p: NAV_PTS[n], selected: n === sel })) });
const NAV_JET: P = [0, 0];
/** Range from the jet to steerpoint 3 and its bearing (what the EHSI reads). */
export const NAV_TO_3 = { nm: 40, brg: 285 };

/**
 * The bullseye procedure's scenario (p. 356's example), NM east and north of the bullseye, steerpoint 25: the jet at
 * bullseye 230° 31 NM heading 087° (the p. 356 picture's: its bullseye symbol 37° left of the nose), the called group
 * at bullseye 135° 22 NM, where p. 356 has its ghost A-A cursor. Route 1 is a CAP with steerpoint 2 selected ahead and
 * right. Every readout is worked out from these.
 */
const fromBullseye = (brg: number, nm: number): P => [nm * Math.sin((brg * Math.PI) / 180), nm * Math.cos((brg * Math.PI) / 180)];
export const HSD_BULL = { bull: [0, 0] as P, jet: fromBullseye(230, 31), call: fromBullseye(135, 22), heading: 87 };
const BULL_PLAN = { heading: HSD_BULL.heading, route: [{ p: [5, -58] as P }, { p: [0, -30] as P, selected: true }, { p: [-20, -45] as P }] };
const BULL_BASE: HsdState = { jet: HSD_BULL.jet, sel: 3, mark: false, scale: 60, nav: BULL_PLAN };
const BULL_ON: HsdState = { ...BULL_BASE, bull: HSD_BULL.bull };
const local = ([x, y]: P): P => [mmv(x - 329.5), mmv(y - 330)];
const pxOf = ([x, y]: [number, number]): P => [x * PX + 329.5, y * PX + 330];

/** The states the markpoint and reference points procedures pass through. */
export const HSD_STATES = {
  'hsd-manual-start': { jet: MANUAL_JET, sel: 3, mark: false, scale: 60 },
  'hsd-manual-saved': { jet: MANUAL_JET, sel: 3, mark: MANUAL_CHECKPOINT, scale: 60 },
  'hsd-manual-selected': { jet: MANUAL_JET, sel: 26, mark: MANUAL_CHECKPOINT, scale: 60 },
  'hsd-start': { jet: JET.start, sel: 3, mark: false, scale: 60 },
  'hsd-over': { jet: JET.over, sel: 3, mark: false, scale: 60 },
  'hsd-marked': { jet: JET.over, sel: 3, mark: SPT.mark, scale: 60 },
  'hsd-on': { jet: JET.on, sel: 3, mark: SPT.mark, scale: 60 },
  'hsd-mark-sel': { jet: JET.on, sel: 26, mark: SPT.mark, scale: 60 },
  'hsd-mark-30': { jet: JET.on, sel: 26, mark: SPT.mark, scale: 30 },
  // The HUD mark is stored from 4 NM out, the jet still on its way in.
  'hsd-hud-marked': { jet: JET.start, sel: 3, mark: SPT.mark, scale: 60 },
  'hsd-hud-sel': { jet: JET.start, sel: 26, mark: SPT.mark, scale: 60 },
  'hsd-hud-30': { jet: JET.start, sel: 26, mark: SPT.mark, scale: 30 },
  'hsd-ref-tgt': { jet: [-6.9, 0.2], sel: 3, mark: false, scale: 15, nav: VRP_PLAN },
  'hsd-ref-junction': { jet: REF_JUNCTION, sel: 3, mark: false, scale: 15, nav: VRP_PLAN },
  'hsd-ref-vip': { jet: [-6.9, 0.2], sel: 3, mark: false, scale: 15, nav: VIP_PLAN },
  'hsd-nav-60': { jet: NAV_JET, sel: 3, mark: false, scale: 60, nav: navPlan(2) },
  'hsd-nav-30': { jet: NAV_JET, sel: 3, mark: false, scale: 30, nav: navPlan(2) },
  'hsd-nav-120': { jet: NAV_JET, sel: 3, mark: false, scale: 120, nav: navPlan(2) },
  'hsd-nav-cntl': { jet: NAV_JET, sel: 3, mark: false, scale: 120, nav: navPlan(2), cntl: { nav1: true } },
  'hsd-nav-cntl-off': { jet: NAV_JET, sel: 3, mark: false, scale: 120, nav: navPlan(2, true), cntl: { nav1: false } },
  // Centered format: the scale stays at the same place in its list (120 depressed is 80 centered). Drawn here as an assumption.
  'hsd-nav-cen': { jet: NAV_JET, sel: 3, mark: false, scale: 80, cen: true, nav: navPlan(2) },
  'hsd-nav-cntl-norings': { jet: NAV_JET, sel: 3, mark: false, scale: 120, nav: navPlan(2), cntl: { nav1: true }, noRings: true },
  'hsd-nav-120-3': { jet: NAV_JET, sel: 3, mark: false, scale: 120, nav: navPlan(3) },
  'hsd-bull-off': BULL_BASE,
  'hsd-bull-on': BULL_ON,
  'hsd-bull-soi': { ...BULL_ON, soi: true },
  'hsd-bull-free': { ...BULL_ON, soi: true, free: true },
  'hsd-bull-call': { ...BULL_ON, soi: true, cursor: HSD_BULL.call },
} satisfies Record<string, HsdState>;
export const hsdPages: Page[] = Object.entries(HSD_STATES).map(([id, s]) => hsd(id, s as HsdState));
export const hsdPageLabels: Record<keyof typeof HSD_STATES, string> = {
  'hsd-manual-start': 'HSD (60 NM, depressed): steerpoint 3 selected, no markpoint stored',
  'hsd-manual-saved': 'HSD: manual markpoint 26 stored, steerpoint 3 selected',
  'hsd-manual-selected': 'HSD: manual markpoint 26 selected',
  'hsd-start': 'HSD (60 NM, depressed): steerpoint 3 selected, the jet north of the route',
  'hsd-over': 'HSD: over the runway midpoint',
  'hsd-marked': 'HSD: markpoint 26 stored under the ownship (cyan X)',
  'hsd-on': 'HSD: 8 NM on, markpoint 26 behind',
  'hsd-mark-sel': 'HSD: markpoint 26 selected, steerpoint 3 hollow',
  'hsd-mark-30': 'HSD (30 NM, depressed): markpoint 26 selected',
  'hsd-hud-marked': 'HSD: markpoint 26 stored 4 NM ahead (cyan X)',
  'hsd-hud-sel': 'HSD: markpoint 26 selected, 4 NM ahead, steerpoint 3 hollow',
  'hsd-hud-30': 'HSD (30 NM, depressed): markpoint 26 selected, 4 NM ahead',
  'hsd-ref-tgt': 'HSD (15 NM, depressed): steerpoint 4, the target, selected ahead',
  'hsd-ref-junction': 'HSD: over the road junction, steerpoint 4 ahead',
  'hsd-ref-vip': 'HSD (15 NM, depressed): initial point steerpoint 3 selected, drawn as a square',
  'hsd-nav-60': 'HSD (60 NM, depressed): route 1, steerpoint 2 selected ahead',
  'hsd-nav-30': 'HSD (30 NM, depressed): steerpoints 3 and 4 beyond the edge',
  'hsd-nav-120': 'HSD (120 NM, depressed): the whole route, steerpoint 2 selected',
  'hsd-nav-cntl': 'HSD Control page 1: NAV1 on',
  'hsd-nav-cntl-off': 'HSD Control page 1: NAV1 off, route 1 not drawn',
  'hsd-nav-cen': 'HSD (80 NM, centered): the whole route, steerpoint 2 selected ahead',
  'hsd-nav-cntl-norings': 'HSD Control page 1: RINGS off, range rings not drawn',
  'hsd-nav-120-3': 'HSD (120 NM, depressed): steerpoint 3 selected, on the innermost ring',
  'hsd-bull-off': 'HSD (60 NM, depressed): CAP route, steerpoint 2 selected, bullseye off',
  'hsd-bull-on': 'HSD: bullseye on, the symbol and the ownship at bullseye 230, 31 at the lower left',
  'hsd-bull-soi': 'HSD SOI: the HSD cursor on the ownship, its bullseye 230, 31 at the right',
  'hsd-bull-free': 'HSD SOI: the HSD cursor slewed by hand',
  'hsd-bull-call': 'HSD SOI: the HSD cursor on the called group at bullseye 135, 22',
};

/**
 * The HSD cursor slewed by hand (`hsd-bull-free`) from the ownship onto the called group, for the procedure's `slew`
 * (page units). `page` redraws the free page with the cursor at a point, so its bearing and range follow it.
 */
export const HSD_BULL_SLEW = {
  start: local(at(BULL_ON, HSD_BULL.jet)), target: local(at(BULL_ON, HSD_BULL.call)), reach: mmv(9), speed: mmv(140),
  box: [...local([BOX.x0 + 10, BOX.y0 + 10]), ...local([BOX.x1 - 10, BOX.y1 - 10])] as [number, number, number, number],
  page: (cur: [number, number]) => hsd('hsd-bull-free', { ...BULL_ON, soi: true, free: true, cursor: mapOf(BULL_ON, pxOf(cur)) }),
};
/** Hint rings on the bullseye states: the symbol, the ownship's readout (pointer circle and bearing), the cursor's readout, the cursor at rest and the called group. */
export const HSD_BULL_SPOTS = {
  symbol: hsdSpot(BULL_ON, HSD_BULL.bull),
  ownship: hsdBox(108, 472, 160, 538),
  cursorReadout: hsdBox(482, 424, 546, 445),
  cursor: hsdSpot(BULL_ON, HSD_BULL.jet, 15),
  call: hsdSpot(BULL_ON, HSD_BULL.call, 15),
};
