import type { MfdDisplay } from '../types';
import { tracer } from '../trace.ts';
import { f, poly, w } from './mfd-had.ts';
import { AZ0, FRAME, PX_DEG, fcrBox, local, pad } from './mfd-fcr.ts';
import {
  BASE_STPT, BASE_TARGET, CONVOY, GM_OWN as OWN, GM_SCALE, GM_SECTOR, RADAR_VIEWS, ROAD_STPT, SCENES, SEA_STPT, SHIPS,
  gmPx, offJet, toGround, toPx, normFrame, type RadarViewId,
} from './gm-ground.ts';
import { FCR_DRIFT, SPT, bearingRange } from './mfd-hsd.ts';

/**
 * F-16C Fire Control Radar (FCR) ground map (GM) format, for the shared MFD (`mfd.ts`). Laid out on the guide's GM
 * figures (p. 437 GM mode, p. 443 Fixed Target Track, p. 223 the markpoint figures), which come from the same
 * square-on camera as the air-to-air format and the HSD, so they share the 660 px grid (screen centre 329.5, 330; 4.8
 * px/mm); values below are pixels on those images.
 *
 * Read off p. 437 and p. 443: the top row GM, the range-scale switching option (AUTO or MAN), the field of view (NORM),
 * OVRD and CNTL; the range scale with its arrows, A6 (azimuth scan) and EGM (processing) down the left; BARO, FZ (OSB 7),
 * SP (the snowplow, OSB 8), CZ (cursor zero, OSB 9, only once the cursor has been slewed) and TGT (the sighting point,
 * OSB 10) down the right; the format-select row SWAP, FCR, FLCS, TEST, DCLT; cyan elevation and azimuth scales and
 * the antenna carets. The crosshairs run the whole width and height of the picture through the acquisition cursor.
 * Range arcs (white) are drawn every quarter of the scale about the ownship, and the scanned sector is the picture's
 * edges at 30° to the horizontal from the bottom of the format (x 245 and 416.5, y 548). In Fixed Target Track (p. 443):
 * the map frozen and FZ highlighted, a solid diamond at the centre of the crosshairs, the cursor's latitude and
 * longitude at the top right, the bearing (magnetic) and slant range to the target at the lower left, and the ownship
 * (an X) where it lies in relation to the map.
 *
 * Also the expanded fields of view (EXP, DBS1, DBS2; pp. 438–441: the crosshairs fixed at the centre, the ¼ NM scale
 * and the situation awareness cue), the mode menu (p. 400), GMT with its moving target squares (pp. 445–447) and SEA
 * (p. 448).
 *
 * The scenes are `gm-ground.ts`'s. The pictures are illustrations (`scripts/three/radar-ground.ts`), not copies of the
 * guide's.
 */
const PX = 4.8;
const { mm } = tracer(PX);
type Page = MfdDisplay['pages'][number];
type P = [number, number];

export { GM_SCALE, gmPx };

const FT_NM = 6076.12;
const MIDDLE: P = [329.5, 330];

/** The markpoint's landmark, the southern runway's midpoint, and where the crosshairs start (as the sim leaves them is not shown by the guide: illustrative). */
export const GM_TARGET = gmPx(SPT.mark);
export const GM_START: P = [396, 248];
/** In a position fix the crosshairs start on the selected steerpoint where the drifted INS puts it. */
export const GM_FIX_START = gmPx(FCR_DRIFT);

/** Latitude or longitude in the format's DD° MM.MMM style (minutes unpadded, as p. 443 shows 37° 2.383). */
const dm = (deg: number, pos: string, neg: string, padDeg: number) => {
  const a = Math.abs(deg), d = Math.floor(a);
  let m = +((a - d) * 60).toFixed(3), dd = d;
  if (m >= 60) { m = 0; dd += 1; }
  return `${String(dd).padStart(padDeg, ' ')}° ${m.toFixed(3)} ${deg >= 0 ? pos : neg}`;
};
const coords = (g: P, [lat0, lon0]: P) => [dm(lat0 + g[1] / 60, 'N', 'S', 2), dm(lon0 + g[0] / (60 * Math.cos((lat0 * Math.PI) / 180)), 'E', 'W', 2)];

