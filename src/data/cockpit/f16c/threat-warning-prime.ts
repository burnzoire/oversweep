import type { PanelSpec } from '../types';
import { tracer } from '../trace.ts';

/**
 * F-16C Threat Warning Prime control panel (instrument panel, left of the
 * threat warning azimuth indicator), DCS.
 *
 * Reference: the guide's p. 695 "Threat Warning Prime Control Panel" cockpit
 * image (385 x 433 JPEG, extracted with PyMuPDF, image 01). The camera is
 * square-on (the button rows and columns are level and evenly spaced), so it
 * is traced unrectified. Measurements below are in reference pixels and
 * stored in mm.
 */
const PX = 5.0;
const { pt, mm, path } = tracer(PX);
const src = 'DCS F-16C guide pp. 695–696';
const COLS = [106, 203.5, 300], ROWS = [130, 225.5, 323.5], B: [number, number] = [mm(86), mm(84)];
/** A legend line on a button, `dy` reference px from its centre; `lamp` makes it a lit legend. */
const line = (text: string, dy: number, width: number, lamp?: string, cap = 15) =>
  ({ text, cap: mm(cap), y: mm(dy), width: mm(width), ...(lamp ? { indicator: lamp } : {}) });
const pushed = [
  { id: 'out', label: 'Released', hold: 'stable' as const },
  { id: 'in', label: 'Pressed', hold: 'momentary' as const, spring: 'out' },
];
const testLight = 'Lights with the other button lights during the SYS TEST self-test.';

