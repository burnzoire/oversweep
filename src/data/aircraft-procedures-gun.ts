// F-16C M61 gun: EEGS with a radar lock and without one (guide pp. 560-568).
import type { AircraftProcedure } from './aircraft-procedures';
import { gunSpot, hudSpotRef } from './cockpit/f16c/hud';
import { gunFcrTrack } from './cockpit/f16c/mfd-fcr-gun';
import { GUN_RADAR, GUN_VISUAL } from './cockpit/f16c/gun-scene';
import { smsBox } from './cockpit/f16c/mfd-sms-aa';
import { fcrBox } from './cockpit/f16c/mfd-fcr';

type Step = AircraftProcedure['steps'][number];
const G = 'Eagle Dynamics pp.';
const HC = (box: string) => 'hud.harm-cues' + box;
const SMS = (x0: number, y0: number, x1: number, y1: number) => 'right-mfd.display' + smsBox(x0, y0, x1, y1);
const GUN_MODE = SMS(160, 108, 285, 127);
const ROUNDS = SMS(480, 178, 556, 197);
const READY = SMS(365, 178, 418, 197);
const MODE = 'hud.master-mode' + hudSpotRef(420, 311, 470, 327);
const ARMED = 'hud.master-arm' + hudSpotRef(440, 268, 476, 283);
const SPAN = 'ded.display@1';

const SIM = ' The panels beside the steps are a teaching simulation, not connected to DCS: the bandit, its ranges and the way the symbols move are an illustration.';
const SRC = 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026): the DOG FIGHT switch pp. 558–559; the M61 gun, EEGS symbology and levels pp. 560–564; the SMS GUN and DGFT pages pp. 565–566';
const base = { airframe: 'f-16c' as const, addedAt: '2026-12-05T15:00:00Z', applicability: 'DCS F-16C Block 50 (circa 2007). In-simulator verification pending.', simVersion: 'DCS build not yet verified', status: 'public-preview' as const };
const CAP = 'Scenario: a combat air patrol (CAP) in the Syria map, at 15,000 ft and 420 kt in the NAV master mode. A hostile MiG-29 has come through to a visual merge. You have 510 rounds for the M61 and two AIM-9s. ';

const dogfight = (expect: string, hints: string[], panels: string[]): Step => ({
  id: 'dgft', section: 'Set up the gun', title: 'Select dogfight', control: 'DOG FIGHT switch', action: 'Slide the {{DOG FIGHT switch|0}} on the throttle outboard, to DOGFIGHT.',
  expect, evidence: G + ' 558–559, 561', hints: ['throttle.dogfight', ...hints], panels: ['throttle:dogfight', ...panels], do: { control: 'throttle.dogfight', to: 'dogfight' }, confirm: 'DGFT',
});
const check: Step = {
  id: 'sms', section: 'Set up the gun', title: 'Check the gun on the stores page', control: 'Right MFD, SMS',
  action: 'Look at the [SMS](term:sms) page. It is now the dogfight page: gun and missiles together.',
  expect: '{{DGFT, then EEGS|0}}: the gun sight is selected without a button press. {{51GUN|1}} is the ammunition in tens of rounds, so 510 aboard.',
  evidence: G + ' 565–566', hints: [GUN_MODE, ROUNDS], panels: ['right-mfd'], confirm: 'EEGS, 51',
};
const arm: Step = {
  id: 'arm', section: 'Set up the gun', title: 'Master arm on', control: 'MASTER ARM switch', action: 'Set the {{MASTER ARM switch|0}} to MASTER ARM.',
  expect: 'The gun reads {{RDY|1}} and the HUD shows {{ARM|2}}. A blank gun status means it will not fire.', evidence: G + ' 566–567',
  hints: ['misc.master-arm', READY, ARMED], panels: ['misc', 'right-mfd', 'hud'], do: { control: 'misc.master-arm', to: 'arm' }, confirm: 'RDY',
};
const fire = (m: typeof GUN_RADAR.fire | typeof GUN_VISUAL.fire, action: string, expect: string, evidence: string): Step => ({
  id: 'shoot', section: 'Shoot', title: 'Fire', control: 'Trigger, second detent', action, expect, evidence,
  caution: 'The gun fires about 100 rounds a second: short bursts. Fire only at an aircraft you have identified as hostile, with no friendly beyond it.',
  hints: ['stick.trigger', HC(gunSpot(m, 'target')), ROUNDS], panels: ['stick:trigger', 'hud', 'right-mfd'], do: { control: 'stick.trigger', to: 'second', hold: 1000, early: 'Let go too soon: hold the trigger for a one-second burst.' }, confirm: 'Guns',
});