interface GmState {
  soi: boolean;
  /** The crosshairs (format px), or `free` while the procedure slews them. */
  cursor: P | 'free';
  /** Cursor slews accumulated (the CZ option shows). */
  cz?: boolean;
  /** Fixed or ground moving target track: the map frozen, FZ highlighted, the diamond, coordinates, bearing and range. */
  hold?: boolean;
  /** Where the selected steerpoint is, as the INS places it (ground NM): steerpoint 3 unless given. */
  stpt?: P;
  /** The INS position error (ground NM): the FTT coordinates are where the INS puts the held point, off by this. */
  insError?: P;
  /** The radar picture and its geometry: the markpoint scene's whole map unless given. */
  view?: RadarViewId;
  mode?: 'GM' | 'GMT' | 'SEA';
  fov?: 'NORM' | 'EXP' | 'DBS1' | 'DBS2';
  /** The moving target squares show. */
  movers?: boolean;
  /** The mode menu page, with `mode` the one in use. */
  menu?: boolean;
  /** Automatic range scale switching, rather than manual. */
  auto?: boolean;
  /** Snowplow on: the SP option highlighted. */
  snowplow?: boolean;
  /** The map frozen with nothing designated. */
  freeze?: boolean;
  /** The FCR control page and its settings. */
  cntl?: { mtr: 'LO' | 'HI'; history: 1 | 2 };
}

const RANGE_ARROWS = poly([[129, 192], [145, 208], [113, 208]], true) + poly([[113, 237], [145, 237], [129, 254]], true);
/** Range arcs every quarter of the scale about the ownship, in the picture's box, inside the scanned sector. */
const ARCS = (() => {
  const t = Math.tan(Math.PI / 6), inside = ([x, y]: P) => x >= 111 && x <= 551 && y >= 108.5 && y <= 528 && y <= GM_SECTOR.bottom - (GM_SECTOR.left - x) * t && y <= GM_SECTOR.bottom - (x - GM_SECTOR.right) * t;
  let d = '';
  for (const r of [110.25, 220.5, 330.75]) {
    let pen = false;
    for (let a = -90; a <= 90; a += 0.5) {
      const p: P = [OWN[0] + r * Math.sin((a * Math.PI) / 180), OWN[1] - r * Math.cos((a * Math.PI) / 180)];
      if (inside(p)) { d += `${pen ? 'L' : 'M'}${f(mm(p[0] - 329.5))} ${f(mm(p[1] - 330))}`; pen = true; } else pen = false;
    }
  }
  return d;
})();
/** Expansion cues: ticks on the crosshairs at the edges of the patch EXP would show, a quarter of the range scale across. */
const CUES = (() => {
  const h = f(mm(441 / 8)), t = f(mm(6));
  return `M${-h} ${-t}V${t}M${h} ${-t}V${t}M${-t} ${-h}H${t}M${-t} ${h}H${t}`;
})();
/** Moving target indicators, solid squares. */
const squares = (at: P[]) => at.map(([x, y]) => poly([[x - 4, y - 4], [x + 4, y - 4], [x + 4, y + 4], [x - 4, y + 4]], true)).join('');
const formatRow = () => [w('SWAP', 186, 538.5), w('FCR', 259, 538.5, undefined, true), w('FLCS', 332, 538.5), w('TEST', 405, 538.5), w('DCLT', 477.5, 538.5)];

function modeMenu(id: string, s: GmState): Page {
  const mode = s.mode ?? 'GM';
  const words: Page['words'] = [
    w(mode, 185.5, 117.5), w('NORM', 332, 117.5), w('OVRD', 405, 117.5),
    w('CRM', 112.5, 188, 'start'), w('ACM', 112.5, 258, 'start'),
    ...(['GM', 'GMT', 'SEA', 'BCN', 'STBY'] as const).map((t, i) => w(t, 551.5, 188 + i * 70, 'end', t === mode)),
    ...formatRow(),
  ];
  return { id, words, fine: s.soi ? FRAME : '' };
}

