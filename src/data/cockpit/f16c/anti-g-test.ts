import type { PanelSpec } from '../types';
import { tracer } from '../trace.ts';

/**
 * F-16C ANTI-G TEST button (left console, aft, beside the MANUAL TRIM panel), DCS.
 *
 * Reference: the guide gives the button no image of its own; it is labelled in
 * the p. 62 "Left Console" overview (1152 x 608 JPEG, extracted with PyMuPDF,
 * image 01). The panel (overview x 40–180, y 290–450) is cropped, scaled up
 * 4x and rectified on its top corners and the side edges at the foot of the
 * TEST button:
 *   python3 -I scripts/panel-trace.py <crop4.png> <out> 116,136 504,136 72,480 480,480 600 640
 * Measurements below are in those rectified pixels and stored in mm.
 */
const PX = 5.7;
const { pt, mm, path } = tracer(PX);
const src = 'DCS F-16C guide p. 62 (left console overview)';
const L = (at: [number, number], text: string, cap: number, width?: number) =>
  ({ kind: 'text' as const, at: pt(...at), text, cap: mm(cap), ...(width ? { width: mm(width) } : {}) });

export const antiGTest: PanelSpec = {
  id: 'anti-g-test',
  title: 'ANTI-G TEST button',
  canvas: [mm(560), mm(580)],
  source: {
    variant: 'DCS F-16C Viper (Block 50)',
    manual: 'Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 Aug 2026)',
    page: 62,
    image: 'p. 62 "Left Console" overview image, 1152 x 608 px; the ANTI-G panel cropped from x 40–180, y 290–450 and scaled up 4x',
    rectify: 'python3 -I scripts/panel-trace.py <crop4.png> <out> 116,136 504,136 72,480 480,480 600 640 (crop of the overview, 4x)',
    pxPerMm: PX,
    scale: 'In the overview the panel is about half as wide as the MANUAL TRIM panel beside it (140 mm), so about 72 mm wide; across the 410 rectified pixels between its side edges that is 5.7 px/mm (1.4 px/mm in the overview itself).',
    shown: { test: 'out' },
    unresolved: [
      'The overview shows the panel small and from a steep angle: about 1.4 px a millimetre, so positions are good to a millimetre or so and the plate edges, legends and button size are approximate.',
      'The panel\'s foot runs under the seat cushion; the plate is drawn on to the foot of the image.',
      'The title reads ANTI and G down the left edge, with a gap where the hyphen would be; no hyphen shows at this resolution, so none is drawn.',
      'A printed cross sits right of ANTI, as on other panels. The two oval heads on the panel\'s top edge are taken to belong to the panel above and are not drawn.',
      'The guide labels the button but does not describe it. What it does is not stated; it is drawn as a plain momentary button.',
    ],
  },
  plate: [
    { d: path('M97 128H490Q497 128 497 135V570H90V135Q90 128 97 128Z') },
  ],
  engraving: [
    ...([['A', 330], ['N', 355], ['T', 379], ['I', 404], ['G', 482]] as const).map(([t, y]) => L([101, y], t, 20, t === 'I' ? 4 : 14)),
    L([275, 393], 'TEST', 14, 46),
    { kind: 'path', pen: 'fine', d: path('M131 356H143M137 350V362') },
  ],
  placements: [
    { component: 'screw-medium', at: pt(287, 184) },
    { component: 'push-round-xl-plain', control: 'test', at: pt(270, 477) },
  ],
  controls: [
    {
      id: 'test', name: 'ANTI-G TEST button', type: 'pushbutton',
      positions: [
        { id: 'out', label: 'Released', hold: 'stable' },
        { id: 'in', label: 'Pressed', hold: 'momentary', spring: 'out' },
      ],
      initial: 'out',
      description: 'Test button for the anti-g suit system. The guide labels it on the left console but does not describe it.',
      source: src,
    },
  ],
  indicators: [],
};
