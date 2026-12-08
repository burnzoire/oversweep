import type { MfdDisplay, PanelSpec } from '../types';
import { tracer } from '../trace.ts';

/**
 * F-16C threat warning azimuth indicator (instrument panel, upper left), DCS.
 *
 * Reference: the guide's p. 694 "Threat Warning Azimuth Indicator" image
 * (374 x 371 JPEG, extracted with PyMuPDF, image 02). The camera is square-on
 * (the crosshair is level and the rings round), so it is traced unrectified.
 * Values are reference pixels; the screen's are about its centre `C`.
 */
const PX = 3.6;
const { pt, mm, path } = tracer(PX);
const C = [187.5, 185.5] as const;
/** Screen paths in reference px about the centre, out in mm. */
const rel = tracer(PX, [-C[0], -C[1]]).path;
const src = 'DCS F-16C guide p. 694';
/** Circle about (x, y) in reference px, mm out; path() would scale the arc flags. */
const circle = (x: number, y: number, r: number) =>
  `M${mm(x - C[0] - r)} ${mm(y - C[1])}a${mm(r)} ${mm(r)} 0 1 0 ${mm(2 * r)} 0a${mm(r)} ${mm(r)} 0 1 0 ${-mm(2 * r)} 0`;
const polar = (r: number, a: number) => [C[0] + r * Math.sin(a * Math.PI / 180), C[1] - r * Math.cos(a * Math.PI / 180)];
/** Ticks every 15° round the edge, longer at the 45° points; the crosshair takes the cardinal points. */
const ticks = Array.from({ length: 24 }, (_, i) => i * 15).filter(a => a % 90).map(a => {
  const [x0, y0] = polar(a % 45 ? 141 : 121, a), [x1, y1] = polar(154, a);
  return `M${x0.toFixed(1)} ${y0.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}`;
}).join('');
/** The white rings, crosshair and ticks on the screen. */
const graticule = circle(...C, 29) + circle(...C, 89) + rel(`M32.5 185.5H342.5M187.5 30.5V340.5${ticks}`);
const w = (t: string, x: number, y: number) => ({ t, at: [mm(x - C[0]), mm(y - C[1])] as [number, number], c: 'green' as const });
type Threat = { name: string; bearing: number; mode: 'search' | 'track' | 'launch'; air?: boolean; diamond?: boolean };
/** Radius from the centre by mode, reference px (p. 694: round the outside, just outside the solid ring, inside it). */
const RING = { search: 126, track: 104, launch: 62 };
function threatPage(id: string, centre: string, threats: Threat[]) {
  const placed = threats.map(t => ({ ...t, at: polar(RING[t.mode], t.bearing).map(Math.round) }));
  return {
    id, marks: graticule,
    words: [...(centre ? [w(centre, C[0], C[1])] : []), ...placed.map(t => w(t.name, t.at[0], t.at[1]))],
    paths: placed.map(({ at: [x, y], mode, air, diamond }) => ({
      c: 'green' as const,
      d: [
        mode === 'search' ? '' : rel(`M${x - 16} ${y - 15}H${x + 16}V${y + 15}H${x - 16}Z`),
        mode === 'launch' ? circle(x, y, 22) : '',
        diamond ? rel(`M${x} ${y - 33}L${x + 33} ${y}L${x} ${y + 33}L${x - 33} ${y}Z`) : '',
        air ? rel(`M${x - 12} ${y - 9}L${x} ${y - 16}L${x + 12} ${y - 9}`) : '',
      ].join(''),
    })).filter(p => p.d),
  };
}
const MIG: Threat = { name: '29', bearing: 215, mode: 'search', air: true };
const SA6 = (mode: Threat['mode']): Threat => ({ name: '6', bearing: 50, mode, diamond: true });
const BIG_BIRD: Threat = { name: 'BB', bearing: 300, mode: 'search' };
/** The pictures the self-protection procedures pass through: an SA-6 at two o'clock and a MiG-29 behind and left. */
const SCENARIO = [
  { label: 'Powered, no radars detected', page: threatPage('clear', '', []) },
  { label: 'SA-6 searching at two o\'clock, MiG-29 searching behind and left', page: threatPage('search', '', [SA6('search'), MIG]) },
  { label: 'Search mode on: SA-10 search radar added, S in the centre', page: threatPage('search-s', 'S', [SA6('search'), MIG, BIG_BIRD]) },
  { label: 'Low Altitude table: L in the centre', page: threatPage('search-l', 'L', [SA6('search'), MIG]) },
  { label: 'SA-6 tracking, boxed and closer in', page: threatPage('track', '', [SA6('track'), MIG]) },
  { label: 'SA-6 guiding a missile, inside the ring', page: threatPage('launch', '', [SA6('launch'), MIG]) },
];

