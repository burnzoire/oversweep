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

export const helmetDisplay: MfdDisplay = {
  opening: mm(W), r: mm(60), inset: mm(2), cap: mm(17), width: mm(11), pitch: mm(15), pad: [mm(3), mm(3)],
  pages: VIEWS.map(([id, , v]) => view(`hv-${id}`, v)),
};
const src = 'DCS F-16C guide pp. 573, 576, 586';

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
    ],
  },
  plate: [],
  engraving: [],
  placements: [{ component: 'mfd-display', indicator: 'display', at: [mm(W / 2), mm(H / 2)], display: helmetDisplay }],
  controls: [],
  indicators: [{
    id: 'display', name: 'Visor view', type: 'display', restPage: 'hv-off', source: src,
    pages: VIEWS.map(([id, label]) => ({ id: `hv-${id}`, label: `Helmet view: ${label}` })),
    description: 'What the pilot sees through the visor with the HMCS on: the symbology follows the head, so the aiming cross marks where it points.',
  }],
};
