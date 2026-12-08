// F-16C AGM-154A JSOW: a pre-planned (PRE) stand-off release on a steerpoint.
import type { AircraftProcedure } from './aircraft-procedures';
import { hadSpot } from './cockpit/f16c/mfd-had';

const G = 'Eagle Dynamics pp.';
const L = (x0: number, y0: number, x1: number, y1: number) => 'left-mfd.display' + hadSpot(x0, y0, x1, y1);
const WEAPON = L(470, 172, 556, 200), MODE = L(230, 103, 290, 132), POWER = L(500, 236, 556, 282), STATUS = L(354, 172, 406, 200);
const OPTIONS = L(254, 318, 450, 438), SINGLE = L(104, 252, 144, 290), STATIONS = L(100, 456, 124, 486), RDY = L(300, 495, 365, 525);
const ASL = 'hud.cue-line', DLZ = 'hud.cue-dlz', BEARING = 'hud.cue-bearing';

export const jsowProcedure: AircraftProcedure = {
  id: 'procedure.dcs-f16c.jsow',
  slug: 'jsow',
  airframe: 'f-16c',
  addedAt: '2026-12-09T06:00:00Z',
  title: 'F-16C — AGM-154A JSOW: pre-planned delivery',
  objective: 'Power and align the JSOWs, check where one will go, and release it from far outside the target’s defences.',
  applicability: 'DCS F-16C Block 50 (circa 2007) carrying two AGM-154A JSOWs on stations 3 and 7. In-simulator verification pending.',
  simVersion: 'DCS build not yet verified',
  status: 'public-preview',
  model: 'jsow',
  intro: 'Scenario: a daytime strike on a surface-to-air missile site whose position, set as steerpoint 4, was found before flight. The jet carries two [AGM-154A JSOW](record:agm-154) glide weapons on stations 3 and 7, not yet powered. Each scatters 145 bomblets over the target. You are level about 25,000 ft above the site, heading roughly 090°, some 40 NM short, in the NAV master mode with the INS aligned, and master arm OFF. In this scenario the site’s missiles cannot reach you where you release. The terrain, ranges, speeds and angles are illustrative. The panels beside the steps are a teaching simulation, not connected to DCS, and the HUD picture holds still while you read each step except in the playbacks.',
  description: 'Illustrated DCS F-16C AGM-154A JSOW pre-planned delivery: power and alignment, the weapon page, checking the target, the steering line and launch zone, and a stand-off release.',
  complete: 'One JSOW away to steerpoint 4, and the jet is safe again',
  summary: [
    'A JSOW glides to the coordinates it is given at release. It cannot be retargeted afterwards and cannot hit a moving vehicle.',
    'In PRE the target is the sensor point of interest, by default the selected steerpoint. Check it before you release.',
    'Range depends on how high and fast you release it: fly to the in-range bracket, not to a remembered distance.',
    'Hold the weapon release button until the weapon has gone. Letting go early leaves a hung store.',
  ],
  sources: 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026): AGM-154 Joint Stand-Off Weapon p. 40; “AGM-154 Joint Standoff Weapon (JSOW)”, SMS format, HUD symbology and employment in PRE mode pp. 646–648; sensor point of interest pp. 332–333; SMS weapon codes p. 368; HUD master mode p. 551; MISC panel p. 47.',
  steps: [
    { id: 'a-g', section: 'Set up the weapon', title: 'Select air-to-ground', control: 'ICP, A-G', action: 'Press the A-G button on the [ICP](term:icp).',
      expect: 'The air-to-ground master mode is selected. The left [SMS](term:sms) page shows {{2A154A|0}}, two weapons, in {{PRE|1}}, the pre-planned mode, and the [HUD](term:hud) shows {{PRE|2}}.',
      caution: 'If another weapon is shown, press OSB 6 until A154A is selected.', evidence: G + ' 368, 551, 646, 648', hints: [WEAPON, MODE, 'hud.master-mode'], panels: ['icp', 'left-mfd', 'hud'], do: { control: 'icp.a-g', to: 'in' }, confirm: 'PRE, 2A154A' },
    { id: 'power', section: 'Set up the weapon', title: 'Power the JSOWs', control: 'Left MFD, OSB 7', action: 'Press the [OSB](term:osb) beside {{PWR OFF|0}}.',
      expect: 'The label reads {{PWR ON|0}} and an alignment status appears, {{A10|1}} at first. In the jet it counts down while the weapons align, and reads RDY when they have finished, after a few minutes. Here the countdown is not drawn: the wait is shortened to a few seconds.',
      caution: 'Power them early, well before the run-in. The button powers all the JSOW stations.', evidence: G + ' 646, 648', hints: [POWER, STATUS], panels: ['left-mfd'], do: { control: 'left-mfd.osb-7', to: 'in' } },
    { id: 'options', section: 'Set up the weapon', title: 'Check the weapon page', control: 'Left MFD', action: 'Read the settings on the [SMS](term:sms) page.',
      expect: 'The status reads {{RDY|0}}: the weapons are aligned. A {{single triangle|1}} means one weapon per release. The {{profile settings|2}}, including an attack azimuth (ATK AZ) of 0°, are listed in the middle.',
      caution: 'In DCS the target size and the profile settings are shown but cannot be changed yet.',
      evidence: G + ' 646–648', hints: [STATUS, SINGLE, OPTIONS], panels: ['left-mfd'], confirm: 'Aligned, single release' },
    { id: 'master-arm', section: 'Arm', title: 'Master arm to ARM', control: 'MISC panel, MASTER ARM', action: 'On the MISC panel (instrument panel, upper left), set the MASTER ARM switch up to ARM.',
      expect: 'The [HUD](term:hud) shows {{ARM|0}} and {{RDY|1}} appears at the foot of the [SMS](term:sms) page. {{Station 3|2}} and station 7 are listed, and the one to release next is highlighted.',
      caution: 'Arm only when you are ready to employ weapons.', evidence: G + ' 47, 646', hints: ['hud.master-arm', RDY, STATIONS], panels: ['misc', 'hud', 'left-mfd'], do: { control: 'misc.master-arm', to: 'arm' }, confirm: 'ARM, RDY' },
    { id: 'spi', section: 'Confirm the target', title: 'Confirm where the weapon will go', control: 'HUD, DED', action: 'Check the selected steerpoint number on the [DED](term:ded) and the {{bearing and distance|0}} at the lower right of the [HUD](term:hud).',
      expect: 'Steerpoint 4 is selected, about 090° and 40 NM. With no cursor slewed and nothing designated, the sensor point of interest (SPI) is that steerpoint, and the {{target designator box|1}} sits over it. The SPI’s position is what the weapon is given at release.',
      caution: 'Designating something else, for example with the targeting pod, moves the SPI there, and so does a different sighting point: check that it is the target (TGT) steerpoint. Cursor zero (CZ) removes a cursor slew.',
      evidence: G + ' 332–333, 647–648', hints: [BEARING, 'hud.cue-td'], panels: ['hud', 'ded'], confirm: 'SPI on steerpoint 4' },
    { id: 'steer', section: 'Fly the run-in', title: 'Put the marker on the steering line', control: 'Stick', action: 'Bank right to bring the flight path marker onto the {{azimuth steering line|0}}, then roll the wings level.',
      expect: 'The line, right of the marker at first, closes as the jet turns. Keep the marker on it up to the release.',
      evidence: G + ' 647–648', hints: [ASL], panels: ['hud'], confirm: 'Marker on the line' },
    { id: 'range', section: 'Fly the run-in', title: 'Fly into range', control: 'HUD launch zone scale', action: 'Keep the marker on the line and watch the {{range caret|0}} on the right of the HUD.',
      expect: 'The caret slides down the dynamic launch zone scale. Once it is inside the in-range bracket, marked JIZ here, the weapon can reach the target if released.',
      caution: 'The bracket moves with altitude and speed: the one shown here is illustrative.',
      evidence: G + ' 40, 647–648, 650', hints: [DLZ], panels: ['hud'], confirm: 'Caret inside the bracket' },
    { id: 'release', section: 'Release', title: 'Release', control: 'Weapon release button',
      action: 'With the caret inside the bracket and the marker on the line, press and hold the {{weapon release button|0}} on the stick until the weapon has gone.',
      expect: 'The jet passes the target coordinates and profile data to the JSOW, then releases it. The [SMS](term:sms) page shows 1A154A, with station 7 next.',
      caution: 'Letting go before that download finishes leaves a hung store: the weapon stays on the jet and cannot be used.',
      evidence: G + ' 646, 648', hints: ['stick.weapon-release'], panels: ['stick:weapon-release', 'hud', 'left-mfd'], do: { control: 'stick.weapon-release', to: 'in', hold: 1000, early: 'Let go too soon: in the jet that can leave a hung store. Press and hold the button again.' } },
    { id: 'away', section: 'After the release', title: 'Turn away', control: 'Stick', action: 'Fly level for a moment, then roll into a turn away from the target.',
      expect: 'The JSOW opens its wings and glides to the coordinates it was given, whatever the jet does now. It needs no laser and no further input.',
      caution: 'There is no way to steer it, retarget it or call it back.', evidence: G + ' 40, 646', hints: [], panels: ['hud', 'left-mfd'], confirm: 'Clear of the target' },
    { id: 'safe', section: 'Make safe', title: 'Master arm OFF', control: 'MISC panel, MASTER ARM', action: 'Set the MASTER ARM switch to OFF.',
      expect: '{{ARM|0}} leaves the [HUD](term:hud) and {{RDY|1}} leaves the foot of the [SMS](term:sms) page.', evidence: G + ' 47', hints: ['hud.master-arm', RDY], panels: ['misc', 'hud', 'left-mfd'], do: { control: 'misc.master-arm', to: 'off' }, confirm: 'Safe' },
  ],
};
