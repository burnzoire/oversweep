// F-16C radar air combat modes (guide pp. 423-427).
import type { AircraftProcedure } from './aircraft-procedures';
import { hudAcmLockSpot, HUD_ACM_SPOTS } from './cockpit/f16c/hud';
import { ACM_SPOTS } from './cockpit/f16c/mfd-fcr-gun';

type Step = AircraftProcedure['steps'][number];
const G = 'Eagle Dynamics pp.';
const FCR = (box: string) => 'left-mfd.display' + box;
const HUD = (box: string) => 'hud.harm-cues' + box;
const SUB = FCR(ACM_SPOTS.submode);

const tms = (id: string, section: string, title: string, dir: 'fwd' | 'aft' | 'right', action: string, expect: string, hints: string[], confirm: string, evidence = G + ' 423–427'): Step => {
  const control = dir === 'right' ? 'stick.tms-lr' : 'stick.tms-ud';
  return { id, section, title, control: `TMS ${dir === 'fwd' ? 'forward' : dir}`, action, expect, evidence, hints: [control, ...hints], panels: ['stick:tms', 'left-mfd', 'hud'], do: { control, to: dir }, confirm };
};
const reject = (id: string, section: string, expect: string): Step =>
  tms(id, section, 'Reject and stop radiating', 'aft', 'Press {{TMS aft|0}}.', expect, [HUD(HUD_ACM_SPOTS.noRad)], 'NO RAD', G + ' 424');

