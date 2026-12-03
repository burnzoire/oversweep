import type { Placement, PanelSpec } from '../types';
import { tracer } from '../trace.ts';

/**
 * F-16C angle-of-attack indexer (instrument panel, left of the HUD), DCS: three symbol lights in an upright hooded
 * housing with a flat dimming lever out of its left side.
 *
 * Reference: the guide's p. 44 "AoA Indexer" image (154 x 294, `pdfimages -j -f 44 -l 44`). Values are reference
 * pixels of that image, converted to mm by `tracer`.
 */
const PX = 5.65;
const { pt, mm, path } = tracer(PX);
const src = 'DCS F-16C guide p. 44';

type Poly = [number, number][];
/** A straight light bar from `a` to `b`, `w` wide. */
function bar(a: [number, number], b: [number, number], w = 6): Poly {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]], len = Math.hypot(dx, dy), ox = (-dy / len) * (w / 2), oy = (dx / len) * (w / 2);
  return [[a[0] + ox, a[1] + oy], [b[0] + ox, b[1] + oy], [b[0] - ox, b[1] - oy], [a[0] - ox, a[1] - oy]];
}
/** The donut: two arcs of a ring, split left and right of its centre. */
const RING = { x: 102.7, y: 158.5, r: 19, w: 5.5, gap: 20 };
function arc(from: number, to: number, steps = 16): Poly {
  const { x, y, r, w } = RING;
  const side = (radius: number): Poly => Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [x + radius * Math.cos(a), y + radius * Math.sin(a)];
  });
  return [...side(r + w / 2), ...side(r - w / 2).reverse()];
}

/** A lamp drawn as its own symbol; `box` (reference px: x, y, width, height) is what a click selects. */
const light = (indicator: string, [x, y, w, h]: [number, number, number, number], shapes: Poly[]): Placement => ({
  component: 'lamp-shape', indicator, at: pt(x, y), size: [mm(w), mm(h)],
  d: shapes.map(s => s.map(([u, v], i) => `${i ? 'L' : 'M'}${mm(u - x)} ${mm(v - y)}`).join('') + 'Z').join(''),
});

const LEVER = 'M6 129H54V146H6Z';

export const aoaIndexer: PanelSpec = {
  id: 'aoa-indexer',
  title: 'AoA indexer',
  canvas: [mm(154), mm(294)],
  source: {
    variant: 'DCS F-16C Viper (Block 50)',
    manual: 'Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 Aug 2026)',
    page: 44,
    image: 'p. 44 "AoA Indexer" image, 154 x 294 px',
    rectify: 'none: the housing is squared up from the guide image, which sees it a little from the left',
    pxPerMm: PX,
    scale: 'No shared component on this image. The same scale as the AR status / NWS indicator, whose guide image is the same size: an assumption.',
    shown: { 'dimming-lever': 'bright' },
    unresolved: [
      'The lights are shown lit in the guide (red, green, yellow); they are drawn unlit here.',
      'The guide text says the dimming lever rotates downward to dim; its travel and detents are not shown. It is drawn with two positions.',
      'The left side wall the camera sees at an angle, and the mounting below the crop, are not drawn.',
      'Physical size rests on the assumed scale: the guide gives no dimension.',
    ],
  },
  plate: [
    { d: path('M47 268H147V294H47Z') },
    { d: path('M58 59H138V268H58Z') },
    // Hood: a thin sheet round the left, top and right.
    { d: path('M51 5H141V268H138V59H58V268H51Z'), raised: true },
  ],
  engraving: [],
  placements: [
    light('high', [80, 69, 49, 45], [bar([85, 72], [96.5, 111]), bar([123.5, 72.5], [111, 111])]),
    light('optimal', [80, 136, 46, 45], [arc(180 + RING.gap, 360 - RING.gap), arc(RING.gap, 180 - RING.gap)]),
    light('low', [75, 201, 51, 45], [bar([93.5, 204.5], [80, 242]), bar([108.5, 204.5], [121, 242])]),
    {
      component: 'traced', control: 'dimming-lever', at: pt(54, 137.5),
      shapes: { bright: { d: path(LEVER) }, dim: { d: path('M8 150L50 129L58 144L16 165Z') } },
      hit: [mm(2), mm(122), mm(56), mm(48)], under: true,
    },
  ],
  controls: [
    {
      id: 'dimming-lever', name: 'Dimming lever', type: 'toggle', travel: 'vertical',
      positions: [{ id: 'bright', label: 'Up (bright)', hold: 'stable' }, { id: 'dim', label: 'Down (dim)', hold: 'stable' }],
      initial: 'bright',
      description: 'Rotating the lever downward dims the indicator lights.',
      source: src,
    },
  ],
  indicators: [
    { id: 'high', name: 'High AoA light', type: 'lamp', colour: 'red', description: 'Angle of attack 14° or more: above the optimum, and losing energy.', source: src },
    { id: 'optimal', name: 'Optimal AoA light', type: 'lamp', colour: 'green', description: 'Angle of attack 11.1° to 13.9°: on speed. When landing, hold 11° to 13°.', source: src },
    { id: 'low', name: 'Low AoA light', type: 'lamp', colour: 'amber', description: 'Angle of attack 11° or less: below the optimum, and gaining energy.', source: src },
  ],
};
