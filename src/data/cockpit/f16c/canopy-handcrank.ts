import type { PanelSpec, Pt } from '../types';

/**
 * F-16C manual canopy control handcrank (left cockpit wall, above the DEFOG
 * lever), DCS, drawn face-on in mm.
 *
 * Reference: the guide's p. 62 "Left Console" image (1152 x 608 JPEG,
 * extracted with PyMuPDF, image 01), where the handcrank shows edge-on from
 * above at about (150–360, 20–135). That view gives no face-on outline, so
 * the crank is drawn as a crank arm from a hub to an end knob, stowed with
 * the knob in a clip on a bracket strip.
 */
const src = 'DCS F-16C guide p. 62';
const HUB: Pt = [105, 105];
const ARM = 85;
const f = (v: number) => v.toFixed(2);
const circle = ([x, y]: Pt, r: number) => `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0`;
const hex = ([x, y]: Pt, r: number) => Array.from({ length: 6 }, (_, k) => {
  const a = (k * 60 + 30) * Math.PI / 180;
  return `${k ? 'L' : 'M'}${f(x + r * Math.cos(a))} ${f(y + r * Math.sin(a))}`;
}).join('') + 'Z';
/** The crank turned `deg` clockwise from stowed (knob straight up from the hub). */
const crank = (deg: number) => {
  const a = deg * Math.PI / 180, u: Pt = [Math.sin(a), -Math.cos(a)], v: Pt = [Math.cos(a), Math.sin(a)];
  const P = (along: number, across: number): Pt => [HUB[0] + u[0] * along + v[0] * across, HUB[1] + u[1] * along + v[1] * across];
  const pts = [P(0, 8), P(ARM, 5.5), P(ARM, -5.5), P(0, -8)];
  const knob = P(ARM, 0);
  return {
    d: `M${pts.map(p => `${f(p[0])} ${f(p[1])}`).join('L')}Z`,
    parts: [circle(HUB, 13), circle(knob, 16)],
    lines: circle(HUB, 4.5) + hex(knob, 7),
  };
};
const TURNS = [0, 90, 180, 270];

export const canopyHandcrank: PanelSpec = {
  id: 'canopy-handcrank',
  title: 'Manual canopy handcrank',
  canvas: [210, 210],
  source: {
    variant: 'DCS F-16C Viper (Block 50)',
    manual: 'Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 Aug 2026)',
    page: 62,
    image: 'p. 62 "Left Console" image, 1152 x 608 px (handcrank at about 150–360, 20–135)',
    rectify: 'not traced: the guide shows the handcrank only edge-on from above',
    pxPerMm: 1,
    scale: 'Drawn in mm: a crank 85 mm from hub to knob, a 32 mm knob and a 26 mm hub.',
    shown: { crank: 'stowed' },
    unresolved: [
      'The guide shows the handcrank only edge-on from above, beside the DEFOG lever, and does not describe it. It is drawn face-on as a crank arm from a hub to an end knob, stowed with the knob in a clip on a bracket strip; its size is not measured.',
      'The crank turns continuously; it is modelled with four positions 90° apart.',
    ],
  },
  plate: [
    { d: 'M4 4H206V206H4Z' },
  ],
  engraving: [
    { kind: 'path', pen: 'medium', d: 'M40 12H170V28H40Z' },
    { kind: 'path', d: circle([164, 20], 3.5) + 'M44 17H54V23H44Z' },
  ],
  placements: [
    {
      component: 'traced', control: 'crank', at: HUB,
      shapes: Object.fromEntries(TURNS.map(t => [t ? `a${t}` : 'stowed', crank(t)])),
      hit: [4, 4, 202, 202],
    },
  ],
  controls: [
    {
      id: 'crank', name: 'MANUAL CANOPY CONTROL handcrank', type: 'rotary',
      positions: TURNS.map(t => ({ id: t ? `a${t}` : 'stowed', label: t ? `Turned ${t}°` : 'Stowed', angle: t, hold: 'stable' as const })),
      initial: 'stowed',
      description: 'Crank for moving the canopy by hand.',
      source: src,
    },
  ],
  indicators: [],
};
