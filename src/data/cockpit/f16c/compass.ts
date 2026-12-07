import type { PanelSpec } from '../types';
import { tracer } from '../trace.ts';

/**
 * F-16C standby magnetic compass (right auxiliary console), DCS.
 *
 * Reference: the guide's p. 58 "Magnetic Compass" image (220 x 209 JPEG,
 * extracted with PyMuPDF, image 03). The camera is square-on (the window and
 * case edges are level), so it is traced unrectified. The card carries a tick
 * every 5°, taller every 10° and heavy at the labels every 30°; E, 6 and 3
 * sit 53.7 and 45 px apart, so about 1.7 px a degree near the lubber line
 * (the card is a drum and its spacing closes towards the edges). Values are
 * reference pixels, the
 * card's relative to the window centre `W`.
 */
const PX = 3.3;
const { pt, mm, path } = tracer(PX);
const W = [110, 111] as const;
const rel = tracer(PX, [-W[0], -W[1]]).path;
const src = 'DCS F-16C guide p. 58';
const CARD = ['N', '3', '6', 'E', '12', '15', 'S', '21', '24', 'W', '30', '33'];
const label = (v: number) => {
  const t = CARD[((v % 360) + 360) % 360 / 30];
  return { value: v, text: t, x: mm(-14), cap: mm(26), width: mm(t.length > 1 ? 30 : t === '3' ? 13 : 16) };
};
const circle = (x: number, y: number, r: number) =>
  `M${mm(x - r)} ${mm(y)}a${mm(r)} ${mm(r)} 0 1 0 ${mm(2 * r)} 0a${mm(r)} ${mm(r)} 0 1 0 ${-mm(2 * r)} 0`;

export const compass: PanelSpec = {
  id: 'compass',
  title: 'Magnetic compass',
  canvas: [mm(220), mm(209)],
  source: {
    variant: 'DCS F-16C Viper (Block 50)',
    manual: 'Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 Aug 2026)',
    page: 58,
    image: 'p. 58 "Magnetic Compass" image, 220 x 209 px',
    rectify: 'not rectified: the camera is square-on to the compass',
    pxPerMm: PX,
    scale: 'The corner screw heads (about 14 px) are the shared `screw-small` (4.2 mm), giving 3.3 px/mm: a case about 62 mm across.',
    shown: { heading: '66' },
    unresolved: [
      'The card is a drum, so its spacing closes towards the window edges; it is drawn flat at 1.7 px a degree, which puts E and 6 where the image has them and 3 about 4 px to the right.',
      'Only E, 6 and 3 show; the other labels are taken to run every 30° as N, 3, 6, E, 12, 15, S, 21, 24, W, 30, 33.',
      'The card is drawn white with black printing; in the sim it is dark with white printing. Cold and dark the card is drawn at north.',
    ],
  },
  plate: [
    { d: path('M18 8H202Q212 8 212 18V195Q212 205 202 205H18Q8 205 8 195V18Q8 8 18 8Z') },
  ],
  engraving: [
    { kind: 'path', pen: 'medium', d: circle(110, 108, 93) },
    { kind: 'path', pen: 'medium', d: path('M42 163H178') },
  ],
  placements: [
    ...([[25, 32], [200, 30], [20, 186], [196, 186]] as const).map(([x, y]) => ({ component: 'screw-small' as const, at: pt(x, y) })),
    {
      component: 'tape-window', indicator: 'heading', at: pt(...W),
      tape: {
        axis: 'x', window: [mm(130), mm(78)], index: mm(-1), per: mm(-1.7), from: -40, to: 400,
        ticks: [
          { step: 5, skip: 10, x: [mm(10), mm(18)], width: mm(2) },
          { step: 10, skip: 30, x: [mm(6), mm(18)], width: mm(2.2) },
          { step: 30, x: [mm(2), mm(18)], width: mm(3.5) },
        ],
        labels: [-30, 0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330, 360, 390].map(label),
        marks: rel('M109 72V150'),
      },
    },
  ],
  controls: [],
  indicators: [
    {
      id: 'heading', name: 'Compass card', type: 'gauge', unit: '°', rest: 0, range: [0, 359, 1],
      description: 'Magnetic heading read against the lubber line, labelled every 30° (N, 3, 6, E, …) with a tick every 5°. A self-contained standby for when primary power or the navigation system has failed; magnetic variation and manoeuvring make it unreliable for precise heading.',
      source: src,
    },
  ],
};