const display: MfdDisplay = {
  opening: mm(334), r: mm(167), inset: mm(7),
  cap: mm(13), width: mm(10.5), pitch: mm(11.5), pad: [0.3, 0.3],
  pages: [
    { id: 'off', words: [], marks: graticule },
    {
      id: 'example', marks: graticule,
      words: [w('S', 187.5, 185.5), w('6', 119.5, 115.5), w('BB', 265, 90), w('10', 229, 140.5), w('16', 115, 300.5), w('29', 199.5, 295.5)],
      paths: [
        // S: the dashes round the centre.
        { c: 'green', d: rel('M187.5 160V172M187.5 202V213M160 185.5H172M201 185.5H212') },
        // SA-6 in track: boxed.
        { c: 'green', d: rel('M104 101H135V130H104Z') },
        // SA-10 in missile guidance: boxed, circled, and the diamond of the highest priority threat.
        { c: 'green', d: rel('M213 126H246V155H213ZM227.5 107L260 139.5L227.5 172L195 139.5Z') + circle(228.5, 140.5, 22) },
        // Airborne radars: chevron over the 16 (search) and the boxed 29 (track).
        { c: 'green', d: rel('M102 292L114.5 285L127 292M184 279H215V310H184ZM188 289L199.5 282L211 289') },
        // Early warning / surveillance radar.
        { c: 'green', pen: 'fine', d: rel('M225 311Q232 318 241 302M234 313V322M227 322H244') },
      ],
    },
    ...SCENARIO.map(s => s.page),
  ],
};

export const threatWarningAzimuth: PanelSpec = {
  id: 'threat-warning-azimuth',
  title: 'Threat warning azimuth indicator',
  canvas: [mm(374), mm(371)],
  source: {
    variant: 'DCS F-16C Viper (Block 50)',
    manual: 'Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 Aug 2026)',
    page: 694,
    image: 'p. 694 "Threat Warning Azimuth Indicator" image, 374 x 371 px',
    rectify: 'not rectified: the camera is square-on to the indicator',
    pxPerMm: PX,
    scale: 'The corner screws (about 20 px) are taken as the shared `screw-medium` (5.6 mm), giving 3.6 px/mm: a case about 104 mm square with a screen about 89 mm across.',
    shown: { scope: 'example' },
    unresolved: [
      'The white rings, crosshair and ticks are drawn on the screen on every page, cold and dark too; the guide does not say whether they are printed on the glass or drawn by the display.',
      'The example page is the guide image\'s picture: SA-10 BIG BIRD in search (BB), an airborne radar in search (16), the SA-10 in missile guidance with the diamond (10), the SA-6 in track (6), an early warning radar and an airborne radar in track (29), with S for Search mode in the centre.',
      'The brightness knob stands in the top left corner, seen from the side in the image; it is drawn as a plain round knob on the corner where the fourth screw would be, with four detents as it turns continuously.',
      'The SA-10 symbol shows a box and a circle inside its diamond; both are drawn, and the circle does not flash.',
    ],
  },
  plate: [
    { d: path('M14 4H360Q370 4 370 14V357Q370 367 360 367H14Q4 367 4 357V14Q4 4 14 4Z') },
  ],
  engraving: [],
  placements: [
    ...([[352, 18], [18, 352], [352, 352]] as const).map(([x, y]) => ({ component: 'screw-medium' as const, at: pt(x, y) })),
    { component: 'mfd-display', indicator: 'scope', at: pt(...C), display },
    { component: 'knob-plain', control: 'brightness', at: pt(30, 30) },
  ],
  controls: [
    {
      id: 'brightness', name: 'Brightness knob', type: 'rotary',
      positions: [
        { id: 'min', label: 'Dim', angle: -120, hold: 'stable' },
        { id: 'low', label: 'Low', angle: -40, hold: 'stable' },
        { id: 'high', label: 'High', angle: 40, hold: 'stable' },
        { id: 'max', label: 'Bright', angle: 120, hold: 'stable' },
      ],
      initial: 'high',
      description: 'Brightens or dims the azimuth indicator.',
      source: src,
    },
  ],
  indicators: [
    {
      id: 'scope', name: 'Azimuth indicator screen', type: 'display',
      pages: [{ id: 'off', label: 'Off' }, { id: 'example', label: 'Radar threats (example)' }, ...SCENARIO.map(s => ({ id: s.page.id, label: s.label }))],
      restPage: 'off',
      description: 'A top-down, azimuth-only picture with the aircraft at the centre and radar threat symbols all round it: a threat at the top is straight ahead, at the bottom straight behind. The nearer the centre, the more lethal: search radars sit round the outside, a tracking radar just outside the solid ring with a box, and a radar guiding a missile inside the ring with a flashing circle. A chevron over a symbol marks an airborne radar, and with Handoff set to Floating a diamond marks the highest priority threat. An S or L in the centre shows Search or Low Altitude mode on.',
      source: src,
    },
  ],
};
