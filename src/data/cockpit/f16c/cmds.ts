import type { PanelSpec, TextDisplay } from '../types';
import { tracer } from '../trace.ts';

/**
 * F-16C CMDS control panel (left auxiliary console), DCS.
 *
 * Reference: the guide's p. 697 "CMDS Control Panel" cockpit image (485 x 310
 * JPEG, extracted with PyMuPDF), rectified on the four DZUS fastener centres:
 *   python3 scripts/panel-trace.py <p697.jpg> <out> 17,49 470,50 16,256 467,255 485 310
 * Measurements below are in rectified pixels and stored in mm.
 */
const PX = 3.25;
const { pt, mm, path } = tracer(PX);
const src = 'DCS F-16C guide pp. 697–699';
const L = (at: readonly [number, number], text: string, cap: number, width?: number) =>
  ({ kind: 'text' as const, at: pt(...at), text, cap: mm(cap), ...(width ? { width: mm(width) } : {}) });
/** Half-round slot end (radius r, reference px) to (x, y). */
const arc = (r: number, x: number, y: number, sweep: 0 | 1) => `A${mm(r)} ${mm(r)} 0 0 ${sweep} ${mm(x)} ${mm(y)}`;
/** DZUS slot half-height and the fastener column x and row y, reference px. */
const SLOT = 19.5, DX = [16.5, 468.5], DY = [49.5, 255];

/** Green status and quantity windows: `cx` the window centre, `x0` the first character centre, reference px. */
function screenWindow(cx: number, cy: number, w: number, h: number, x0: number, pitch: number, cap: number, width: number, pages: TextDisplay['pages']): TextDisplay {
  return {
    bezel: [mm(w + 4), mm(h + 4)], screen: [mm(w), mm(h)],
    cols: Math.max(...pages.flatMap(p => p.lines.map(l => l.length))), rows: 1,
    pitch: [mm(pitch), mm(h)], origin: [mm(x0 - cx), 0], cap: mm(cap), width: mm(width),
    pages, ink: 'cmds',
  };
}
const STATUS_Y = 21.5;
const status = (cx: number, w: number, legend: string) =>
  screenWindow(cx, STATUS_Y, w, 27, cx - (legend.length - 1) * 5.25, 10.5, 13, 8.5, [{ id: 'lit', lines: [legend] }]);
/** Quantity display: four fields of four characters, one above each dispense switch; LO in the first two, the count in the last two. */
const QTY_CELL = 17.5, QTY_X0 = 137.5;
const field = (n?: number, lo = false) => (lo ? 'LO' : '  ') + (n === undefined ? '  ' : String(n).padStart(2));
const quantity = (o1?: number, o2?: number, ch?: number, fl?: number) => [field(o1), field(o2), field(ch), field(fl)].join('');

/** Two-position dispense and sensor switches: column centre x and pivot y. */
const LEFT = [['rwr', 'RWR', 92.5, [69, 62], 28], ['jmr', 'JMR', 175, [85, 145], 26], ['mws', 'MWS', 257.5, [64, 229], 30]] as const;
const COLS = [['o1', 'O1', 164], ['o2', 'O2', 233], ['ch', 'CH', 302], ['fl', 'FL', 371]] as const;
const TOGGLE_X = 93.5, COL_PIVOT_Y = 133;
const onOff = [{ id: 'on', label: 'ON', hold: 'stable' as const }, { id: 'off', label: 'OFF', hold: 'stable' as const }];

/** Rotary detents, degrees clockwise from up, and where their legends are printed (reference px). */
const PRGM_AT: [number, number] = [271, 260], MODE_AT: [number, number] = [376.5, 258];
const PRGM = [['bit', 'BIT', -90, 16], ['1', '1', -54], ['2', '2', -18], ['3', '3', 18], ['4', '4', 54]] as const;
const MODE = [['off', 'OFF', -90, [328.5, 257], 23], ['stby', 'STBY', -60, [331.5, 234], 31], ['man', 'MAN', -30, [347.5, 220], 25],
  ['semi', 'SEMI', 0, [377, 213], 26], ['auto', 'AUTO', 30, [408, 220], 30], ['byp', 'BYP', 60, [419.5, 234], 25]] as const;
const polar = ([cx, cy]: readonly [number, number], deg: number, r: number): [number, number] =>
  [cx + r * Math.sin(deg * Math.PI / 180), cy - r * Math.cos(deg * Math.PI / 180)];
