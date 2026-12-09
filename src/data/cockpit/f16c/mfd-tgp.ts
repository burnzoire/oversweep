import type { MfdDisplay } from '../types';
import { tracer } from '../trace.ts';
import { FRAME, hadBottom } from './mfd-had.ts';
import { TGP_VIDEO_RUNWAY, TGP_VIDEO_SA11, TGP_VIDEO_SA6, TGP_VIDEO_STPT } from './tgp-video.ts';
import { IR, underIn, TGP_IR_B, TGP_IR_T } from './maverick-video.ts';
import { BASE_TARGET, SCENES } from './gm-ground.ts';
import { bearingRange } from './mfd-hsd.ts';
import { FOV, GLASS, STEERPOINT, TARGET, VEHICLES, jetAt, laserSpot, podPoint, skyScene, tgpScene, type P3, type PodView, type SceneOptions, type Sensor } from './tgp-scene.ts';

/**
 * F-16C Targeting Pod (TGP) MFD format, A-G mode, for the shared MFD (`mfd.ts`). Traced from the guide's p. 495
 * image (660 x 660 px, same square-on camera as the p. 122 MFD and the HAD images: screen centre 329.5, 330;
 * 4.8 px/mm). It shows the pod in Slave mode (large line-of-sight crosshairs, no track mode word: p. 497 items 16,
 * 29), which is what it does when another sensor owns the system point of interest (SPI), so it is drawn that way.
 *
 * The sensor video is a modelled scene per SPI (`tgp-video.ts`), not traced from the guide. The coordinate block, HQ, radar altitude, meterstick, range
 * and time to go are drawn smaller than the format's words, as p. 495 shows them (about three quarters size).
 * Values per state are the scenario's: the SPI's position (the selected steerpoint, then the HTS-designated SA-6
 * or SA-11), slant range E (estimated) and a meterstick scaled from p. 495's (62 m at 2.4 NM) by range. The
 * coordinate confidence word (HQ) is shown only for the steerpoint; for an HTS SPI it is left blank (assumed:
 * p. 496 blanks it for poor quality). TOT (laser-guided bombs only, p. 498 item 24) is left out.
 */
const PX = 4.8;
const { mm } = tracer(PX);
const SC: [number, number] = [329.5, 330];
type Page = MfdDisplay['pages'][number];
type Word = Page['words'][number];
const w = (t: string, x: number, y: number, a?: Word['a'], inv?: boolean, s?: number): Word =>
  ({ t, at: [mm(x - SC[0]), mm(y - SC[1])], ...(a ? { a } : {}), ...(inv ? { inv } : {}), ...(s ? { s } : {}) });
const SMALL = 0.75;
const sm = (t: string, x: number, y: number, a: Word['a']) => w(t, x, y, a, false, SMALL);
type P = [number, number];
const q = ([x, y]: P) => `${+mm(x - SC[0]).toFixed(3)} ${+mm(y - SC[1]).toFixed(3)}`;
const poly = (pts: P[], close = false) => `M${pts.map(q).join('L')}${close ? 'Z' : ''}`;

/** Letters stacked beside an OSB (p. 495: LST, MT on the left; NT, SP, CZ, TGT on the right), 17 px apart. */
const stack = (t: string, x: number, y: number) => [...t].map((ch, k) => w(ch, x, y + (k - (t.length - 1) / 2) * 17));
/** Line-of-sight crosshairs (large: Slave), centre 332.5, 327.5, arms out to 98 px with a 10 px gap. */
const X: P = [332.5, 327.5];
const CROSS = poly([[X[0] - 98, X[1]], [X[0] - 10, X[1]]]) + poly([[X[0] + 10, X[1]], [X[0] + 98, X[1]]]) +
  poly([[X[0], X[1] - 98], [X[0], X[1] - 10]]) + poly([[X[0], X[1] + 10], [X[0], X[1] + 98]]);
/** Small crosshairs: the pod in a track mode (p. 497 item 16). The guide gives no image of them here; their size is assumed. */
const CROSS_SMALL = poly([[X[0] - 34, X[1]], [X[0] - 6, X[1]]]) + poly([[X[0] + 6, X[1]], [X[0] + 34, X[1]]]) +
  poly([[X[0], X[1] - 34], [X[0], X[1] - 6]]) + poly([[X[0], X[1] + 6], [X[0], X[1] + 34]]);
/** Point track box about the tracked target (p. 498 image, item 27), scaled from that image to about 76 px square. */
const TRACK_BOX = poly([[X[0] - 38, X[1] - 38], [X[0] + 38, X[1] - 38], [X[0] + 38, X[1] + 38], [X[0] - 38, X[1] + 38]], true);
/** Field-of-view brackets (WIDE): corners at x 276/388.5, y 272.5/383.5, arms 22 px. */
const BRACKETS = ([[276, 272.5, 1, 1], [388.5, 272.5, -1, 1], [276, 383.5, 1, -1], [388.5, 383.5, -1, -1]] as const)
  .map(([x, y, sx, sy]) => poly([[x + sx * 22, y], [x, y], [x, y + sy * 22]])).join('');
/** `points` of the north cue turned to show north when looking along `look`; as drawn it is for looking east. */
const turned = (points: P[], look = 90): P[] => {
  const a = ((90 - look) * Math.PI) / 180, [cx, cy] = [440, 172.5];
  return points.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
};
/** North-pointing cue (p. 495 item 9): a line with the arrowhead on the north end, a bow-tie across it. */
const northCue = (look?: number) => ({
  marks: poly(turned([[409, 172.5], [472.5, 172.5]], look)) + poly(turned([[434, 163], [449, 182], [449, 163], [434, 182]], look), true),
  fill: poly(turned([[407.5, 172.5], [417, 167.5], [417, 177.5]], look), true),
});
const { marks: NORTH, fill: NORTH_FILL } = northCue();
/** Aircraft reference symbol, cyan (as on p. 495; the same symbol as the DTE page's, p. 127 item 16). */
const ARS = poly([[114.5, 503], [114.5, 539]]) + poly([[112, 515], [122, 515], [128, 527], [133.5, 515], [139, 527], [144.5, 515], [155, 515]]);

/** The XR field-of-view indicator, inboard of the right-hand labels (p. 493). */
const xrWord = (t: string, blink = false): Word => ({ ...w(t, 510, 303, 'end'), blink });

type Spi = { lat: string; lon: string; elv: string; hq: boolean; video?: string; narrow?: boolean; /** Extended range zoom: the picture three times larger. */ xr?: boolean; /** The bearing the pod looks along, where the north cue is to be true. */ look?: number; cz?: boolean; altitude?: string } & (
  | { navigationPreview: true }
  | { navigationPreview?: false; range: string; meter: string; ttg: string }
);
const SPI: Record<string, Spi> = {
  stpt: { lat: '036:25.012', lon: '037:14.986', elv: '+1320', hq: true, range: 'E17.4', meter: '450', ttg: '002:08', video: TGP_VIDEO_STPT },
  sa6: { lat: '036:26.214', lon: '037:07.692', elv: '+1442', hq: false, range: 'E20.1', meter: '519', ttg: '002:28', video: TGP_VIDEO_SA6 },
  sa6Near: { lat: '036:32.200', lon: '037:00.740', elv: '+1442', hq: false, range: 'E17.4', meter: '450', ttg: '002:08', video: TGP_VIDEO_SA6 },
  sa11: { lat: '036:58.031', lon: '037:21.874', elv: '+1680', hq: false, range: 'E50.1', meter: '1294', ttg: '006:08', video: TGP_VIDEO_SA11 },
  sa11Near: { lat: '036:58.031', lon: '037:21.874', elv: '+1680', hq: false, range: 'E44.1', meter: '1139', ttg: '005:24', video: TGP_VIDEO_SA11 },
  sa11Track: { lat: '036:58.044', lon: '037:21.851', elv: '+1674', hq: false, range: 'T44.0', meter: '1137', ttg: '005:24', video: TGP_VIDEO_SA11 },
};
/**
 * With the AGM-65 selected (guide p. 679 image): NARO, the stations along the bottom with the Missile Boresight
 * Correlator's letter over the next one (as on the WPN format), and a picture larger than the glass that the pod
 * slews (`at`, page mm, the picture's offset under the crosshairs). Placed from the p. 679 image by its SWAP and TGP
 * labels (1.56 grid px per image px).
 */
