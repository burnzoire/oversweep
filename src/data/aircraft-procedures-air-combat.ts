// F-16C air combat setup: the fence check, then A-A, missile override and dogfight (guide pp. 558-559).
import type { AircraftProcedure } from './aircraft-procedures';
import { gunSpot, hudSpotRef, srmSpot } from './cockpit/f16c/hud';
import { GUN_RADAR } from './cockpit/f16c/gun-scene';
import { smsBox } from './cockpit/f16c/mfd-sms-aa';

type Step = AircraftProcedure['steps'][number];
const G = 'Eagle Dynamics pp.';
const SMS = (x0: number, y0: number, x1: number, y1: number) => 'right-mfd.display' + smsBox(x0, y0, x1, y1);
const SUB = SMS(160, 108, 215, 127);
const TYPE = SMS(470, 248, 556, 266);
const COOL = SMS(480, 320, 556, 340);
const ROUNDS = SMS(480, 178, 556, 197);
const MODE = 'hud.master-mode' + hudSpotRef(420, 311, 470, 327);
const ARMED = 'hud.master-arm' + hudSpotRef(440, 268, 476, 283);
const HC = (box: string) => 'hud.harm-cues' + box;

const dogfight = (id: string, title: string, action: string, to: string, expect: string, hints: string[], panels: string[], confirm: string): Step => ({
  id, section: 'The override positions', title, control: 'DOG FIGHT switch', action, expect, evidence: G + ' 558–559',
  hints: ['throttle.dogfight', ...hints], panels: ['throttle:dogfight', ...panels], do: { control: 'throttle.dogfight', to, through: ['center'] }, confirm,
});
const osb7 = (id: string, title: string, action: string, expect: string, hints: string[], confirm: string): Step => ({
  id, section: 'The override positions', title, control: 'Right MFD, OSB 7', action, expect, evidence: G + ' 558, 579–581',
  hints: [TYPE, ...hints], panels: ['right-mfd', 'hud'], do: { control: 'right-mfd.osb-7', to: 'in' }, confirm,
});

