// F-16C GBU-38 JDAM: a pre-planned (PRE) drop on a steerpoint, then a target of opportunity designated through the HUD (VIS).
import type { AircraftProcedure } from './aircraft-procedures';
import { hadSpot } from './cockpit/f16c/mfd-had';
import { emptyJet } from './aircraft-procedures-unguided';

const G = 'Eagle Dynamics pp.';
const L = (x0: number, y0: number, x1: number, y1: number) => 'left-mfd.display' + hadSpot(x0, y0, x1, y1);
const WEAPON = L(496, 172, 556, 200), MODE = L(230, 103, 290, 132), POWER = L(500, 236, 556, 282), STATUS = L(354, 172, 406, 200);
const CNTL = L(446, 103, 510, 132), OPTIONS = L(248, 226, 440, 446), STATIONS = L(100, 456, 124, 486), RDY = L(300, 495, 365, 525);
const IMPACT = L(470, 164, 556, 362), FUZING = L(108, 244, 190, 430), PROFILE = L(108, 164, 166, 210);
const ASL = 'hud.cue-line';
const DLZ = 'hud.cue-dlz', BEARING = 'hud.cue-bearing';

const release = (id: string, left: string) => ({
  id, section: 'Release', title: 'Release', control: 'Weapon release button',
  action: 'With the caret inside the bracket and the marker on the line, press and hold the {{weapon release button|0}} on the stick until the bomb has gone.',
  expect: `The jet passes the target coordinates and profile settings to the bomb, then releases it. ${left}`,
  caution: 'Letting go before that download finishes leaves a hung store: the bomb stays on the jet and cannot be used.',
  evidence: G + ' 639, 643, 645', hints: ['stick.weapon-release'], panels: ['stick:weapon-release', 'hud', 'left-mfd'], do: { control: 'stick.weapon-release', to: 'in', hold: 1000, early: 'Let go too soon: in the jet that can leave a hung store. Press and hold the button again.' },
});
const range = (id: string) => ({
  id, section: 'Fly the run-in', title: 'Fly into range', control: 'HUD launch zone scale',
  action: 'Keep the marker on the line and watch the {{range caret|0}} on the right of the HUD.',
  expect: 'The caret slides down the dynamic launch zone scale. Once it is inside the in-range bracket, the bomb can reach the target if released.',
  caution: 'Fly to the bracket, not to a remembered range: the scale and the bracket’s ends shown here are illustrative. As the target drops off the bottom of the glass, its box is replaced here by a boxed X at the foot of the line.',
  evidence: G + ' 641–642', hints: [DLZ], panels: ['hud'], confirm: 'Caret inside the bracket',
});

