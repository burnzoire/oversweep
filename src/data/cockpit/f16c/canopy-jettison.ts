import type { PanelSpec } from '../types';
import { tracer } from '../trace.ts';
import { INK, PAINTS, PAPER, PENS, text } from '../components.ts';

/**
 * F-16C CANOPY JETTISON T-handle (left console, forward of the FUEL panel), DCS.
 *
 * Reference: the guide's p. 74 "Canopy Jettison T-Handle" image (330 x 211
 * JPEG, extracted with PyMuPDF, image 01), seen from aft and above. The bar
 * face is squared up about the stem's centre line (x 168). Values are
 * reference pixels, converted to mm by `tracer`.
 */
const PX = 3.5;
/** How far the drawn handle rises when pulled (reference px); the drawing sits that far down its canvas to leave room. */
const PULL = 42;
const { pt, mm, path } = tracer(PX, [0, PULL]);
const src = 'DCS F-16C guide p. 74';
const pen = (w: keyof typeof PENS) => `stroke="${INK}" stroke-width="${PENS[w]}"`;
/** Black hazard stripes on the bar's lower half: tops 58 px apart, each leaning 45 px left over the half's height. */
const STRIPES = [0, 1, 2, 3].map(k => 93 + 58 * k);

/** The T-handle with its top `dy` reference px above the stowed position; the stem reaches down into the mount either way. */
function handle(dy: number) {
  const y = (v: number) => v - dy;
  const p = (d: string) => path(d.replace(/(-?\d*\.?\d+) (-?\d*\.?\d+)/g, (_, a, b) => `${a} ${y(+b)}`));
  const bar = p('M32 12H283V82H32Z');
  const stem = path(`M140 ${y(82)}V196H196V${y(82)}`);
  const stripes = STRIPES.map(x => p(`M${x} 48H${x + 17}L${x - 28} 82H${x - 45}Z`)).join('');
  const caps = [[10, 20], [306, 316]].map(([x0, x1]) => p(`M${x0} 22H${x1}V74H${x0}Z`)).join('') + p('M20 40H32V48H20ZM283 40H306V48H283Z');
  return `<path d="${stem}" fill="${PAINTS.yellow}" ${pen('medium')}/>` +
    `<path d="${p('M157 112H181V196H157Z')}" fill="none" ${pen('fine')}/>` +
    `<path d="${caps}" fill="${PAPER}" ${pen('medium')}/>` +
    `<path d="${bar}" fill="${PAINTS.yellow}" ${pen('heavy')}/>` +
    `<path d="${stripes}" fill="${INK}" stroke="none"/>` +
    text(mm(158), mm(y(31) + PULL), 'CANOPY JETTISON', mm(17), mm(214));
}

export const canopyJettison: PanelSpec = {
  id: 'canopy-jettison',
  title: 'Canopy jettison T-handle',
  canvas: [mm(330), mm(211 + PULL)],
  source: {
    variant: 'DCS F-16C Viper (Block 50)',
    manual: 'Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 Aug 2026)',
    page: 74,
    image: 'p. 74 "Canopy Jettison T-Handle" image, 330 x 211 px',
    rectify: 'not rectified: the bar face is level in the image and is squared up about the stem centre line (x 168)',
    pxPerMm: PX,
    scale: 'The two mounting screws (about 24 px across) are the shared `screw` (6.8 mm), giving 3.5 px/mm: a bar 72 mm long.',
    shown: { handle: 'stowed' },
    unresolved: [
      'The camera looks down at the handle from aft; the bar\'s face is drawn square-on and the stem as seen, running down into its mount between the two screws.',
      'How far the handle comes out when pulled is not stated; the pulled position is drawn 12 mm out to show the stem. The guide gives no cold-and-dark position other than stowed.',
      'The stripe edges are evened to 58 px apart; the guide image shows them at 55 to 60 px.',
    ],
  },
  plate: [
    // The handle's mounting plate: rounded upper corners, its sides running in to the foot of the stem.
    { d: path('M72 96H261Q276 96 271 110L206 200H130L65 110Q60 96 72 96Z') },
  ],
  engraving: [],
  placements: [
    { component: 'screw', at: pt(90, 123) },
    { component: 'screw', at: pt(247, 123) },
    {
      component: 'traced', control: 'handle', at: pt(168, 196), hit: [mm(8), 0, mm(312), mm(200 + PULL)],
      shapes: {
        stowed: { d: '', svg: handle(0) },
        pulled: { d: '', svg: handle(PULL) },
      },
    },
  ],
  controls: [
    {
      id: 'handle', name: 'CANOPY JETTISON T-handle', type: 'toggle', travel: 'vertical',
      positions: [
        { id: 'pulled', label: 'Pulled', hold: 'stable' },
        { id: 'stowed', label: 'Stowed', hold: 'stable' },
      ],
      initial: 'stowed',
      description: 'Pulled in an emergency, it separates the canopy from the aircraft: the other way to get rid of the canopy if the ejection handle has been pulled but the canopy has not gone, which would prevent ejection.',
      source: src,
    },
  ],
  indicators: [],
};
