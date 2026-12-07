import type { ControlPosition, PanelSpec } from '../types';
import { tracer } from '../trace.ts';

/**
 * F-16C KY-58 secure voice panel (right console), with the placard panel
 * below it, DCS.
 *
 * Reference: the guide's p. 77 "KY-58 Secure Voice Panel" cockpit image
 * (440 x 319 JPEG, extracted with PyMuPDF, image 03). The camera is nearly
 * square-on (legend rows, slot rows and both panels' edges are level), so it
 * is traced unrectified.
 * Measurements below are in reference pixels and stored in mm.
 */
const PX = 2.81;
const { pt, mm, path } = tracer(PX);
const src = 'DCS F-16C guide p. 77';
const L = (at: [number, number], text: string, cap: number, width?: number, rotate?: number) =>
  ({ kind: 'text' as const, at: pt(...at), text, cap: mm(cap), ...(width ? { width: mm(width) } : {}), ...(rotate ? { rotate } : {}) });
const polar = (c: [number, number], r: number, a: number): [number, number] =>
  [+(c[0] + r * Math.sin(a * Math.PI / 180)).toFixed(1), +(c[1] - r * Math.cos(a * Math.PI / 180)).toFixed(1)];
/** Clockwise arc about c from angle a0 to a1 (reference px in, mm out); path() would scale the arc flags. */
const arc = (c: [number, number], r: number, a0: number, a1: number) => {
  const [x0, y0] = polar(c, r, a0), [x1, y1] = polar(c, r, a1);
  return `M${mm(x0)} ${mm(y0)}A${mm(r)} ${mm(r)} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${mm(x1)} ${mm(y1)}`;
};
const circle = (c: [number, number], r: number) => arc(c, r, 0, 180) + `A${mm(r)} ${mm(r)} 0 0 1 ${mm(c[0])} ${mm(c[1] - r)}`;
/** Arrowhead at angle a on radius r about c, pointing along the arc (dir 1 clockwise, -1 anticlockwise). */
const arrowHead = (c: [number, number], r: number, a: number, dir: 1 | -1) => {
  const tip = polar(c, r, a + dir * 9), back = polar(c, r, a);
  const [bx, by] = back, [nx, ny] = [(back[0] - c[0]) / r, (back[1] - c[1]) / r];
  return path(`M${tip[0]} ${tip[1]}L${(bx + 4 * nx).toFixed(1)} ${(by + 4 * ny).toFixed(1)}L${(bx - 4 * nx).toFixed(1)} ${(by - 4 * ny).toFixed(1)}Z`);
};
/** Half-round cut end (radius r, reference px) to (x, y), anticlockwise. */
const round = (r: number, x: number, y: number) => `A${mm(r)} ${mm(r)} 0 0 0 ${mm(x)} ${mm(y)}`;
const stadium = (x0: number, x1: number, y: number, h: number) =>
  `M${x0 + h / 2} ${y - h / 2}H${x1 - h / 2}Q${x1} ${y - h / 2} ${x1} ${y}Q${x1} ${y + h / 2} ${x1 - h / 2} ${y + h / 2}H${x0 + h / 2}Q${x0} ${y + h / 2} ${x0} ${y}Q${x0} ${y - h / 2} ${x0 + h / 2} ${y - h / 2}Z`;

/** Knob shafts: MODE (behind the canopy hoses), FILL selector and POWER on the centres of their printed arcs, VOLUME. */
const MODE: [number, number] = [105, 62], FILL_SEL: [number, number] = [330, 63], POWER: [number, number] = [330, 168], VOLUME: [number, number] = [100, 165];
const FILL_PLUG: [number, number] = [215, 122];
/** FILL selector detents: Z 1-5 and Z ALL on their legends, 1 to 6 at the 25° step between the printed 1 and 2. */
const FILL_STEP = 25;
const FILL = [
  ['z15', 'Z 1-5', -114], ...[1, 2, 3, 4, 5, 6].map(k => [String(k), String(k), -87 + (k - 1) * FILL_STEP] as const), ['zall', 'Z ALL', 114],
] as const;
/** MODE detents 45° apart, ending at the RV legend. */
const MODES = [['p', 'P', -35], ['c', 'C', 10], ['ld', 'LD', 55], ['rv', 'RV', 100]] as const;
const VOLUME_STEPS: ControlPosition[] = Array.from({ length: 7 }, (_, i) => ({
  id: i === 0 ? 'min' : i === 6 ? 'max' : `v${i}`, label: i === 0 ? 'Minimum' : i === 6 ? 'Maximum' : `Volume ${i}`, angle: -135 + 45 * i, hold: 'stable' as const,
}));
const SLOTS = [[62, 146, 233], [170, 253, 233], [281, 363, 233], [60, 145, 278], [170, 252, 278], [281, 363, 278], [184, 267, 256]] as const;
const CIPHER_NOTE = 'The KY-58 is not implemented in DCS.';

