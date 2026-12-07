import type { PanelSpec } from '../types';
import { tracer } from '../trace.ts';

/**
 * F-16C THREAT WARNING AUX control panel (left auxiliary console), DCS.
 *
 * Reference: the guide's p. 696 "Threat Warning Auxiliary Control Panel"
 * cockpit image (189 x 338 JPEG, extracted with PyMuPDF, image 01), rectified
 * on its four corner screws:
 *   python3 -I scripts/panel-trace.py <p696.jpg> <out> 29,20 162,26 25,307.5 160,310 189 338
 * Measurements below are in rectified pixels and stored in mm.
 */
const PX = 3.4;
const { pt, mm, path } = tracer(PX);
const src = 'DCS F-16C guide p. 696';
const L = (at: [number, number], text: string, cap: number, width?: number) =>
  ({ kind: 'text' as const, at: pt(...at), text, cap: mm(cap), ...(width ? { width: mm(width) } : {}) });
/** Circle about (x, y), reference px in, mm out; path() would scale the arc flags. */
const circle = (x: number, y: number, r: number) => `M${mm(x - r)} ${mm(y)}a${mm(r)} ${mm(r)} 0 1 0 ${mm(2 * r)} 0a${mm(r)} ${mm(r)} 0 1 0 ${-mm(2 * r)} 0`;
const fuseCap = circle(56, 250, 28);
const COLS = [56.5, 131], ROWS = [103, 172.5], B: [number, number] = [mm(58), mm(57)];
/** A legend line on a button, `dy` reference px from its centre; `lamp` makes it a lit legend. */
const line = (text: string, dy: number, width: number, lamp?: string) =>
  ({ text, cap: mm(10), y: mm(dy), width: mm(width), ...(lamp ? { indicator: lamp } : {}) });
const pushed = [
  { id: 'out', label: 'Released', hold: 'stable' as const },
  { id: 'in', label: 'Pressed', hold: 'momentary' as const, spring: 'out' },
];