/** `cz`: the Navigation cursor has been slewed, so CZ shows at OSB 9 (p. 341: it goes out once the slews are zeroed). */
interface Mav { mbc: string; next: '3' | '7'; at: [number, number]; k: number; cz?: boolean }
function tgp(id: string, spi: Spi, soi: boolean, track = false, mav?: Mav): Page {
  // CZ shows only while a slew is in.
  const showCz = !!(mav?.cz || spi.cz);
  const words: Word[] = [
    w('A-G', 186, 117.5), w('PTR', 258, 117.5), w(mav || spi.narrow ? 'NARO' : 'WIDE', 332, 117.5), w('OVRD', 405, 117.5), w('CNTL', 478, 117.5),
    sm(spi.lat, 180, 140, 'start'), sm(spi.lon, 180, 153.5, 'start'), sm(spi.elv, 272.5, 170, 'end'),
    ...(spi.hq ? [sm('HQ', 190, 181, 'start')] : []),
    w('1.0X', 332.5, 144), w('WHOT', 551.5, 186, 'end'), ...(spi.xr ? [xrWord('W-XR')] : []),
    ...stack('LST', 117, 185), ...stack('MT', 117, 330.5), ...stack('NT', 547, 259.5), ...stack('SP', 547, 330.5), ...(showCz ? stack('CZ', 547, 402.5) : []), ...stack('TGT', 547, 472),
    ...(spi.navigationPreview ? [] : [
      sm(spi.altitude ?? '18600', 531, 144, 'end'), sm(spi.meter, 441.5, 313.5, 'start'),
      sm(spi.range, 167.5, 511, 'start'), sm(spi.ttg, 520, 492.5, 'end'),
    ]),
    // In a track mode: tracking sensor and mode (p. 499 items 28-29) under the crosshairs, placed from the p. 498 image; blank in Slave.
    ...(track ? [sm('IR POINT', 344, 482, 'middle')] : []),
    ...(mav ? [w(mav.next === '3' ? mav.mbc : '', 174.5, 435.5), w('3', 174.5, 454.5), w(mav.next === '7' ? mav.mbc : '', 492, 432), w('7', 492, 451)].filter(x => x.t) : []),
    ...hadBottom('TGP'),
  ];
  return {
    id, words, marks: (track ? CROSS_SMALL + TRACK_BOX : CROSS) + (mav || spi.narrow || spi.xr ? '' : BRACKETS) + northCue(spi.look).marks, fills: northCue(spi.look).fill, fine: soi ? FRAME : '',
    paths: [{ d: ARS, c: 'cyan' }, ...(mav ? [{ d: STATION_BOX[mav.next], c: 'white' as const, pen: 'fine' as const }] : [])],
    ...(spi.video ? { video: spi.video } : {}),
    ...(spi.xr ? { videoScale: 3 } : {}),
    ...(mav ? { pan: true, videoScale: mav.k, cursor: { d: '', at: mav.at } } : {}),
  };
}
/** The next station's box (the p. 679 image highlights it). */
const STATION_BOX = { '3': poly([[167.5, 446], [181.5, 446], [181.5, 463], [167.5, 463]], true), '7': poly([[485, 442.5], [499, 442.5], [499, 459.5], [485, 459.5]], true) };
/** The page offset that puts point `p` of a picture under the pod's crosshairs. */
const at = (pic: { k: number }, p: readonly [number, number]): [number, number] => { const [x, y] = underIn(pic, X, p); return [mm(x), mm(y)]; };
/** The pod slewed by hand onto the chimney base (boresighting) and onto the lead T-72 (the handoff): about 3 s at full deflection. */
const podSlew = (pic: { k: number; spi: readonly [number, number]; aim: readonly [number, number] }) => {
  const start = at(pic, pic.spi), target = at(pic, pic.aim);
  return { start, target, reach: mm(7), speed: Math.max(mm(110), Math.hypot(target[0] - start[0], target[1] - start[1]) / 3), box: [mm(-1500), mm(-1500), mm(1500), mm(1500)] as [number, number, number, number] };
};
export const TGP_SLEW_B = { ...podSlew(IR.bTgp), what: 'chimney base' };
export const TGP_SLEW_T = { ...podSlew(IR.tTgp), what: 'tank' };
/** The AGM-65D scenario's steerpoints 3 (10 NM, the brickworks) and 5 (5 NM, the T-72s); meterstick for NARO (assumed a quarter of WIDE's). */
const STPT3: Spi = { lat: '036:21.840', lon: '037:04.215', elv: '+1210', hq: true, range: 'E10.0', meter: '65', ttg: '001:15', video: TGP_IR_B };
const STPT5: Spi = { lat: '036:33.106', lon: '037:09.874', elv: '+1355', hq: true, range: 'E5.0', meter: '32', ttg: '000:31', video: TGP_IR_T };
const PB = { at: at(IR.bTgp, IR.bTgp.spi), k: IR.bTgp.k }, PB1 = { at: at(IR.bTgp, IR.bTgp.aim), k: IR.bTgp.k };
const PT = { at: at(IR.tTgp, IR.tTgp.spi), k: IR.tTgp.k }, PT1 = { at: at(IR.tTgp, IR.tTgp.aim), k: IR.tTgp.k };
const tgpD: Page[] = [
  tgp('tgp-b', STPT3, false, false, { mbc: 'S', next: '3', ...PB }), tgp('tgp-b-soi', STPT3, true, false, { mbc: 'S', next: '3', ...PB }),
  tgp('tgp-b-soi-cz', STPT3, true, false, { mbc: 'S', next: '3', ...PB, cz: true }),
  tgp('tgp-b-on', STPT3, false, false, { mbc: 'S', next: '3', ...PB1, cz: true }), tgp('tgp-b-on7', STPT3, false, false, { mbc: 'S', next: '7', ...PB1, cz: true }),
  // Back to the TGP as SOI, still in Slave, before Cursor Zero; then the slew removed and the pod back on steerpoint 3.
  tgp('tgp-b-on7-soi', STPT3, true, false, { mbc: 'S', next: '7', ...PB1, cz: true }),
  tgp('tgp-b-cz', STPT3, true, false, { mbc: 'S', next: '7', ...PB }),
  // The shot starts from station 7, next after boresighting.
  tgp('tgp-t', STPT5, false, false, { mbc: 'S', next: '7', ...PT }), tgp('tgp-t-soi', STPT5, true, false, { mbc: 'S', next: '7', ...PT }),
  tgp('tgp-t-soi-cz', STPT5, true, false, { mbc: 'S', next: '7', ...PT, cz: true }),
  ...['1', '2', 'T', 'C'].map(l => tgp(`tgp-t-${l}`, STPT5, true, false, { mbc: l, next: '7', ...PT1, cz: true })),
  tgp('tgp-t-3', STPT5, true, false, { mbc: 'S', next: '3', ...PT1, cz: true }),
];
/** Block letters L, T, P and R for status words that flash (words cannot): 7 px wide, 10 high, from the top left, 10 px apart. */
const GLYPHS: Record<string, P[][]> = {
  L: [[[0, 0], [0, 10], [7, 10]]], T: [[[0, 0], [7, 0]], [[3.5, 0], [3.5, 10]]],
  P: [[[0, 10], [0, 0], [7, 0], [7, 5], [0, 5]]], R: [[[0, 10], [0, 0], [7, 0], [7, 5], [0, 5]], [[3, 5], [7, 10]]],
};
const glyph = (t: string, x: number, y: number) => [...t].map((c, i) => GLYPHS[c].map(line => poly(line.map(([u, v]) => [x + i * 10 + u, y + v] as P))).join('')).join('');
/* ------------------------------------------------------- GBU-12 laser delivery: pod pictures modelled in 3D (tgp-scene.ts) */

