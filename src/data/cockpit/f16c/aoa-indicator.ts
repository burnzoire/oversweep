import type { PanelSpec, Pt } from '../types';
import { tracer } from '../trace.ts';

/**
 * F-16C angle-of-attack indicator (instrument panel, left of the HUD
 * controls), DCS.
 *
 * Reference: the guide's p. 52 "Angle-of-Attack (AoA) Indicator" image
 * (110 x 229 JPEG, extracted with PyMuPDF, image 07). The camera is square-on,
 * so it is traced unrectified. The tape is linear: white ticks every degree,
 * 11.3 px apart (from a brightness profile down the tick column). Values are
 * reference pixels, the tape's relative to the window centre `W`.
 */
const PX = 2.85;
const { pt, mm, path } = tracer(PX);
const W = [57.5, 115] as const;
const rel = tracer(PX, [-W[0], -W[1]]).path;
const src = 'DCS F-16C guide p. 52';
const PER = 11.3;
const label = (v: number) => ({ value: v, text: String(v), x: mm(-2.5), cap: mm(11), width: mm(Math.abs(v) > 9 || v < 0 ? 10 : 5) });

export const aoaIndicator: PanelSpec = {
  id: 'aoa-indicator',
  title: 'AoA indicator',
  canvas: [mm(110), mm(229)],
  source: {
    variant: 'DCS F-16C Viper (Block 50)',
    manual: 'Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 Aug 2026)',
    page: 52,
    image: 'p. 52 "Angle-of-Attack (AoA) Indicator" image, 110 x 229 px',
    rectify: 'not rectified: the camera is square-on to the indicator',
    pxPerMm: PX,
    scale: 'The two mounting screw heads (about 12 px) are the shared `screw-small` (4.2 mm), giving 2.85 px/mm: a window about 24 mm wide.',
    shown: { aoa: '13.6' },
    unresolved: [
      'Only 9° to 19° of the tape shows in the image; its labels are taken to run every 5° over the whole −5° to 32° scale, and the major ticks to match the 10 and 15 ones.',
      'The coloured region markers are drawn on the tape at the guide\'s values (8.5–11°, 11.1–13.9°, 14–16.5°), touching each other as in the image, which crosses them with a white line at 10° and 15°.',
      'The tape is drawn white with black ticks; in the sim it is black with white ticks. Cold and dark is drawn at 0°.',
    ],
  },
  plate: [
    { d: path('M10 2H100Q108 2 108 10V219Q108 227 100 227H10Q2 227 2 219V10Q2 2 10 2Z') },
  ],
  engraving: [
    { kind: 'path', pen: 'medium', d: path('M24 40H88Q92 40 92 44V178Q92 182 88 182H24Q20 182 20 178V44Q20 40 24 40Z') },
  ],
  placements: [
    ...([[21.4, 17], [85.7, 17], [21.4, 213], [85.7, 213]] as const).map(([x, y]) => ({ component: 'screw-medium' as const, at: pt(x, y) })),
    { component: 'screw-small', at: pt(55, 15) },
    { component: 'screw-small', at: pt(55, 213) },
    {
      component: 'tape-window', indicator: 'aoa', at: pt(...W),
      tape: {
        window: [mm(45), mm(130)], index: mm(0.7), per: mm(PER), from: -5, to: 32,
        ticks: [
          { step: 1, skip: 5, x: [mm(-9.2), mm(4.2)], width: mm(1.6) },
          { step: 5, x: [mm(-21.5), mm(-10.5)], width: mm(1.8) },
        ],
        labels: [-5, 0, 5, 10, 15, 20, 25, 30].map(label),
        fills: [
          { from: 8.5, to: 9.95, x: [mm(4.5), mm(16.5)], paint: 'yellow' },
          { from: 10.05, to: 11, x: [mm(4.5), mm(16.5)], paint: 'yellow' },
          { from: 11, to: 14, x: [mm(4.5), mm(16.5)], paint: 'green' },
          { from: 14, to: 14.95, x: [mm(4.5), mm(16.5)], paint: 'red' },
          { from: 15.05, to: 16.5, x: [mm(4.5), mm(16.5)], paint: 'red' },
        ],
        marks: rel('M20 110.5L33 115.7L20 121ZM91 110.5L77 115.7L91 121Z') + rel('M33 115.7H77'),
        legends: [
          ...(['A', 'O', 'A'] as const).map((t, i) => ({ text: t, at: [mm(-30.5), mm([-55, -38, -22][i])] as Pt, cap: mm(13), width: mm(9) })),
          ...(['D', 'E', 'G'] as const).map((t, i) => ({ text: t, at: [mm(-30.5), mm([22, 32, 42][i])] as Pt, cap: mm(8), width: mm(6) })),
        ],
      },
    },
  ],
  controls: [],
  indicators: [
    {
      id: 'aoa', name: 'AoA scale tape', type: 'gauge', unit: '°', rest: 0, range: [-5, 32, 0.5],
      description: 'Angle of attack read against the index, on a tape from −5° to +32°: long ticks every 5°, short ones every degree. It shows the same as the AoA indexer beside the HUD, with matching coloured markers: yellow 8.5–11° (low AoA, below optimal, gaining energy), green 11.1–13.9° (optimal, on speed) and red 14–16.5° (high AoA, above optimal, losing energy).',
      source: src,
    },
  ],
};
