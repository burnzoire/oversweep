// F-16C 2.75 in rockets in CCIP (guide pp. 614-616). The rate of fire (single or ripple) is a mission setting; the scenario has it at single.
import type { AircraftProcedure } from './aircraft-procedures';
import { hadSpot } from './cockpit/f16c/mfd-had';

const G = 'Eagle Dynamics pp.';
const L = (x0: number, y0: number, x1: number, y1: number) => 'left-mfd.display' + hadSpot(x0, y0, x1, y1);
const MODE = L(230, 103, 290, 132), COUNT = L(478, 172, 556, 200), RELEASE = L(500, 320, 556, 350), RDY = L(300, 495, 365, 525);
const PIPPER = 'hud.cue-pipper', IN_RANGE = 'hud.cue-inrange';

export const rocketProcedure: AircraftProcedure = {
  id: 'procedure.dcs-f16c.rockets-ccip',
  slug: 'rockets-ccip',
  airframe: 'f-16c',
  addedAt: '2026-12-09T09:00:00Z',
  title: 'F-16C — 2.75 in rockets: CCIP',
  objective: 'Set up the rockets on the SMS, fly the CCIP pipper onto a fuel truck in a dive, fire a pair inside effective range and break away.',
  applicability: 'DCS F-16C Block 50 (circa 2007) carrying two 7-tube LAU-68 rocket launchers with M151 rockets on stations 3 and 7. In-simulator verification pending.',
  simVersion: 'DCS build not yet verified',
  status: 'public-preview',
  model: 'rockets-ccip',
  intro: 'Scenario: a daytime attack on a fuel truck in a compound in open country, just beyond a row of other trucks. You have rolled in at about 4,300 ft above the ground in a 20° dive at 450 knots on a 090° heading, about 2 NM from the target, in the NAV master mode with the INS aligned. The jet carries two 7-tube LAU-68 launchers, on stations 3 and 7, each with 7 [Hydra 70](record:hydra-70) M151 high-explosive rockets. Their rate of fire was set to single in the mission editor. No targeting pod is carried, and the master arm switch is OFF. You will aim in [CCIP](term:ccip). Your displays are set up to show the stores page on the left [MFD](term:mfd); by default it opens on the right. The terrain, ranges, speeds and angles are illustrative. The panels beside the steps are a teaching simulation, not connected to DCS, and the HUD picture holds still while you read each step except in the playbacks.',
  description: 'Illustrated DCS F-16C rocket attack in CCIP: the SMS rocket page, single and pair release, the pipper, slant range and in-range cue, firing on a fuel truck and breaking away.',
  complete: 'A pair of rockets on the fuel truck, and the jet clear of it',
  summary: [
    'The centre of the CCIP pipper is where the rockets will go, provided the target is in range.',
    'The in-range cue, a line over the pipper, appears inside 8,000 ft of slant range.',
    'SGL fires from one launcher; PAIR fires from both.',
    'Start with the pipper just short of the target and let it track on as you close. Fire, then break off without staring at the target.',
  ],
  next: 'cbu87-ccip',
  initial: { 'landing-gear.lg-handle': 'up' },
  sources: 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026): 2.75-inch rocket launchers and warheads p. 40; “2.75-Inch Rockets” pp. 614–616; MISC panel p. 47; HUD master arm p. 91; master modes p. 99; SMS weapon codes p. 368. The rate of fire being set in the mission editor describes how DCS behaves.',
  steps: [
    { id: 'a-g', section: 'Set up the rockets', title: 'Select air-to-ground', control: 'ICP, A-G', action: 'Press the A-G button on the [ICP](term:icp).',
      expect: 'The air-to-ground master mode is selected. The left [SMS](term:sms) page shows {{14M151|0}}, the rockets left and their type, in {{CCIP|1}}, and the [HUD](term:hud) shows {{CCIP|2}}.',
      caution: 'If another weapon is shown, press OSB 6 until the rockets are. If another sub-mode is shown, OSB 2 selects it.',
      evidence: G + ' 99, 614–615', hints: [COUNT, MODE, 'hud.master-mode'], panels: ['icp', 'left-mfd', 'hud'], do: { control: 'icp.a-g', to: 'in' }, confirm: 'CCIP, 14M151' },
    { id: 'pair', section: 'Set up the rockets', title: 'Select pairs', control: 'Left MFD, OSB 8', action: 'Press the [OSB](term:osb) beside {{SGL|0}}.',
      expect: 'The label reads {{PAIR|0}}. Rockets now leave both launchers, on stations 3 and 7, instead of only one. This simulation assumes that, with the launchers set to single fire, each press sends one rocket from each.',
      caution: 'M151 is high explosive with fragmentation, for personnel and light vehicles. The other loads are M156 white phosphorus for marking, Mk5 anti-tank, and Mk61 and WTU-1/B inert practice rounds.',
      evidence: G + ' 40, 614–615', hints: [RELEASE], panels: ['left-mfd'], do: { control: 'left-mfd.osb-8', to: 'in' }, confirm: 'PAIR' },
    { id: 'master-arm', section: 'Arm', title: 'Master arm to ARM', control: 'MISC panel, MASTER ARM', action: 'On the MISC panel (instrument panel, upper left), set the MASTER ARM switch up to ARM.',
      expect: 'The [HUD](term:hud) shows {{ARM|0}} and the [SMS](term:sms) page {{RDY|1}}: the rockets can now be fired.',
      caution: 'Arm only when you are ready to employ weapons. With a targeting pod you could also set LASER ARM for a better range; none is carried here.',
      evidence: G + ' 47, 91, 614, 616', hints: ['hud.master-arm', RDY], panels: ['misc', 'hud', 'left-mfd'], do: { control: 'misc.master-arm', to: 'arm' }, confirm: 'ARM, RDY' },
    { id: 'look', section: 'Aim', title: 'Read the rocket symbols', control: 'HUD', action: 'Find the {{pipper|0}} and the {{slant range|1}} at the lower right of the [HUD](term:hud).',
      expect: 'The dot in the middle of the [pipper](term:pipper) is where the rockets would go, provided the target is in range. The [slant range](term:slant-range) is the distance along your line of sight, in nautical miles. The fuel truck is beyond the pipper.',
      caution: 'No in-range cue is drawn yet: at this distance the rockets are outside effective range.',
      evidence: G + ' 615', hints: [PIPPER, 'hud.slant-range'], panels: ['hud'], confirm: 'Pipper short of the fuel truck' },
    { id: 'track', section: 'Aim', title: 'Let the pipper track onto the fuel truck', control: 'Stick', action: 'Hold the dive with the {{pipper|0}} just short of the fuel truck and let it creep along the ground onto it.',
      expect: 'The pipper moves onto the fuel truck by itself as the slant range falls. Make small corrections to keep it on line.',
      caution: 'Keep the corrections small, so that the pipper settles instead of swinging past.',
      evidence: G + ' 616', hints: [PIPPER], panels: ['hud'], confirm: 'Pipper on the fuel truck' },
    { id: 'in-range', section: 'Fire', title: 'Check you are in range', control: 'HUD', action: 'Look for the {{in-range cue|0}}, a line over the pipper.',
      expect: 'The line is showing: the {{slant range|1}} is inside 8,000 ft, about 1.3 NM, where rockets are most effective.',
      caution: 'Without the cue, hold your fire and keep closing. Once you reach your minimum attack range, break off whether or not you have fired.',
      evidence: G + ' 615–616', hints: [IN_RANGE, 'hud.slant-range'], panels: ['hud'], confirm: 'In-range cue, pipper on the fuel truck' },
    { id: 'release', section: 'Fire', title: 'Fire a pair', control: 'Weapon release button', action: 'With the pipper on the fuel truck and the in-range cue showing, press the {{weapon release button|0}} on the stick.',
      expect: 'The rockets leave and the [SMS](term:sms) page shows {{12M151|1}}: one gone from each launcher, as assumed here for single fire. Two smoke trails run in to the fuel truck and the rockets burst on it, a second or two later.',
      caution: 'Rockets are best used to suppress an area, not as a precision weapon.',
      evidence: G + ' 614, 616', hints: ['stick.weapon-release', COUNT], panels: ['stick:weapon-release', 'hud', 'left-mfd'], do: { control: 'stick.weapon-release', to: 'in' }, confirm: 'Rockets away' },
    { id: 'away', section: 'Break away', title: 'Break off', control: 'Stick', action: 'Pull up and turn away from the target at once.',
      expect: 'The jet climbs and banks away while the rockets run on to the fuel truck.',
      caution: 'Do not fix on the target: that is how you miss another threat or press too close. Break off in both the horizontal and the vertical, and consider flares in case a heat-seeking missile has been fired at you unseen.',
      evidence: G + ' 616', panels: ['hud'], confirm: 'Clear of the target' },
  ],
};
