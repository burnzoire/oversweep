import type { PanelSpec } from '../types';
import { tracer } from '../trace.ts';
import { INK, PAINTS, PAPER, PENS, text } from '../components.ts';

/**
 * F-16C ejection handle and emergency manual chute handle (ejection seat), DCS.
 *
 * References: the ejection handle from the guide's p. 81 "Ejection Seat
 * Controls" image (738 x 379 JPEG, extracted with PyMuPDF, image 01), seen
 * from above and in front, squared up about its centre line (x 382.5); the
 * manual chute handle from the p. 75 "Right Console" overview (1152 x 591,
 * image 07, x 90–285, y 520–565), where it shows on the right front of the
 * seat. Both are drawn side by side on one canvas at one scale. Values are
 * reference pixels of the p. 81 image (the chute handle laid out in the same
 * units), converted to mm by `tracer`.
 */
const PX = 2.4;
const { pt, mm, path } = tracer(PX, [0, 60]);
const src = 'DCS F-16C guide p. 81';
const pen = (w: keyof typeof PENS) => `stroke="${INK}" stroke-width="${PENS[w]}"`;
/** How far the drawn handles rise when pulled (px). */
const PULL = 50;

function ejectionHandle(dy: number) {
  const p = path;
  const post = path(`M371 262V${300 + dy}H394V262Z`);
  const loop = p('M240 172H525Q550 172 550 197V230Q550 245 530 252L430 278H335L235 252Q215 245 215 230V197Q215 172 240 172Z') +
    p('M262 205H503Q515 205 513 218V232Q512 240 500 244L425 262H340L265 244Q253 240 252 232V218Q250 205 262 205Z');
  return `<g transform="translate(0 ${-mm(dy)})"><path d="${loop}" fill="${PAINTS.yellow}" fill-rule="evenodd" ${pen('heavy')}/>` +
    `<path d="${post}" fill="${PAINTS.yellow}" ${pen('medium')}/>` +
    `<path d="${p('M232 205H533')}" fill="none" ${pen('fine')}/></g>`;
}

/** Manual chute handle seen from above: a bar whose top carries a yellow decal with black diagonal stripes and a black band lettered in white. */
const CHUTE_X = [600, 936], CHUTE_Y = [190, 245];
function chuteHandle(dx: number) {
  const [x0, x1] = [CHUTE_X[0] + dx, CHUTE_X[1] + dx], [y0, y1] = CHUTE_Y, ym = (y0 + y1) / 2;
  const [d0, d1] = [x0 + 44, x1 - 36];
  const bar = path(`M${x0} ${y0}H${x1}V${y1}H${x0}Z`);
  const decal = path(`M${d0} ${y0 + 6}H${d1}V${y1 - 6}H${d0}Z`);
  const stripes = [0, 1, 2, 3, 4].map(k => d0 + 20 + k * (d1 - d0 - 60) / 4).map(x => path(`M${x} ${y1 - 6}L${x + 24} ${y0 + 6}H${x + 34}L${x + 10} ${y1 - 6}Z`)).join('');
  const band = path(`M${d0 + 10} ${ym - 10}H${d1 - 6}V${ym + 10}H${d0 + 10}Z`);
  const label = text(mm((d0 + d1 + 4) / 2), mm(ym + 60), 'EMERGENCY MANUAL CHUTE', mm(14), mm(d1 - d0 - 40)).replace(`fill="${INK}"`, `fill="${PAPER}"`);
  return `<path d="${bar}" fill="${PAPER}" ${pen('heavy')}/><path d="${decal}" fill="${PAINTS.yellow}" ${pen('fine')}/>` +
    `<path d="${stripes}" fill="${INK}" stroke="none"/><path d="${band}" fill="${INK}" stroke="none"/>` + label;
}

export const ejectionSeat: PanelSpec = {
  id: 'ejection-seat',
  title: 'Ejection handle and manual chute lever',
  canvas: [mm(1000), mm(380)],
  source: {
    variant: 'DCS F-16C Viper (Block 50)',
    manual: 'Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 Aug 2026)',
    page: 81,
    image: 'p. 81 "Ejection Seat Controls" image, 738 x 379 px (ejection handle); p. 75 "Right Console" overview, 1152 x 591 px (manual chute handle)',
    rectify: 'not rectified: the ejection handle is squared up about its centre line (x 382.5); the chute handle is redrawn square-on from the overview',
    pxPerMm: PX,
    scale: 'No fastener is near the handle. The screws under the instrument panel behind it (12 px, `screw-small`) give 2.9 px/mm at their distance; the handle is nearer the camera, so 2.4 px/mm is taken, a loop about 140 mm wide. The chute handle is laid out about 140 mm long, as it measures against the right console panels in the overview.',
    shown: { 'ejection-handle': 'stowed', 'manual-chute': 'stowed' },
    unresolved: [
      'The guide says the ejection handle is not implemented in DCS (ejection is started with LCtrl+E). The handle is drawn as the D-ring loop and the single post from its middle into the seat, seen from the front; the loop\'s top shows foreshortened in the image and is drawn as a fine line.',
      'The manual chute handle is not described in the guide; it shows only in the p. 75 overview, small and in perspective, so its decal stripes and label band are approximate. Its orange body is drawn uncoloured, as only warning paint is coloured. What it does is not stated.',
      'Both sizes are estimates: neither image has a part of known size beside the handle.',
      'How far either handle comes out when pulled is not stated; pulled positions are drawn moved out to show it.',
    ],
  },
  plate: [],
  engraving: [],
  placements: [
    {
      component: 'traced', control: 'ejection-handle', at: pt(382.5, 260), hit: [mm(205), 0, mm(355), mm(370)],
      shapes: { stowed: { d: '', svg: ejectionHandle(0) }, pulled: { d: '', svg: ejectionHandle(PULL) } },
    },
    {
      component: 'traced', control: 'manual-chute', at: pt(768, 218), hit: [mm(590), mm(230), mm(400), mm(100)],
      shapes: { stowed: { d: '', svg: chuteHandle(0) }, pulled: { d: '', svg: chuteHandle(PULL) } },
    },
  ],
  controls: [
    {
      id: 'ejection-handle', name: 'Ejection handle', type: 'toggle', travel: 'vertical',
      positions: [
        { id: 'pulled', label: 'Pulled', hold: 'stable' },
        { id: 'stowed', label: 'Stowed', hold: 'stable' },
      ],
      initial: 'stowed',
      description: 'Pulled to eject when continued flight or a safe landing is no longer possible: it jettisons the canopy, then fires the seat\'s rocket motor, and the seat and pilot come down under a parachute. The seat must be armed with the arming lever. Not implemented in DCS: ejection is started with LCtrl+E.',
      source: src,
    },
    {
      id: 'manual-chute', name: 'EMERGENCY MANUAL CHUTE handle', type: 'toggle', travel: 'horizontal',
      positions: [
        { id: 'pulled', label: 'Pulled', hold: 'stable' },
        { id: 'stowed', label: 'Stowed', hold: 'stable' },
      ],
      initial: 'stowed',
      description: 'Emergency manual parachute handle on the seat. The guide shows it but does not describe it.',
      source: 'DCS F-16C guide p. 75 (right console overview)',
    },
  ],
  indicators: [],
};
