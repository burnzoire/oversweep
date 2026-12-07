import type { AttitudeBall, PanelSpec, Pt } from '../types';
import { tracer } from '../trace.ts';

/**
 * F-16C attitude director indicator (ADI, instrument panel), DCS.
 *
 * Reference: the guide's p. 53 "Attitude Director Indicator (ADI)" image (330
 * x 330 JPEG, extracted with PyMuPDF, image 01). The camera is square-on (the
 * corner screws make a square and the pitch bars are level), so it is traced
 * unrectified. Values are reference pixels; the ball's are about the sphere
 * centre `C`.
 *
 * The pitch bars were measured down the centre line: a bar every 5°, long at
 * each 10°, 12.6 px apart from 10° to 30° either side of a horizon about 8 px
 * below the aircraft symbol, so 2.52 px a degree.
 */
const PX = 3.6;
const { pt, mm, path } = tracer(PX);
const C = [162, 162] as const;
const rel = tracer(PX, [-C[0], -C[1]]).path;
const src = 'DCS F-16C guide p. 53';
const at = (x: number, y: number): Pt => [mm(x - C[0]), mm(y - C[1])];
const circle = (x: number, y: number, r: number) =>
  `M${mm(x - r)} ${mm(y)}a${mm(r)} ${mm(r)} 0 1 0 ${mm(2 * r)} 0a${mm(r)} ${mm(r)} 0 1 0 ${-mm(2 * r)} 0`;

const label = (v: number) => String(Math.abs(v)).split('') as [string, string];
const bars: AttitudeBall['bars'] = [
  ...[5, 15, 25, 35, 45, 55, 65, 75, 85].flatMap(v => [v, -v]).map(v => ({
    pitch: v, half: mm(Math.abs(v) === 15 ? 11 : 10), ...(v === 15 ? { label: ['CLI', 'MB'] as [string, string] } : v === -15 ? { label: ['DI', 'VE'] as [string, string] } : {}),
  })),
  ...[10, 20, 30, 40, 50, 60, 70, 80].flatMap(v => [v, -v]).map(v => ({ pitch: v, half: mm(61), ...(Math.abs(v) >= 30 ? { label: label(v) } : {}) })),
];
const digit = mm(6);
/** Arrow printed on the pitch trim knob, measured about the knob centre (276.5, 283.5): blunt tip 5 px wide 28.5 px out, head 15.6 px wide, shaft 6 px wide to 28.5 px back, pointing 43° left of up. */
const TRIM_ARROW = (() => {
  const a = -43 * Math.PI / 180, pts: Pt[] = [[-2.5, -28.5], [2.5, -28.5], [7.8, 2.2], [3, 2.2], [3, 28.5], [-3, 28.5], [-3, 2.2], [-7.8, 2.2]];
  return pts.map(([x, y], i) => `${i ? 'L' : 'M'}${mm(x * Math.cos(a) - y * Math.sin(a))} ${mm(x * Math.sin(a) + y * Math.cos(a))}`).join('') + 'Z';
})();
const tick = (angle: number, r0: number, r1: number, w: number) => ({ angle, r: [mm(r0), mm(r1)] as [number, number], width: mm(w) });