const setup: AircraftProcedure = {
  airframe: 'f-16c',
  addedAt: '2026-12-05T16:00:00Z',
  applicability: 'DCS F-16C Block 50 (circa 2007). In-simulator verification pending.',
  simVersion: 'DCS build not yet verified',
  status: 'public-preview',
  id: 'procedure.dcs-f16c.air-combat-setup',
  slug: 'air-combat-setup',
  title: 'F-16C — Air combat setup',
  objective: 'Configure the jet for an air-to-air fight, then move between the A-A, missile override and dogfight master modes and back.',
  model: 'air-setup',
  intro: 'Scenario: approaching the combat area on a combat air patrol (CAP), in the NAV master mode. You carry four AIM-120B [AMRAAMs](record:aim-120) on stations 1, 3, 7 and 9, two AIM-9M [Sidewinders](record:aim-9) on 2 and 8 and 510 rounds for the gun. Master arm is off. The panels beside the steps are a teaching simulation, not connected to DCS.',
  description: 'Illustrated DCS F-16C air combat setup: fence check, the A-A master mode, missile override and dogfight on the DOG FIGHT switch, and back.',
  complete: 'Ready to fight',
  summary: [
    'Do the fence check before the fight. Its air-to-air items are emissions, master arm, missile audio, radar and the stores page in each mode; the full check covers more.',
    'DOG FIGHT inboard gives missiles only, for beyond visual range; outboard gives missiles and gun, for a turning fight.',
    'Each mode remembers its own missile type. Either switch position overrides the master mode until it is centred.',
    'Carrying tanks or air-to-ground stores into a turning fight? S-J on the stores page jettisons them selectively; EMER STORES JETTISON, held for a second, drops them all.',
  ],
  sources: 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026): master modes and air combat preparation pp. 558–559; AIM-9 selection and cooling pp. 579–581; the SMS DGFT page pp. 565–566; the gun symbology p. 561.',
  steps: [
    {
      id: 'fence', section: 'Fence check', title: 'Take the call', control: 'Radio', action: '“Viper 1, fence in.”', expect: 'The flight configures for combat before it meets anything.',
      evidence: G + ' 559', panels: ['misc', 'audio', 'right-mfd'], confirm: 'Fence in',
    },
    {
      id: 'rf', section: 'Fence check', title: 'Check the RF switch', control: 'RF switch', action: 'Check the {{RF switch|0}} is at NORM.',
      expect: 'The [FCR](term:fcr) may search in its usual modes.', evidence: G + ' 559', hints: ['misc.rf'], panels: ['misc', 'left-mfd'], confirm: 'NORM',
    },
    {
      id: 'arm', section: 'Fence check', title: 'Master arm on', control: 'MASTER ARM switch', action: 'Set the {{MASTER ARM switch|0}} to MASTER ARM.',
      expect: 'The HUD shows {{ARM|1}}.', evidence: G + ' 559', hints: ['misc.master-arm', ARMED], panels: ['misc', 'hud'], do: { control: 'misc.master-arm', to: 'arm' }, confirm: 'ARM',
    },
    {
      id: 'audio', section: 'Fence check', title: 'Turn up the missile tone', control: 'AUDIO 1, MSL knob', action: 'Turn the {{MSL volume knob|0}} up to 4.',
      expect: 'You will hear the AIM-9 seeker’s growl and tone.', evidence: G + ' 65, 559', hints: ['audio.msl'], panels: ['audio'], do: { control: 'audio.msl', to: 'v4', through: ['min', 'v1', 'v2', 'v3'] }, confirm: 'Volume set',
    },
    {
      id: 'aa', section: 'Check each mode', title: 'Air-to-air', control: 'ICP, A-A', action: 'Press {{A-A|0}} on the [ICP](term:icp).',
      expect: 'The A-A master mode, with the missile or gun sub-mode you used last: here {{AAM|1}}, with the AIM-120B. [OSB](term:osb) 1 swaps between AAM and GUN. In this mode you employ one or the other.',
      evidence: G + ' 558', hints: ['icp.a-a', SUB, TYPE], panels: ['icp', 'right-mfd', 'hud'], do: { control: 'icp.a-a', to: 'in' }, confirm: 'AAM',
    },
    dogfight('msl', 'Missile override', 'Slide the {{DOG FIGHT switch|0}} on the throttle inboard, to MISSILE OVERRIDE.', 'msl-ovrd',
      '[Missile override](term:missile-override): {{MSL|1}} on the stores page, missiles only, with the {{AIM-120|2}} selected. The HUD shows {{4 MRM|3}}. Your hands stayed on the throttle and stick.',
      [SUB, TYPE, MODE], ['right-mfd', 'hud', 'left-mfd'], 'MSL'),
    osb7('type', 'Check the Sidewinders', 'Press the [OSB](term:osb) beside {{4A120B|0}}.',
      'Two AIM-9s, {{2 SRM|1}}. The page reads {{COOL|2}} already: entering missile override or dogfight with master arm on cools the seekers.',
      [MODE, COOL], '2A-9LM, COOL'),
    osb7('back', 'Back to the AIM-120', 'Press the [OSB](term:osb) beside {{2A-9LM|0}}.',
      'The {{AIM-120B|0}} again. Missile override will come back with whichever type you leave selected here.', [], 'AIM-120'),
    {
      id: 'blocked', section: 'The override positions', title: 'Try the A-A button', control: 'ICP, A-A', action: 'Press {{A-A|0}} on the ICP.',
      expect: 'Nothing changes, still {{MSL|1}}. While the DOG FIGHT switch is out of centre it overrides the master modes, and the A-A and A-G buttons are disabled.',
      evidence: G + ' 559', hints: ['icp.a-a', SUB], panels: ['icp', 'right-mfd', 'hud'], do: { control: 'icp.a-a', to: 'in' }, confirm: 'Still MSL',
    },
    dogfight('dgft', 'Dogfight', 'Slide the {{DOG FIGHT switch|0}} right across, outboard to DOGFIGHT.', 'dogfight',
      '{{DGFT|1}}: gun and missiles together, the AIM-9 selected, {{510 rounds|2}}. The HUD declutters to the gun {{funnel|3}} and attitude awareness arc, with the missile’s {{seeker diamond|4}}, and the velocity is calibrated airspeed. The [FCR](term:fcr) goes to air combat mode.',
      [MODE, ROUNDS, HC(gunSpot(GUN_RADAR.norad, 'funnel')), HC(srmSpot('reticle'))], ['hud', 'right-mfd', 'left-mfd'], 'DGFT'),
    dogfight('center', 'Out of the override', 'Slide the {{DOG FIGHT switch|0}} back to the centre.', 'center',
      'The jet returns to the mode you were in before, {{A-A|1}} with AAM: the full HUD, the search radar and the stores page as you left it.', [SUB], ['right-mfd', 'hud', 'left-mfd'], 'Centred'),
  ],
};

export const airCombatProcedures: AircraftProcedure[] = [setup];