export const threatWarningAux: PanelSpec = {
  id: 'threat-warning-aux',
  title: 'THREAT WARNING AUX panel',
  canvas: [mm(189), mm(338)],
  source: {
    variant: 'DCS F-16C Viper (Block 50)',
    manual: 'Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 Aug 2026)',
    page: 696,
    image: 'p. 696 "Threat Warning Auxiliary Control Panel" cockpit image, 189 x 338 px',
    rectify: 'python3 -I scripts/panel-trace.py <p696.jpg> <out> 29,20 162,26 25,307.5 160,310 189 338',
    pxPerMm: PX,
    scale: 'In the p. 55 left auxiliary console overview the panel is a little over a third as wide as the CMDS panel (149 mm), about 55 mm; its 189 px width gives 3.4 px/mm. The corner screws (19 px) then match the shared `screw-medium`.',
    shown: { search: 'out', 'act-pwr': 'out', altitude: 'out', power: 'out', dim: 'high' },
    unresolved: [
      'The four corner fasteners sit in round recesses; they are drawn as screws with the recess as a fine ring. No DZUS cut-outs show.',
      'Each button\'s middle legend (SEARCH, ACT/PWR, ALTITUDE, POWER) is its name; the lines above and below are its lights. On POWER, the top SYSTEM and bottom POWER lines light together as SYSTEM POWER.',
      'The 3 AMP part is a fuse holder cap; the guide does not describe it, so it is fixed artwork.',
      'DIM has no index mark in the image; it turns continuously and is modelled with four detents, like the ECM panel\'s DIM.',
    ],
  },
  plate: [
    { d: path('M8 3H181Q186 3 186 8V330Q186 335 181 335H8Q3 335 3 330V8Q3 3 8 3Z') },
  ],
  engraving: [
    L([96, 20], 'THREAT', 13, 53), L([96, 36], 'WARNING', 13, 63), L([96, 53], 'AUX', 13, 28),
    L([59, 293], '3 AMP', 10, 40), L([131, 272], 'DIM', 10, 22),
    { kind: 'path', pen: 'fine', d: ([[26, 24.5], [162, 24.5], [25.5, 308], [161, 308]] as const).map(([x, y]) => circle(x, y, 12.5)).join('') },
    { kind: 'path', pen: 'heavy', d: fuseCap },
    { kind: 'path', pen: 'fine', d: circle(56, 250, 22) },
  ],
  placements: [
    ...([[26, 24.5], [162, 24.5], [25.5, 308], [161, 308]] as const).map(([x, y]) => ({ component: 'screw-medium' as const, at: pt(x, y) })),
    { component: 'push-square', control: 'search', at: pt(COLS[0], ROWS[0]), size: B, legend: [{ ...line('S', -16, 4, 'search-s'), cap: mm(7) }, line('SEARCH', 1, 39)] },
    { component: 'push-square', control: 'act-pwr', at: pt(COLS[1], ROWS[0]), size: B, legend: [line('ACTIVITY', -15, 44, 'activity'), line('ACT/PWR', 2, 48), line('POWER', 16, 35, 'rwr-power')] },
    { component: 'push-square', control: 'altitude', at: pt(COLS[0], ROWS[1]), size: B, legend: [line('LOW', -15.5, 23, 'low'), line('ALTITUDE', 1.5, 47), line('ALT', 16.5, 17, 'alt')] },
    { component: 'push-square', control: 'power', at: pt(COLS[1], ROWS[1]), size: B, legend: [line('SYSTEM', -16, 37, 'system-power'), line('POWER', 0, 35), line('POWER', 15, 35, 'system-power')] },
    { component: 'knob-plain-small', control: 'dim', at: pt(131, 237) },
  ],
  controls: [
    {
      id: 'search', name: 'SEARCH button', type: 'pushbutton', positions: pushed, initial: 'out',
      description: 'Turns the ALR-56M Search mode on and off. With it on, radars the ALR-56M judges to be early warning, surveillance or non-lethal target acquisition radars are shown on the azimuth indicator, with an S in its centre (alternating with L when Low Altitude is also on). With it off, they are removed and the S on the button flashes while such signals are present.',
      source: src,
    },
    {
      id: 'act-pwr', name: 'ACT/PWR button', type: 'pushbutton', positions: pushed, initial: 'out',
      description: 'Its lights show the ALR-56M state: POWER while the receiver is powered, ACTIVITY when it detects a radar tracking or guiding a missile.',
      source: src,
    },
    {
      id: 'altitude', name: 'ALTITUDE button', type: 'pushbutton', positions: pushed, initial: 'out',
      description: 'Switches the ALR-56M between its High Altitude and Low Altitude threat tables. High Altitude (ALT lit) ranks long-range, high-altitude air defences and fighters above short-range, low-altitude ones; Low Altitude (LOW and ALT lit, L in the azimuth indicator\'s centre, alternating with S when Search is also on) ranks them the other way, for low-level strikes and close air support.',
      source: src,
    },
    {
      id: 'power', name: 'POWER button', type: 'pushbutton', positions: pushed, initial: 'out',
      description: 'Turns power to the ALR-56M radar warning receiver on and off; SYSTEM POWER lights while it is powered.',
      source: src,
    },
    {
      id: 'dim', name: 'DIM knob', type: 'rotary',
      positions: [
        { id: 'min', label: 'Dim', angle: -120, hold: 'stable' },
        { id: 'low', label: 'Low', angle: -40, hold: 'stable' },
        { id: 'high', label: 'High', angle: 40, hold: 'stable' },
        { id: 'max', label: 'Bright', angle: 120, hold: 'stable' },
      ],
      initial: 'high',
      description: 'Turned clockwise, brightens the button lights on this panel and the THREAT WARNING PRIME panel.',
      source: src,
    },
  ],
  indicators: [
    { id: 'search-s', name: 'SEARCH button S light', type: 'lamp', colour: 'green', description: 'Search mode on; flashes with it off while early warning, surveillance or non-lethal target acquisition radars are detected.', source: src },
    { id: 'activity', name: 'ACTIVITY light', type: 'lamp', colour: 'amber', description: 'A radar in target tracking or missile guidance mode is detected.', source: src },
    { id: 'rwr-power', name: 'ACT/PWR button POWER light', type: 'lamp', colour: 'green', description: 'The ALR-56M is powered.', source: src },
    { id: 'low', name: 'LOW light', type: 'lamp', colour: 'amber', description: 'Low Altitude threat table selected.', source: src },
    { id: 'alt', name: 'ALT light', type: 'lamp', colour: 'green', description: 'Lit in both altitude modes; alone it means the High Altitude threat table.', source: src },
    { id: 'system-power', name: 'SYSTEM POWER light', type: 'lamp', colour: 'green', description: 'The ALR-56M is powered.', source: src },
  ],
};