const ball: AttitudeBall = {
  bezel: mm(89), face: mm(89), window: mm(89),
  deg: mm(2.52),
  bars,
  label: { cap: mm(9), gap: mm(11), widths: { CLI: mm(18), MB: mm(17), DI: mm(11), VE: mm(14), ...Object.fromEntries('0345678'.split('').map(d => [d, digit])) } },
  pointer: [mm(86), mm(75), mm(7)],
  index: [mm(94), mm(110), mm(6)],
  upper: { pointer: [mm(88), mm(76), mm(7)], index: [mm(100), mm(114), mm(7.5)] },
  ticks: [
    ...[10, 20].flatMap(v => [tick(180 - v, 90, 98, 2.2), tick(180 + v, 90, 98, 2.2)]),
    tick(150, 89, 101, 2.6), tick(210, 89, 101, 2.6),
    tick(120, 89, 101, 2.6), tick(240, 89, 101, 2.6),
    tick(90, 93, 109, 4), tick(270, 93, 109, 4),
  ],
  aircraft: {
    wings: rel('M82 160H128V164H82ZM196 160H242V164H196Z'),
    w: rel('M131 163L141 178L155 165M169 165L183 178L193 163'),
    dot: mm(6),
    paint: 'yellow',
  },
  flags: [
    { indicator: 'off-flag', legend: 'OFF', paint: 'red', at: at(72, 197), size: [mm(40), mm(17)], rotate: 120, cap: mm(10), pitch: mm(12.5) },
    { indicator: 'aux-flag', legend: 'AUX', paint: 'yellow', at: at(257, 198), size: [mm(40), mm(17)], rotate: 60, cap: mm(10), pitch: mm(12.5) },
  ],
  slides: [
    { indicator: 'glideslope', axis: 'y', per: mm(-26.5), at: at(56, 160), d: `M${mm(-6)} 0L${mm(6)} ${mm(-7)}V${mm(7)}Z`, box: [mm(-118), mm(-72), mm(26), mm(140)] },
    { indicator: 'slip', axis: 'x', per: mm(16), at: at(162, 282), d: circle(0, 0, 8), box: [mm(-37), mm(110), mm(74), mm(20)] },
    { indicator: 'turn', axis: 'x', per: mm(28), at: at(164.5, 307.5), d: `M${mm(-7.5)} ${mm(-4)}h${mm(15)}v${mm(8)}h${mm(-15)}Z`, box: [mm(-45), mm(140), mm(90), mm(12)] },
  ],
};

/** Glass bevel outline: an arc about (162, 238), r 206, over the top; straight sides; 45° sides down to a flat at y 300. */
const BEVEL = 'M' + Array.from({ length: 25 }, (_, k) => {
  const a = (-43.4 + k * 86.8 / 24) * Math.PI / 180;
  return `${(162 + 206 * Math.sin(a)).toFixed(1)} ${(238 - 206 * Math.cos(a)).toFixed(1)}`;
}).join('L') + 'V229.5L232 300H92L20.5 229.5Z';

