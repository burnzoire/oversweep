import type { PanelSpec, Pt } from '../types';
import { tracer } from '../trace.ts';

/**
 * F-16C voice message, zeroize, seat adjust, nuclear consent and plain/cipher
 * switches (right console and the bulkhead beside the seat), DCS, drawn side by side.
 *
 * The VOICE MESSAGE and ZEROIZE switches share one panel aft on the right
 * console. The guide's own images of them (p. 80, 92 x 144 and 146 x 150 px)
 * are tight crops, so the panel is traced from the p. 75 "Right Console"
 * overview (1152 x 591 JPEG, extracted with PyMuPDF, image 07): x 200–520,
 * y 415–550 cropped, scaled up 4x, rectified on four of its screws
 *   python3 -I scripts/panel-trace.py <crop4.png> <out> 140,64 808,72 60,428 768,444 1280 540
 * and turned 90° clockwise so its legends read upright. Its values are those
 * pixels (`a`). The NUCLEAR CONSENT panel, with the PLAIN/CIPHER switch, and
 * the SEAT ADJ switch, from the p. 80 image (596 x 402), are seen at a steep
 * angle and laid out in mm beside it.
 */
const PX = 5.56;
const { pt, mm, path } = tracer(PX);
const src = 'DCS F-16C guide p. 80';
const L = (at: Pt, text: string, cap: number, width?: number) => ({ kind: 'text' as const, at, text, cap, ...(width ? { width } : {}) });
const a = (x: number, y: number) => pt(x, y);
const ZEROIZE: [number, number] = [300, 197], VOICE: [number, number] = [290, 950];
/** Nuclear consent and seat adjust, in mm. */
const NUC: Pt = [122, 44], CIPHER: Pt = [172, 44], SEAT: Pt = [113, 112];