const R = GUN_RADAR;
const radar: AircraftProcedure = {
  ...base,
  id: 'procedure.dcs-f16c.gun-eegs-radar',
  slug: 'gun-eegs-radar',
  title: 'F-16C — Gun: EEGS with a radar lock',
  objective: 'Enter dogfight, let air combat mode lock the bandit, put the gun in its plane of motion and fire with the Level 5 pipper on it.',
  model: 'gun-radar',
  intro: CAP + 'The radar is on the left [MFD](term:mfd), the right one is blank. Master arm is off.' + SIM,
  description: 'Illustrated DCS F-16C gun attack with the radar: dogfight mode, air combat mode lock, EEGS levels 3 to 5, the pipper and the burst.',
  complete: 'Burst away',
  summary: [
    'Dogfight sets up the gun sight and the radar’s air combat mode in one switch movement.',
    'Plane of motion first, then the pipper. Without a pipper, use the funnel and the T-symbol.',
  ],
  sources: SRC + '; the engagement with a radar solution p. 567; air combat mode pp. 423–425',
  steps: [
    {
      id: 'braa', section: 'The merge', title: 'Take the call', control: 'Radio', action: '“Viper 1-1, [HOSTILE](term:hostile), your nose, merged.”', expect: 'You see it ahead, well inside visual range.',
      evidence: G + ' 567', panels: ['hud', 'left-mfd'], confirm: 'Tally the bandit',
    },
    dogfight('The HUD declutters to {{DGFT|1}} with the gun {{funnel|2}} and the {{attitude awareness arc|3}} in place of the attitude bars. {{NO RAD|4}}: the [FCR](term:fcr) has gone to air combat mode (ACM) and is not transmitting yet.',
      [MODE, HC(gunSpot(R.norad, 'funnel')), HC(gunSpot(R.norad, 'arc')), HC(gunSpot(R.norad, 'norad'))], ['hud', 'left-mfd', 'right-mfd']),
    check,
    arm,
    {
      id: 'soi', section: 'Lock the bandit', title: 'Make the FCR the SOI', control: 'DMS aft (short)', action: 'Press the {{DMS aft|0}}, briefly.',
      expect: 'The [FCR](term:fcr) is the [SOI](term:soi): its {{frame|1}} is drawn and the target management switch now commands the radar.', evidence: G + ' 84, 567',
      hints: ['stick.dms-ud', 'left-mfd.display' + fcrBox(105, 103, 556, 552)], panels: ['stick:dms', 'left-mfd'], do: { control: 'stick.dms-ud', to: 'aft' }, confirm: 'FCR is the SOI',
    },
    {
      id: 'lock', section: 'Lock the bandit', title: 'Scan the HUD area', control: 'TMS right (short)', action: 'With the bandit inside the HUD, press {{TMS right|0}}.',
      expect: '“Lock.” The 30×20 scan takes the first aircraft it finds straight into single-target track: the {{FCR|1}} holds it, and a {{target designator arc|2}} is drawn round it. {{Range and closure|3}} appear lower right; F 060 is 6,000 ft.',
      caution: 'Air combat mode locks whatever it finds first and shows no datalink friendlies. Identify the aircraft you have locked.',
      evidence: G + ' 423–425, 564, 567', hints: ['stick.tms-lr', 'left-mfd.display' + gunFcrTrack(R.lock.ft), HC(gunSpot(R.lock, 'target')), HC(gunSpot(R.lock, 'range'))],
      panels: ['stick:tms', 'hud', 'left-mfd'], do: { control: 'stick.tms-lr', to: 'right' }, confirm: 'Locked',
    },
    {
      id: 'plane', section: 'Shoot', title: 'Get into its plane of motion', control: 'Stick',
      action: 'Roll and pull so the {{funnel|0}} runs along the bandit’s flight path, and keep pulling to draw it down the funnel.',
      expect: 'The reference gunsight lines under the funnel go away: the radar is refining its solution. On the {{arc|1}}, the tick has unwound counter-clockwise, like a clock hand in thousands of feet.',
      evidence: G + ' 561–564, 567', hints: [HC(gunSpot(R.plane, 'funnel')), HC(gunSpot(R.plane, 'target'))], panels: ['hud', 'left-mfd'], confirm: 'In plane',
    },
    {
      id: 'pipper', section: 'Shoot', title: 'Put the pipper on', control: 'Stick',
      action: 'Close inside 4,000 ft and fly the small ring, the {{Level 5 pipper|0}}, onto the bandit.',
      expect: 'The pipper appears once the target is inside the gun’s effective range and a firing solution is computed. The lines either side of the cross above it shorten as the rounds’ time of flight falls.',
      evidence: G + ' 562–564', hints: [HC(gunSpot(R.pipper, 'target'))], panels: ['hud'], confirm: 'Pipper on',
    },
    fire(R.fire, 'With the pipper on the bandit, pull the {{trigger|0}} through to its second detent and hold it for about a second.',
      '“Viper 1-1, guns.” A small circle shows for a moment where your rounds are {{as they reach the bandit’s range|1}}: correct the next burst from it. The ammunition now reads {{41|2}}.', G + ' 564, 567'),
  ],
};

