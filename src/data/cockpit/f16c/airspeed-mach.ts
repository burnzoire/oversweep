import type { Dial, PanelSpec, Pt } from '../types';
import { tracer } from '../trace.ts';
import { scaleAngle } from '../dial.ts';

/**
 * F-16C airspeed/Mach indicator (instrument panel), DCS.
 *
 * Reference: the guide's p. 51 "Airspeed and Mach Indicator" image (286 x 284
 * JPEG, extracted with PyMuPDF, image 01), rectified with one affine
 * (`scripts/gauge-dial.py`, blob map in docs/cockpit/): the centre fitted to
 * the inner ends of the 10-knot ticks. The scale is non-linear, so it is a
 * knot every 10 kt to 400 and every 50 kt above. Values are rectified
 * reference pixels relative to the dial centre, converted to mm.
 */
const PX = 3.1;
const { pt, mm, path } = tracer(PX);
const src = 'DCS F-16C guide p. 51';
const C = [154.35, 150.39] as const;
const SCALE: [number, number][] = [
  [80, 15.64], [90, 25.46], [100, 34.7], [110, 44.7], [120, 54.9], [130, 65.5], [140, 76.55], [150, 87.75], [160, 98.45], [170, 108.83],
  [180, 118.99], [190, 128.65], [200, 135.9], [210, 142.83], [220, 149.24], [230, 155.37], [240, 161.26], [250, 166.58], [260, 172.06],
  [270, 177.43], [280, 182.47], [290, 187.28], [300, 192.0], [310, 196.74], [320, 201.05], [330, 205.25], [340, 209.33], [350, 213.42],
  [360, 217.08], [370, 220.75], [380, 224.59], [390, 228.6], [400, 232.0], [450, 249.0], [500, 264.8], [550, 278.5], [600, 291.7],
  [650, 303.4], [700, 314.8], [750, 325.59], [800, 336.5], [850, 345.81],
];
const rad = (a: number) => a * Math.PI / 180;
const polar = (r: number, a: number) => [mm(r * Math.sin(rad(a))), mm(-r * Math.cos(rad(a)))] as const;
const f = (v: number) => v.toFixed(2);
/** White triangles at each hundred knots, pointing in from the rim. */
const TRIANGLES = [100, 200, 300, 400, 500, 600, 700, 800].map(v => {
  const a = scaleAngle(SCALE, v), w = 2.2;
  const [x0, y0] = polar(100, a), [x1, y1] = polar(112, a - w), [x2, y2] = polar(112, a + w);
  return `M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}Z`;
}).join('');
/** Mach window, with the pointer up: an annular sector from 32° before the pointer to 28° after it. */
const WINDOW = (() => {
  const [a0, a1, r0, r1] = [-32, 28, 23, 72];
  const [p, q, s, t] = [polar(r0, a0), polar(r1, a0), polar(r1, a1), polar(r0, a1)];
  return `M${f(p[0])} ${f(p[1])}L${f(q[0])} ${f(q[1])}A${f(mm(r1))} ${f(mm(r1))} 0 0 1 ${f(s[0])} ${f(s[1])}L${f(t[0])} ${f(t[1])}A${f(mm(r0))} ${f(mm(r0))} 0 0 0 ${f(p[0])} ${f(p[1])}Z`;
})();
/** Mach disc, 38° per Mach from the spacing of the .5 and 1.0 legends. */
const MACH_DEG = 38;
const lg = (text: string, x: number, y: number, cap = 18, w?: number) => ({ text, at: [mm(x), mm(y)] as Pt, cap: mm(cap), ...(w ? { width: mm(w) } : {}) });

const dial: Dial = {
  bezel: mm(118), face: mm(113), hub: mm(6),
  scale: SCALE,
  ticks: [
    { from: 80, to: 400, step: 10, skip: 50, r: [mm(96.5), mm(111)], width: mm(2.3) },
    { from: 150, to: 350, step: 100, r: [mm(92.4), mm(109.4)], width: mm(4.4) },
    { from: 450, to: 850, step: 100, r: [mm(96.5), mm(111)], width: mm(2.3) },
  ],
  marks: TRIANGLES + `M${f(mm(-73))} 0a${f(mm(73))} ${f(mm(73))} 0 1 0 ${f(mm(146))} 0a${f(mm(73))} ${f(mm(73))} 0 1 0 ${f(-mm(146))} 0`,
  legends: [
    lg('1', 55, -73, 18, 5), lg('1.5', 91.65, -1.6, 18, 20.8), lg('2', 59.4, 64.2, 18, 11), lg('3', -18.1, 86.1, 18, 11),
    lg('4', -70.4, 59.6, 18, 11), lg('5', -91.5, 10.9, 18, 11), lg('6', -85.4, -31.1, 18, 11), lg('7', -62.2, -62.1, 18, 11),
    lg('8', -32.2, -81.6, 18, 11), lg('KNOTS', 2.27, -94, 9, 30), lg('x100', 2.2, -83, 9, 19),
  ],
  disc: {
    indicator: 'mach', follows: 'airspeed', window: WINDOW,
    printed: [[0.5, (0.5 - 1) * MACH_DEG], [2.2, (2.2 - 1) * MACH_DEG]],
    ticks: [
      { from: 0.5, to: 2.2, step: 0.1, skip: 0.5, r: [mm(54), mm(63)], width: mm(1.8) },
      { from: 0.5, to: 2.0, step: 0.5, r: [mm(51), mm(65)], width: mm(2.2) },
    ],
    labels: [['.5', 0.5], ['1.0', 1], ['1.5', 1.5], ['2.0', 2]].map(([t, v]) => ({ value: v as number, text: t as string, r: mm(42), cap: mm(10), width: mm((t as string).length * 5), rotate: 90 })),
  },
  needle: mm(100),
  pointers: [
    { indicator: 'vne', art: 'hand', length: mm(80), base: mm(5), tip: mm(1), tail: -mm(70), scale: SCALE },
    { indicator: 'index', art: 'hand', length: mm(111), base: mm(5), tip: mm(5), tail: -mm(102), scale: SCALE },
  ],
};