export const ky58: PanelSpec = {
  id: 'ky-58',
  title: 'KY-58 secure voice panel',
  canvas: [mm(440), mm(319)],
  source: {
    variant: 'DCS F-16C Viper (Block 50)',
    manual: 'Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 Aug 2026)',
    page: 77,
    image: 'p. 77 "KY-58 Secure Voice Panel" cockpit image, 440 x 319 px',
    rectify: 'not rectified: the camera is nearly square-on',
    pxPerMm: PX,
    scale: 'The KY-58 panel\'s DZUS columns are 390 px apart; taken as the standard console panel\'s 139 mm between fastener columns, that gives 2.81 px/mm.',
    shown: { fill: '4', power: 'td', volume: 'v4' },
    unresolved: [
      'The canopy hoses hide the MODE knob, its title and every legend round it but RV; the guide does not describe it. It is drawn as the panel\'s MODE knob with P, C, LD and RV 45° apart, ending at the RV legend; the image does not show its position, and P is drawn. The guide\'s PLAIN/CIPHER switch is a separate toggle beside NUCLEAR CONSENT (`misc-switches`).',
      'The FILL selector knob and the hoses hide its 3 to 6 legends. Z 1-5 and Z ALL are drawn where printed, at −114° and +114°; the 1 and 2 legends are measured at −87° and −62°, and 3 to 6 continue at that 25° step, each legend on its detent line. The guide does not show which position the knob is in or describe the positions. The printed PULL arrows run to Z 1-5 and Z ALL; no pull is simulated.',
      'POWER: the OFF, ON and TD legends are 25° apart about the knob centre; the knob hides the rest of the printed arc.',
      'VOLUME: the knob hides OLU of the legend; the letters are set round the knob where the visible V and ME put them. It turns continuously and is modelled with seven detents 45° apart, like the AUDIO panel\'s volume knobs.',
      'The placard panel below the KY-58 carries seven blank card slots, the BAT INSTL and AUDIO IN legends and a printed starburst; the guide does not describe it. It is drawn as fixed artwork.',
      'The KY-58 face plate is cut away round its DZUS: slots from the side edges with half-round ends at the middle pair (slot edges measured at y 138–166 right, 137–165 left), corner notches at the top pair. The top notches are under the hoses and the canopy shadow, so their size is taken from the slots.',
      'The KY-58 plate runs up to the top of the image, where one DZUS shows at the right; the left one, under the hoses, is placed on the same row.',
      'The FILL connector is drawn face-on, its rings concentric: five pins in a star round a centre pin.',
    ],
  },
  plate: [
    { d: path('M8 4H432Q436 4 436 8V204Q436 208 432 208H8Q4 208 4 204V8Q4 4 8 4Z') },
    {
      d: path('M32 7H395V22') + round(14, 409, 36) + path('H428V138H411') + round(14, 411, 166) +
        path('H428V200Q428 204 424 204H12Q8 204 8 200V165H18') + round(14, 18, 137) + path('H8V36H18') + round(14, 32, 22) + path('V7Z'),
      raised: true,
    },
    { d: path('M8 210H432Q436 210 436 214V318H4V214Q4 210 8 210Z') },
    { d: path('M34 216H396Q402 216 402 222V270L374 316H56L28 270V222Q28 216 34 216Z'), raised: true },
  ],
  engraving: [
    L([24, 90], 'KY', 13, 22), L([24, 113], '58', 13, 20),
    L([155, 71], 'RV', 9, 15), L([103, 13], 'MODE', 8, 30),
    ...MODES.filter(([id]) => id !== 'rv').map(([, t, a]) => L(polar(MODE, a === 10 ? 37 : 44, a), t, 9, t.length * 7.5)),
    L([216, 74], 'FILL', 10, 27),
    L([216, 181], '+', 8, 7),
    { kind: 'path', pen: 'medium', d: circle(FILL_PLUG, 41) + circle(FILL_PLUG, 34) + circle(FILL_PLUG, 27) },
    { kind: 'path', d: [FILL_PLUG, ...[0, 72, 144, 216, 288].map(a => polar(FILL_PLUG, 14, a))].map(p => circle(p, 3)).join('') },
    ...[...'VOLUME'].map((t, i) => { const a = -58 + i * 24; return L(polar(VOLUME, 30, a), t, 9, t === 'M' ? 9 : 7, a); }),
    ...FILL.slice(1, 7).map(([, t, a]) => L(polar(FILL_SEL, 45, a), t, 9, t === '1' ? 5 : 6)), L([287, 78], 'Z', 9, 7), L([287, 89], '1-5', 9, 17),
    L([370, 78], 'Z', 9, 7), L([370, 89], 'ALL', 9, 19), L([330, 104], 'PULL', 10, 30),
    { kind: 'path', d: arc(FILL_SEL, 36, -62, -8) + arc(FILL_SEL, 41, 142, 158) + arc(FILL_SEL, 41, 202, 218) },
    { kind: 'path', solid: true, d: arrowHead(FILL_SEL, 41, 218, 1) + arrowHead(FILL_SEL, 41, 142, -1) },
    L([292, 133], 'TD', 10, 16), L([277, 153], 'ON', 10, 17), L([278, 177], 'OFF', 10, 23),
    { kind: 'path', d: arc(POWER, 34, -62, 8) },
    // Placard panel.
    { kind: 'path', pen: 'medium', d: path(SLOTS.map(([x0, x1, y]) => stadium(x0, x1, y, 15)).join('')) },
    ...([['1', 53, 233], ['2', 157, 233], ['3', 267, 233], ['4', 51, 278], ['5', 156, 279], ['6', 267, 280]] as const).map(([t, x, y]) => L([x, y], t, 9, 6)),
    L([163, 248], 'BAT', 10, 22), L([165, 262], 'INSTL', 10, 30),
    L([357, 250], 'AUDIO', 10, 32), L([346, 263], 'IN', 10, 10),
    { kind: 'path', pen: 'fine', d: path(Array.from({ length: 12 }, (_, i) => { const [a, b] = [polar([322, 255], 6, i * 30), polar([322, 255], 12, i * 30)]; return `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`; }).join('')) },
  ],
  placements: [
    { component: 'dzus', at: pt(18, 22) },
    { component: 'dzus', at: pt(409, 22) },
    { component: 'dzus', at: pt(18, 151) },
    { component: 'dzus', at: pt(411, 152) },
    { component: 'dzus', at: pt(13, 272) },
    { component: 'dzus', at: pt(418, 272) },
    ...([[37, 62], [24, 179], [404, 62], [405, 183], [32, 306], [395, 306]] as const).map(([x, y]) => ({ component: 'screw' as const, at: pt(x, y) })),
    { component: 'rotary-pointer-medium', control: 'mode', at: pt(...MODE) },
    { component: 'rotary-pointer-medium', control: 'fill', at: pt(...FILL_SEL) },
    { component: 'rotary-pointer-medium', control: 'power', at: pt(...POWER) },
    { component: 'knob-knurled-small', control: 'volume', at: pt(...VOLUME) },
  ],
  controls: [
    {
      id: 'mode', name: 'MODE knob', type: 'rotary',
      positions: MODES.map(([id, label, angle]) => ({ id, label, angle, hold: 'stable' as const })),
      initial: 'p',
      description: `Mode knob of the KY-58, with positions P, C, LD and RV. ${CIPHER_NOTE}`,
      source: src,
    },
    {
      id: 'fill', name: 'FILL selector knob', type: 'rotary',
      positions: FILL.map(([id, label, angle]) => ({ id, label, angle, hold: 'stable' as const })),
      initial: '1',
      description: `Fill selector knob, with positions Z 1-5, 1 to 6 and Z ALL. ${CIPHER_NOTE}`,
      source: src,
    },
    {
      id: 'power', name: 'KY-58 power knob', type: 'rotary',
      positions: [
        { id: 'off', label: 'OFF', angle: -100, hold: 'stable' },
        { id: 'on', label: 'ON', angle: -75, hold: 'stable' },
        { id: 'td', label: 'TD', angle: -50, hold: 'stable' },
      ],
      initial: 'off',
      description: `Power knob of the KY-58, which encrypts voice communications, with positions OFF, ON and TD. ${CIPHER_NOTE}`,
      source: src,
    },
    {
      id: 'volume', name: 'KY-58 VOLUME knob', type: 'rotary', positions: VOLUME_STEPS, initial: 'min',
      description: `Secure voice volume. ${CIPHER_NOTE}`,
      source: src,
    },
  ],
  indicators: [],
};
