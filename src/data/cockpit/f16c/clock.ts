import type { Dial, PanelSpec, Pt } from '../types';
import { tracer } from '../trace.ts';

/**
 * F-16C mechanical clock (right auxiliary console), DCS.
 *
 * Reference: the guide's p. 61 "Mechanical Clock" image (220 x 235 JPEG,
 * extracted with PyMuPDF, image 07), rectified with one affine
 * (`scripts/gauge-dial.py`, blob map in docs/cockpit/): 40 one-minute ticks,
 * the centre fitted to their inner ends, tick angle rms 0.14°. The printed
 * dial sits turned 2.05° clockwise in the image; it is drawn square, with
 * the hands' measured angles taken back by the same amount. Values are
 * rectified reference pixels relative to the dial centre, converted to mm.
 */
const PX = 3.2;
const { pt, mm, path } = tracer(PX);
const src = 'DCS F-16C guide p. 61';
const at = (r: number, deg: number): Pt => [mm(r * Math.sin(deg * Math.PI / 180)), mm(-r * Math.cos(deg * Math.PI / 180))];
const lg = (text: string, p: Pt, cap: number, w: number) => ({ text, at: p, cap: mm(cap), width: mm(w) });
/** Square marks at 15, 30 and 45 minutes and a triangle at 60, on the minute ring. */
const MARKS = [90, 180, 270].map(a => { const [x, y] = at(63.3, a); const [hw, hh] = a === 180 ? [mm(2.2), mm(3.2)] : [mm(3.2), mm(2.2)]; return `M${(x - hw).toFixed(2)} ${(y - hh).toFixed(2)}h${(2 * hw).toFixed(2)}v${(2 * hh).toFixed(2)}h${(-2 * hw).toFixed(2)}Z`; }).join('') +
  `M${mm(-3.2)} ${mm(-66)}H${mm(3.2)}L0 ${mm(-60.5)}Z`;

const dial: Dial = {
  bezel: mm(91), face: mm(80), hub: mm(7),
  scale: [[0, 0], [60, 360]],
  ticks: [
    { from: 1, to: 59, step: 1, skip: 5, r: [mm(61.5), mm(65.5)], width: mm(1.8) },
    { from: 5, to: 55, step: 5, skip: 15, r: [mm(61.3), mm(65.3)], width: mm(4.6), dot: true },
  ],
  solid: MARKS,
  legends: [
    ...Array.from({ length: 12 }, (_, i) => i + 1).map(h => lg(String(h), at(51, h * 30), 13, h > 9 ? 15 : 8.7)),
    ...Array.from({ length: 12 }, (_, i) => (i + 1) * 5).map(m => lg(String(m), at(73.5, m * 6), 7, m > 5 ? 10 : 5)),
  ],
  pointers: [
    { indicator: 'day', art: 'hand', length: mm(58), base: mm(3), tip: mm(1.6), scale: [[0, 0], [8, 360]], turn: 8, hit: mm(35) },
    { indicator: 'hour', art: 'hand', length: mm(44), base: mm(2.5), tip: mm(7.5), point: mm(9), scale: [[0, 0], [12, 360]], turn: 12, hit: mm(16) },
    { indicator: 'minute', art: 'hand', length: mm(62.5), base: mm(6), tip: mm(1), scale: [[0, 0], [60, 360]], turn: 60, hit: mm(54) },
  ],
};

export const clock: PanelSpec = {
  id: 'clock',
  title: 'Clock',
  canvas: [mm(243), mm(249)],
  source: {
    variant: 'DCS F-16C Viper (Block 50)',
    manual: 'Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 Aug 2026)',
    page: 61,
    image: 'p. 61 "Mechanical Clock" image, 220 x 235 px',
    rectify: 'python3 -I scripts/gauge-dial.py fit <p61-07.jpeg> <scratch> docs/cockpit/f16c-clock-dial-map.json (x\' = 0.99580x + 0.01293y + 10.00, y\' = 0.01293x + 0.96020y + 10.00; output 243 x 249)',
    pxPerMm: PX,
    scale: 'The corner screw heads (about 13 px) are the shared `screw-small` (4.2 mm), giving 3.2 px/mm; the dial face is then 50 mm across, a 2-inch instrument.',
    shown: { day: '0', hour: '0.7', minute: '42' },
    unresolved: [
      'The hands read about 12:42 in the guide image, with the day hand at 12. The guide labels the long tapered hand as the minute hand and the thin one at 12 as the day hand. The guide says the clock is set to local time at mission start; cold and dark is drawn at 12:00 with the day hand at 0.',
      'The hour hand is a broad blade, drawn as a hand widening outward to a pointed head. The minute hand\'s root is hidden near the hub; it is drawn from the centre. A dark counterweight behind the day hand is not drawn.',
      'The minute numerals are printed turned along the ring in the image; they are drawn upright.',
      'A round part at the case\'s top right corner is in shadow and not described; it is drawn as a plain round boss, smaller than the wind knob.',
      'The wind knob is tall and the camera off-axis, so its top shows over the bezel; its shaft is drawn further into the corner.',
      'The wind/control knob turns continuously; it is modelled with eight detents 45° apart. Pulling it to set the time is not simulated.',
    ],
  },
  realTime: { hour: 'hour', minute: 'minute' },
  plate: [
    { d: path('M24 10H216Q230 10 230 24V222Q230 236 216 236H24Q10 236 10 222V24Q10 10 24 10Z') },
  ],
  engraving: [
    { kind: 'path', pen: 'medium', d: `M${mm(196)} ${mm(32)}a${mm(14)} ${mm(14)} 0 1 0 ${mm(28)} 0a${mm(14)} ${mm(14)} 0 1 0 ${-mm(28)} 0` },
  ],
  placements: [
    { component: 'screw-small', at: pt(33.5, 34.3) },
    { component: 'screw-small', at: pt(213.4, 203) },
    { component: 'gauge', at: pt(119.19, 118.86), dial },
    { component: 'knob-plain', control: 'wind', at: pt(52, 209) },
  ],
  controls: [
    {
      id: 'wind', name: 'Wind/control knob', type: 'rotary',
      positions: Array.from({ length: 8 }, (_, i) => ({ id: `a${i * 45}`, label: `Turned ${i * 45}°`, angle: i * 45 - 180, hold: 'stable' as const })),
      initial: 'a180',
      description: 'Turned clockwise, winds the clock spring. Pulled and turned either way, sets the time.',
      source: src,
    },
  ],
  indicators: [
    { id: 'day', name: '"Day" hand', type: 'gauge', unit: 'days', rest: 0, range: [0, 8, 0.25], description: 'One full turn is 8 days.', source: src },
    { id: 'hour', name: '"Hour" hand', type: 'gauge', unit: 'h', rest: 0, range: [0, 12, 0.1], description: 'One full turn is 12 hours, read on the inner ring. The clock is an 8-day, manually wound clock, set to local time at mission start.', source: src },
    { id: 'minute', name: '"Minute" hand', type: 'gauge', unit: 'min', rest: 0, range: [0, 60, 1], description: 'One full turn is 60 minutes, read on the outer ring.', source: src },
  ],
};