export const miscSwitches: PanelSpec = {
  id: 'misc-switches',
  title: 'Voice message, zeroize, seat adjust, nuclear consent and plain/cipher switches',
  canvas: [190, 212],
  source: {
    variant: 'DCS F-16C Viper (Block 50)',
    manual: 'Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 Aug 2026)',
    page: 80,
    image: 'p. 75 "Right Console" overview, 1152 x 591 px (ZEROIZE and VOICE MESSAGE panel); p. 80 images of VOICE MESSAGE (92 x 144), ZEROIZE (146 x 150) and SEAT ADJ with NUCLEAR CONSENT and PLAIN/CIPHER (596 x 402); p. 77 PLAIN/CIPHER image (110 x 138)',
    rectify: 'python3 -I scripts/panel-trace.py <crop4.png> <out> 140,64 808,72 60,428 768,444 1280 540 (overview crop, 4x), turned 90° clockwise',
    pxPerMm: PX,
    scale: 'In the overview the right-console panels are about 1.39 px/mm (the OXYGEN panel, 140 mm wide, spans 195 px); 4x that is 5.56 px/mm on the rectified crop. The ZEROIZE/VOICE MESSAGE panel then comes out 80 mm by 205 mm, and the VOICE MESSAGE bushing matches the shared 10.4 mm toggle bushing.',
    shown: { 'zeroize-guard': 'closed', zeroize: 'off', 'voice-message': 'normal', 'seat-adj': 'off', 'nuclear-consent-guard': 'open', 'nuclear-consent': 'off', 'plain-cipher': 'crad-1' },
    unresolved: [
      'The ZEROIZE/VOICE MESSAGE panel is traced from the overview at about 1.4 px a millimetre, so its legends and switches are placed to a millimetre or so. Its right edge steps in round the part beside its aft end, as the overview shows.',
      'The ZEROIZE lever stands to the right of its legend column in both images; the pivot is put between the column and the bushing. Its red guard is hinged on the left, as the p. 80 image shows it open.',
      'The NUCLEAR CONSENT panel shows only at a steep angle (its legends run at about 65°). Read upright: NUCLEAR CONSENT, ARM/REL above the switch, OFF beside it and REL ONLY below with a rule. It is drawn as a three-position switch with OFF in the middle and a red guard hinged below it; in the image the open guard stands on the far side of the switch, so the hinge may be on the ARM/REL side. Sizes are estimates. The guide says it is not implemented.',
      'The PLAIN/CIPHER switch sits on the NUCLEAR CONSENT panel past REL ONLY, as the p. 80 image shows; its legends are from the p. 77 image: CRAD 1 above, CRAD 2 below and PLAIN running down its left side, read as the centre position. The guide does not say which positions hold.',
      'SEAT ADJ is drawn as a hex-nut toggle on the bulkhead beside the seat; its legend is mostly hidden behind the lever in the image.',
      'Which ZEROIZE and VOICE MESSAGE positions hold, and where ZEROIZE rests, the guide does not say: VOICE MESSAGE up is normal and INHIBIT silences voice messages; ZEROIZE rests at OFF under its guard.',
    ],
  },
  plate: [
    { d: path('M32 10H455Q465 10 465 20V985H405Q395 985 395 995V1150H22V20Q22 10 32 10Z') },
    { d: 'M97 4H183Q186 4 186 7V81Q186 84 183 84H97Q94 84 94 81V7Q94 4 97 4Z' },
    { d: 'M94 94H152V140H94Z' },
  ],
  engraving: [
    L(a(293, 92), 'ZEROIZE', mm(18), mm(95)), L(a(293, 118), 'OFP', mm(16), mm(45)),
    L(a(362, 197), 'OFF', mm(16), mm(42)), L(a(293, 272), 'DATA', mm(16), mm(55)),
    L(a(290, 862), 'VOICE', mm(16), mm(52)), L(a(290, 882), 'MESSAGE', mm(16), mm(88)), L(a(290, 1022), 'INHIBIT', mm(16), mm(75)),
    L([122, 15], 'NUCLEAR', 3, 17), L([122, 20], 'CONSENT', 3, 17), L([122, 26], 'ARM/REL', 2.8, 15),
    L([139, 44], 'OFF', 2.8, 7), L([122, 75], 'REL ONLY', 2.8, 17),
    { kind: 'path', pen: 'fine', d: 'M108 79H136' },
    L([CIPHER[0], 26], 'CRAD 1', 2.8, 13), L([CIPHER[0], 62], 'CRAD 2', 2.8, 13),
    { kind: 'text', at: [159, CIPHER[1]] as Pt, text: 'PLAIN', cap: 2.8, width: 14, rotate: 90 },
    L([135, 112], 'SEAT ADJ', 3, 17),
  ],
  placements: [
    ...([[55, 42], [430, 42], [57, 727], [425, 727], [57, 1112], [390, 843]] as const).map(([x, y]) => ({ component: 'screw-medium' as const, at: a(x, y) })),
    { component: 'toggle-large', control: 'zeroize', at: a(...ZEROIZE) },
    { component: 'guard-flip', control: 'zeroize-guard', at: a(195, 197), size: [mm(120), mm(140)], rotate: 90, paint: 'red' },
    { component: 'toggle-large', control: 'voice-message', at: a(...VOICE) },
    { component: 'screw-medium', at: [122, 8] as Pt },
    { component: 'toggle-large', control: 'nuclear-consent', at: NUC },
    { component: 'guard-flip', control: 'nuclear-consent-guard', at: [NUC[0], NUC[1] + 26] as Pt, size: [16, 34], paint: 'red' },
    { component: 'toggle-large', control: 'plain-cipher', at: CIPHER },
    { component: 'toggle-mini-hex', control: 'seat-adj', at: SEAT },
  ],
  controls: [
    {
      id: 'zeroize-guard', name: 'ZEROIZE switch guard', type: 'guard',
      positions: [{ id: 'closed', label: 'Closed', hold: 'stable' }, { id: 'open', label: 'Open', hold: 'stable' }],
      initial: 'closed',
      guards: { control: 'zeroize', closesTo: 'off' },
      description: 'Red guard over the ZEROIZE switch; closing it returns the switch to OFF.',
      source: src,
    },
    {
      id: 'zeroize', name: 'ZEROIZE switch', type: 'toggle', travel: 'vertical',
      positions: [
        { id: 'ofp', label: 'OFP', hold: 'stable' },
        { id: 'off', label: 'OFF', hold: 'stable' },
        { id: 'data', label: 'DATA', hold: 'stable' },
      ],
      initial: 'off',
      protections: [{ kind: 'guard', guard: 'zeroize-guard', blockedWhen: 'closed', verified: false, note: 'Cannot leave OFF while the guard is closed. Open the guard first.' }],
      description: 'In an emergency, erases sensitive data from the aircraft systems, such as secure voice encryption and GPS keys.',
      source: src,
    },
    {
      id: 'voice-message', name: 'VOICE MESSAGE switch', type: 'toggle', travel: 'vertical',
      positions: [
        { id: 'normal', label: 'Up (voice messages on)', hold: 'stable' },
        { id: 'inhibit', label: 'INHIBIT', hold: 'stable' },
      ],
      initial: 'normal',
      description: 'INHIBIT silences every aircraft voice message, normally only when one keeps repeating in error.',
      source: src,
    },
    {
      id: 'seat-adj', name: 'SEAT ADJ switch', type: 'toggle', travel: 'vertical',
      positions: [
        { id: 'up', label: 'Up', hold: 'momentary', spring: 'off' },
        { id: 'off', label: 'Centre (off)', hold: 'stable' },
        { id: 'down', label: 'Down', hold: 'momentary', spring: 'off' },
      ],
      initial: 'off',
      description: 'Runs the electric motor that raises or lowers the seat while held up or down; springs back to the centre (off). Used to set eye height for a comfortable view of the instruments and through the HUD, or to sit higher for a better view over the nose on landing.',
      source: src,
    },
    {
      id: 'nuclear-consent-guard', name: 'NUCLEAR CONSENT switch guard', type: 'guard',
      positions: [{ id: 'closed', label: 'Closed', hold: 'stable' }, { id: 'open', label: 'Open', hold: 'stable' }],
      initial: 'closed',
      guards: { control: 'nuclear-consent', closesTo: 'off' },
      description: 'Red guard over the NUCLEAR CONSENT switch. Not implemented in DCS.',
      source: src,
    },
    {
      id: 'nuclear-consent', name: 'NUCLEAR CONSENT switch', type: 'toggle', travel: 'vertical',
      positions: [
        { id: 'arm-rel', label: 'ARM/REL', hold: 'stable' },
        { id: 'off', label: 'OFF', hold: 'stable' },
        { id: 'rel-only', label: 'REL ONLY', hold: 'stable' },
      ],
      initial: 'off',
      protections: [{ kind: 'guard', guard: 'nuclear-consent-guard', blockedWhen: 'closed', verified: false, note: 'Cannot leave OFF while the guard is closed. Open the guard first.' }],
      description: 'Not implemented in DCS.',
      source: src,
    },
    {
      id: 'plain-cipher', name: 'PLAIN/CIPHER switch', type: 'toggle', travel: 'vertical',
      positions: [
        { id: 'crad-1', label: 'CRAD 1', hold: 'stable' },
        { id: 'plain', label: 'PLAIN', hold: 'stable' },
        { id: 'crad-2', label: 'CRAD 2', hold: 'stable' },
      ],
      initial: 'plain',
      description: 'Switches between unencrypted (PLAIN) and encrypted communications over either the UHF or VHF radio. Not implemented in DCS.',
      source: 'DCS F-16C guide p. 77',
    },
  ],
  indicators: [],
};