const V = GUN_VISUAL;
const visual: AircraftProcedure = {
  ...base,
  id: 'procedure.dcs-f16c.gun-eegs-visual',
  slug: 'gun-eegs-visual',
  title: 'F-16C — Gun: EEGS without radar',
  objective: 'Set the target’s wingspan, enter dogfight and shoot a visual solution when its wingtips fill the funnel.',
  model: 'gun-visual',
  intro: CAP + 'The radar will not be used. The right [MFD](term:mfd) is blank, the [DED](term:ded) shows the [CNI page](term:cni-page) and master arm is off.' + SIM,
  description: 'Illustrated DCS F-16C gun attack without a radar lock: wingspan on the MAN page, dogfight, the EEGS funnel and a burst when the wingtips touch it.',
  complete: 'Burst away',
  summary: [
    'Enter the target’s wingspan: the funnel ranges on it.',
    'Narrower than the funnel, rounds pass behind; wider, in front. Fire as the wingtips touch.',
  ],
  sources: SRC + '; the MAN DED page p. 119; the visual engagement p. 568',
  steps: [
    {
      id: 'braa', section: 'Before the merge', title: 'Take the call', control: 'Radio', action: '“Viper 1-1, single [HOSTILE](term:hostile) Fulcrum, your nose, 8 miles.”',
      expect: 'Take the Fulcrum’s wingspan as 37 ft. There is time to tell the gun sight.', evidence: G + ' 568', panels: ['icp', 'ded'], confirm: 'Copy',
    },
    {
      id: 'list', section: 'Set the wingspan', title: 'Open the LIST page', control: 'ICP, LIST', action: 'Press LIST on the [ICP](term:icp).',
      expect: 'The LIST page: key 5 is MAN.', evidence: G + ' 568', panels: ['icp', 'ded'], hints: ['icp.list'], do: { control: 'icp.list', to: 'in' }, confirm: 'LIST',
    },
    {
      id: 'man', section: 'Set the wingspan', title: 'Open the MAN page', control: 'ICP, 5', action: 'Press {{5|0}}.',
      expect: '{{WSPAN|1}} is the wingspan the gun sight uses, with the asterisks already on it.', evidence: G + ' 119, 568', panels: ['icp', 'ded'], hints: ['icp.key-5', SPAN], do: { control: 'icp.key-5', to: 'in' }, confirm: 'MAN',
    },
    {
      id: 'span', section: 'Set the wingspan', title: 'Enter 37 feet', control: 'ICP keypad, ENTR', action: 'Type 3 7, then ENTR.',
      expect: '{{WSPAN 37FT|0}}: the funnel’s width now matches this target.', caution: 'RCL instead of ENTR rejects the entry.', evidence: G + ' 119, 563, 568', panels: ['icp', 'ded'], hints: [SPAN],
      type: { keys: ['icp.key-3', 'icp.key-7', 'icp.entr'], pages: ['man-t1', 'man-t2', 'man-done'] }, confirm: 'Accepted',
    },
    {
      id: 'rtn', section: 'Set the wingspan', title: 'Back to the CNI page', control: 'ICP DCS switch', action: 'Move the DCS switch to {{RTN|0}}.',
      expect: 'The [DED](term:ded) returns to the [CNI page](term:cni-page).', evidence: G + ' 119', panels: ['icp', 'ded'], hints: ['icp.dcs-lr'], do: { control: 'icp.dcs-lr', to: 'rtn' }, confirm: 'CNI',
    },
    dogfight('The HUD declutters to {{DGFT|1}} with the gun {{funnel|2}}, the {{reference gunsight lines|3}} under it and the attitude awareness arc. {{NO RAD|4}}: the radar is not transmitting, and for this shot it stays that way.',
      [MODE, HC(gunSpot(V.norad, 'funnel')), HC(gunSpot(V.norad, 'mrgs')), HC(gunSpot(V.norad, 'norad'))], ['hud', 'right-mfd']),
    check,
    arm,
    {
      id: 'plane', section: 'Shoot', title: 'Get into its plane of motion', control: 'Stick',
      action: 'Roll and pull until the bandit flies down the {{funnel|0}}.',
      expect: 'It is in the funnel but {{narrower than it|1}}: still out of range, and rounds fired now would pass behind. The funnel lengthens as you pull harder.',
      evidence: G + ' 563, 568', hints: [HC(gunSpot(V.plane, 'funnel')), HC(gunSpot(V.plane, 'target'))], panels: ['hud'], confirm: 'In the funnel',
    },
    {
      id: 'range', section: 'Shoot', title: 'Close until the wingtips touch', control: 'Stick',
      action: 'Hold the plane of motion and close until the {{wingtips|0}} reach both sides of the funnel.',
      expect: 'The bandit has moved up the funnel as the range fell. Matching its width means both the range and the lead are right. Wider than the funnel, you would be leading too much.',
      evidence: G + ' 563, 568', hints: [HC(gunSpot(V.tips, 'target'))], panels: ['hud'], confirm: 'Wingtips touching',
    },
    fire(V.fire, 'As the wingtips touch the funnel, pull the {{trigger|0}} through to its second detent and hold it for about a second.',
      '“Viper 1-1, guns.” The ammunition now reads {{41|2}}.', G + ' 566, 568'),
  ],
};

export const gunProcedures: AircraftProcedure[] = [radar, visual];
