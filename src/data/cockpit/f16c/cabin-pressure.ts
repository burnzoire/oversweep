import type { Dial, PanelSpec, Pt } from '../types';
import { tracer } from '../trace.ts';

/**
 * F-16C cabin pressure indicator (right auxiliary console), DCS.
 *
 * Reference: the guide's p. 61 "Cabin Pressure" image (220 x 224 JPEG,
 * extracted with PyMuPDF, image 05), rectified with one affine
 * (`scripts/gauge-dial.py`, blob map in docs/cockpit/): all 51 ticks found
 * clear of the needle, the centre fitted to the inner tick ends, tick angle
 * rms 0.08°. The scale is linear, 6.0° per 1,000 ft, a long tick every 5 and
 * a short one every 1. Values below are rectified reference pixels (relative
 * to the dial centre inside the dial), converted to mm by `tracer`.
 */
const PX = 3.93;
const { pt, mm, path } = tracer(PX);
const src = 'DCS F-16C guide p. 61';
const lg = (text: string, x: number, y: number, cap: number, w?: number) => ({ text, at: pt(x, y) as Pt, cap: mm(cap), ...(w ? { width: mm(w) } : {}) });

const dial: Dial = {
  bezel: mm(112), face: mm(104), hub: mm(8),
  scale: [[0, 176.2], [50, 476.2]],
  ticks: [
    { from: 0, to: 50, step: 5, r: [mm(82), mm(100.5)], width: mm(2.6) },
    { from: 1, to: 49, step: 1, skip: 5, r: [mm(91), mm(100.5)], width: mm(2.0) },
  ],
  legends: [
    lg('0', 5.3, 74.5, 16, 10.7), lg('10', -56.5, 41.4, 16.3, 17), lg('20', -59.9, -32.4, 16.4, 22.1),
    lg('30', -4, -70.7, 16.4, 21.4), lg('40', 53.4, -40.3, 16.1, 21.6), lg('50', 58.7, 30.5, 16.3, 21.1),
    lg('CABIN', -1.8, -40.4, 12.5, 53.4), lg('PRESS ALT', 2, 21, 10.4, 61), lg('x 1000', 2.2, 39.3, 10.4, 44.7),
  ],
  needle: mm(91),
  needleArt: 'bar',
};

export const cabinPressure: PanelSpec = {
  id: 'cabin-pressure',
  title: 'Cabin pressure indicator',
  canvas: [mm(249), mm(248)],
  source: {
    variant: 'DCS F-16C Viper (Block 50)',
    manual: 'Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 Aug 2026)',
    page: 61,
    image: 'p. 61 "Cabin Pressure" image, 220 x 224 px',
    rectify: 'python3 -I scripts/gauge-dial.py fit <p61-05.jpeg> <scratch> docs/cockpit/f16c-cabin-pressure-dial-map.json (x\' = 1.02671x + 0.01189y + 10.00, y\' = 0.01189x + 1.00529y + 10.00; output 249 x 248)',
    pxPerMm: PX,
    scale: 'Taken at the EPU FUEL indicator\'s 3.93 px/mm: the two are guide images of the same size from the same console, and the corner screw heads match the shared `screw-small` (4.2 mm). The dial face is then 53 mm across, a 2-inch instrument.',
    shown: { 'cabin-pressure': '7.3' },
    unresolved: [
      'The needle is shown at about 7,300 ft in the guide. Cold and dark the cabin is at the airfield\'s pressure altitude; 0 is used.',
      'The needle\'s root is hidden under the dial\'s centre with no visible hub; a small hub is drawn.',
      'The corner screws are cut by the image edge; they are placed where their visible parts put them.',
    ],
  },
  plate: [
    { d: path('M4 4H245V244H4Z') },
  ],
  engraving: [],
  placements: [
    ...([[16.2, 16.1], [225.7, 20.5], [20.8, 227.2], [228.1, 227.6]] as const).map(([x, y]) => ({ component: 'screw-small' as const, at: pt(x, y) })),
    { component: 'gauge', indicator: 'cabin-pressure', at: pt(118.71, 121.12), dial },
  ],
  controls: [],
  indicators: [
    { id: 'cabin-pressure', name: 'Cabin pressure altitude', type: 'gauge', unit: '× 1,000 ft', rest: 0, range: [0, 50, 0.5], description: 'Cockpit pressure expressed as a pressure altitude, 0 to 50,000 ft in 1,000 ft steps: 7 means the cockpit is at the pressure of 7,000 ft.', source: src },
  ],
};