/**
 * The GBU-12 scenario: a fuel depot with its steerpoint on a road junction west of it, 10 NM ahead on a 030 track at
 * 13,700 ft above it, closing to 7.2 NM at the release (all illustrative). The pod starts slaved to the steerpoint in WIDE,
 * is slewed onto the bowser in the depot's yard and area-tracked, narrowed, and lases from the release. The picture is
 * drawn, so it is redrawn rather than panned except while slewing.
 */
const GB_HEADING = 30, GB_AGL = 13700, TRACK_OFFSET_FT = 600, KNOTS = 400;
/** A slewed picture is drawn over this many glasses, so its edge never comes under the crosshairs. */
const SLEW_SPAN = 2.6;
const NM_PER_S = KNOTS / 3600, RELEASE_NM = 5.2, HIT_S = 50, LASE_S = 12;
/** Seconds after the release when the trigger is pulled (12 s before the hit) and when the playback ends (4 s after it). */
export const GB_LASE_S = HIT_S - LASE_S, GB_STOP_S = HIT_S + 4;
/** The jet's range to the target in NM, `s` seconds after the release. */
export const gbRange = (s: number) => Math.max(0.1, +Math.abs(RELEASE_NM - NM_PER_S * s).toFixed(1));
/** The jet on its straight track `range` NM short of the target (negative once past it), passing 600 ft to one side so the pod never looks exactly straight down. */
const onTrack = (range: number): [number, number, number] => {
  const j = jetAt(TARGET, range, GB_HEADING, GB_AGL), h = (GB_HEADING * Math.PI) / 180;
  return [j[0] + Math.cos(h) * TRACK_OFFSET_FT, j[1] - Math.sin(h) * TRACK_OFFSET_FT, j[2]];
};
const JET_FAR = onTrack(10), JET_LOOK = onTrack(9), JET_LASE = onTrack(1.0), JET_PAST = onTrack(-1.2);
const VIEWS = {
  slave: { jet: JET_FAR, aim: STEERPOINT, fov: FOV.wide },
  wide: { jet: JET_FAR, aim: TARGET, fov: FOV.wide },
  narrow: { jet: JET_FAR, aim: TARGET, fov: FOV.narrow },
  run: { jet: JET_LOOK, aim: TARGET, fov: FOV.narrow },
  lase: { jet: JET_LASE, aim: TARGET, fov: FOV.narrow },
  past: { jet: JET_PAST, aim: TARGET, fov: FOV.wide },
} satisfies Record<string, PodView>;
interface Gb {
  view: PodView; scene?: SceneOptions; soi: boolean; laser: 'off' | 'armed' | 'firing'; track?: boolean; cz?: boolean;
  /** Slewable: the picture pans under the cursor, which starts at `pan`. */
  pan?: [number, number];
  /** The pod's SPI: the steerpoint (with its confidence word) or the tracked target. */
  spi: 'stpt' | 'target'; range: string; nm: number;
  /** Radar altitude, ft, where it is not the GBU-12 run's. */
  agl?: number;
  /** Seconds to weapon impact, once one is on its way. */
  tti?: number;
}
const GB_SPI = { stpt: { lat: '036:41.275', lon: '037:22.610', elv: '+1310' }, target: { lat: '036:41.342', lon: '037:22.744', elv: '+1306' } };
const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(3, '0')}:${String(Math.round(s % 60)).padStart(2, '0')}`;
/** One GBU-12 pod page: the symbology of `tgp()` with the laser status row and the drawn scene. */
export function gbTgpPage(id: string, g: Gb): Page {
  const narrow = g.view.fov === FOV.narrow, spi = GB_SPI[g.spi];
  const meter = Math.round((1139 * g.nm) / 44.1 / (narrow ? FOV.wide / FOV.narrow : 1));
  const words: Word[] = [
    w('A-G', 186, 117.5), w('PTR', 258, 117.5), w(narrow ? 'NARO' : 'WIDE', 332, 117.5), w('OVRD', 405, 117.5), w('CNTL', 478, 117.5),
    sm(spi.lat, 180, 140, 'start'), sm(spi.lon, 180, 153.5, 'start'), sm(spi.elv, 272.5, 170, 'end'),
    ...(g.spi === 'stpt' ? [sm('HQ', 190, 181, 'start')] : []),
    w('1.0X', 332.5, 144), w('WHOT', 551.5, 186, 'end'),
    ...stack('LST', 117, 185), ...stack('MT', 117, 330.5), ...stack('NT', 547, 259.5), ...stack('SP', 547, 330.5), ...(g.cz ? stack('CZ', 547, 402.5) : []), ...stack('TGT', 547, 472),
    sm(String(g.agl ?? GB_AGL), 531, 144, 'end'), sm(String(meter), 441.5, 313.5, 'start'), sm(g.range, 167.5, 511, 'start'), sm(clock(g.tti ?? (g.nm / 480) * 3600), 520, 492.5, 'end'),
    ...(g.laser !== 'off' ? [sm('CMBT', 232, 511, 'start'), sm('1564', 288, 511, 'start')] : []),
    ...(g.laser === 'armed' ? [sm('L', 340, 511, 'start')] : []),
    ...(g.track ? [sm('IR AREA', 344, 482, 'middle')] : []),
    ...hadBottom('TGP'),
  ];
  const picture = `<g transform="translate(${+mm(X[0] - SC[0]).toFixed(3)} ${+mm(X[1] - SC[1]).toFixed(3)})">${tgpScene(g.view, g.scene, 'whot', g.pan ? SLEW_SPAN : 1)}</g>`;
  return {
    id, words, marks: (g.track ? CROSS_SMALL : CROSS) + (narrow ? '' : BRACKETS) + NORTH, fills: NORTH_FILL, fine: g.soi ? FRAME : '',
    paths: [{ d: ARS, c: 'cyan' }, ...(g.laser === 'firing' ? [{ d: glyph('L', 340, 506), c: 'white' as const, blink: true }] : [])],
    scene: picture,
    ...(g.pan ? { pan: true, cursor: { d: '', at: g.pan } } : {}),
  };
}
/** The pod slewed from the steerpoint to the bowser: the cursor's start, the target's offset in the picture, and its speed. */
export const TGP_SLEW_G = (() => {
  const target = podPoint(VIEWS.slave, TARGET);
  const edge = (SLEW_SPAN - 1) * GLASS;
  return { start: [0, 0] as [number, number], target, reach: mm(7), speed: Math.max(mm(110), Math.hypot(target[0], target[1]) / 3), box: [-edge, -edge, edge, edge] as [number, number, number, number], what: 'depot yard' };
})();
const GB: Gb = { view: VIEWS.slave, soi: false, laser: 'off', spi: 'stpt', range: 'E10.0', nm: 10 };
const gbT = (view: PodView, nm: number, range: string): Gb => ({ ...GB, view, soi: true, laser: 'armed', track: true, cz: true, spi: 'target', range, nm });
/*
 * The JSOW's second target: the same depot, seen heading 090 from 25,000 ft and much further out, so the pod is in its
 * narrow view throughout. Ranges are illustrative.
 */
const JS_AGL = 25000;
const jsView = (nm: number, aim: P3, bearing = 90): PodView => ({ jet: jetAt(TARGET, nm, bearing, JS_AGL), aim, fov: FOV.narrow });
const JS_SLAVE = jsView(27, STEERPOINT);
const JS: Gb = { view: JS_SLAVE, soi: false, laser: 'off', spi: 'stpt', range: 'E27.0', nm: 27, agl: JS_AGL };
const jsTracked = (nm: number, bearing = 90): Gb => ({ ...JS, view: jsView(nm, TARGET, bearing), soi: true, track: true, cz: true, spi: 'target', range: `T${nm.toFixed(1)}`, nm });
/** The pod as the second JSOW arrives: `s` is seconds from the hit, `nm` the range and `bearing` the way the jet looks. */
export function jsImpactPage(s: number, nm = 25.3, bearing = 90): Page {
  return gbTgpPage('js-impact', { ...jsTracked(nm, bearing), tti: Math.max(0, -s), scene: s < 0 ? undefined : s < 1.5 ? { aftermath: 'blast', since: s } : { aftermath: 'burning', since: s - 1.5 } });
}
export const TGP_SLEW_J = (() => {
  const target = podPoint(JS_SLAVE, TARGET);
  const edge = (SLEW_SPAN - 1) * GLASS;
  return { start: [0, 0] as [number, number], target, reach: mm(7), speed: Math.max(mm(110), Math.hypot(target[0], target[1]) / 3), box: [-edge, -edge, edge, edge] as [number, number, number, number], what: 'depot yard' };
})();
const gbD: Page[] = [
  gbTgpPage('js-slave', JS), gbTgpPage('js-soi', { ...JS, soi: true, pan: [0, 0] }), gbTgpPage('js-slew', { ...JS, soi: true, cz: true, pan: [0, 0] }),
  gbTgpPage('js-trk', jsTracked(27)), { ...jsImpactPage(4), id: 'js-hit' },
  gbTgpPage('gb-slave', GB), gbTgpPage('gb-armed', { ...GB, laser: 'armed' }),
  gbTgpPage('gb-soi', { ...GB, laser: 'armed', soi: true, pan: [0, 0] }), gbTgpPage('gb-slew', { ...GB, laser: 'armed', soi: true, cz: true, pan: [0, 0] }),
  gbTgpPage('gb-trk', gbT(VIEWS.wide, 10, 'T10.0')), gbTgpPage('gb-narrow', gbT(VIEWS.narrow, 10, 'T10.0')),
  gbTgpPage('gb-run', gbT(VIEWS.run, 9, 'T9.0')), gbTgpPage('gb-lase', { ...gbT(VIEWS.lase, 1, 'L1.0'), laser: 'firing' }),
  gbTgpPage('gb-impact', gbT(VIEWS.run, 5.2, 'T5.2')),
  gbTgpPage('gb-bda', { ...gbT(VIEWS.past, 1.2, 'T1.2'), scene: { aftermath: 'burning', since: 14 } }),
  { ...gbImpactPage(GB_STOP_S, false), id: 'gb-stop' },
  gbTgpPage('gb-off', { ...gbT(VIEWS.past, 1.2, 'T1.2'), laser: 'off', scene: { aftermath: 'burning', since: 16 } }),
];
/**
 * The pod `s` seconds after the release, as the jet flies straight on over the target: the picture turns over as the jet
 * passes it, the laser comes on 12 s before the hit, and the bomb hits `HIT_S` seconds after the release, just after the flip.
 */
export function gbImpactPage(s: number, lasing = s >= GB_LASE_S): Page {
  const range = RELEASE_NM - NM_PER_S * s, since = s - HIT_S;
  const tag = `${lasing ? 'L' : 'T'}${Math.abs(range).toFixed(1)}`;
  const view: PodView = { jet: onTrack(range), aim: TARGET, fov: FOV.narrow };
  return gbTgpPage('gb-impact', {
    ...gbT(view, Math.max(0.1, Math.abs(range)), tag), laser: lasing ? 'firing' : 'armed',
    scene: since < 0 ? undefined : since < 1.5 ? { aftermath: 'blast', since } : { aftermath: 'burning', since: since - 1.5 },
  });
}
const gbLabels: Record<string, string> = {
  'js-slave': 'TGP format, A-G: slaved to steerpoint 5 (a road junction)',
  'js-soi': 'TGP format, SOI: slaved to steerpoint 5',
  'js-slew': 'TGP format, SOI: slewed by hand toward the depot, CZ shown',
  'js-trk': 'TGP format, SOI: area track on the depot yard',
  'js-impact': 'TGP format: the weapon arriving at the depot',
  'js-hit': 'TGP format: the depot burning',
  'gb-slave': 'TGP format, A-G: WIDE, slaved to the steerpoint (a road junction)',
  'gb-armed': 'TGP format: slaved to the steerpoint, laser armed (CMBT, code 1564, L)',
  'gb-soi': 'TGP format, SOI: slaved to the steerpoint, laser armed',
  'gb-slew': 'TGP format, SOI: slewed by hand toward the depot, CZ shown',
  'gb-trk': 'TGP format, SOI: area track on the bowser, WIDE',
  'gb-wxr': 'TGP format, SOI: area track, wide view with XR zoom (W-XR) processing',
  'gb-narrow': 'TGP format, SOI: area track on the bowser, NARO, 10 NM',
  'gb-nxr': 'TGP format, SOI: narrow view with XR zoom (N-XR) processing, fire at the bowser',
  'gb-run': 'TGP format, SOI: area track on the bowser, NARO, 7.2 NM',
  'gb-lase': 'TGP format, SOI: laser firing (L flashing)',
  'gb-impact': 'TGP format: the last seconds before impact, then the hit',
  'gb-bda': 'TGP format: WIDE after the hit, fire at the bowser',
  'gb-stop': 'TGP format: trigger let go after the hit, laser armed',
  'gb-off': 'TGP format: laser armed off',
};

/* ------------------------------------------------------- TGP familiarization: every pod state, modelled in 3D */

/**
 * One pod page for the TGP procedure: the symbology of `tgp()` and `gbTgpPage()` with the other sensors (FLIR black-hot, TV,
 * the TV picture-in-picture), zoom and XR, every track mode, laser spot track, the IR pointer, multi-target boxes, the mask
 * warning and the A-A and standby modes. Placements not drawn in the guide's p. 495 trace (the situational
 * awareness indicator, the tick marks, the LST code and status, the A-A format) are assumed.
 */
export interface Tg {
  view: PodView; soi: boolean; spi: 'stpt' | 'target'; range: string; nm: number;
  mode?: 'A-G' | 'A-A' | 'STBY';
  sensor?: Sensor;
  /** Words under OSB 3 and OSB 6 when the view does not give them (the TV fields of view). */
  fov?: string; polarity?: string;
  zoom?: number; xr?: 'proc' | 'done';
  trackMode?: 'AREA' | 'POINT' | 'INR'; nt?: 'NT' | 'WT' | 'BT';
  laser?: 'off' | 'armed' | 'firing'; laserMode?: 'CMBT' | 'TRNG';
  lst?: 'search' | 'detect' | 'track'; ptr?: 'on' | 'firing';
  mt?: { targets: P3[]; selected: number };
  /** A-A mode's multi-target track (p. 520): OSB 18's MT lit or not, and the circle on the selected aircraft (glass mm about the crosshairs). */
  airMt?: { on: boolean; at?: [number, number] };
  sp?: boolean; cz?: boolean; declutter?: boolean; mask?: 'warn' | 'masked'; pip?: boolean;
  /** A picture in place of the depot (the sky), and a laser spot (glass mm about the crosshairs). */
  picture?: (sensor: Sensor) => string; spot?: [number, number];
  sai?: [number, number]; blank?: boolean; ovrd?: boolean;
  pan?: [number, number]; scene?: SceneOptions;
}
const glassPx = (p: [number, number]): P => [X[0] + p[0] * PX, X[1] + p[1] * PX];
const CROSS_FULL = poly([[111, X[1]], [X[0] - 10, X[1]]]) + poly([[X[0] + 10, X[1]], [553, X[1]]]) + poly([[X[0], 108], [X[0], X[1] - 10]]) + poly([[X[0], X[1] + 10], [X[0], 548]]);
const PTR_TICKS = [-98, -66, 66, 98].map(d => poly([[X[0] + d, X[1] - 6], [X[0] + d, X[1] + 6]]) + poly([[X[0] - 6, X[1] + d], [X[0] + 6, X[1] + d]])).join('');
const SAI_AT: P = [150, 238];
const SAI_BOX = poly([[SAI_AT[0] - 14, SAI_AT[1] - 14], [SAI_AT[0] + 14, SAI_AT[1] - 14], [SAI_AT[0] + 14, SAI_AT[1] + 14], [SAI_AT[0] - 14, SAI_AT[1] + 14]], true) +
  poly([[SAI_AT[0] - 14, SAI_AT[1]], [SAI_AT[0] + 14, SAI_AT[1]]]) + poly([[SAI_AT[0], SAI_AT[1] - 14], [SAI_AT[0], SAI_AT[1] + 14]]);
const squareAt = ([x, y]: P, r: number) => poly([[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]], true);
const circleAt = ([x, y]: P, r: number) => { const d = +mm(r).toFixed(3); return `M${q([x - r, y])}a${d} ${d} 0 1 0 ${2 * d} 0a${d} ${d} 0 1 0 ${-2 * d} 0`; };
const PIP_HALF = GLASS / 2;
const inv = (t: string, x: number, y: number, a: Word['a'] = 'middle'): Word => w(t, x, y, a, true);
const stackInv = (t: string, x: number, y: number, on: boolean) => [...t].map((ch, k) => w(ch, x, y + (k - (t.length - 1) / 2) * 17, undefined, on));

export function tgPage(id: string, g: Tg): Page {
  const mode = g.mode ?? 'A-G', stby = mode === 'STBY', air = mode === 'A-A', sensor = g.sensor ?? 'whot';
  const trk = g.trackMode, spi = GB_SPI[g.spi], lst = g.lst, laserMode = g.laserMode ?? 'CMBT';
  const xr = g.xr, zoom = xr ? 3 : g.zoom ?? 1, fov = g.view.fov;
  const wide = fov === FOV.wide, narrow = fov === FOV.narrow, quiet = !!g.declutter || xr === 'done';
  const meter = Math.round((1139 * g.nm) / 44.1 * (fov / FOV.wide) / zoom);
  const fovWord = g.fov ?? (wide ? 'WIDE' : narrow ? 'NARO' : 'TV');
  const polWord = g.polarity ?? { whot: 'WHOT', bhot: 'BHOT', tv: 'TV' }[sensor];
  const range = [sm(g.range, 167.5, 511, 'start'), ...(quiet ? [] : [sm(String(meter), 441.5, 313.5, 'start')]), sm(String(GB_AGL), 531, 144, 'end')];
  const words: Word[] = [
    w(mode, 186, 117.5), ...(stby ? [] : [w('PTR', 258, 117.5, undefined, !!g.ptr), w(fovWord, 332, 117.5)]), w('OVRD', 405, 117.5, undefined, !!g.ovrd), w('CNTL', 478, 117.5),
    ...(stby ? [] : [w(`${(xr ? 1 : zoom).toFixed(1)}X`, 332.5, 144), w(polWord, 551.5, 186, 'end')]),
    ...(stby ? [] : air ? [...(g.airMt ? stackInv('MT', 117, 330.5, g.airMt.on) : []), ...stack(g.nt ?? 'NT', 547, 259.5), ...range] : [
      sm(spi.lat, 180, 140, 'start'), sm(spi.lon, 180, 153.5, 'start'), sm(spi.elv, 272.5, 170, 'end'),
      ...(g.spi === 'stpt' ? [sm('HQ', 190, 181, 'start')] : []),
      ...stackInv('LST', 117, 185, !!lst), ...(lst ? [sm('1688', 134, 185, 'start')] : []), ...stackInv('MT', 117, 330.5, !!g.mt),
      ...stack(g.nt ?? 'NT', 547, 259.5), ...stackInv('SP', 547, 330.5, !!g.sp), ...(g.cz ? stack('CZ', 547, 402.5) : []), ...stack('TGT', 547, 472),
      ...range, sm(clock((g.nm / 480) * 3600), 520, 492.5, 'end'),
    ]),
    ...(g.laser && g.laser !== 'off' ? [sm(laserMode, 232, 511, 'start'), ...(laserMode === 'CMBT' ? [sm('1564', 288, 511, 'start')] : []), ...(g.laser === 'armed' ? [sm(laserMode === 'CMBT' ? 'L' : 'T', 340, 511, 'start')] : [])] : []),
    ...(trk && !g.declutter && !lst ? [sm(`${sensor === 'tv' ? 'TV' : 'IR'} ${trk}`, 344, 482, 'middle')] : []),
    ...(lst ? [sm({ search: 'LSRCH', detect: 'DETECT', track: 'LTRACK' }[lst], 344, 482, 'middle')] : []),
    ...(g.ptr === 'on' && !quiet ? [sm('PTR', 344, 497, 'middle')] : []),
    ...(xr ? [xrWord(`${narrow ? 'N' : 'W'}-XR`, xr === 'proc')] : []),
    ...(g.mask === 'masked' ? [w('M', 332, 372)] : []),
    ...hadBottom('TGP'),
  ];
  const view = { ...g.view, fov: fov / zoom };
  const cross = (lst ? CROSS_FULL : trk || xr === 'proc' ? CROSS_SMALL : CROSS) + (g.ptr ? PTR_TICKS : '');
  const crossShown = stby || quiet ? '' : cross;
  const boxes = g.mt && !quiet ? g.mt.targets.map((t, i) => { const p = glassPx(podPoint(view, t)); return i === g.mt!.selected ? circleAt(p, 11) : squareAt(p, 7); }).join('') : '';
  const airBox = g.airMt?.at ? circleAt(glassPx(g.airMt.at), 16) : '';
  const marks = airBox + (g.mask === 'warn' ? '' : crossShown) + (trk === 'POINT' && !quiet ? TRACK_BOX : '') + (wide && zoom === 1 && !stby && !air ? BRACKETS : '') +
    (stby || air ? '' : NORTH) + boxes + (g.sai && !stby ? SAI_BOX + squareAt([SAI_AT[0] + g.sai[0] * 10, SAI_AT[1] + g.sai[1] * 10], 2) : '');
  let scene = '';
  if (!g.blank && !stby && g.mask !== 'masked' && lst !== 'search' && lst !== 'detect') {
    // The knob only enlarges the video; XR's three times is as soft until its processing has finished.
    scene = g.picture?.(sensor) ?? tgpScene(view, g.scene, sensor, g.pan ? SLEW_SPAN : 1, xr === 'done' ? 1 : zoom);
    if (g.pip) scene += `<clipPath id="tgp-pip"><rect x="${-PIP_HALF}" y="${-PIP_HALF}" width="${2 * PIP_HALF}" height="${2 * PIP_HALF}"/></clipPath><g clip-path="url(#tgp-pip)"><g transform="scale(0.5)">${tgpScene({ ...g.view, fov: 0.5 }, g.scene, 'tv')}</g></g>` +
      `<rect x="${-PIP_HALF}" y="${-PIP_HALF}" width="${2 * PIP_HALF}" height="${2 * PIP_HALF}" fill="none" stroke="#ffffff" stroke-width="0.35"/>`;
    if (g.spot) scene += laserSpot(g.spot);
    if (xr === 'proc') scene = `<filter id="tgp-soft"><feGaussianBlur stdDeviation="0.7"/></filter><g filter="url(#tgp-soft)">${scene}</g>`;
  }
  const picture = scene ? `<g transform="translate(${+mm(X[0] - SC[0]).toFixed(3)} ${+mm(X[1] - SC[1]).toFixed(3)})">${scene}</g>` : '';
  return {
    id, words, marks, fills: stby || air ? '' : NORTH_FILL, fine: g.soi ? FRAME : '',
    ...(g.mask === 'warn' ? { flash: crossShown } : {}),
    paths: [{ d: ARS, c: 'cyan' }, ...(g.laser === 'firing' ? [{ d: glyph(laserMode === 'CMBT' ? 'L' : 'T', 340, 506), c: 'white' as const, blink: true }] : []), ...(g.ptr === 'firing' ? [{ d: glyph('PTR', 330, 492), c: 'white' as const, blink: true }] : [])],
    ...(picture ? { scene: picture } : {}),
    ...(g.pan ? { pan: true, cursor: { d: '', at: g.pan } } : {}),
  };
}

const NEAR = onTrack(7.2);
const V = {
  slave: VIEWS.slave, wide: VIEWS.wide, narrow: VIEWS.narrow,
  tv: { ...VIEWS.narrow, fov: 0.5 }, nearSlave: { jet: NEAR, aim: STEERPOINT, fov: FOV.wide }, nearNarrow: { jet: NEAR, aim: TARGET, fov: FOV.narrow },
  nearWide: { jet: NEAR, aim: TARGET, fov: FOV.wide },
} satisfies Record<string, PodView>;
const T0: Tg = { view: V.slave, soi: false, spi: 'stpt', range: 'E10.0', nm: 10 };
const TK = (view: PodView, over: Partial<Tg> = {}): Tg => ({ view, soi: true, spi: 'target', range: 'T10.0', nm: 10, trackMode: 'POINT', cz: true, ...over });
/** Two vehicles in the yard besides the bowser, for the multi-target boxes. */
const YARD: P3[] = VEHICLES.filter(v => v.kind !== 'car').map(v => [...v.at, 4]);
/** The zoom knob's positions (MAN RNG, p. 87): 0 to 100 percent of travel is 1x to 4x. */
const ZOOM_POS = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
const withBase = (id: string, over: Partial<Page>, base: Page = tgPage('x', TK(V.narrow))): Page => ({ ...base, id, ...over });
const cntlWords = (mgc: boolean): Word[] => [
  w('A-G', 186, 117.5), w('WIDE', 332, 117.5), w('OVRD', 405, 117.5), w('CNTL', 478, 117.5, undefined, true), w('1.0X', 332.5, 144),
  w('GRAY', 117, 176, 'start'), w('OFF', 117, 194, 'start'), ...stack('N/M', 117, 258), ...(mgc ? [w('MGC', 117, 330.5, 'start'), w('3G', 122, 146, 'start'), w('4L', 126, 430, 'start')] : [w('AGC', 117, 330.5, 'start')]),
  w('TV', 551.5, 178, 'end'), w('ON', 551.5, 194, 'end'), w('FOCUS', 551.5, 259.5, 'end'), w('V/INST', 551.5, 330.5, 'end'),
  w('FLIR', 551.5, 394, 'end'), w('CAL', 551.5, 410, 'end'), w('AUTO', 551.5, 464, 'end'), w('BORE', 551.5, 480, 'end'), ...hadBottom('TGP'),
];
/** The GBU-12 pod's extended range settings, which OSB 3 passes through. */
const gbXr = (id: string, g: Gb): Page => tgPage(id, { ...g, trackMode: 'AREA', xr: 'proc' });
export const tgD: Page[] = [
  gbXr('gb-wxr', gbT(VIEWS.wide, 10, 'T10.0')),
  gbXr('gb-nxr', { ...gbT({ ...VIEWS.past, fov: FOV.narrow }, 1.2, 'T1.2'), scene: { aftermath: 'burning', since: 14 } }),
  tgPage('tg-wxr', TK(V.wide, { trackMode: 'AREA', xr: 'proc' })),
  { id: 'tg-off', words: [w('TGP', 332, 290), w('OFF', 332, 322), ...hadBottom('TGP')], paths: [{ d: ARS, c: 'cyan' }] },
  { id: 'tg-ibit', words: [w('NOT TIMED OUT', 332, 215), sm('IBIT', 300, 252, 'end'), sm('37', 345, 252, 'end'), sm('% CMP', 350, 252, 'start'), ...hadBottom('TGP')], paths: [{ d: ARS, c: 'cyan' }] },
  tgPage('tg-stby', { ...T0, mode: 'STBY', blank: true, soi: false }),
  tgPage('tg-ovrd', { ...T0, mode: 'STBY', blank: true, ovrd: true, soi: true }),
  { id: 'tg-menu', words: [w('STBY', 186, 117.5), w('WIDE', 332, 117.5), w('OVRD', 405, 117.5), w('A-A', 117, 185, 'start'), w('A-G', 551.5, 186, 'end'), inv('STBY', 551.5, 472, 'end'), ...hadBottom('TGP')], fine: FRAME, paths: [{ d: ARS, c: 'cyan' }] },
  tgPage('tg-slave', { ...T0, sai: [0.3, -0.2] }),
  tgPage('tg-soi', { ...T0, soi: true, pan: [0, 0] }), tgPage('tg-slew', { ...T0, soi: true, cz: true, pan: [0, 0] }),
  tgPage('tg-area', TK(V.wide, { trackMode: 'AREA' })), tgPage('tg-narrow', TK(V.narrow, { trackMode: 'AREA' })),
  tgPage('tg-point', TK(V.narrow)), tgPage('tg-point-wt', TK(V.narrow, { nt: 'WT' })), tgPage('tg-inr', TK(V.narrow, { trackMode: 'INR', nt: 'WT' })),
  tgPage('tg-bhot', TK(V.narrow, { sensor: 'bhot', nt: 'WT' })),
  tgPage('tg-tv', TK(V.tv, { sensor: 'tv', fov: 'TV', nt: 'WT' })),
  tgPage('tg-tv-wide', TK(V.wide, { fov: 'TV WIDE', polarity: 'TV', nt: 'WT' })),
  tgPage('tg-pip', TK(V.narrow, { sensor: 'whot', pip: true, fov: 'TV PIP', polarity: 'TV', nt: 'WT' })),
  tgPage('tg-whot', TK(V.narrow, { nt: 'WT' })),
  ...ZOOM_POS.map(v => tgPage(`tg-zoom-p${v}`, TK(V.narrow, { nt: 'WT', zoom: 1 + (3 * v) / 100 }))),
  tgPage('tg-xr-proc', TK(V.narrow, { nt: 'WT', xr: 'proc' })), tgPage('tg-xr-done', TK(V.narrow, { nt: 'WT', xr: 'done' })),
  tgPage('tg-declutter', TK(V.narrow, { nt: 'WT', declutter: true })),
  withBase('tg-cntl', { words: cntlWords(false), marks: CROSS_SMALL, fills: '' }), withBase('tg-cntl-mgc', { words: cntlWords(true), marks: CROSS_SMALL, fills: '' }),
  tgPage('tg-n-point', TK(V.nearNarrow, { nt: 'WT', range: 'T7.2', nm: 7.2 })),
  tgPage('tg-n-trng', TK(V.nearNarrow, { nt: 'WT', range: 'T7.2', nm: 7.2, laser: 'armed', laserMode: 'TRNG' })),
  tgPage('tg-n-fire', TK(V.nearNarrow, { nt: 'WT', range: 'L7.2', nm: 7.2, laser: 'firing', laserMode: 'TRNG' })),
  tgPage('tg-n-slave', { ...T0, view: V.nearNarrow, soi: true, spi: 'target', range: 'E7.2', nm: 7.2, cz: true, sai: [0.3, -0.2] }),
  tgPage('tg-n-zero', { ...T0, view: V.nearSlave, soi: true, range: 'E7.2', nm: 7.2, sai: [0.3, -0.2] }),
  tgPage('tg-lst-1', { ...T0, view: V.nearSlave, soi: true, range: 'E7.2', nm: 7.2, lst: 'search', sai: [0.15, -0.2] }),
  tgPage('tg-lst-2', { ...T0, view: V.nearSlave, soi: true, range: 'E7.2', nm: 7.2, lst: 'search', sai: [0.45, -0.2] }),
  tgPage('tg-lst-det', { ...T0, view: V.nearSlave, soi: true, range: 'E7.2', nm: 7.2, lst: 'detect', sai: [0.3, -0.2] }),
  tgPage('tg-lst-trk', { ...T0, view: V.nearWide, soi: true, spi: 'target', range: 'T7.2', nm: 7.2, lst: 'track', spot: [0, 0], sai: [0.3, -0.2] }),
  tgPage('tg-lst-off', { ...T0, view: V.nearWide, soi: true, spi: 'target', range: 'T7.2', nm: 7.2 }),
  tgPage('tg-ptr', TK(V.nearNarrow, { nt: 'WT', range: 'T7.2', nm: 7.2, ptr: 'on' })),
  tgPage('tg-ptr-fire', TK(V.nearNarrow, { nt: 'WT', range: 'T7.2', nm: 7.2, ptr: 'firing' })),
  tgPage('tg-mask-warn', TK(V.nearNarrow, { nt: 'WT', range: 'T7.2', nm: 7.2, mask: 'warn' })),
  tgPage('tg-mask', TK(V.nearNarrow, { nt: 'WT', range: 'T7.2', nm: 7.2, mask: 'masked' })),
  tgPage('tg-aa', { view: V.slave, soi: true, spi: 'target', range: 'E6.0', nm: 6, mode: 'A-A', picture: sensor => skyScene({ fov: FOV.wide, range: 6, at: [8, -6], sensor }), sai: [0.1, -0.5] }),
  tgPage('tg-aa-point', { view: V.slave, soi: true, spi: 'target', range: 'T6.0', nm: 6, mode: 'A-A', trackMode: 'POINT', picture: sensor => skyScene({ fov: FOV.wide, range: 6, sensor }), sai: [0.1, -0.5] }),
  tgPage('tg-aa-narrow', { view: { ...V.slave, fov: FOV.narrow }, soi: true, spi: 'target', range: 'T6.0', nm: 6, mode: 'A-A', trackMode: 'POINT', picture: sensor => skyScene({ fov: FOV.narrow, range: 6, sensor }), sai: [0.1, -0.5] }),
  ...([
    ['tg-aa-off', { soi: false, airMt: { on: false }, at: [8, -6] }],
    ['tg-aa-soi', { airMt: { on: false }, at: [8, -6] }],
    ['tg-aa-mt', { airMt: { on: true, at: [8, -6] }, at: [8, -6] }],
    ['tg-aa-mt-on', { airMt: { on: true, at: [0, 0] }, at: [0, 0] }],
    ['tg-aa-trk', { airMt: { on: false }, trackMode: 'POINT', range: 'T6.0' }],
    ['tg-aa-arm', { airMt: { on: false }, trackMode: 'POINT', range: 'T6.0', laser: 'armed' }],
    ['tg-aa-lase', { airMt: { on: false }, trackMode: 'POINT', range: 'L6.0', laser: 'firing' }],
    ['tg-aa-close', { airMt: { on: false }, trackMode: 'POINT', range: 'L3.0', laser: 'firing', nm: 3 }],
  ] as [string, Partial<Tg> & { at?: [number, number] }][]).map(([id, { at, ...over }]) => tgPage(id, {
    view: V.slave, soi: true, spi: 'target', range: 'E6.0', nm: 6, mode: 'A-A', laserMode: 'TRNG', sai: [0.1, -0.5], ...over,
    picture: sensor => skyScene({ fov: FOV.wide, range: over.nm ?? 6, at, sensor }),
  })),
  tgPage('tg-mt-on', TK(V.nearWide, { trackMode: 'AREA', range: 'T7.2', nm: 7.2, mt: { targets: [], selected: 0 } })),
  tgPage('tg-mt-1', TK(V.nearNarrow, { range: 'T7.2', nm: 7.2, mt: { targets: [YARD[0]], selected: 0 } })),
  tgPage('tg-mt-3', TK(V.nearNarrow, { range: 'T7.2', nm: 7.2, mt: { targets: YARD, selected: 1 } })),
  tgPage('tg-sp', { ...T0, view: V.nearSlave, soi: true, range: 'E7.2', nm: 7.2, sp: true, sai: [0.3, -0.2] }),
];
export const tgLabels: Record<string, string> = {
  'tg-off': 'TGP format: TGP OFF', 'tg-ibit': 'TGP format: initializing, NOT TIMED OUT then the IBIT percentage complete',
  'tg-stby': 'TGP format: STBY, sensor stowed', 'tg-ovrd': 'TGP format: standby override on (OVRD highlighted), SOI',
  'tg-menu': 'TGP mode menu: A-A, A-G or STBY', 'tg-slave': 'TGP format, A-G: WIDE, Slave on the steerpoint, situational awareness indicator at left',
  'tg-soi': 'TGP format, SOI: Slave', 'tg-slew': 'TGP format, SOI: slewed by hand toward the depot, CZ shown',
  'tg-area': 'TGP format, SOI: area track on the bowser, WIDE', 'tg-narrow': 'TGP format, SOI: area track, NARO',
  'tg-point': 'TGP format, SOI: point track on the bowser, NARO', 'tg-point-wt': 'TGP format, SOI: point track, white track (WT)',
  'tg-inr': 'TGP format, SOI: inertial track (IR INR)', 'tg-bhot': 'TGP format: FLIR black-hot (BHOT)',
  'tg-tv': 'TGP format: TV camera, full-screen', 'tg-tv-wide': 'TGP format: TV selected, FLIR wide picture (TV WIDE)',
  'tg-pip': 'TGP format: TV picture-in-picture over the narrow FLIR', 'tg-whot': 'TGP format: FLIR white-hot again',
  ...Object.fromEntries(ZOOM_POS.map(v => [`tg-zoom-p${v}`, `TGP format: variable zoom ${(1 + (3 * v) / 100).toFixed(1)}X`])),
  'tg-wxr': 'TGP format: area track, wide view with XR zoom (W-XR) processing', 'tg-xr-proc': 'TGP format: XR zoom processing (soft picture, XR indicator flashing)', 'tg-xr-done': 'TGP format: XR zoom enhanced, centre symbology removed',
  'tg-declutter': 'TGP format: centre symbology decluttered (TMS aft held)', 'tg-cntl': 'TGP control page: automatic gain', 'tg-cntl-mgc': 'TGP control page: manual gain, gain and level shown',
  'tg-n-point': 'TGP format: point track, 7.2 NM', 'tg-n-trng': 'TGP format: laser armed in TRNG mode (T)', 'tg-n-fire': 'TGP format: laser firing in TRNG, range L',
  'tg-n-slave': 'TGP format, SOI: back in Slave, still slewed, CZ shown', 'tg-n-zero': 'TGP format, SOI: slews zeroed, back on the steerpoint',
  'tg-lst-1': 'TGP format: laser spot track searching (LSRCH)', 'tg-lst-2': 'TGP format: laser spot track searching, turret scanning', 'tg-lst-det': 'TGP format: laser spot detected (DETECT)',
  'tg-lst-off': 'TGP format: laser spot track off, the pod aligned with the target',
  'tg-lst-trk': 'TGP format: laser spot tracked (LTRACK)', 'tg-ptr': 'TGP format: IR pointer enabled (PTR)', 'tg-ptr-fire': 'TGP format: IR pointer firing',
  'tg-mask-warn': 'TGP format: mask warning, crosshairs flash', 'tg-mask': 'TGP format: masked by the fuselage (M), video blank',
  'tg-aa': 'TGP format, A-A: an aircraft off the crosshairs', 'tg-aa-point': 'TGP format, A-A: point track on the aircraft', 'tg-aa-narrow': 'TGP format, A-A: NARO',
  'tg-mt-on': 'TGP format: multi-target track on, no targets', 'tg-mt-1': 'TGP format: one target in the multi-target list', 'tg-mt-3': 'TGP format: three targets, the second selected (circle)',
  'tg-sp': 'TGP format: Snowplow on (SP highlighted)',
  'tg-aa-off': 'TGP format, A-A: not SOI, an aircraft off the crosshairs', 'tg-aa-soi': 'TGP format, A-A: SOI, an aircraft off the crosshairs',
  'tg-aa-mt': 'TGP format, A-A: multi-target track on, the aircraft circled', 'tg-aa-mt-on': 'TGP format, A-A: multi-target track, slewed to the aircraft',
  'tg-aa-trk': 'TGP format, A-A: point track', 'tg-aa-arm': 'TGP format, A-A: point track, laser armed (TRNG, T)',
  'tg-aa-lase': 'TGP format, A-A: point track, laser ranging at 6.0 NM', 'tg-aa-close': 'TGP format, A-A: point track, laser ranging at 3.0 NM',
};

// Fixed, reframed view of a fictional airfield. Keep the picture under the shared symbology.
const RUNWAY: Spi = {
  lat: '036:35.822', lon: '036:35.014', elv: '+0892', hq: false, navigationPreview: true,
  video: TGP_VIDEO_RUNWAY,
};
const runwayPage: Page = {
  ...tgp('tgp-mark-runway', RUNWAY, true, true),
  pan: true, videoScale: 1.35, cursor: { d: '', at: [mm(72), mm(-35)] },
};
/** The ground radar procedure's parked Su-24, where the FCR holds it. */
const degMin = (deg: number) => `0${Math.floor(deg)}:${((deg % 1) * 60).toFixed(3).padStart(6, '0')}`;
const APRON = (() => {
  const [lat0, lon0] = SCENES.strike.origin, [east, north] = BASE_TARGET;
  return { lat: degMin(lat0 + north / 60), lon: degMin(lon0 + east / (60 * Math.cos((lat0 * Math.PI) / 180))), elv: '+0820', hq: false, range: 'E7.1', ttg: '000:56', cz: true, altitude: '8000', look: bearingRange(SCENES.strike.jet, BASE_TARGET).brg };
})();
export const tgpPages: Page[] = [
  runwayPage,
  tgp('gx-pod', { ...APRON, meter: '184', video: 'world:tgp-apron-wide' }, false),
  tgp('gx-pod-xr', { ...APRON, meter: '61', video: 'world:tgp-apron-wide', xr: true }, false),
  tgp('gx-pod-naro', { ...APRON, meter: '51', video: 'world:tgp-apron-naro', narrow: true }, false),
  tgp('tgp', SPI.stpt, false), tgp('tgp-soi', SPI.stpt, true),
  tgp('tgp-sa6', SPI.sa6, false), tgp('tgp-sa6-near', SPI.sa6Near, false), tgp('tgp-sa11', SPI.sa11, false), tgp('tgp-sa11-near', SPI.sa11Near, false), tgp('tgp-sa11-soi', SPI.sa11Near, true), tgp('tgp-sa11-track', SPI.sa11Track, true, true), ...tgpD, ...gbD, ...tgD,
];
export const tgpPageLabels: Record<string, string> = {
  ...gbLabels, ...tgLabels,
  'tgp-mark-runway': 'TGP format: thermal view of the runway checkpoint in point track',
  'gx-pod': 'TGP format, wide view: the apron at the radar’s designation, a line of aircraft',
  'gx-pod-xr': 'TGP format, wide view with extended range zoom (W-XR): the line of aircraft enlarged',
  'gx-pod-naro': 'TGP format, narrow view: five parked Su-24s, seen from the side',
  tgp: 'TGP format: Slave, on the selected steerpoint',
  'tgp-soi': 'TGP format, SOI: Slave, on the selected steerpoint',
  'tgp-sa6': 'TGP format: slaved to the HTS-designated SA-6',
  'tgp-sa6-near': 'TGP format: slaved to the SA-6, after the turn',
  'tgp-sa11': 'TGP format: slaved to the HTS-designated SA-11',
  'tgp-sa11-near': 'TGP format: slaved to the SA-11, after the turn',
  'tgp-sa11-soi': 'TGP format, SOI: slaved to the SA-11',
  'tgp-sa11-track': 'TGP format, SOI: Point track on the SA-11 site, the pod owns the SPI',
  'tgp-b': 'TGP format, AGM-65D selected: NARO, on steerpoint 3',
  'tgp-b-soi': 'TGP format, SOI: NARO, on steerpoint 3',
  'tgp-b-soi-cz': 'TGP format, SOI: NARO, slewed by hand toward the chimney base, CZ shown',
  'tgp-b-on': 'TGP format: on the base of the brickworks chimney, station 3 next',
  'tgp-b-on7': 'TGP format: on the chimney base, station 7 next',
  'tgp-b-on7-soi': 'TGP format, SOI: on the chimney base in Slave, CZ shown',
  'tgp-b-cz': 'TGP format, SOI: slews zeroed, CZ gone, back on steerpoint 3',
  'tgp-t': 'TGP format, AGM-65D selected: on steerpoint 5',
  'tgp-t-soi': 'TGP format, SOI: on steerpoint 5',
  'tgp-t-soi-cz': 'TGP format, SOI: slewed by hand toward the lead T-72, CZ shown',
  'tgp-t-1': 'TGP format, SOI: on the T-72, correlator slewing (1)',
  'tgp-t-2': 'TGP format, SOI: on the T-72, correlator matching the pictures (2)',
  'tgp-t-T': 'TGP format, SOI: on the T-72, missile commanded to track (T)',
  'tgp-t-C': 'TGP format, SOI: handoff complete (C)',
  'tgp-t-3': 'TGP format, SOI: after the shot, station 3 next',
};