/** The control page's options down both sides (p. 402 figure). */
function controlPage(id: string, s: GmState, { mtr, history }: NonNullable<GmState['cntl']>): Page {
  const option = (label: string, value: string, row: number, right = false) => [label, value].map((t, i) =>
    w(t, right ? 551.5 : 112.5, 180 + row * 70 + i * 17, right ? 'end' : 'start'));
  const words: Page['words'] = [
    w(s.mode ?? 'GM', 185.5, 117.5), w('NORM', 332, 117.5), w('OVRD', 405, 117.5), w('CNTL', 477, 117.5),
    ...option('MTR', mtr, 0), ...option('ALT TRK', 'OFF', 1), ...option('TGT HIS', String(history), 2), ...option('LVL', '0', 3),
    ...option('CHAN', '1', 0, true), ...option('MK INT', '1', 1, true), ...option('BAND', 'WIDE', 2, true), ...option('BCN DLY', '0:0', 3, true), ...option('PM', 'OFF', 4, true),
    ...formatRow(),
  ];
  return { id, words, fine: s.soi ? FRAME : '' };
}

/** The crosshairs: the vertical line over the whole height of the picture (it follows the cursor sideways) and the horizontal over its width (up and down). */
const V_LINE = `M0 ${f(mm(108.5 - 330))}V${f(mm(548 - 330))}`;
const H_LINE = `M${f(mm(110.5 - 329.5))} 0H${f(mm(551.5 - 329.5))}`;
/** Aircraft reference symbol (the W) with the steering line toward the selected steerpoint (the AA format's, p. 394). */
const refSymbol = (rel: number) => {
  const sx = 133.5 + Math.max(-21, Math.min(21, rel));
  return poly([[112, 515], [122, 515], [128, 527], [133.5, 515], [139, 527], [144.5, 515], [155, 515]]) + poly([[sx, 503], [sx, 539]]);
};