const tick = (c: readonly [number, number], deg: number) => {
  const [a, b] = [polar(c, deg, 29), polar(c, deg, 35)];
  return `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
};
/** Switch boxes under the quantity display: their side lines, reference px. */
const BOX_X = [129.5, 199.5, 268.5, 338, 406];

/** Chaff and flare counts the self-protection procedures pass through. */
const COUNTS = [[52, 58], [52, 54], [50, 52], [42, 50], [26, 46]] as const;

export const cmds: PanelSpec = {
  id: 'cmds',
  title: 'CMDS control panel',
  canvas: [mm(485), mm(310)],
  source: {
    variant: 'DCS F-16C Viper (Block 50)',
    manual: 'Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 Aug 2026)',
    page: 697,
    image: 'p. 697 "CMDS Control Panel" cockpit image, 485 x 310 px',
    rectify: 'python3 scripts/panel-trace.py <p697.jpg> <out> 17,49 470,50 16,256 467,255 485 310',
    pxPerMm: PX,
    scale: 'DZUS stud heads are drawn at one size (8.5 mm) on every panel; their heads here are about 28 px across, and the fastener columns 452 px (139 mm) apart, as on the FUEL panel.',
    shown: { rwr: 'on', jmr: 'off', mws: 'off', o1: 'off', o2: 'off', ch: 'on', fl: 'on', jett: 'off', prgm: 'bit', mode: 'stby', 'status-go': 'lit', quantity: 'ch-fl' },
    unresolved: [
      'The plate is cropped on all four sides in the reference; the drawn edges are set from the standard console width about the fastener columns.',
      'The DZUS slots are faint in the reference: their straight edges are measured on the right (y 30.5–68.5 and 234.5–273.5) and the left is drawn to match; the inner ends are taken as half-rounds about the fasteners, as on the ECM panel.',
      'The status and quantity windows are drawn as character displays in the sim\'s green; the guide does not show NO GO or DISPENSE RDY lit, so their lettering uses the GO legend\'s size and pitch. Their dot shapes are drawn with a bold monospace face.',
      'Where LO appears in a quantity field is not shown; it is drawn in the first two characters of the field, left of the count.',
      'PRGM detents are drawn 36° apart and MODE 30° apart, from the printed ticks; the MODE legends keep their printed places, as the longer words would collide on the detent lines.',
      'The JETT lever is a lever-lock with a large domed cap; its forward (jettison) position has no legend on the plate.',
    ],
  },
  plate: [
    { d: path('M10 1H475Q479 1 479 5V305Q479 309 475 309H10Q6 309 6 305V5Q6 1 10 1Z') },
    // Lighted plate, slotted in from each side edge round the four DZUS, each slot ending in a half-round about its fastener.
    {
      d: path(`M10 1H475Q479 1 479 5V${DY[0] - SLOT}H${DX[1]}`) + arc(SLOT, DX[1], DY[0] + SLOT, 0) +
        path(`H479V${DY[1] - SLOT}H${DX[1]}`) + arc(SLOT, DX[1], DY[1] + SLOT, 0) +
        path(`H479V305Q479 309 475 309H10Q6 309 6 305V${DY[1] + SLOT}H${DX[0]}`) + arc(SLOT, DX[0], DY[1] - SLOT, 0) +
        path(`H6V${DY[0] + SLOT}H${DX[0]}`) + arc(SLOT, DX[0], DY[0] - SLOT, 0) + path('H6V5Q6 1 10 1Z'),
      raised: true,
    },
  ],
  engraving: [
    L([103, 22], 'STATUS', 13, 45),
    L([448, 102], 'CMDS', 16, 48),
    ...LEFT.flatMap(([, legend, y, at, w]) => [L(at, legend, 12, w), L([110, y - 30.5], 'ON', 11, 16), L([112.5, y + 30.5], 'OFF', 11, 21)]),
    ...COLS.flatMap(([, legend, x]) => [L([x, 85], legend, 12, legend.length * 7.5), L([x + 22, 103], 'ON', 11, 16), L([x + 18.5, 163], 'OFF', 11, 21)]),
    L([166, 193], 'JETT', 12, 32),
    L([190, 293], 'OFF', 11, 21),
    L([268.5, 193], 'PRGM', 12, 37),
    L([376, 193], 'MODE', 12, 35),
    ...PRGM.map(([, legend, deg, w]) => L(polar(PRGM_AT, deg, 46), legend, 10, w)),
    ...MODE.map(([, legend, , at, w]) => L(at, legend, 10, w)),
    { kind: 'path', d: path([...PRGM.map(p => tick(PRGM_AT, p[2])), ...MODE.map(m => tick(MODE_AT, m[2]))].join('')) },
    // Status strip, the RWR/JMR/MWS column and the boxes round the switch groups.
    { kind: 'path', pen: 'medium', d: path('M50 3H440Q447 3 447 10V31.5Q447 38.5 440 38.5H50Q43 38.5 43 31.5V10Q43 3 50 3Z') },
    { kind: 'path', pen: 'medium', d: path('M43 38.5V293Q43 300 50 300H122.5Q129.5 300 129.5 293V93.5M129.5 38.5V48') },
    { kind: 'path', pen: 'medium', d: path(`M${BOX_X[0]} 93.5H${BOX_X[4]}` + BOX_X.slice(0, -1).map((x0, i) => {
      const x1 = BOX_X[i + 1];
      return `M${x0} 77V163Q${x0} 168 ${x0 + 5} 168H${x1 - 5}Q${x1} 168 ${x1} 163V77`;
    }).join('')) },
    { kind: 'path', pen: 'medium', d: path('M132 300V187Q132 181 138 181H441Q447 181 447 187V300ZM211 181V300M313 181V300') },
  ],
  placements: [
    ...DY.flatMap(y => DX.map(x => ({ component: 'dzus' as const, at: pt(x, y) }))),
    ...([[53.5, 22], [254, 22], [435, 22], [53.5, 142], [435, 142], [53.5, 287], [218, 287], [435, 287]] as const)
      .map(([x, y]) => ({ component: 'screw' as const, at: pt(x, y) })),
    { component: 'text-display', indicator: 'status-no-go', at: pt(160.5, STATUS_Y), display: status(160.5, 57, 'NO GO') },
    { component: 'text-display', indicator: 'status-go', at: pt(215, STATUS_Y), display: status(215, 36, 'GO') },
    { component: 'text-display', indicator: 'status-dispense', at: pt(346.5, STATUS_Y), display: status(346.5, 145, 'DISPENSE RDY') },
    { component: 'text-display', indicator: 'quantity', at: pt(268, 63), display: screenWindow(268, 63, 278, 26, QTY_X0, QTY_CELL, 16, 10, [
      { id: 'ch-fl', lines: [quantity(undefined, undefined, 60, 60)] },
      { id: 'ch', lines: [quantity(undefined, undefined, 60)] },
      { id: 'fl', lines: [quantity(undefined, undefined, undefined, 60)] },
      { id: 'ch-fl-lo', lines: [field() + field() + field(10, true) + field(8, true)] },
      ...COUNTS.map(([ch, fl]) => ({ id: `ch${ch}-fl${fl}`, lines: [quantity(undefined, undefined, ch, fl)] })),
    ]) },
    ...LEFT.map(([id, , y]) => ({ component: 'toggle-large' as const, control: id, at: pt(TOGGLE_X, y) })),
    ...COLS.map(([id, , x]) => ({ component: 'toggle-large' as const, control: id, at: pt(x, COL_PIVOT_Y) })),
    { component: 'toggle-large-lock', control: 'jett', at: pt(172, 255) },
    { component: 'knob-cross-small', control: 'prgm', at: pt(...PRGM_AT) },
    { component: 'knob-cross-small', control: 'mode', at: pt(...MODE_AT) },
  ],
  controls: [
    {
      id: 'rwr', name: 'RWR switch', type: 'toggle', travel: 'vertical', positions: onOff, initial: 'on',
      description: 'Lets the CMDS use threats detected by the ALR-56M radar warning receiver to choose countermeasure programs when MODE is at SEMI or AUTO.',
      source: src,
    },
    { id: 'jmr', name: 'JMR switch', type: 'toggle', travel: 'vertical', positions: onOff, initial: 'off', description: 'No function in DCS.', source: src },
    { id: 'mws', name: 'MWS switch', type: 'toggle', travel: 'vertical', positions: onOff, initial: 'off', description: 'No function in DCS.', source: src },
    { id: 'o1', name: 'O1 switch', type: 'toggle', travel: 'vertical', positions: onOff, initial: 'off', description: 'Other expendable 1: no function in DCS.', source: src },
    { id: 'o2', name: 'O2 switch', type: 'toggle', travel: 'vertical', positions: onOff, initial: 'off', description: 'Other expendable 2: no function in DCS.', source: src },
    {
      id: 'ch', name: 'CH switch', type: 'toggle', travel: 'vertical', positions: onOff, initial: 'on',
      description: 'Enables chaff cartridges for dispensing. At ON the chaff count shows in the quantity display above the switch.',
      source: src,
    },
    {
      id: 'fl', name: 'FL switch', type: 'toggle', travel: 'vertical', positions: onOff, initial: 'on',
      description: 'Enables flare cartridges for dispensing. At ON the flare count shows in the quantity display above the switch.',
      source: src,
    },
    {
      id: 'jett', name: 'JETT switch', type: 'toggle', travel: 'vertical',
      positions: [{ id: 'jett', label: 'Forward (jettison)', hold: 'stable' }, { id: 'off', label: 'OFF', hold: 'stable' }],
      initial: 'off',
      description: 'Forward dispenses every expendable countermeasure aboard at once, whatever the MODE knob is set to.',
      source: src,
    },
    {
      id: 'prgm', name: 'PRGM knob', type: 'rotary',
      positions: PRGM.map(([id, label, angle]) => ({ id, label, angle, hold: 'stable' as const })),
      initial: '1',
      description: 'Selects the manual program (1 to 4) dispensed with CMS forward on the stick when MODE is at MAN, SEMI or AUTO. BIT starts a built-in test of the CMDS; not implemented in DCS.',
      source: src,
    },
    {
      id: 'mode', name: 'MODE knob', type: 'rotary',
      positions: MODE.map(([id, label, angle]) => ({ id, label, angle, hold: 'stable' as const })),
      initial: 'off',
      description: 'Selects the CMDS operating mode. OFF: not powered, no dispensing except JETT, ECM pod emissions disabled. STBY: powered, no dispensing except JETT, ECM pod emissions disabled; CMDS settings can be changed on the DED. MAN: manual programs only; ECM noise jamming switched by the pilot. SEMI: the CMDS picks an automatic program for the threat and asks for consent (DISPENSE RDY and a "Counter" call) before dispensing it once. AUTO: automatic programs dispense repeatedly while the jet is locked, consent given by default. BYP: if the other modes have failed, CMS forward dispenses one chaff and one flare.',
      source: src,
    },
  ],
  indicators: [
    { id: 'status-no-go', name: 'NO GO status display', type: 'display', description: 'The CMDS is powered but has failed and cannot dispense countermeasures.', source: src, restPage: 'off', pages: [{ id: 'off', label: 'Blank' }, { id: 'lit', label: 'NO GO: the CMDS is powered but has failed and cannot dispense' }] },
    { id: 'status-go', name: 'GO status display', type: 'display', description: 'The CMDS is powered and ready to dispense countermeasures.', source: src, restPage: 'off', pages: [{ id: 'off', label: 'Blank' }, { id: 'lit', label: 'GO: the CMDS is powered and ready to dispense' }] },
    { id: 'status-dispense', name: 'DISPENSE RDY status display', type: 'display', description: 'With MODE at SEMI, the CMDS is ready to dispense against a threat and waits for consent from the pilot; a \"Counter\" voice message goes with it if enabled on the CMDS BINGO DED page.', source: src, restPage: 'off', pages: [{ id: 'off', label: 'Blank' }, { id: 'lit', label: 'DISPENSE RDY: ready to dispense against a threat, waiting for consent (MODE at SEMI)' }] },
    {
      id: 'quantity', name: 'Quantity display', type: 'display', description: 'The count of each expendable type aboard, above its switch while the switch is ON; LO beside a count at or below its bingo quantity, with a \"Low\" voice message if enabled. System failure messages also show here.', source: src, restPage: 'off',
      pages: [
        { id: 'off', label: 'Blank' },
        { id: 'ch-fl', label: 'Chaff 60, flares 60 (CH and FL on)' },
        { id: 'ch', label: 'Chaff 60 (CH on)' },
        { id: 'fl', label: 'Flares 60 (FL on)' },
        { id: 'ch-fl-lo', label: 'Chaff and flares at or below bingo: LO beside each count' },
        ...COUNTS.map(([ch, fl]) => ({ id: `ch${ch}-fl${fl}`, label: `Chaff ${ch}, flares ${fl}` })),
      ],
    },
  ],
};
