import type { PanelSpec } from '../types';
import { tracer } from '../trace.ts';

/**
 * F-16C AVTR (airborne video tape recorder) panel (left console), DCS.
 *
 * Reference: the guide's p. 66 "AVTR Control Panel" cockpit image (483 x 191
 * JPEG, extracted with PyMuPDF, image 01), rectified on the four DZUS centres:
 *   python3 -I scripts/panel-trace.py <p66-01.jpg> <out> 17,51 467,47 15,145 466,142 483 191
 * Measurements below are in rectified pixels and stored in mm.
 */
const PX = 3.22;
const { pt, mm, path } = tracer(PX);
const src = 'DCS F-16C guide p. 66';
const L = (at: [number, number], text: string, cap: number, width?: number) =>
  ({ kind: 'text' as const, at: pt(...at), text, cap: mm(cap), ...(width ? { width: mm(width) } : {}) });
/** DZUS columns and rows, squared and mirrored about the panel centre (x 241.5). */
const DX = [17.5, 465.5], DY = [49.5, 143.5];
/** VIDEO SELECT shaft (skirt centre) and the record switch pivot (on the RECORD line, under EVENT MARK). */
const VIDEO: [number, number] = [140, 97], REC: [number, number] = [368, 97];
const DETENT = 14;

export const avtr: PanelSpec = {
  id: 'avtr',
  title: 'AVTR panel',
  canvas: [mm(483), mm(191)],
  source: {
    variant: 'DCS F-16C Viper (Block 50)',
    manual: 'Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 Aug 2026)',
    page: 66,
    image: 'p. 66 "AVTR Control Panel" cockpit image, 483 x 191 px',
    rectify: 'python3 -I scripts/panel-trace.py <p66-01.jpg> <out> 17,51 467,47 15,145 466,142 483 191',
    pxPerMm: PX,
    scale: 'The DZUS columns are 448 px apart; taken as the standard console panel\'s 139 mm between fastener columns (as on the FUEL and CMDS panels), that gives 3.22 px/mm. The DZUS heads (about 28 px) then match the shared 8.5 mm head.',
    shown: { 'video-select': 'hud', record: 'record' },
    unresolved: [
      'The guide says only that the AVTR records the HUD or HMCS with the MFDs and is not implemented; it does not list the controls. The three-position switch is read from its legends: EVENT MARK forward, RECORD in the middle (where the lever stands in the image) and UNTHRD aft. Whether EVENT MARK springs back is not stated, so every position is drawn as holding; to be confirmed in the sim.',
      'The record switch is seen end-on and its bushing is hidden by the lever, so it is drawn as the shared plain toggle.',
      'The face plate edges by the DZUS columns are measured at x 39 (left) and x 447 (right) and drawn mirrored about the panel centre as strips running the full height, as on the UHF panel; the plate\'s top and bottom edges are at the crop.',
      'VIDEO SELECT is drawn as the shared large skirted pointer knob; its detents are set ±14° either side of straight up, on the two printed index lines (measured −10° and +17° through the camera\'s skew).',
    ],
  },
  plate: [
    { d: path('M6 3H477Q481 3 481 7V184Q481 188 477 188H6Q2 188 2 184V7Q2 3 6 3Z') },
    { d: path('M39 3H444V188H39Z'), raised: true },
  ],
  engraving: [
    ...([['A', 67], ['V', 88], ['T', 108], ['R', 133]] as const).map(([t, y]) => L([47, y], t, 15, 11)),
    L([100, 45], 'HUD', 10, 25), L([181, 45], 'HMD', 10, 25),
    L([140, 159], 'VIDEO SELECT', 11, 87),
    L([370, 60], 'EVENT MARK', 10, 78), L([422, 97], 'RECORD', 10, 47), L([368, 136], 'UNTHRD', 10, 46),
    { kind: 'path', pen: 'fine', d: path('M114 44.5H129L131 53M166 44.5H151L149 53') },
  ],
  placements: [
    ...DY.flatMap(y => DX.map(x => ({ component: 'dzus' as const, at: pt(x, y) }))),
    { component: 'screw', at: pt(62, 56) },
    { component: 'screw', at: pt(430, 130) },
    { component: 'rotary-pointer-large', control: 'video-select', at: pt(...VIDEO) },
    { component: 'toggle-large', control: 'record', at: pt(...REC) },
  ],
  controls: [
    {
      id: 'video-select', name: 'VIDEO SELECT knob', type: 'rotary',
      positions: [
        { id: 'hud', label: 'HUD', angle: -DETENT, hold: 'stable' },
        { id: 'hmd', label: 'HMD', angle: DETENT, hold: 'stable' },
      ],
      initial: 'hud',
      description: 'Chooses what the AVTR records with the MFDs: the HUD or the helmet display (HMCS). Not implemented in DCS.',
      source: src,
    },
    {
      id: 'record', name: 'AVTR record switch', type: 'toggle', travel: 'vertical',
      positions: [
        { id: 'event-mark', label: 'EVENT MARK', hold: 'stable' },
        { id: 'record', label: 'RECORD', hold: 'stable' },
        { id: 'unthrd', label: 'UNTHRD', hold: 'stable' },
      ],
      initial: 'record',
      description: 'Airborne video tape recorder switch. The guide gives the AVTR as not implemented in DCS.',
      source: src,
    },
  ],
  indicators: [],
};
