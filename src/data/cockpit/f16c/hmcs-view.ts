import type { MfdDisplay, PanelSpec } from '../types';
import { tracer } from '../trace.ts';
import { worldSlot } from '../world.ts';

/**
 * The view through the F-16C's helmet visor with the HMCS symbology on it (guide p. 576 figure, 572 x 507 px, and the
 * p. 586 engagement figure), for the helmet-cued AIM-9 shot. The aiming cross is the centre of the view; positions are
 * pixels on the p. 576 figure. The sky, the bandit and its place in the view are an illustration.
 */
const PX = 5.7;
const { mm } = tracer(PX);
const CROSS: [number, number] = [284, 233];
const W = 572, H = 572, HALF = mm(W / 2);
type Page = MfdDisplay['pages'][number];
type Word = Page['words'][number];
type P = [number, number];

const at = ([x, y]: P): P => [+mm(x - CROSS[0]).toFixed(3), +mm(y - CROSS[1]).toFixed(3)];
const line = (pts: P[], close = false) => `M${pts.map(p => at(p).join(' ')).join('L')}${close ? 'Z' : ''}`;
const box = (x0: number, y0: number, x1: number, y1: number) => line([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], true);
const w = (t: string, x: number, y: number, a?: Word['a']): Word => ({ t, at: at([x, y]), c: 'green', ...(a ? { a } : {}) });

const diamond = ([x, y]: P, r: number) => line([[x, y - r], [x + r, y], [x, y + r], [x - r, y]], true);
const SEEKER = { caged: (p: P) => diamond(p, 15) + diamond(p, 8), tracking: (p: P) => diamond(p, 24) };
const AIMING_CROSS = [[-22, -5], [5, 22]].flatMap(([a, b]) => [
  line([[CROSS[0] + a, CROSS[1]], [CROSS[0] + b, CROSS[1]]]), line([[CROSS[0], CROSS[1] + a], [CROSS[0], CROSS[1] + b]]),
]).join('');
/** The seeker at the HUD's boresight, below the aiming cross while the head looks straight ahead. */
const BORESIGHT: P = [284, 268];

const sky = (bandit?: P) => {
  const r = (v: number) => +v.toFixed(3);
  const rect = `<rect x="${r(-HALF)}" y="${r(-HALF)}" width="${r(2 * HALF)}" height="${r(2 * HALF)}" fill="#52708c"/>`;
  if (!bandit) return rect;
  const [x, y] = at(bandit);
  return rect + worldSlot({ k: 'bandit' }, [x - 5, y - 3.5, 10, 7]);
};

interface View {
  symbology?: boolean;
  mode?: string;
  arm?: boolean;
  seeker?: [keyof typeof SEEKER, P];
  bandit?: P;
}
function view(id: string, v: View): Page {
  const words: Word[] = [], paths: string[] = [];
  if (v.symbology) {
    words.push(w('360', 284, 475), w('370', 74, 233), w('28000', 502, 233), w('1.0', 145, 203, 'end'));
    paths.push(AIMING_CROSS, box(250, 460, 318, 490), box(42, 221, 106, 245), box(458, 221, 546, 245));
    if (v.arm) words.push(w('ARM', 145, 296, 'end'));
    if (v.mode) words.push(w(v.mode, 145, 342, 'end'));
    if (v.seeker) paths.push(SEEKER[v.seeker[0]](v.seeker[1]));
  }
  return { id, words, paths: paths.length ? [{ d: paths.join(''), c: 'green' }] : [], scene: sky(v.bandit) };
}

const ON = { symbology: true, mode: 'DGFT' } satisfies View;
const AT_CROSS: View['seeker'] = ['caged', CROSS];
const VIEWS: [string, string, View][] = [
  ['off', 'symbology off', {}],
  ['nav', 'symbology on, looking ahead', { symbology: true }],
  ['dgft', 'dogfight, the seeker at the boresight below the aiming cross', { ...ON, seeker: ['caged', BORESIGHT] }],
  ['bore', 'BORE: the seeker on the aiming cross', { ...ON, seeker: AT_CROSS }],
  ['arm', 'BORE, armed', { ...ON, arm: true, seeker: AT_CROSS }],
  ['look', 'head turned right, the bandit near the aiming cross', { ...ON, arm: true, seeker: AT_CROSS, bandit: [372, 196] }],
  ['on', 'the bandit on the aiming cross and seeker', { ...ON, arm: true, seeker: AT_CROSS, bandit: CROSS }],
  ['track', 'seeker uncaged, tracking the bandit as the head drifts off it', { ...ON, arm: true, seeker: ['tracking', [318, 222]], bandit: [318, 222] }],
  ['away', 'after the launch', { ...ON, arm: true, seeker: AT_CROSS, bandit: [318, 222] }],
];