export const adi: PanelSpec = {
  id: 'adi',
  title: 'Attitude director indicator',
  canvas: [mm(330), mm(330)],
  source: {
    variant: 'DCS F-16C Viper (Block 50)',
    manual: 'Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 Aug 2026)',
    page: 53,
    image: 'p. 53 "Attitude Director Indicator (ADI)" image, 330 x 330 px',
    rectify: 'not rectified: the camera is square-on to the indicator',
    pxPerMm: PX,
    scale: 'The corner screw heads (about 20 px) are the shared `screw-medium` (5.6 mm), giving 3.6 px/mm: corner screws 82.5 mm apart.',
    shown: { pitch: '3.4', roll: '0', 'off-flag': 'shown', 'aux-flag': 'shown', glideslope: '2', slip: '0', turn: '0', 'pitch-trim': 'zero' },
    unresolved: [
      'The sphere is drawn black on white with a faint ground half; in the sim the sky is light blue and the ground dark brown. The aircraft symbol is painted yellow as in the sim.',
      'Only ±30° of the sphere shows in the image; the bars every 5° beyond it, labelled every 10°, are extrapolated on the same linear scale. The sphere\'s bars curve with the sphere; they are drawn straight.',
      'The sphere carries a vertical line through its centre in the image; the shared sphere does not draw it.',
      'The bank scale\'s 60° marks are hidden under the flags in the image; they are drawn at 60° like the 30° ones.',
      'The OFF and AUX flags are drawn where the image shows them, both in view; the guide does not show them hidden, so hidden draws nothing.',
      'The glideslope scale shows four dots and a centre bar; the guide says each dot is 2.5°. The pointer stands at the top dot in the image, drawn as 2 dots up.',
      'Of the marks below the slip ball, the single lower mark is taken as the rate-of-turn pointer and the three above it as fixed marks, one standard rate either side; the guide does not say which moves.',
      'The pitch trim knob carries a white arrow on its face, pointing up and left towards the index dot; it is drawn black on the plain knob, with five detents. The guide does not give its range.',
      'The glass bevel round the sphere is traced from the image: an arc over the top, straight sides, and 45° sides closing to a flat below the slip marks.',
    ],
  },
  plate: [
    { d: path('M4 4H326V326H4Z') },
  ],
  engraving: [
    { kind: 'path', pen: 'medium', d: path(BEVEL) },
    { kind: 'path', solid: true, d: [[42, 105], [42, 131], [42, 186], [42, 213]].map(([x, y]) => circle(x, y, 3.5)).join('') + circle(247, 253, 5) },
    { kind: 'path', pen: 'heavy', d: path('M33 160H46') },
    { kind: 'path', pen: 'medium', d: path('M133 272H191Q199 272 199 282Q199 292 191 292H133Q125 292 125 282Q125 272 133 272Z') },
    { kind: 'path', solid: true, d: path('M125 293H142V301H125ZM155 293H170V301H155ZM183 293H199V301H183Z') },
  ],
  placements: [
    ...([[13, 13], [310, 13], [13, 310], [310, 310]] as const).map(([x, y]) => ({ component: 'screw-medium' as const, at: pt(x, y) })),
    { component: 'attitude', at: pt(...C), ball },
    { component: 'knob-plain', control: 'pitch-trim', at: pt(276.5, 283.5), marks: TRIM_ARROW },
  ],
  controls: [
    {
      id: 'pitch-trim', name: 'Pitch trim knob', type: 'rotary',
      positions: [
        { id: 'down-2', label: 'Turned 2 steps down', angle: -90, hold: 'stable' },
        { id: 'down-1', label: 'Turned 1 step down', angle: -45, hold: 'stable' },
        { id: 'zero', label: 'At the index', angle: 0, hold: 'stable' },
        { id: 'up-1', label: 'Turned 1 step up', angle: 45, hold: 'stable' },
        { id: 'up-2', label: 'Turned 2 steps up', angle: 90, hold: 'stable' },
      ],
      initial: 'zero',
      description: 'Moves the aircraft symbol up or down against the sphere. The knob turns without detents; it moves one step a click here.',
      source: src,
    },
  ],
  indicators: [
    { id: 'pitch', name: 'Attitude sphere (pitch)', type: 'display', unit: '°', rest: 0, range: [-90, 90, 1], description: 'Pitch from the INS against the aircraft symbol: the light half (sky) above the horizon in a climb, the dark half (ground) in a dive. A bar every 5°, longer every 10°, CLIMB and DIVE at 15°.', source: src },
    { id: 'roll', name: 'Attitude sphere (bank)', type: 'display', unit: '°', rest: 0, range: [-180, 180, 1], description: 'Bank from the INS: the pointers on the sphere against the fixed upper bank index and the lower bank scale, which has a white triangle at 0°, short marks at 10° and 20° and long ones at 30°, 60° and 90°. Wings level, the pointers line up with the indexes.', source: src },
    { id: 'off-flag', name: 'OFF flag', type: 'display', pages: [{ id: 'hidden', label: 'Hidden' }, { id: 'shown', label: 'Shown' }], restPage: 'shown', description: 'Red OFF flag: the ADI is not getting attitude from the INS: the ADI or INS has failed, or the INS is off.', source: src },
    { id: 'aux-flag', name: 'AUX flag', type: 'display', pages: [{ id: 'hidden', label: 'Hidden' }, { id: 'shown', label: 'Shown' }], restPage: 'shown', description: 'Yellow AUX flag: the attitude from the INS is degraded, from an INS fault or before it reaches coarse alignment.', source: src },
    { id: 'glideslope', name: 'Glideslope deviation indicator', type: 'gauge', unit: 'dots', rest: 0, range: [-2, 2, 0.25], description: 'On an ILS approach, where the glideslope is against the scale of dots down the left: on the centre bar the aircraft is on the glideslope. Each dot is 2.5°, so the top or bottom dot is 5° above or below it.', source: src },
    { id: 'slip', name: 'Slip indicator (ball)', type: 'gauge', unit: 'ball widths', rest: 0, range: [-2, 2, 0.25], description: 'Ball in a curved tube: centred in coordinated flight, off to one side in a slip or skid.', source: src },
    { id: 'turn', name: 'Rate-of-turn indicator', type: 'gauge', unit: 'standard rate', rest: 0, range: [-1.5, 1.5, 0.25], description: 'Pointer below the ball that moves to the side the aircraft is turning, by the rate of turn.', source: src },
  ],
};