function gm(id: string, s: GmState): Page {
  if (s.menu) return modeMenu(id, s);
  if (s.cntl) return controlPage(id, s, s.cntl);
  const viewId = s.view ?? 'gm-map', view = RADAR_VIEWS[viewId], scene = SCENES[view.scene];
  const mode = s.mode ?? 'GM', fov = s.fov ?? 'NORM', expanded = fov !== 'NORM', panned = view.over > 1;
  const stpt = s.stpt ?? SPT[3], jet = scene.jet as P;
  const at = s.cursor === 'free' ? null : s.cursor;
  const ground = at && toGround(view, at);
  const words: Page['words'] = [
    w(mode, 185.5, 117.5), w(s.auto ? 'AUTO' : 'MAN', 258.5, 117.5), w(fov, 332, 117.5), w('OVRD', 405, 117.5), w('CNTL', 477, 117.5),
    w(String(scene.scale), 128.5, 223),
    w('A', 117.5, 321), w('6', 117.5, 341),
    ...(mode === 'GMT' ? [w('MAP', 128.5, 401)] : [w('E', 117.5, 389), w('G', 117.5, 408.5), w('M', 117.5, 428)]),
    ...['B', 'A', 'R', 'O'].map((ch, i) => w(ch, 551.5, 160 + i * 17.5, 'end')),
    w('FZ', 551.5, 258, 'end', s.hold || s.freeze), w('SP', 551.5, 328, 'end', s.snowplow),
    ...(s.cz ? ['C', 'Z'].map((ch, i) => w(ch, 551.5, 387 + i * 17, 'end')) : []),
    ...['T', 'G', 'T'].map((ch, i) => w(ch, 551.5, 437 + i * 18, 'end')),
    ...formatRow(),
  ];
  let marks = RANGE_ARROWS + (mode === 'GMT' ? poly([[129, 372], [145, 388], [113, 388]], true) + poly([[113, 415], [145, 415], [129, 432]], true) : '');
  let fills = '';
  const cyan: string[] = [];
  // Elevation scale (cyan): ticks every 10°, the caret at the antenna's depression, which follows the cursor's range down to the ground (flat earth).
  const sight = ground ? bearingRange(jet, ground) : { brg: scene.heading, nm: 4 };
  const el = -Math.min(60, (Math.atan2(scene.agl / FT_NM, Math.max(sight.nm, 0.5)) * 180) / Math.PI);
  for (const k of [-3, -2, -1, 1, 2, 3]) cyan.push(poly([[149, 327.5 - k * 36.5], [163, 327.5 - k * 36.5]]));
  const ey = 327.5 - el * 3.65;
  cyan.push(poly([[149, 327.5], [167, 327.5]]), poly([[136, ey], [147, ey]]) + poly([[147.5, ey - 5.5], [147.5, ey + 5.5]]));
  // Azimuth scale (cyan here, p. 437): ticks every 10°, the antenna caret under the cursor's azimuth.
  for (const k of [-3, -2, -1, 1, 2, 3]) cyan.push(poly([[AZ0 + k * 36.75, 507], [AZ0 + k * 36.75, 522]]));
  cyan.push(poly([[AZ0, 502], [AZ0, 522]]));
  const offNose = (brg: number) => ((brg - scene.heading + 540) % 360) - 180;
  const ax = AZ0 + (ground ? offNose(sight.brg) : 0) * PX_DEG;
  cyan.push(poly([[ax - 5, 527], [ax + 5, 527]]) + poly([[ax, 527], [ax, 540]]));
  // The steering line on the aircraft reference symbol leans toward the selected steerpoint.
  cyan.push(refSymbol(offNose(bearingRange(jet, stpt).brg)));

  const page: Page = { id, words, fine: (s.soi ? FRAME : '') + (expanded ? '' : ARCS), video: `world:${viewId}`, paths: [{ d: cyan.join(''), c: 'cyan' }] };
  if (!s.soi) words.push(w('NOT SOI', 331, 160));
  const movers = s.movers ? CONVOY.map(g => toPx(view, g)) : [];
  if (expanded) {
    // The crosshairs stay at the centre: slewing moves the patch under them.
    marks += V_LINE + H_LINE;
    const quarter = view.pxNm / 4;
    marks += poly([[134, 147], [134, 139], [134 + quarter, 139], [134 + quarter, 147]]);
    const [sx, sy] = toPx(normFrame(view.scene), toGround(view, at ?? MIDDLE));
    marks += poly([[sx - 7, sy], [sx + 7, sy]]) + poly([[sx, sy - 7], [sx, sy + 7]]);
    if (panned) Object.assign(page, { pan: true, videoScale: view.over, cursor: { d: '', at: at ? local(at) : [0, 0] } });
    // The squares go with the picture, so that they pan with it. The fill is `MFD_COLOURS.white`.
    if (movers.length) page.scene = `<path d="${squares(movers)}" fill="#f2f3f7" stroke="none"/>`;
  } else {
    page.cursor = { d: CUES, at: at ? local(at) : [0, 0] };
    page.cursorX = { d: V_LINE, c: 'white' };
    page.cursorY = { d: H_LINE, c: 'white' };
    fills += squares(movers);
  }
  // The cursor's bearing (° magnetic) and range from the selected steerpoint.
  const frozen = s.hold || s.freeze;
  if (ground && !frozen) {
    const b = bearingRange(stpt, ground);
    // Dead on the steerpoint there is no bearing to speak of: the nose's is shown.
    const brg = b.nm < 0.05 ? scene.heading : b.brg;
    words.push(w(`${pad(Math.round(brg) % 360, 3)} ${pad(Math.round(b.nm), 2)}`, 112.5, 480, 'start'));
  }
  if (frozen && at && ground) {
    const slant = Math.hypot(sight.nm, scene.agl / FT_NM);
    // On the runway midpoint the held point is the HUD mark's: the MARK page's coordinates (N 35°43.938', E 037°06.246').
    const [lat, lon] = s.insError ? coords([ground[0] - s.insError[0], ground[1] - s.insError[1]], scene.origin as P)
      : viewId === 'gm-map' && at === GM_TARGET ? ['35° 43.938 N', '37° 6.246 E'] : coords(ground, scene.origin as P);
    words.push(w(lat, 526, 152, 'end'), w(lon, 526, 170, 'end'), w(`${pad(Math.round(sight.brg), 3)}°`, 160, 492, 'start'), w(`${slant.toFixed(1)} NM`, 160, 510, 'start'));
    // A track's solid diamond at the centre of the crosshairs, and the ownship where it lies on the map, pinned to the edge when off it:
    // a circle with a tick on the whole map (p. 442), an X on an expanded view (p. 443).
    const [x, y] = panned ? MIDDLE : at;
    if (s.hold) fills += poly([[x, y - 6], [x + 6, y], [x, y + 6], [x - 6, y]], true);
    const [px, py] = toPx(view, jet), [jx, jy] = panned ? [px - at[0] + MIDDLE[0], py - at[1] + MIDDLE[1]] : [px, py];
    const reach = Math.min(1, 214 / Math.max(Math.abs(jx - MIDDLE[0]), 1), 197 / Math.max(Math.abs(jy - MIDDLE[1]), 1));
    const [ox, oy] = [MIDDLE[0] + (jx - MIDDLE[0]) * reach, MIDDLE[1] + (jy - MIDDLE[1]) * reach];
    const cross = poly([[ox - 6, oy - 6], [ox + 6, oy + 6]]) + poly([[ox + 6, oy - 6], [ox - 6, oy + 6]]);
    const ring = poly(Array.from({ length: 16 }, (_, k): P => [ox + 6 * Math.cos((k * Math.PI) / 8), oy + 6 * Math.sin((k * Math.PI) / 8)]), true) + poly([[ox, oy - 6], [ox, oy - 13]]);
    page.paths!.push({ d: expanded ? cross : ring, c: 'white' });
  }
  return Object.assign(page, { marks, fills });
}