export const airspeedMach: PanelSpec = {
  id: 'airspeed-mach',
  title: 'Airspeed/Mach indicator',
  canvas: [mm(308), mm(300)],
  source: {
    variant: 'DCS F-16C Viper (Block 50)',
    manual: 'Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 Aug 2026)',
    page: 51,
    image: 'p. 51 "Airspeed and Mach Indicator" image, 286 x 284 px',
    rectify: 'python3 -I scripts/gauge-dial.py fit <p51-01.jpeg> <scratch> docs/cockpit/f16c-airspeed-dial-map.json (x\' = 0.99771x - 0.00705y + 12.00, y\' = -0.00705x + 0.97829y + 12.02; output 308 x 300)',
    pxPerMm: PX,
    scale: 'The corner screw heads (about 13 px) are the shared `screw-small` (4.2 mm), giving 3.1 px/mm: a dial about 73 mm across.',
    shown: { airspeed: '350', mach: '0.79', vne: '800', index: '850' },
    unresolved: [
      'The Mach window sits across the pointer in the image, from 32° before it to 28° after it; it is drawn turning with the pointer, with the Mach disc behind it read under the pointer. The guide image is too small to show how the window and disc move.',
      'Only the .5 and 1.0 Mach legends show, about 19° apart; the Mach disc is drawn linear at 38° per Mach from 0.5 to 2.2, with ticks every 0.1. The image\'s Mach ticks do not register with that spacing.',
      'The reference index stands at the top of the dial in the image, past 850 kt; it is drawn at 850, the end of the scale.',
      'The VNE pointer is the small red pointer under the 8; it is drawn as a plain black wedge at 800 kt.',
      'Cold and dark the pointer rests below the first mark; it is drawn at 80 kt, with the Mach disc at 0.5.',
      'SET INDEX is printed on the knob\'s face; the shared plain knob is drawn over it, so the legend does not show.',
      'The top right corner of the case is hidden behind a bracket; its screw is not drawn. The faint round marks round the case edge are not drawn.',
    ],
  },
  plate: [
    { d: path('M20 12H288Q296 12 296 20V280Q296 288 288 288H20Q12 288 12 280V20Q12 12 20 12Z') },
  ],
  engraving: [
    { kind: 'text', at: pt(258, 247), text: 'SET', cap: mm(8), width: mm(17), rotate: 45 },
    { kind: 'text', at: pt(251, 259), text: 'INDEX', cap: mm(8), width: mm(27), rotate: 45 },
  ],
  placements: [
    ...([[25, 25], [25, 277], [278, 275]] as const).map(([x, y]) => ({ component: 'screw-small' as const, at: pt(x, y) })),
    { component: 'gauge', indicator: 'airspeed', at: pt(...C), dial },
    { component: 'knob-plain', control: 'set-index', at: pt(255, 253) },
  ],
  controls: [
    {
      id: 'set-index', name: 'SET INDEX knob', type: 'rotary',
      positions: Array.from({ length: 8 }, (_, i) => ({ id: `a${i * 45}`, label: `Turned ${i * 45}°`, angle: i * 45 - 180, hold: 'stable' as const })),
      initial: 'a180',
      description: 'Moves the airspeed reference index round the scale.',
      source: src,
    },
  ],
  indicators: [
    { id: 'airspeed', name: 'Airspeed pointer', type: 'gauge', unit: 'kt', rest: 80, range: [80, 850, 5], description: 'Indicated airspeed on the outer scale, 80 to 850 kt: a tick every 10 kt to 400 kt and every 50 kt above. The scale opens out at low speed for landing.', source: src },
    { id: 'mach', name: 'Mach window', type: 'gauge', unit: 'Mach', rest: 0.5, range: [0.5, 2.2, 0.01], description: 'Mach number from 0.5 to 2.2, read under the airspeed pointer in the window.', source: src },
    { id: 'vne', name: 'VNE pointer', type: 'gauge', unit: 'kt', rest: 800, range: [80, 850, 5], description: 'Velocity never exceed: 800 kt at sea level.', source: src },
    { id: 'index', name: 'Airspeed reference index', type: 'gauge', unit: 'kt', rest: 850, range: [80, 850, 5], description: 'A marker the pilot sets round the scale with the SET INDEX knob, as a reminder of a chosen airspeed.', source: src },
  ],
};