export const threatWarningPrime: PanelSpec = {
  id: 'threat-warning-prime',
  title: 'Threat Warning Prime control panel',
  canvas: [mm(385), mm(433)],
  source: {
    variant: 'DCS F-16C Viper (Block 50)',
    manual: 'Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 Aug 2026)',
    page: 695,
    image: 'p. 695 "Threat Warning Prime Control Panel" cockpit image, 385 x 433 px',
    rectify: 'not rectified: the camera is square-on to the panel',
    pxPerMm: PX,
    scale: 'The buttons are taken to be the same lit pushbuttons as on the THREAT WARNING AUX panel (17 mm square); their 86 px width gives 5.0 px/mm. The corner screws (26 px) then match the shared `screw-medium`.',
    shown: { handoff: 'out', mode: 'out', launch: 'out', 'tgt-sep': 'out', unknown: 'out', 'sys-test': 'out' },
    unresolved: [
      'The image is a crop of the instrument panel: the hood at its upper left belongs to the panel above, and the plate\'s edges run out of the crop. The plate is drawn as the cropped area with three of its screws; the fourth, at the left edge, is cut off.',
      'The HANDOFF diamond is a dot pattern; it is drawn as an outline over its light. The H and the bars either side of it, the lower SYS TEST and the lower TGT SEP are lit in the image but not described in the guide; they are modelled as lights of their own.',
      'UNKNOWN shows lit between square brackets in the image, but the guide describes only the U light, so UNKNOWN is drawn as the button\'s name. The outline above it is the guide image\'s unknown-radar symbol, drawn as seen.',
      'HANDOFF works by how long it is held (under or over a second); the press is modelled as one momentary button, as no hold timing is simulated.',
    ],
  },
  plate: [
    { d: path('M6 4H372Q380 4 380 12V420Q380 428 372 428H6Q2 428 2 420V12Q2 4 6 4Z') },
  ],
  engraving: [],
  placements: [
    ...([[345, 30], [33, 393], [348, 393]] as const).map(([x, y]) => ({ component: 'screw-medium' as const, at: pt(x, y) })),
    {
      component: 'push-square', control: 'handoff', at: pt(COLS[2], ROWS[0]), size: B,
      legend: [
        { ...line('', -25, 30, 'handoff-diamond', 9), marks: path('M-15 -25L0 -32L15 -25L0 -18Z') },
        line('HANDOFF', 0, 70, undefined, 16),
        { ...line('H', 25, 6, 'handoff-h', 12), marks: path('M-34 18V35M34 18V35') },
      ],
    },
    { component: 'push-square', control: 'launch', at: pt(COLS[1], ROWS[1]), size: B, legend: [line('MISSILE', -25.5, 54, 'missile-launch'), line('LAUNCH', 0.5, 61), line('LAUNCH', 24.5, 57, 'missile-launch')] },
    { component: 'push-square', control: 'mode', at: pt(COLS[2], ROWS[1]), size: B, legend: [line('PRIORITY', -25.5, 64, 'priority'), line('MODE', 0.5, 45), line('OPEN', 24.5, 39, 'open')] },
    {
      component: 'push-square', control: 'unknown', at: pt(COLS[0], ROWS[2]), size: B,
      legend: [line('U', -22.5, 8, 'unknown-u', 13), line('UNKNOWN', 23, 72)],
      marks: path('M-30 5Q-20 -1 -10 -2L-5 -7H9L14 -2Q22 -1 30 5M-35 12V6H35V12M-35 33V38H-29M35 33V38H29'),
    },
    { component: 'push-square', control: 'sys-test', at: pt(COLS[1], ROWS[2]), size: B, legend: [line('ON', -23.5, 19, 'sys-test-on'), line('SYS TEST', 1.5, 65), line('SYS TEST', 22.5, 60, 'sys-test-lower')] },
    { component: 'push-square', control: 'tgt-sep', at: pt(COLS[2], ROWS[2]), size: B, legend: [line('TGT SEP', -24.5, 58, 'tgt-sep'), line('T', 0, 7), line('TGT SEP', 22.5, 54, 'tgt-sep-lower')] },
  ],
  controls: [
    {
      id: 'handoff', name: 'HANDOFF button', type: 'pushbutton', positions: pushed, initial: 'out',
      description: 'Sets the Handoff mode. A press of under a second switches between Floating, where the diamond marks the highest priority threat, and Off, where the diamond and the button\'s diamond light go out. Held for over a second, it steps the diamond through the displayed threats in descending priority (Transient); released, the diamond stays on the threat it reached (Latched).',
      source: src,
    },
    {
      id: 'mode', name: 'MODE button', type: 'pushbutton', positions: pushed, initial: 'out',
      description: 'Switches the azimuth indicator between OPEN, which shows the 16 highest priority radar threats, and PRIORITY, which shows the 5 highest. Threats rank by lethality (missile guidance, then tracking, then search), then by their priority in the selected threat table, then by signal strength.',
      source: src,
    },
    {
      id: 'launch', name: 'LAUNCH button', type: 'pushbutton', positions: pushed, initial: 'out',
      description: 'MISSILE LAUNCH flashes on the button when a threat radar is detected guiding a missile.',
      source: src,
    },
    {
      id: 'tgt-sep', name: 'TGT SEP button', type: 'pushbutton', positions: pushed, initial: 'out',
      description: 'Spreads threat symbols that lie on top of each other radially outward for 5 seconds so their labels can be read, with TGT SEP lit on the button; then they return to their places.',
      source: src,
    },
    {
      id: 'unknown', name: 'UNKNOWN button', type: 'pushbutton', positions: pushed, initial: 'out',
      description: 'Turns the ALR-56M UNKNOWN mode on and off. With it on, U is lit and radars the ALR-56M cannot identify are shown on the azimuth indicator as U. With it off, they are removed and the U flashes while such signals are present.',
      source: src,
    },
    {
      id: 'sys-test', name: 'SYS TEST button', type: 'pushbutton', positions: pushed, initial: 'out',
      description: 'Held for a second, starts the system self-test with ON lit: every button light on the prime and aux panels comes on, the azimuth indicator shows diagnostic messages and symbols, and test tones sound. ON goes out when it ends. A second press stops the test.',
      source: src,
    },
  ],
  indicators: [
    { id: 'handoff-diamond', name: 'HANDOFF diamond light', type: 'lamp', colour: 'green', description: 'Goes out when Handoff is set to Off.', source: src },
    { id: 'handoff-h', name: 'HANDOFF button H light', type: 'lamp', colour: 'green', description: testLight, source: src },
    { id: 'missile-launch', name: 'MISSILE LAUNCH light', type: 'lamp', colour: 'red', description: 'Flashes when a threat radar is detected guiding a missile.', source: src },
    { id: 'priority', name: 'PRIORITY light', type: 'lamp', colour: 'green', description: 'Priority mode: the 5 highest priority threats are shown.', source: src },
    { id: 'open', name: 'OPEN light', type: 'lamp', colour: 'green', description: 'Open mode: the 16 highest priority threats are shown.', source: src },
    { id: 'unknown-u', name: 'UNKNOWN button U light', type: 'lamp', colour: 'green', description: 'UNKNOWN mode on; flashes with it off while unidentified radars are detected.', source: src },
    { id: 'sys-test-on', name: 'SYS TEST button ON light', type: 'lamp', colour: 'green', description: 'Self-test running.', source: src },
    { id: 'sys-test-lower', name: 'SYS TEST button lower light', type: 'lamp', colour: 'green', description: testLight, source: src },
    { id: 'tgt-sep', name: 'TGT SEP light', type: 'lamp', colour: 'green', description: 'Target separation on, for 5 seconds after the press.', source: src },
    { id: 'tgt-sep-lower', name: 'TGT SEP button lower light', type: 'lamp', colour: 'green', description: testLight, source: src },
  ],
};