export const jdamProcedure: AircraftProcedure = {
  id: 'procedure.dcs-f16c.jdam',
  slug: 'jdam',
  airframe: 'f-16c',
  addedAt: '2026-12-04T11:00:00Z',
  title: 'F-16C — GBU-38 JDAM: pre-planned and target of opportunity',
  objective: 'Power and align the JDAMs, check the delivery profile, drop one on a pre-planned steerpoint, then designate a target of opportunity through the HUD and drop the other on it.',
  applicability: 'DCS F-16C Block 50 (circa 2007) carrying two GBU-38 JDAMs on stations 3 and 7. In-simulator verification pending.',
  simVersion: 'DCS build not yet verified',
  status: 'public-preview',
  model: 'jdam',
  intro: 'Scenario: a daytime strike in open country. Steerpoint 4, set before flight, is a fuel and vehicle yard. You are level about 8,000 ft above it, heading roughly 090°, some 10 NM short, in the NAV master mode with the INS aligned, and master arm OFF. The jet carries two 500 lb GBU-38 [JDAMs](record:jdam) on stations 3 and 7, not yet powered. The first goes on the yard, pre-planned. The second, on a later run, goes on a target of opportunity you pick out by eye. The GBU-31 is the 2,000 lb version, with its own GB31 codes on the [SMS](term:sms) page. The terrain, ranges, speeds and angles are illustrative. The panels beside the steps are a teaching simulation, not connected to DCS, and the HUD picture holds still while you read each step except in the playbacks.',
  description: 'Illustrated DCS F-16C GBU-38 JDAM employment: power and alignment, the control page, a pre-planned (PRE) release on a steerpoint using the steering line and launch zone, and a visual (VIS) release on a target designated with the HUD.',
  complete: 'Both JDAMs away, one pre-planned and one on a target of opportunity, and the jet is safe again',
  summary: [
    'A JDAM guides to the coordinates it is given at release. It cannot be steered or retargeted afterwards.',
    'In PRE the target is the sensor point of interest, by default the selected steerpoint. Check it before you release.',
    'In VIS you place the HUD target designator box with the cursor and designate with TMS forward.',
    'Short of range, hold the release button and the solution cue picks the moment. Inside the bracket, a short hold releases.',
    'With the last bomb gone, acknowledge the master caution and move STORES CONFIG to CAT I.',
  ],
  sources: 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026): “Joint Direct Attack Munitions (JDAM)”, SMS format and control page, HUD symbology, employment in PRE and VIS modes pp. 639–645; sensor point of interest pp. 332–333; SMS weapon codes p. 368; HUD master mode p. 551; MISC panel p. 47; HOTAS pp. 83–87.',
  steps: [
    { id: 'a-g', section: 'Set up the weapon', title: 'Select air-to-ground', control: 'ICP, A-G', action: 'Press the A-G button on the [ICP](term:icp).',
      expect: 'The air-to-ground master mode is selected. The left [SMS](term:sms) page shows {{2GB38|0}}, two bombs, in {{PRE|1}}, the pre-planned mode, and the [HUD](term:hud) shows {{PRE|2}}.',
      caution: 'If another weapon is shown, press OSB 6 until GB38 is selected.', evidence: G + ' 368, 551, 639, 642', hints: [WEAPON, MODE, 'hud.master-mode'], panels: ['icp', 'left-mfd', 'hud'], do: { control: 'icp.a-g', to: 'in' }, confirm: 'PRE, 2GB38' },
    { id: 'power', section: 'Set up the weapon', title: 'Power the JDAMs', control: 'Left MFD, OSB 7', action: 'Press the [OSB](term:osb) beside {{PWR OFF|0}}.',
      expect: 'The label reads {{PWR ON|0}} and an alignment status appears, {{A10|1}} at first. In the jet it counts down while the bombs align, and reads RDY when they have finished, after a few minutes. Here the countdown is not drawn: the wait is shortened to a few seconds.',
      caution: 'Power them early, well before the run-in. The button powers all the JDAM stations.', evidence: G + ' 639, 642', hints: [POWER, STATUS], panels: ['left-mfd'], do: { control: 'left-mfd.osb-7', to: 'in' } },
    { id: 'cntl', section: 'Check the profile', title: 'Open the control page', control: 'Left MFD, OSB 5', action: 'Press the [OSB](term:osb) under {{CNTL|0}}.',
      expect: 'The control page of {{profile 1|1}}: the {{arming delay and fuzing|2}} on the left and the {{impact angle, azimuth and vertical velocity|3}} on the right. Here the fuze is set to explode on impact (GND) with no delay (FD 0), and the bomb will try to arrive at 60° and 700 ft per second of vertical velocity, from any direction (azimuth 0).',
      caution: 'AIR bursts above the target and GND DLY lands inert to explode from a quarter of an hour to 24 hours later. A steeper impact angle helps where tall structures surround the target. An impact azimuth of 360, not 0, means arrive heading north. These values are an example profile.',
      evidence: G + ' 640', hints: [CNTL, PROFILE, FUZING, IMPACT], panels: ['left-mfd'], do: { control: 'left-mfd.osb-5', to: 'in' }, confirm: 'Profile checked' },
    { id: 'cntl-back', section: 'Check the profile', title: 'Close the control page', control: 'Left MFD, OSB 5', action: 'Press the [OSB](term:osb) under {{CNTL|0}} again.',
      expect: 'The weapon page is back, with the {{profile’s settings|1}} listed on it and the status {{RDY|2}}: the bombs are aligned.',
      caution: 'Here the same button closes the control page.',
      evidence: G + ' 639–640', hints: [CNTL, OPTIONS, STATUS], panels: ['left-mfd'], do: { control: 'left-mfd.osb-5', to: 'in' }, confirm: 'Aligned, RDY' },
    { id: 'master-arm', section: 'Arm', title: 'Master arm to ARM', control: 'MISC panel, MASTER ARM', action: 'On the MISC panel (instrument panel, upper left), set the MASTER ARM switch up to ARM.',
      expect: 'The [HUD](term:hud) shows {{ARM|0}} and {{RDY|1}} appears at the foot of the [SMS](term:sms) page. {{Station 3|2}} and station 7 are listed, and the one to release next is highlighted.',
      caution: 'Arm only when you are ready to employ weapons.', evidence: G + ' 47, 639, 641', hints: ['hud.master-arm', RDY, STATIONS], panels: ['misc', 'hud', 'left-mfd'], do: { control: 'misc.master-arm', to: 'arm' }, confirm: 'ARM, RDY' },
    { id: 'spi', section: 'Confirm the target', title: 'Confirm where the bomb will go', control: 'HUD, DED', action: 'Check the selected steerpoint number on the [DED](term:ded) and the {{bearing and distance|0}} at the lower right of the [HUD](term:hud).',
      expect: 'Steerpoint 4 is selected, about 090° and 10 NM. With no cursor slewed and nothing designated, the sensor point of interest (SPI) is that steerpoint, and the {{target designator box|1}} sits over it. The SPI’s position is what the bomb is given at release.',
      caution: 'Whatever is the SPI at release is where the bomb goes: a slewed cursor or a different sighting point moves it. Cursor zero (CZ) removes a cursor slew; check too that the sighting point is the target steerpoint.',
      evidence: G + ' 332–333, 641–642', hints: [BEARING, 'hud.cue-td'], panels: ['hud', 'ded'], confirm: 'SPI on steerpoint 4' },
    { id: 'steer', section: 'Fly the run-in', title: 'Put the marker on the steering line', control: 'Stick', action: 'Bank right to bring the flight path marker onto the {{azimuth steering line|0}}, then roll the wings level.',
      expect: 'The line, right of the marker at first, closes as the jet turns. Centred, it is the quickest course to the launch acceptability region, where the bomb can be released.',
      evidence: G + ' 641–642', hints: [ASL], panels: ['hud'], confirm: 'Marker on the line' },
    { id: 'range', section: 'Fly the run-in', title: 'Close to the edge of range', control: 'HUD launch zone scale', action: 'Keep the marker on the line and watch the {{range caret|0}} on the right of the HUD.',
      expect: 'The caret slides down the dynamic launch zone scale toward the in-range bracket. It is still just short: from here you can commit to the release and let the jet pick the moment.',
      caution: 'The scale and the bracket’s ends shown here are illustrative.', evidence: G + ' 641–642', hints: [DLZ], panels: ['hud'], confirm: 'Just short of range' },
    { id: 'hold', section: 'Release', title: 'Press and hold', control: 'Weapon release button', action: 'Press and hold the {{weapon release button|0}} on the stick, and keep it held.',
      expect: 'A solution cue appears across the top of the steering line and the {{time to release|1}} counts down at the lower right of the HUD.',
      caution: 'Letting go once the bomb is taking its target data can leave a hung store that cannot be used.',
      evidence: 'DCS behaviour; ' + G + ' 639', hints: ['stick.weapon-release', 'hud.ttg'], panels: ['stick:weapon-release', 'hud'], do: { control: 'stick.weapon-release', to: 'in' } },
    { id: 'release', section: 'Release', title: 'Let the cue come down', control: 'Weapon release button, stick', action: 'Keep holding, and keep the flight path marker on the steering line.',
      expect: 'The {{solution cue|0}} falls down the line. As it reaches the marker the jet releases the bomb: the [SMS](term:sms) page shows {{1GB38|1}}, with station 7 next.',
      evidence: 'DCS behaviour; ' + G + ' 641–642', hints: ['hud.cue-solution', WEAPON], panels: ['stick:weapon-release', 'hud', 'left-mfd'], confirm: 'Bomb away' },
    { id: 'away', section: 'After the release', title: 'Turn away', control: 'Stick', action: 'Fly level for a moment, then roll into a turn away from the target.',
      expect: 'The bomb guides itself to the coordinates it was given, whatever the jet does now. No laser, no tracking and no further input.',
      caution: 'There is no way to steer it, retarget it or call it back.', evidence: G + ' 639', hints: [], panels: ['hud', 'left-mfd'], confirm: 'Clear of the target' },
    { id: 'spot', section: 'Target of opportunity', title: 'Watch the gunfire', control: 'HUD',
      action: 'Some minutes later you are running in again, still armed, when something opens fire from open ground ahead, low and left. Watch the [HUD](term:hud).',
      expect: 'Short bursts of tracer climb from one point, slow and cool, and burn out well short of you: a [ZU-23](record:zu-23-2) anti-aircraft gun. In this scenario you are cleared to silence it with the second bomb. It is no steerpoint.',
      evidence: 'Scenario', hints: [], panels: ['hud'], confirm: 'Gun spotted' },
    { id: 'vis', section: 'Target of opportunity', title: 'Select VIS', control: 'Left MFD, OSB 2',
      action: 'Press the [OSB](term:osb) under {{PRE|0}}.',
      expect: 'The mode reads {{VIS|0}} on the [SMS](term:sms) page and the [HUD](term:hud). A {{target designator box|1}} appears on the HUD, drawn here at the flight path marker, and the HUD becomes the sensor of interest ([SOI](term:soi)).',
      evidence: G + ' 643–644', hints: [MODE, 'hud.cue-td'], panels: ['left-mfd', 'hud'], do: { control: 'left-mfd.osb-2', to: 'in' }, confirm: 'VIS, box on the HUD' },
    { id: 'slew', section: 'Target of opportunity', title: 'Put the box on the gun', control: 'RDR CURSOR/ENABLE',
      action: 'Slew the target designator box with the {{RDR CURSOR/ENABLE switch|0}} onto the point the tracer climbs from, low and left on the HUD: press and drag on the switch like a joystick.',
      expect: 'The {{bearing and distance|1}} follows the point under the box as it moves, and describes the gun once the box is on it. There is no steering line or launch zone scale yet.',
      caution: 'The picture holds still while you slew. At this range the gun itself is no more than a speck: follow the tracer back down to it. You can refine the box as you close.', evidence: G + ' 87, 333, 641, 644–645', hints: ['throttle.cursor-ud', BEARING], panels: ['throttle:cursor', 'hud'] },
    { id: 'designate', section: 'Target of opportunity', title: 'Designate', control: 'TMS forward', action: 'Press the {{TMS forward|0}}.',
      expect: 'The gun is designated: the box stays over that point on the ground, and the SPI is there. The {{azimuth steering line|1}} and the {{launch zone scale|2}} appear. You can still move the box with the cursor.',
      evidence: G + ' 333, 644–645', hints: ['stick.tms-ud', ASL, DLZ], panels: ['stick:tms', 'hud'], do: { control: 'stick.tms-ud', to: 'fwd' }, confirm: 'Gun designated' },
    { id: 'vis-steer', section: 'Fly the run-in', title: 'Steer onto the new line', control: 'Stick', action: 'Bank left to bring the flight path marker onto the {{azimuth steering line|0}}, then level the wings.',
      expect: 'The steering is to the designated point, not the steerpoint. The gun keeps firing in bursts as you run in.', evidence: G + ' 645', hints: [ASL], panels: ['hud'], confirm: 'Marker on the line' },
    range('vis-range'),
    release('vis-release', 'Both bombs are gone: here the [SMS](term:sms) page shows 0GB38.'),
    { id: 'vis-away', section: 'After the release', title: 'Turn away', control: 'Stick', action: 'Roll into a turn away from the target.',
      expect: 'The second bomb flies to the point you designated. Assess the hit with a sensor or a second look from a safe distance.', evidence: G + ' 639', hints: [], panels: ['hud'], confirm: 'Clear of the target' },
    ...emptyJet,
    { id: 'safe', section: 'Make safe', title: 'Master arm OFF', control: 'MISC panel, MASTER ARM', action: 'Set the MASTER ARM switch to OFF.',
      expect: '{{ARM|0}} leaves the [HUD](term:hud) and {{RDY|1}} leaves the foot of the [SMS](term:sms) page.', evidence: G + ' 47', hints: ['hud.master-arm', RDY], panels: ['misc', 'hud', 'left-mfd'], do: { control: 'misc.master-arm', to: 'off' }, confirm: 'Safe' },
  ],
};