/**
 * HMCS alignment on the ground (p. 555, four frames of 440 x 355 px): the view ahead through the HUD with the HUD's
 * alignment cross and the HMCS crosses over it. Positions are frame pixels from the HUD cross's centre, drawn 3 px to
 * the mm, so the view spans the frame between the HUD posts. Measured: HUD cross arms 57 px either side, 101 up and 102
 * down; the coarse cross 28 px either side and up, 65 down, its READY / ALIGNING / ALIGN OK 79 px below it and moving with
 * it; the DX/DY and DROLL crosses 12 px either way, DROLL 91.5 px under DX/DY; FA DX/DY and FA DROLL fixed 129 px below.
 * The crosses start where the figures show them (coarse 39 px right and 44 down; DX/DY 23 left and 16 up; DROLL 7 left)
 * and are slewed onto the HUD cross (`cursor`). The apron, sky, glareshield and posts are an illustration.
 */
const A = (v: number) => +(v / 3).toFixed(3);
const ALIGN_LINE = (x0: number, y0: number, x1: number, y1: number) => `M${A(x0)} ${A(y0)}L${A(x1)} ${A(y1)}`;
const HUD_ALIGN = ALIGN_LINE(-57, 0, 57, 0) + ALIGN_LINE(0, -101, 0, 102);
const COARSE = ALIGN_LINE(-28, 0, 28, 0) + ALIGN_LINE(0, -28, 0, 65);
const SMALL = (dy = 0) => ALIGN_LINE(-11.7, dy, 11.7, dy) + ALIGN_LINE(0, dy - 11.7, 0, dy + 11.7);
const DROLL_DY = 91.5;
type Pt2 = [number, number];
const START = { coarse: [A(38.7), A(44.3)] as Pt2, azel: [A(-22.6), A(-16)] as Pt2, roll: [A(-7), A(DROLL_DY)] as Pt2 };
const AT_HUD: Pt2 = [0, 0], ROLL_ON: Pt2 = [0, A(DROLL_DY)];
const alignWord = (t: string, y: number): Word => ({ t, at: [0, A(y)], c: 'green' });
const apron = () => {
  const r = (v: number) => +v.toFixed(3), h = r(HALF);
  const rect = (y0: number, y1: number, fill: string, x0 = -h, x1 = h) => `<rect x="${r(x0)}" y="${r(y0)}" width="${r(x1 - x0)}" height="${r(y1 - y0)}" fill="${fill}" stroke="none"/>`;
  return rect(-h, A(-49.4), '#52708c') + rect(A(-49.4), h, '#8d8676') + rect(A(-125), A(125), '#25292e', -h, A(-113)) + rect(A(-125), A(125), '#25292e', A(119), h) + rect(A(125), h, '#1d2024');
};
interface AlignView { coarse?: [Pt2, string]; azel?: Pt2; roll?: Pt2; hud?: boolean }
function alignView(id: string, v: AlignView): Page {
  const paths: string[] = [], words: Word[] = [];
  let cursor: Page['cursor'];
  if (v.hud !== false && (v.coarse || v.azel || v.roll)) paths.push(HUD_ALIGN);
  if (v.coarse) cursor = { d: COARSE, at: v.coarse[0], c: 'green', words: [alignWord(v.coarse[1], 79)] };
  if (v.azel) { cursor = { d: SMALL() + SMALL(DROLL_DY), at: v.azel, c: 'green' }; words.push(alignWord('FA DX/DY', 129)); }
  if (v.roll) { paths.push(SMALL()); cursor = { d: SMALL(), at: v.roll, c: 'green' }; words.push(alignWord('FA DROLL', 129)); }
  return { id, words, paths: paths.length ? [{ d: paths.join(''), c: 'green' }] : [], scene: apron(), ...(cursor ? { cursor } : {}) };
}
const ALIGN_VIEWS: [string, string, AlignView][] = [
  ['align-ground', 'on the ground, looking ahead through the HUD, no alignment symbols', {}],
  ['align-ready', 'COARSE: the coarse cross off the HUD cross, READY', { coarse: [START.coarse, 'READY'] }],
  ['align-ready-on', 'COARSE: both crosses lined up, READY', { coarse: [AT_HUD, 'READY'] }],
  ['align-aligning', 'COARSE: ALIGNING, the crosses held together', { coarse: [AT_HUD, 'ALIGNING'] }],
  ['align-ok', 'COARSE: ALIGN OK', { coarse: [AT_HUD, 'ALIGN OK'] }],
  ['align-azel', 'AZ/EL: the DX/DY cross off the HUD cross, FA DX/DY', { azel: START.azel }],
  ['align-azel-on', 'AZ/EL: the DX/DY cross on the HUD cross', { azel: AT_HUD }],
  ['align-roll', 'ROLL: the DROLL cross off the lower HUD line, FA DROLL', { roll: START.roll }],
  ['align-roll-on', 'ROLL: the DROLL cross on the lower HUD line', { roll: ROLL_ON }],
  ['align-done', 'alignment complete: the alignment symbols gone', {}],
];
/**
 * Slews for the three alignments, in the view's mm: the coarse cross moves with the head (drag the view), the DX/DY
 * pair and the DROLL cross with RDR CURSOR/ENABLE; DROLL only sideways (a roll error swings it across the lower line).
 */
