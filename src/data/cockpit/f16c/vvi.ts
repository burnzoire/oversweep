import type { PanelSpec, Pt } from '../types';
import { tracer } from '../trace.ts';

/**
 * F-16C vertical velocity indicator (instrument panel), DCS.
 *
 * Reference: the guide's p. 52 "Vertical Velocity Indicator (VVI)" image
 * (110 x 209 JPEG, extracted with PyMuPDF, image 01). The camera is
 * square-on, so it is traced unrectified. The tape is linear: ticks every
 * 100 ft/min, 7.15 px apart (from a brightness profile down the tick
 * column). Values are reference pixels, the tape's relative to the window
 * centre `W`.
 */
const PX = 2.85;
const { mm, path } = tracer(PX);
const W = [54.5, 108] as const;
const rel = tracer(PX, [-W[0], -W[1]]).path;
const src = 'DCS F-16C guide p. 52';
const PER = 7.15 / 100;
const label = (v: number) => {
  const t = Math.abs(v) === 500 ? '.5' : String(Math.abs(v) / 1000);
  return { value: v, text: t, x: mm(t === '.5' ? 4.5 : 6), cap: mm(v ? 15 : 17), width: mm(t === '.5' ? 13 : t === '1' ? 5 : 10) };
};
const letters = (s: string, x: number, ys: number[], cap: number) => [...s].map((t, i) => ({ text: t, at: [mm(x), mm(ys[i])] as Pt, cap: mm(cap), width: mm(t === 'I' || t === '1' ? 3 : cap * 0.7) }));

export const vvi: PanelSpec = {
  id: 'vvi',
  title: 'Vertical velocity indicator',
  canvas: [mm(110), mm(209)],
  source: {
    variant: 'DCS F-16C Viper (Block 50)',
    manual: 'Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 Aug 2026)',
    page: 52,
    image: 'p. 52 "Vertical Velocity Indicator (VVI)" image, 110 x 209 px',
    rectify: 'not rectified: the camera is square-on to the indicator',
    pxPerMm: PX,
    scale: 'No fastener shows. Taken at the AoA indicator\'s 2.85 px/mm: the two are guide images of matching instruments at the same size on the same page, with cases of the same width.',
    shown: { vvi: '0' },
    unresolved: [
      'Only −1,100 to +1,200 ft/min of the tape shows in the image, labelled 1, .5, 0, .5, 1 (thousands). Further labels are taken to run every 1,000 ft/min out to 6.',
      'The index triangles sit about 2 px above the 0 tick in the image; the index is drawn between them, at 0.',
      'Traced from the image: below -77 ft/min the tape is dark with its ticks and numerals light, but for a light strip down its right edge (x 67.5–75.5 px); a thin outlined bar runs across the tape from +77 to -77 ft/min; the 0 sits in a dark box from +175 ft/min down to the dark half. Drawn inverted like the other instruments: the dark parts white with black printing, the light parts black with white printing. The index triangles are yellow. A dark mark across the light strip at about -750 ft/min is not drawn.',
    ],
  },
  plate: [
    { d: path('M10 2H100Q108 2 108 10V199Q108 207 100 207H10Q2 207 2 199V10Q2 2 10 2Z') },
  ],
  engraving: [],
  placements: [
    {
      component: 'tape-window', indicator: 'vvi', at: [mm(W[0]), mm(W[1])] as Pt,
      tape: {
        window: [mm(91), mm(172)], index: mm(0.5), per: mm(PER), from: -6000, to: 6000, band: [mm(-26.5), mm(23.5)],
        ticks: [
          { step: 100, skip: 500, x: [mm(-24.5), mm(-12.5)], width: mm(1.8) },
          { step: 500, x: [mm(-24.5), mm(-7.5)], width: mm(2.2) },
        ],
        labels: [-6000, -5000, -4000, -3000, -2000, -1000, -500, 0, 500, 1000, 2000, 3000, 4000, 5000, 6000].map(label),
        inverse: [
          { from: -6000, to: -77, x: [mm(-27.5), mm(13)] },
          { from: -77, to: 175, x: [mm(-2), mm(14)] },
          { from: -6000, to: 77, x: [mm(21), mm(24.5)] },
          { from: 70, to: 84, x: [mm(-26.5), mm(21)] },
          { from: -84, to: -70, x: [mm(13), mm(21)] },
        ],
        blanks: [{ from: -70, to: 70, x: [mm(-26.5), mm(-2)] }],
        dark: true,
        invert: true,
        marksPaint: 'yellow',
        marks: rel('M10 102L25 107L10 112ZM100 102L85 107L100 112Z'),
        legends: [...letters('VVI', -37.5, [-65, -46, -28], 15), ...letters('1000FPM', -36, [11, 22, 33, 44, 55, 66, 77], 8.5)],
      },
    },
  ],
  controls: [],
  indicators: [
    {
      id: 'vvi', name: 'Vertical velocity tape', type: 'gauge', unit: 'ft/min', rest: 0, range: [-6000, 6000, 100],
      description: 'Rate of climb or descent from the CADC, read against the index on a tape of ±6,000 ft/min: long ticks every 500 ft/min, short ones every 100. The tape is light above 0 (climbing) and dark below it (descending).',
      source: src,
    },
  ],
};