export const acmProcedure: AircraftProcedure = {
  id: 'procedure.dcs-f16c.radar-acm',
  slug: 'radar-acm',
  airframe: 'f-16c',
  addedAt: '2026-12-22T01:00:00Z',
  title: 'F-16C — Radar: dogfight modes (ACM)',
  objective: 'Use the four ACM sub-modes to lock an aircraft at close range, choosing each one by where the target is.',
  applicability: 'DCS F-16C Block 50 (circa 2007). In-simulator verification pending.',
  simVersion: 'DCS build not yet verified',
  status: 'public-preview',
  model: 'radar-acm',
  intro: 'Scenario: you are on a combat air patrol when the fight closes to visual range. You can see the bandits; now the radar has to lock them without any cursor work on a small screen. The radar is on the left [MFD](term:mfd). The bandits and their positions are illustrative. The panels beside the steps are a teaching simulation, not connected to DCS.',
  description: 'Illustrated DCS F-16C ACM radar sub-modes: 30×20, 10×60, BORE and SLEW, how to command each, and how to reject a lock.',
  complete: 'Locked three ways, and back to the search radar',
  summary: [
    'Dogfight puts the radar in ACM, 30×20, not radiating: NO RAD. Nothing transmits until you ask.',
    'TMS right: 30×20, the HUD and a little below. TMS aft from NO RAD: 10×60, a narrow slice high over the nose. TMS forward: BORE, straight ahead. The cursor switch: SLEW.',
    'The radar locks the first thing it finds. It shows no datalink friendlies in ACM, so identify before you shoot.',
    'TMS aft rejects the lock and returns to NO RAD.',
  ],
  next: 'radar-identify',
  sources: 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026): sensor of interest and DMS pp. 84, 331; Dogfight mode pp. 329–331; A-A target data and locator line pp. 405–406; air combat modes pp. 423–428; radar HUD lock symbols pp. 561–564.',
  steps: [
    { id: 'dgft', section: 'Set up', title: 'Select dogfight', control: 'DOG FIGHT switch', action: 'Slide the {{DOG FIGHT switch|0}} outboard, to DOGFIGHT.',
      expect: 'The radar goes to ACM in its {{30×20 sub-mode|1}}, not radiating. {{NO RAD|2}} shows on the HUD.', evidence: G + ' 423',
      hints: ['throttle.dogfight', SUB, HUD(HUD_ACM_SPOTS.noRad)], panels: ['throttle:dogfight', 'left-mfd', 'hud'], do: { control: 'throttle.dogfight', to: 'dogfight' }, confirm: 'NO RAD' },
    { id: 'soi', section: 'Set up', title: 'Make the FCR the SOI', control: 'DMS aft (short)', action: 'The FCR has no frame yet, so press {{DMS aft|0}}, briefly.',
      expect: 'The {{FCR frame|1}} shows it is the [sensor of interest](term:soi), so TMS now commands the radar. If it has the frame already, leave DMS alone.', evidence: G + ' 84, 331, 424',
      hints: ['stick.dms-ud', 'left-mfd.display'], panels: ['stick:dms', 'left-mfd'], do: { control: 'stick.dms-ud', to: 'aft' }, confirm: 'FCR is SOI' },

    tms('s20', 'Ahead in the HUD: 30×20', 'Search the HUD', 'right', 'The first bandit is called ahead. Press {{TMS right|0}}.',
      'The radar sweeps ±15° either side and from 4° above to 16° below the nose, to 10 NM. The {{antenna marks|1}} move, and nothing is found: it has gone high.',
      [FCR(ACM_SPOTS.azimuth)], 'No lock', G + ' 425'),
    reject('off20', 'Ahead in the HUD: 30×20', 'The radar stops transmitting: {{NO RAD|1}}.'),

    tms('s60', 'High over the nose: 10×60', 'Search up the lift line', 'aft', 'The bandit is above you in your turn. From NO RAD, press {{TMS aft|0}}.',
      'The radar sweeps a narrow slice from 7° below to 53° above the nose, and locks the bandit. The HUD drew the {{fuselage reference line|1}} while it searched; now the {{locator line|2}} points up to a target above the glass.',
      [HUD(HUD_ACM_SPOTS.frl), HUD(hudAcmLockSpot('60'))], 'Locked', G + ' 424, 426'),
    reject('off60', 'High over the nose: 10×60', 'The lock is dropped and the radar is quiet again: {{NO RAD|1}}.'),

    tms('bore', 'One aircraft, dead ahead: BORE', 'Put the bore cross on it', 'fwd', 'It is just ahead with a friendly nearby. Press {{TMS forward|0}}, then fly the radar bore cross onto it.',
      'The antenna stays fixed just below the nose, shown by the {{radar bore cross|1}}, and locks only what is in it, out to 20 NM. The {{target box arc|2}} marks it.',
      [HUD(HUD_ACM_SPOTS.boreCross), HUD(hudAcmLockSpot('bore'))], 'Locked', G + ' 424, 427'),
    reject('off-bore', 'One aircraft, dead ahead: BORE', 'Back to {{NO RAD|1}}.'),

    { id: 'slew', section: 'Off to one side: SLEW', title: 'Put the scan on the bandit', control: 'RDR CURSOR/ENABLE', action: 'It is out to your left. Press the {{RDR CURSOR/ENABLE switch|0}} left, toward it.',
      expect: 'A four-bar scan, 30° either side of where you slew it, transmits to 10 NM and locks it. The HUD {{locator line|1}} shows which way to look.', evidence: G + ' 423',
      hints: ['throttle.cursor-lr', HUD(hudAcmLockSpot('slew'))], panels: ['throttle:cursor', 'left-mfd', 'hud'], do: { control: 'throttle.cursor-lr', to: 'aft' }, confirm: 'Locked' },
    reject('off-slew', 'Off to one side: SLEW', 'Back to {{NO RAD|1}}.'),

    { id: 'out', section: 'Finish', title: 'Leave dogfight', control: 'DOG FIGHT switch', action: 'Return the {{DOG FIGHT switch|0}} to the centre.',
      expect: 'The jet returns to its earlier master mode and the radar to its {{search picture|1}}.', evidence: G + ' 329–331',
      hints: ['throttle.dogfight', 'left-mfd.display'], panels: ['throttle:dogfight', 'left-mfd', 'hud'], do: { control: 'throttle.dogfight', to: 'center' }, confirm: 'Back to NAV' },
  ],
};
