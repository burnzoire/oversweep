// F-16C: typing the offset pop-up's plan (offset aimpoint, VRP and PUP) into the jet and checking it on the HUD.
import type { AircraftProcedure } from './aircraft-procedures';
import { aG, ccrpModeStep, entry, step } from './aircraft-procedures-unguided';
import { hudSpotRef } from './cockpit/f16c/hud';

const G = 'Eagle Dynamics pp.';
const HC = (x: number, y: number) => 'hud.harm-cues' + hudSpotRef(x - 16, y - 16, x + 16, y + 16);
/** The check view's symbols on the HUD, in its own pixels (checked against `studySymbols` by the tests). */
export const STUDY_SPOTS = { rp: [653, 268], pup: [634, 239], oa: [647, 217], tgt: [604, 194] } as const satisfies Record<string, readonly [number, number]>;
const spot = (k: keyof typeof STUDY_SPOTS) => HC(STUDY_SPOTS[k][0], STUDY_SPOTS[k][1]);

export const attackPlanProcedure: AircraftProcedure = {
  id: 'procedure.dcs-f16c.attack-plan',
  slug: 'attack-plan',
  airframe: 'f-16c',
  addedAt: '2026-12-04T00:00:00Z',
  title: 'F-16C — Entering an attack plan: offset aimpoint, VRP and PUP',
  objective: 'Type an offset aimpoint, a visual reference point and a pull-up point into the jet, then check on the HUD that all of them are there.',
  applicability: 'DCS F-16C Block 50 (circa 2007); official guide edition 16 August 2026. In-simulator verification pending.',
  simVersion: 'DCS build not yet verified',
  status: 'public-preview',
  model: 'attack-plan',
  intro: 'Scenario: the plan for the [offset pop-up](procedure:unguided-popup) on a fictional fuel depot in the Syria map, hidden behind a ridge. Steerpoint 4 is the target. The briefing card gives three points, all measured from the target: an offset aimpoint (OA1), a hilltop; a visual reference point (VRP), a road junction; and a pull-up point (PUP). [Reference points](page:navigation/reference-points) explains what each is for. You are at 1,200 ft above the ground on a 090° heading, west of the run-in, in the NAV master mode with the INS aligned. The jet carries two Mk-82 AIR bombs; the master arm stays OFF. The panels beside the steps are a teaching simulation, not connected to DCS: the terrain, figures and navigation error are made up, and the HUD picture holds still while you work.',
  description: 'Illustrated DCS F-16C attack plan entry: the DEST page offset aimpoint, the TGT-TO-VRP and TGT-TO-PUP DED pages, enabling VRP and PUP, and checking the sighting symbols on the HUD in CCRP.',
  complete: 'Attack plan entered and checked on the HUD',
  summary: [
    'Offset aimpoints belong to a steerpoint and are entered on its DEST pages: range, true bearing and elevation.',
    'The reference point and pull-up point are entered on the TGT-TO-VRP and TGT-TO-PUP pages, measured from the target, and each must be enabled with M-SEL.',
    'VRP sighting mode shows the symbols once the target steerpoint is selected, in A-G with a sub-mode such as CCRP.',
  ],
  next: 'unguided-popup',
  nextScenario: 'the attack this plan sets up, flown',
  sources: 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026): planning tools p. 316; DEST pages pp. 213–214; offset aimpoints pp. 205, 211 and 339; VRP sighting mode and the TGT-TO-VRP and TGT-TO-PUP DED pages pp. 344–348; “Unguided Bombs CCRP Attack” pp. 628–630; Mk-82 AIR p. 617; HOTAS pp. 83–87; master modes p. 99.',
  steps: [
    { id: 'brief', section: 'Plan', title: 'Read the briefing card', control: 'Briefing card',
      action: 'Note the figures, all measured from the target, steerpoint 4. Offset aimpoint OA1: 14,000 ft at 268°, elevation 1,500 ft. Reference point (VRP): 25,500 ft at 270°, 0 ft above the target. Pull-up point (PUP): 20,500 ft at 270°, 0 ft above the target.',
      expect: 'Bearings are true, from the target out to the point, so 270° is due west of the target.',
      caution: 'These figures are made up for this scenario. For a real attack they come from your own planning, measured on the map. The guide’s planning tools also have a VIP/VRP tab that sets the VRP and PUP pages before flight, so check what is already loaded before typing over it.',
      evidence: G + ' 316, 344–348', panels: ['ded'], confirm: 'Figures noted' },
    step('dest-list', 'Open the LIST page', 'ICP, LIST', 'Press LIST on the [ICP](term:icp). The offset aimpoints are entered from the DEST pages.',
      'The [DED](term:ded) shows the LIST page: a menu of data pages, each chosen by the key shown beside its name.', '213', 'icp.list', undefined),
    step('dest-key', 'Open the DEST pages', 'ICP, 1 (DEST)', 'Press 1 on the [ICP](term:icp), the key beside DEST.',
      'The first of the DEST pages, with the selected steerpoint between asterisks and P1> at the bottom right. Each move of the DCS switch to SEQ steps on one page.', '213–214', 'icp.key-1', undefined),
    step('dest-seq1', 'Step to the DEST DIR page', 'ICP DCS switch, SEQ', 'Move the DCS switch to SEQ.',
      'The DEST DIR page, P2: the position of the selected steerpoint. Check it is steerpoint 4, the target; the rocker or the keypad changes the number.', '214', 'icp.dcs-lr', 'DEST DIR, steerpoint 4', 'seq'),
    step('oa-open', 'Step to the DEST OA1 page', 'ICP DCS switch, SEQ', 'Move the DCS switch to SEQ again.',
      'The DEST OA1 page, P3, for steerpoint 4, with the range, bearing and elevation at zero. DEST OA2 is the next page, for a second offset aimpoint. The offset aimpoint triangle is drawn only when the range is greater than zero.', '213–214, 339', 'icp.dcs-lr', undefined, 'seq'),
    ...entry('oa-rng', 'oa1', 'rng', '14000', 'range', 'RNG', 'Type 1 4 0 0 0, then ENTR.', 'RNG reads 14000 FT: how far the hilltop is from the target.', '214'),
    ...entry('oa-brg', 'oa1', 'brg', '2680', 'bearing', 'BRG', 'Type 2 6 8 0, then ENTR. The true bearing from the target to the hilltop goes in as one string of digits, with the decimal implied.', 'BRG reads 268.0°.', '214'),
    ...entry('oa-elev', 'oa1', 'elev', '1500', 'elevation', 'ELEV', 'Type 1 5 0 0, then ENTR.', 'ELEV reads 1500FT: the height of the hilltop above sea level.', '214'),
    step('vrp-list', 'Back to the LIST page', 'ICP, LIST', 'Press LIST on the [ICP](term:icp) again. The reference point and pull-up point pages are on the LIST page too.',
      'The [DED](term:ded) shows the LIST page. DEST is on its top row and VRP on its bottom row.', '347', 'icp.list', undefined),
    step('vrp-open', 'Open the TGT-TO-VRP page', 'ICP, 9 (VRP)', 'Press 9 on the [ICP](term:icp), the key beside VRP.',
      'The [DED](term:ded) shows TGT-TO-VRP with the target steerpoint 4 and the bearing, range and elevation at zero.', '347', 'icp.key-9', undefined),
    ...entry('vrp-brg', 'vrp', 'brg', '2700', 'bearing', 'TBRG', 'Type 2 7 0 0, then ENTR.', 'TBRG reads 270.0°: the road junction is due west of the target.', '347'),
    ...entry('vrp-rng', 'vrp', 'rng', '25500', 'range', 'RNG', 'Type 2 5 5 0 0, then ENTR.', 'RNG reads 25500FT. The elevation difference stays 0FT: the junction is at the target’s height. To enter a negative one, press 0 first: a leading zero is entered as the minus sign.', '347'),
    step('vrp-title', 'Select the VRP mode field', 'ICP DCS switch, up', 'Move the DCS switch up until the asterisks are round the page title.',
      'Asterisks bracket TGT-TO-VRP: the mode switch.', '347', 'icp.dcs-ud', undefined, 'up'),
    step('vrp-on', 'Enable VRP', 'ICP, 0 (M-SEL)', 'Press 0 (M-SEL).',
      'The title text is highlighted: VRP is enabled. It is used only when steerpoint 4 is selected, the master mode is A-G and the sub-mode is CCRP or another listed one.', '347', 'icp.key-0', undefined),
    step('pup-open', 'Open the TGT-TO-PUP page', 'ICP DCS switch, SEQ', 'Move the DCS switch to SEQ.',
      'The [DED](term:ded) shows TGT-TO-PUP for target steerpoint 4, with the bearing, range and elevation at zero.', '348', 'icp.dcs-lr', undefined, 'seq'),
    ...entry('pup-brg', 'pup', 'brg', '2700', 'bearing', 'TBRG', 'Type 2 7 0 0, then ENTR.', 'TBRG reads 270.0°.', '348'),
    ...entry('pup-rng', 'pup', 'rng', '20500', 'range', 'RNG', 'Type 2 0 5 0 0, then ENTR.', 'RNG reads 20500FT: the pull-up point is 5,000 ft after the road junction.', '348'),
    step('pup-title', 'Select the PUP mode field', 'ICP DCS switch, up', 'Move the DCS switch up until the asterisks are round the page title.',
      'Asterisks bracket TGT-TO-PUP.', '348', 'icp.dcs-ud', undefined, 'up'),
    step('pup-on', 'Enable PUP', 'ICP, 0 (M-SEL)', 'Press 0 (M-SEL).',
      'The title text is highlighted: the pull-up point circle will show on the HUD while VRP sighting mode is on.', '348', 'icp.key-0', undefined),
    step('ded-rtn', 'Back to the CNI page', 'ICP DCS switch, RTN', 'Move the DCS switch to RTN.',
      'The [DED](term:ded) shows the CNI page again. The planned data stays in the jet.', '347', 'icp.dcs-lr', undefined, 'rtn'),
    aG('M82AIR'),
    { ...ccrpModeStep('The [SMS](term:sms) page shows {{CCRP|1}} and the [HUD](term:hud) VRPCRP: with steerpoint 4 selected, VRP enabled and A-G CCRP, VRP sighting mode is entered: the SOI moves to the HUD, the sighting point is set to the target, and the sighting symbols and the {{steering line|2}} toward the target appear.'), section: 'Check the plan', caution: 'VRP sighting mode is used with a pre-planned sub-mode such as CCRP. You can also press OSB 2 to open the sub-mode list.', evidence: G + ' 344–345, 619–620, 628' },
    { id: 'check', section: 'Check the plan', title: 'Check the symbols against the card', control: 'HUD',
      action: 'Find the {{diamond|0}}, the {{circle|1}}, the {{triangle|2}} and the {{target designator box|3}}.',
      expect: 'The diamond is the reference point, near the road junction; the circle the pull-up point, beyond it; the triangle the offset aimpoint, by the hilltop; and the box the target, behind the ridge. All four show whichever one is the sighting point.',
      caution: 'Each sits a little off its place on the ground because the jet’s navigation has drifted: the pop-up corrects that by overflying the junction. A missing circle means the PUP is not enabled; a missing triangle, that the offset aimpoint’s range is still zero.',
      evidence: G + ' 339, 344–346', hints: [spot('rp'), spot('pup'), spot('oa'), spot('tgt')], panels: ['hud'], confirm: 'Four symbols, in the right order' },
  ],
};
