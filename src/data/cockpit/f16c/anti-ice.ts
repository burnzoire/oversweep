import type { PanelSpec } from '../types';
import { tracer } from '../trace.ts';

/**
 * F-16C ANTI ICE and ANT SEL switches (right console), DCS.
 *
 * Reference: the guide's p. 78 "ANTI ICE & ANT SEL Switches" cockpit image
 * (439 x 127 JPEG, extracted with PyMuPDF, image 01). Only one fastener of the
 * strip is in the image and the camera is nearly square-on (the legend rows
 * and the plate's bottom edge are level), so it is traced unrectified.
 * Measurements below are in reference pixels and stored in mm.
 */
const PX = 3.1;
const { pt, mm, path } = tracer(PX);
const src = 'DCS F-16C guide p. 78';
const L = (at: [number, number], text: string, cap: number, width?: number) =>
  ({ kind: 'text' as const, at: pt(...at), text, cap: mm(cap), ...(width ? { width: mm(width) } : {}) });
const letters = (x: number, word: string, ys: number[]) => [...word].map((t, i) => L([x, ys[i]], t, 13, t === 'I' ? 3 : 11));
/** Pivots: x on the switch titles, y on the middle legend row (AUTO, NORM). */
const ENG: [number, number] = [127, 61], IFF: [number, number] = [283, 62], UHF: [number, number] = [367, 62];
const antSel = (id: string, name: string, what: string) => ({
  id, name, type: 'toggle' as const, travel: 'vertical' as const,
  positions: [
    { id: 'upper', label: 'UPPER', hold: 'stable' as const },
    { id: 'norm', label: 'NORM', hold: 'stable' as const },
    { id: 'lower', label: 'LOWER', hold: 'stable' as const },
  ],
  initial: 'norm',
  description: what,
  source: src,
});

export const antiIce: PanelSpec = {
  id: 'anti-ice',
  title: 'ANTI ICE & ANT SEL switches',
  canvas: [mm(439), mm(122)],
  source: {
    variant: 'DCS F-16C Viper (Block 50)',
    manual: 'Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 Aug 2026)',
    page: 78,
    image: 'p. 78 "ANTI ICE & ANT SEL Switches" cockpit image, 439 x 127 px',
    rectify: 'not rectified: only one fastener of the strip is in the image, and the camera is nearly square-on',
    pxPerMm: PX,
    scale: 'Same scale as the SNSR PWR and AVIONICS POWER images (3.1 px/mm): the guide shoots the right-console panels at one width. The bushings (about 32 px across) then match the shared 10.4 mm toggle bushing, and the DZUS head (28 px) the 8.5 mm fastener within a pixel.',
    shown: { engine: 'on', iff: 'upper', uhf: 'upper' },
    unresolved: [
      'The strip\'s top, left and right ends are cropped in the reference; the plate is drawn to the crop and only the fasteners in frame are drawn.',
      'The face plate is slotted round the left DZUS: the slot\'s top edge shows at y 62 and its end at about x 37; the bottom edge is lost in shadow and is drawn mirrored about the fastener.',
      'The ON legend is mostly hidden by the ENGINE lever (only its N shows) and ENG by the cap; both are placed where the visible letters put them.',
      'ENGINE has a large domed cap, drawn as the shared lever-lock with the domed cap; the lever hides its bushing, so whether it has a lock slot is not seen. IFF and UHF show light grommets and ball tips and are drawn as plain toggles.',
      'The guide does not give the switches\' cold-and-dark positions; AUTO and NORM, the normal settings it describes, are used.',
    ],
  },
  plate: [
    { d: path('M6 3H433Q437 3 437 7V113Q437 117 433 117H6Q2 117 2 113V7Q2 3 6 3Z') },
    // Face plate slotted in from the left edge round the DZUS (20, 80): top edge y 62 (measured), bottom y 98 (mirrored), half-round end radius 18 about the fastener.
    { d: path('M6 3H433Q437 3 437 7V113Q437 117 433 117H6Q2 117 2 113V98H20A18 18 0 0 0 20 62H2V7Q2 3 6 3Z'), raised: true },
  ],
  engraving: [
    ...letters(46, 'ANTI', [32, 52, 72, 91]),
    ...letters(63, 'ICE', [60, 79, 98]),
    ...letters(232, 'ANT', [25, 45, 64]),
    ...letters(248, 'SEL', [59, 78, 97]),
    L([113, 22], 'ENG', 8.5, 22), L([150, 40], 'ON', 8.5, 15), L([166, 61], 'AUTO', 8.5, 33), L([158, 81], 'OFF', 8.5, 22),
    L([283, 22], 'IFF', 9.5, 20), L([367, 22], 'UHF', 9.5, 22),
    L([317, 33], 'UPPER', 8.5, 48), L([327, 62], 'NORM', 8.5, 37), L([325, 92], 'LOWER', 8.5, 45),
    { kind: 'path', pen: 'fine', d: path('M271 33H289M346 33H362M278 92H300M352 92H370M196 77H204M200 73V81') },
    { kind: 'path', pen: 'medium', d: path('M223 10V108') },
  ],
  placements: [
    { component: 'dzus', at: pt(20, 80) },
    { component: 'screw-medium', at: pt(76, 42) },
    { component: 'screw-medium', at: pt(410, 102) },
    { component: 'toggle-large-lock', control: 'engine', at: pt(...ENG) },
    { component: 'toggle-large', control: 'iff', at: pt(...IFF) },
    { component: 'toggle-large', control: 'uhf', at: pt(...UHF) },
  ],
  controls: [
    {
      id: 'engine', name: 'ANTI-ICE ENGINE switch', type: 'toggle', travel: 'vertical',
      positions: [
        { id: 'on', label: 'ON', hold: 'stable' },
        { id: 'auto', label: 'AUTO', hold: 'stable' },
        { id: 'off', label: 'OFF', hold: 'stable' },
      ],
      initial: 'auto',
      description: 'Engine inlet anti-ice. ON: the engine anti-ice and inlet strut heater run; the inlet ice detector still lights INLET ICING on the caution panel if it senses ice. AUTO: they switch on by themselves, and INLET ICING lights, when the ice detector senses ice. OFF: ice detector, engine anti-ice and strut heater are all off.',
      source: src,
    },
    antSel('iff', 'ANT SEL IFF switch', 'IFF antenna for replies to interrogations. UPPER or LOWER: that antenna only. NORM: the IFF picks whichever antenna receives the stronger signal.'),
    antSel('uhf', 'ANT SEL UHF switch', 'UHF radio antenna. UPPER or LOWER: that antenna only, to transmit and receive. NORM: both antennas transmit in turn, for coverage all round.'),
  ],
  indicators: [],
};
