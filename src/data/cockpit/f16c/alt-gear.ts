import type { PanelSpec } from '../types';
import { tracer } from '../trace.ts';
import { INK, PAPER, PENS } from '../components.ts';

/**
 * F-16C ALT GEAR handle (left auxiliary console, beside the THREAT WARNING AUX
 * panel), DCS, drawn looking straight down on the console.
 *
 * Reference: the guide's p. 57 "ALT GEAR Handle" image (132 x 216 JPEG,
 * extracted with PyMuPDF, image 06), a steep view from above and to the left.
 * The recess is squared up about its centre line (x 72.5); the T-handle's
 * crossbar lies along it with the stem between. Values are reference pixels,
 * converted to mm by `tracer`.
 */
const PX = 3.0;
const { pt, mm, path } = tracer(PX);
const src = 'DCS F-16C guide p. 57';
const pen = (w: keyof typeof PENS) => `stroke="${INK}" stroke-width="${PENS[w]}"`;
const CX = 72.5, HUB_Y = 112;

/** The T-handle seen from above: the crossbar along the recess and the round end of the stem at its middle, moved (dx, dy) px; pulled, the stem shows running back into the recess. */
function handle(dx: number, dy: number) {
  const x = CX + dx, y = HUB_Y + dy;
  const stem = dx || dy ? `<path d="${path(`M${CX - 7} ${HUB_Y}L${x - 7} ${y}L${x + 7} ${y}L${CX + 7} ${HUB_Y}Z`)}" fill="${PAPER}" ${pen('medium')}/>` : '';
  const bar = path(`M${x - 11} ${y - 44}Q${x - 11} ${y - 55} ${x} ${y - 55}Q${x + 11} ${y - 55} ${x + 11} ${y - 44}V${y + 44}Q${x + 11} ${y + 55} ${x} ${y + 55}Q${x - 11} ${y + 55} ${x - 11} ${y + 44}Z`);
  return stem + `<path d="${bar}" fill="${PAPER}" ${pen('heavy')}/>` +
    `<circle cx="${mm(x)}" cy="${mm(y)}" r="${mm(15)}" fill="${PAPER}" ${pen('medium')}/><circle cx="${mm(x)}" cy="${mm(y)}" r="${mm(9)}" fill="none" ${pen('fine')}/>`;
}

export const altGear: PanelSpec = {
  id: 'alt-gear',
  title: 'ALT GEAR handle',
  canvas: [mm(160), mm(216)],
  source: {
    variant: 'DCS F-16C Viper (Block 50)',
    manual: 'Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 Aug 2026)',
    page: 57,
    image: 'p. 57 "ALT GEAR Handle" image, 132 x 216 px',
    rectify: 'not rectified: the recess is squared up about its centre line (x 72.5); the handle is redrawn from above',
    pxPerMm: PX,
    scale: 'No fastener shows. In the p. 55 left auxiliary console overview the recess is about a fifth of the CMDS panel\'s width (149 mm) across, about 28 mm; the guide image\'s 75 px recess gives about 3 px/mm.',
    shown: { handle: 'stowed' },
    unresolved: [
      'The image is a small, steep view: the T-handle\'s crossbar is drawn along the recess, as the image shows it lying, with the round end of its stem at the middle, square-on from above. Sizes are good to a few millimetres.',
      'The recess outline (chamfered top corners, rounded foot) is measured on its visible edges and mirrored about its centre line.',
      'How far the handle comes out when pulled is not stated; the pulled position is drawn moved out aft and inboard of the recess with its stem showing.',
    ],
  },
  plate: [
    { d: path('M2 2H158V214H2Z') },
  ],
  engraving: [
    // The recess the handle sits in.
    { kind: 'path', pen: 'heavy', d: path(`M${CX - 11} 15H${CX + 11}L${CX + 37.5} 40V160Q${CX + 37.5} 178 ${CX + 19.5} 178H${CX - 19.5}Q${CX - 37.5} 178 ${CX - 37.5} 160V40Z`) },
  ],
  placements: [
    {
      component: 'traced', control: 'handle', at: pt(CX, HUB_Y), hit: [mm(30), mm(10), mm(128), mm(204)],
      shapes: {
        stowed: { d: '', svg: handle(0, 0) },
        pulled: { d: '', svg: handle(40, 30) },
      },
    },
  ],
  controls: [
    {
      id: 'handle', name: 'ALT GEAR handle', type: 'toggle', travel: 'vertical',
      positions: [
        { id: 'stowed', label: 'Stowed', hold: 'stable' },
        { id: 'pulled', label: 'Pulled', hold: 'stable' },
      ],
      initial: 'stowed',
      description: 'Pulled to lower the landing gear when the hydraulics have failed or the landing gear handle cannot be lowered.',
      source: src,
    },
  ],
  indicators: [],
};