/** A state's crosshairs on a ground point of its view. */
const on = (view: RadarViewId, g: P) => toPx(RADAR_VIEWS[view], g);
const base = { stpt: BASE_STPT }, road = { stpt: ROAD_STPT }, ships = { stpt: SEA_STPT };
const SHIP = SHIPS[0].at;

export const GM_STATES = {
  'gm-not-soi': { soi: false, cursor: GM_START },
  'gm': { soi: true, cursor: GM_START },
  'gm-free': { soi: true, cursor: 'free', cz: true },
  'gm-on': { soi: true, cursor: GM_TARGET, cz: true },
  'gm-ftt': { soi: true, cursor: GM_TARGET, cz: true, hold: true },
  'gm-fix-not-soi': { soi: false, cursor: GM_FIX_START, stpt: FCR_DRIFT },
  'gm-fix': { soi: true, cursor: GM_FIX_START, stpt: FCR_DRIFT },
  'gm-fix-free': { soi: true, cursor: 'free', cz: true, stpt: FCR_DRIFT },
  'gm-fix-on': { soi: true, cursor: GM_TARGET, cz: true, stpt: FCR_DRIFT },
  'gm-fix-ftt': { soi: true, cursor: GM_TARGET, cz: true, hold: true, stpt: FCR_DRIFT, insError: FCR_DRIFT },
  'gm-fix-done': { soi: true, cursor: GM_TARGET, hold: true, stpt: SPT.mark },

  'gx-not-soi': { ...base, view: 'gx-far', auto: true, soi: false, cursor: on('gx-far', BASE_STPT) },
  'gx-far': { ...base, view: 'gx-far', auto: true, soi: true, cursor: on('gx-far', BASE_STPT) },
  'gx-sp': { ...base, view: 'gx-map', soi: true, snowplow: true, cursor: on('gx-map', offJet('strike', 0, 5)) },
  'gx-fz': { ...base, view: 'gx-map', soi: true, freeze: true, cursor: on('gx-map', BASE_STPT) },
  'gx': { ...base, view: 'gx-map', soi: true, cursor: on('gx-map', BASE_STPT) },
  'gx-exp': { ...base, view: 'gx-exp', fov: 'EXP', soi: true, cursor: MIDDLE },
  'gx-dbs1': { ...base, view: 'gx-dbs1', fov: 'DBS1', soi: true, cursor: MIDDLE },
  'gx-dbs2': { ...base, view: 'gx-dbs2', fov: 'DBS2', soi: true, cursor: MIDDLE },
  'gx-dbs2-free': { ...base, view: 'gx-dbs2', fov: 'DBS2', soi: true, cursor: 'free', cz: true },
  'gx-dbs2-on': { ...base, view: 'gx-dbs2', fov: 'DBS2', soi: true, cursor: on('gx-dbs2', BASE_TARGET), cz: true },
  'gx-ftt': { ...base, view: 'gx-dbs2', fov: 'DBS2', soi: true, cursor: on('gx-dbs2', BASE_TARGET), cz: true, hold: true },
  'gx-done': { ...base, view: 'gx-map', soi: true, cursor: on('gx-map', BASE_TARGET), cz: true },

  'gt-not-soi': { ...road, soi: false, cursor: on('gm-map', ROAD_STPT) },
  'gt-gm': { ...road, soi: true, cursor: on('gm-map', ROAD_STPT) },
  'gt-menu': { soi: true, cursor: MIDDLE, menu: true },
  'gt': { ...road, mode: 'GMT', soi: true, cursor: on('gm-map', ROAD_STPT), movers: true },
  'gt-cntl': { mode: 'GMT', soi: true, cursor: MIDDLE, cntl: { mtr: 'LO', history: 1 } },
  'gt-cntl-hi': { mode: 'GMT', soi: true, cursor: MIDDLE, cntl: { mtr: 'HI', history: 1 } },
  'gt-cntl-his': { mode: 'GMT', soi: true, cursor: MIDDLE, cntl: { mtr: 'LO', history: 2 } },
  'gt-exp': { ...road, mode: 'GMT', view: 'gt-exp', fov: 'EXP', soi: true, cursor: on('gt-exp', ROAD_STPT), movers: true },
  'gt-exp-free': { ...road, mode: 'GMT', view: 'gt-exp', fov: 'EXP', soi: true, cursor: 'free', cz: true, movers: true },
  'gt-exp-on': { ...road, mode: 'GMT', view: 'gt-exp', fov: 'EXP', soi: true, cursor: on('gt-exp', CONVOY[0]), cz: true, movers: true },
  'gt-track': { ...road, mode: 'GMT', view: 'gt-exp', fov: 'EXP', soi: true, cursor: on('gt-exp', CONVOY[0]), cz: true, hold: true },

  'se-not-soi': { ...ships, view: 'se-gm', soi: false, cursor: on('se-gm', SEA_STPT) },
  'se-gm': { ...ships, view: 'se-gm', soi: true, cursor: on('se-gm', SEA_STPT) },
  'se-menu': { soi: true, cursor: MIDDLE, menu: true },
  'se': { ...ships, mode: 'SEA', view: 'se-map', soi: true, cursor: on('se-map', SEA_STPT) },
  'se-free': { ...ships, mode: 'SEA', view: 'se-map', soi: true, cursor: 'free', cz: true },
  'se-on': { ...ships, mode: 'SEA', view: 'se-map', soi: true, cursor: on('se-map', SHIP), cz: true },
  'se-exp': { ...ships, mode: 'SEA', view: 'se-exp', fov: 'EXP', soi: true, cursor: MIDDLE, cz: true },
  'se-ftt': { ...ships, mode: 'SEA', view: 'se-exp', fov: 'EXP', soi: true, cursor: MIDDLE, cz: true, hold: true },
} satisfies Record<string, GmState>;
export const gmPages: Page[] = Object.entries(GM_STATES).map(([id, s]) => gm(id, s as GmState));
export const gmPageLabels: Record<keyof typeof GM_STATES, string> = {
  'gm-not-soi': 'FCR ground map (GM, 10 NM), not SOI',
  'gm': 'FCR ground map: SOI, crosshairs not slewed',
  'gm-free': 'FCR ground map: crosshairs being slewed (CZ shown)',
  'gm-on': 'FCR ground map: crosshairs on the runway midpoint',
  'gm-ftt': 'FCR ground map: Fixed Target Track on the runway midpoint (FZ, diamond)',
  'gm-fix-not-soi': 'FCR ground map, not SOI: crosshairs on the drifted steerpoint',
  'gm-fix': 'FCR ground map: SOI, crosshairs on the drifted steerpoint',
  'gm-fix-free': 'FCR ground map: crosshairs being slewed for a position fix',
  'gm-fix-on': 'FCR ground map: crosshairs on the runway midpoint (position fix)',
  'gm-fix-ftt': 'FCR ground map: Fixed Target Track on the runway midpoint (position fix)',
  'gm-fix-done': 'FCR ground map: position fix accepted, the steerpoint on the runway midpoint',
  'gx-not-soi': 'FCR ground map of the air base off the nose on the 20 NM scale, not SOI',
  'gx-far': 'FCR ground map on the 20 NM scale, automatic range switching',
  'gx-sp': 'FCR ground map in Snowplow: the crosshairs straight ahead at half range',
  'gx-fz': 'FCR ground map frozen: FZ highlighted, coordinates and the ownship shown',
  'gx': 'FCR ground map of the air base off the nose, expansion cues round the crosshairs',
  'gx-exp': 'FCR ground map, expanded view (EXP) of the air base',
  'gx-dbs1': 'FCR DBS1: the air base sharpened',
  'gx-dbs2': 'FCR DBS2: the parked aircraft as separate returns',
  'gx-dbs2-free': 'FCR DBS2: the patch being slewed under the crosshairs',
  'gx-dbs2-on': 'FCR DBS2: crosshairs on a parked aircraft',
  'gx-ftt': 'FCR DBS2 in Fixed Target Track on a parked aircraft',
  'gx-done': 'FCR ground map back in NORM, crosshairs on the aircraft',
  'gt-not-soi': 'FCR ground map of the highway, not SOI',
  'gt-gm': 'FCR ground map of the highway',
  'gt-menu': 'FCR mode menu, GM in use',
  'gt': 'FCR ground moving target: a convoy on the highway',
  'gt-cntl': 'FCR control page: moving target rejection LO, target history 1',
  'gt-cntl-hi': 'FCR control page: moving target rejection HI',
  'gt-cntl-his': 'FCR control page: moving target rejection LO, target history 2',
  'gt-exp': 'FCR GMT, expanded view: five moving targets',
  'gt-exp-free': 'FCR GMT EXP: the patch being slewed under the crosshairs',
  'gt-exp-on': 'FCR GMT EXP: crosshairs on the lead vehicle',
  'gt-track': 'FCR Ground Moving Target Track on the lead vehicle',
  'se-not-soi': 'FCR ground map over the sea, not SOI',
  'se-gm': 'FCR ground map over the sea, with sea clutter',
  'se-menu': 'FCR mode menu, GM in use',
  'se': 'FCR sea mode: ships and the coast',
  'se-free': 'FCR sea mode: crosshairs being slewed',
  'se-on': 'FCR sea mode: crosshairs on a ship',
  'se-exp': 'FCR sea mode, expanded view of the ship',
  'se-ftt': 'FCR sea mode in Fixed Target Track on the ship',
};
/** A slew of an expanded patch under the fixed crosshairs, from its centre onto a ground point. */
const patchSlew = (view: RadarViewId, g: P) => ({
  start: [0, 0] as [number, number], target: local(on(view, g)) as [number, number],
  reach: f(mm(9)), speed: f(mm(90)), box: [f(mm(-118)), f(mm(-118)), f(mm(118)), f(mm(118))] as [number, number, number, number],
});
export const GX_SLEW = patchSlew('gx-dbs2', BASE_TARGET);
export const GT_SLEW = patchSlew('gt-exp', CONVOY[0]);
export const SE_SLEW = {
  start: local(on('se-map', SEA_STPT)) as [number, number], target: local(on('se-map', SHIP)) as [number, number], reach: f(mm(7)), speed: f(mm(90)),
  box: [...local([125, 125]), ...local([537, 520])] as [number, number, number, number],
};
/** A hint box round a ground point of a view. */
export const viewSpot = (view: RadarViewId, g: P, r = 14) => { const [x, y] = on(view, g); return fcrBox(x - r, y - r, x + r, y + r); };
/** The crosshairs' slew from the drifted steerpoint onto the runway midpoint. */
export const GM_FIX_SLEW = {
  start: local(GM_FIX_START), target: local(GM_TARGET), reach: f(mm(9)), speed: f(mm(140)),
  box: [...local([125, 125]), ...local([537, 520])] as [number, number, number, number],
};
/** The crosshairs' slew from where they start onto the runway midpoint. */
export const GM_SLEW = {
  start: local(GM_START), target: local(GM_TARGET), reach: f(mm(9)), speed: f(mm(140)),
  box: [...local([125, 125]), ...local([537, 520])] as [number, number, number, number],
};
/** A hint box round a point on the map (format px). */
export const gmBox = fcrBox;
/** A hint box round a ground point of the scene (NM east, north of the runway midpoint). */
export const gmSpot = (g: P, r = 14) => { const [x, y] = gmPx(g); return fcrBox(x - r, y - r, x + r, y + r); };