const SLEW_BOX: [number, number, number, number] = [-40, -40, 40, 40];
export const HMCS_ALIGN_SLEW = {
  coarse: { start: START.coarse, target: AT_HUD, reach: 1, speed: 14, box: SLEW_BOX },
  azel: { start: START.azel, target: AT_HUD, reach: 0.8, speed: 10, box: SLEW_BOX },
  roll: { start: START.roll, target: ROLL_ON, reach: 0.6, speed: 6, box: [-12, ROLL_ON[1], 12, ROLL_ON[1]] as [number, number, number, number] },
};
/** Hint boxes in the view's mm about its centre (`#x0 y0 x1 y1`), for `hmcs-view.display#…`. */
const viewBox = (x0: number, y0: number, x1: number, y1: number) => `#${[x0, y0, x1, y1].map(v => +v.toFixed(3)).join(' ')}`;
export const HMCS_ALIGN_SPOTS = {
  hudCross: viewBox(A(-62), A(-106), A(62), A(106)),
  coarse: viewBox(START.coarse[0] - A(32), START.coarse[1] - A(32), START.coarse[0] + A(32), START.coarse[1] + A(88)),
  message: viewBox(A(-50), A(70), A(50), A(88)),
  dxdy: viewBox(START.azel[0] - A(16), START.azel[1] - A(16), START.azel[0] + A(16), START.azel[1] + A(16)),
  droll: viewBox(START.roll[0] - A(16), START.roll[1] - A(16), START.roll[0] + A(16), START.roll[1] + A(16)),
  lowerLine: viewBox(A(-8), A(60), A(8), A(102)),
  fa: viewBox(A(-50), A(120), A(50), A(138)),
};

export const helmetDisplay: MfdDisplay = {
  opening: mm(W), r: mm(60), inset: mm(2), cap: mm(17), width: mm(11), pitch: mm(15), pad: [mm(3), mm(3)],
  pages: [...VIEWS.map(([id, , v]) => view(`hv-${id}`, v)), ...ALIGN_VIEWS.map(([id, , v]) => alignView(`hv-${id}`, v))],
};
const src = 'DCS F-16C guide pp. 573, 576, 586; p. 555 (alignment)';

export const hmcsView: PanelSpec = {
  id: 'hmcs-view',
  title: 'Helmet view (HMCS)',
  canvas: [mm(W), mm(H)],
  source: {
    variant: 'DCS F-16C Viper (Block 50)',
    manual: 'Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 Aug 2026)',
    page: 576,
    image: 'p. 576 HMCS figure, 572 x 507 px',
    rectify: 'none: the view through the visor',
    pxPerMm: PX,
    scale: 'Not a cockpit part: the view is drawn 100 mm square.',
    shown: { display: 'hv-dgft' },
    unresolved: [
      'Only the symbology the helmet-cued AIM-9 procedure needs is drawn: aiming cross, heading, airspeed, altitude, g, ARM, DGFT and the seeker diamond.',
      'The sky, the bandit and where it sits in the view are an illustration; the angular scale of the visor is not modelled.',
      'Alignment views (p. 555): the crosses, messages and their spacing are measured off the figures; the apron, glareshield and HUD posts behind them are an illustration. Where each cross starts is the figures\' own example of a misaligned helmet. The guide does not show the view once ROLL is accepted: the alignment symbols are drawn gone.',
    ],
  },
  plate: [],
  engraving: [],
  placements: [{ component: 'mfd-display', indicator: 'display', at: [mm(W / 2), mm(H / 2)], display: helmetDisplay }],
  controls: [],
  indicators: [{
    id: 'display', name: 'Visor view', type: 'display', restPage: 'hv-off', source: src,
    pages: [...VIEWS, ...ALIGN_VIEWS].map(([id, label]) => ({ id: `hv-${id}`, label: `Helmet view: ${label}` })),
    description: 'What the pilot sees through the visor with the HMCS on: the symbology follows the head, so the aiming cross marks where it points.',
  }],
};
