// F-16C AIM-9 shots: radar-cued, pod-cued, helmet-cued and uncued (guide pp. 571-589).
import type { AircraftProcedure } from './aircraft-procedures';
import { hudSpotRef, srmAt, srmSpot } from './cockpit/f16c/hud';
import { SRM_FCR_SCALE, srmContact, srmTarget } from './cockpit/f16c/mfd-fcr-srm';
import { FCR_SHOT, NP_SHOT } from './cockpit/f16c/aim9-scene';
import { smsBox } from './cockpit/f16c/mfd-sms-aa';
import { fcrBox } from './cockpit/f16c/mfd-fcr';

type Step = AircraftProcedure['steps'][number];
const G = 'Eagle Dynamics pp.';
const BREVITY = '; brevity: ATP 1-02.1/AFTTP 3-2.5 (BRAA, HOSTILE)';

type Side = 'left' | 'right';
const S = (side: Side, x0: number, y0: number, x1: number, y1: number) => `${side}-mfd.display` + smsBox(x0, y0, x1, y1);
const TYPE = (side: Side) => S(side, 470, 248, 556, 266);
const LOS = (side: Side) => S(side, 105, 248, 180, 266);
const COOL = (side: Side) => S(side, 480, 320, 556, 340);
const READY = (side: Side) => S(side, 310, 248, 420, 266);
const STATIONS = (side: Side) => S(side, 105, 462, 556, 482);
const F = (box: string) => 'left-mfd.display' + box;
const HC = (box: string) => 'hud.harm-cues' + box;
const MODE = 'hud.master-mode' + hudSpotRef(420, 311, 470, 327);
const ARMED = 'hud.master-arm' + hudSpotRef(440, 268, 476, 283);
const RANGE = HC(srmSpot('range'));
const RETICLE = HC(srmSpot('reticle'));
const SCALE = HC(srmSpot('scale'));
const TIME = HC(srmSpot('time'));

const SIM = ' The panels beside the steps are a teaching simulation, not connected to DCS: the bandit, ranges, launch zone and times are an illustration.';
const SRC = 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026): master modes and the DOG FIGHT switch pp. 558–559; AIM-9 variants and seeker cueing pp. 569–571; SRM HUD, HMCS and FCR symbology and audio tones pp. 572–578; SMS AIM-9 page pp. 579–581';
const base = { airframe: 'f-16c' as const, addedAt: '2026-12-05T14:00:00Z', applicability: 'DCS F-16C Block 50 (circa 2007). In-simulator verification pending.', simVersion: 'DCS build not yet verified', status: 'public-preview' as const };
const cap = (load: string) => `Scenario: a combat air patrol (CAP) in the Syria map. You are at 28,000 ft, 0.92 Mach, heading 360° in the NAV master mode. You carry four AIM-120B [AMRAAMs](record:aim-120) on stations 1, 3, 7 and 9 and two ${load} [Sidewinders](record:aim-9) on 2 and 8. `;

const call = (words: string, expect: string, panels: string[], hints: string[] = []): Step => ({
  id: 'braa', section: 'The call', title: 'Take the call', control: 'Radio', action: words, expect, evidence: G + ' 268–269' + BREVITY, hints, panels, confirm: 'Tally the bandit',
});
const override = (panels: string[], hints: string[] = []): Step => ({
  id: 'msl', section: 'Set up the missile', title: 'Select missile override', control: 'DOG FIGHT switch', action: 'Slide the {{DOG FIGHT switch|0}} on the throttle inboard, to MISSILE OVERRIDE.',
  expect: '[Missile override](term:missile-override) sets up air-to-air missiles, with the AIM-120 selected: the HUD shows {{4 MRM|1}}.', evidence: G + ' 558–559, 579',
  hints: ['throttle.dogfight', MODE, ...hints], panels: ['throttle:dogfight', ...panels], do: { control: 'throttle.dogfight', to: 'msl-ovrd' }, confirm: '4 MRM',
});
const type = (side: Side, name: string, expect: string): Step => ({
  id: 'type', section: 'Set up the missile', title: 'Select the Sidewinder', control: `${side === 'left' ? 'Left' : 'Right'} MFD, OSB 7`, action: `Press the [OSB](term:osb) beside {{4A120B|0}} on the [SMS](term:sms) page.`,
  expect, caution: 'Holding the missile step button on the stick for more than half a second also changes the missile type, without looking down.',
  evidence: G + ' 579–581', hints: [TYPE(side), TYPE(side), MODE, RETICLE], panels: [`${side}-mfd`, 'hud', 'stick:msl-step'], do: { control: `${side}-mfd.osb-7`, to: 'in' }, confirm: name,
});
const cool = (side: Side): Step => ({
  id: 'cool', section: 'Set up the missile', title: 'Cool the seeker', control: `${side === 'left' ? 'Left' : 'Right'} MFD, OSB 8`, action: `Press the [OSB](term:osb) beside {{WARM|0}}.`,
  expect: 'It reads {{COOL|0}}: argon is cooling the seeker, which has about 90 minutes of it. Check {{SLAVE|1}}: the seeker follows whatever your sensors track.',
  caution: 'Entering missile override or dogfight with MASTER ARM already on selects COOL for you.',
  evidence: G + ' 580–581', hints: [COOL(side), LOS(side)], panels: [`${side}-mfd`], do: { control: `${side}-mfd.osb-8`, to: 'in' }, confirm: 'COOL, SLAVE',
});
const arm = (side: Side, expect: string, panels: string[] = [], hints: string[] = []): Step => ({
  id: 'arm', section: 'Set up the missile', title: 'Master arm on', control: 'MASTER ARM switch', action: 'Set the {{MASTER ARM switch|0}} to MASTER ARM.',
  expect, evidence: G + ' 578, 580', hints: ['misc.master-arm', READY(side), ARMED, ...hints], panels: ['misc', `${side}-mfd`, 'hud', ...panels], do: { control: 'misc.master-arm', to: 'arm' }, confirm: 'RDY',
});
const radarSoi: Step = {
  id: 'soi', section: 'Track the bandit', title: 'Make the FCR the SOI', control: 'DMS aft (short)', action: 'Press the {{DMS aft|0}}, briefly.',
  expect: 'The [FCR](term:fcr) is the [SOI](term:soi): its {{frame|1}} is drawn and the cursor switch now works the radar.', evidence: G + ' 84, 331',
  hints: ['stick.dms-ud', F(fcrBox(105, 103, 556, 552))], panels: ['stick:dms', 'left-mfd'], do: { control: 'stick.dms-ud', to: 'aft' }, confirm: 'FCR is the SOI',
};
const cursor = (set: 'sw' | 'swp', expect: string): Step => ({
  id: 'slew', section: 'Track the bandit', title: 'Cursor onto the contact', control: 'RDR CURSOR/ENABLE', action: 'Steer the cursor onto the {{contact|1}} with the {{RDR CURSOR/ENABLE switch|0}}: press and drag on it like a joystick.',
  expect, evidence: G + ' 381, 404', hints: ['throttle.cursor-ud', F(srmContact(set))], panels: ['throttle:cursor', 'left-mfd'], confirm: 'Cursor on it',
});
const uncage = (id: string, expect: string, evidence: string, panels: string[], hints: string[]): Step => ({
  id, section: 'Shoot', title: 'Uncage the seeker', control: 'MAN RNG/UNCAGE knob, press', action: 'Press the {{MAN RNG/UNCAGE knob|0}} on the throttle.',
  expect, caution: 'An uncaged seeker may follow another heat source in its view: another aircraft, a flare or the sun. Be sure it has the bandit, and no friendly, before you fire. Pressing again cages it.',
  evidence, hints: ['throttle.uncage', ...hints], panels: ['throttle:man-rng', ...panels], do: { control: 'throttle.uncage', to: 'in' }, confirm: 'Seeker tracking',
});
const fire = (expect: string, evidence: string, panels: string[], hints: string[], tone = 'a steady high tone'): Step => ({
  id: 'shoot', section: 'Shoot', title: 'Fire', control: 'Weapon release button', action: `With ${tone}, press and hold the {{weapon release button|0}} until the missile leaves the rail.`,
  expect: '“Viper 1-1, [FOX](term:fox) 2.” ' + expect, evidence, hints: ['stick.weapon-release', ...hints],
  panels: ['stick:weapon-release', ...panels], do: { control: 'stick.weapon-release', to: 'in', hold: 1000, early: 'Let go too soon: hold the button until the missile leaves the rail.' }, confirm: 'Fox 2',
});

const L = FCR_SHOT;
const radarCued: AircraftProcedure = {
  ...base,
  id: 'procedure.dcs-f16c.aim9-radar-cued',
  slug: 'aim9-radar-cued',
  title: 'F-16C — AIM-9: radar-cued shot (SLAVE)',
  objective: 'Track a bandit on the radar, send the AIM-9’s seeker after it, close into the launch zone, uncage and fire.',
  model: 'aim9-fcr',
  intro: cap('AIM-9M') + 'The radar is on the left [MFD](term:mfd) in CRM at 20 NM, the stores page on the right. Master arm is off.' + SIM,
  description: 'Illustrated DCS F-16C radar-cued AIM-9 shot: missile override, AIM-9 selected and cooled, a radar track, the seeker slaved to it, the launch zone, uncage and fire.',
  complete: 'Missile away, guiding itself',
  summary: [
    'In SLAVE the seeker looks where the radar’s target is, even outside the HUD: out to 30° off the nose with an AIM-9M.',
    'Judge the shot on the missile scale: inside RMAX2 and outside RMIN2 an intercept is likely even if the bandit manoeuvres.',
    'Uncage, check for the steady high tone, then fire. The missile needs nothing more from you.',
  ],
  sources: SRC + '; AIM-9 radar-cued engagement pp. 582–583.',
  steps: [
    call('The AWACS calls: “Viper 1-1, Darkstar, single group [BRAA](term:braa) 020, 12, 28 thousand, hot, hostile.”', 'One aircraft 20° right of your nose, 12 NM, at your height, coming at you. It is on the radar as a {{contact|0}}.', ['left-mfd'], [F(srmContact('sw'))]),
    override(['hud', 'right-mfd']),
    type('right', '2 SRM', 'The SMS shows {{2A-9LM|1}}: two AIM-9Ms, and the HUD {{2 SRM|2}}, short-range missiles. With nothing tracked the {{reticle|3}} sits below the boresight cross with the missile diamond, the seeker, in it.'),
    cool('right'),
    arm('right', 'The SMS shows {{RDY|1}} and the HUD {{ARM|2}}. You hear the seeker’s low growl: it is cooled and has nothing to look at yet.'),
    radarSoi,
    cursor('sw', 'The cursor is on the contact, its altitude under it.'),
    { id: 'bug', section: 'Track the bandit', title: 'Bug it', control: 'TMS forward (short)', action: 'Press the {{TMS forward|0}}, briefly.',
      expect: 'The radar tracks it in [SAM](term:situation-awareness-mode), with the {{missile scale|1}} on its right. In the HUD a {{locator line|2}} points 20° off the nose, with an arrow head: the seeker is slaved to that target. {{F|3}} marks the range as the radar’s.',
      evidence: G + ' 574–575, 577, 582', hints: ['stick.tms-ud', F(SRM_FCR_SCALE), HC(srmSpot('tll')), RANGE], panels: ['stick:tms', 'left-mfd', 'hud'], do: { control: 'stick.tms-ud', to: 'fwd' }, confirm: 'Bandit tracked' },
    { id: 'turn', section: 'Close', title: 'Put it in the HUD', control: 'Flight controls', action: 'Turn right until the bandit is on the nose, heading 020°.',
      expect: 'The bandit is in the {{target box|0}} with the seeker’s diamond on it. At 8.2 NM the range caret on the {{scale|1}} is inside RAERO but beyond RMAX1: the missile could reach it only if it did nothing at all, and hardly then.',
      evidence: G + ' 573–574', hints: [HC(srmAt(0, 3)), SCALE], panels: ['hud', 'left-mfd'], confirm: 'Bandit in the box' },
    { id: 'zone', section: 'Close', title: 'Inside RMAX1', control: 'HUD, missile scale', action: 'Keep the bandit boxed and watch the caret come down the scale.',
      expect: 'Inside RMAX1 the diamond flashes and a {{time of flight|0}} appears under the scale: T11, 11 seconds if fired now. A shot here still depends on the bandit not turning away.',
      evidence: G + ' 573–574', hints: [TIME, SCALE], panels: ['hud', 'left-mfd'], confirm: 'Inside RMAX1' },
    { id: 'stt', section: 'Close', title: 'Inside RMAX2', control: 'HUD and FCR', action: 'Let the range close below 3 NM.',
      expect: 'Below 3 NM the radar goes to [single target track](term:single-target-track) by itself. The caret is between RMAX2 and RMIN2, the manoeuvre zone, and the {{reticle|0}} flashes: an intercept is likely even against a turning bandit. The tone has risen: the {{seeker|1}} sees its heat.',
      evidence: G + ' 574, 578, 582–583', hints: [RETICLE, HC(srmAt(0, 3)), F(srmTarget(L.stt))], panels: ['hud', 'left-mfd'], confirm: 'In the manoeuvre zone' },
    uncage('uncage', 'The {{diamond|1}} grows large and stays on the bandit, with a steady high tone: the seeker is now tracking on its own.', G + ' 573, 578, 583', ['hud'], [HC(srmAt(0, 3))]),
    fire('The missile guides itself. The SMS steps to {{1A-9LM|1}} on station 8, and the {{timer|2}} under the scale counts down to impact. You are free to manoeuvre.', G + ' 574, 581, 583', ['right-mfd', 'hud', 'left-mfd'], [TYPE('right'), TIME]),
  ],
};

const podCued: AircraftProcedure = {
  ...base,
  id: 'procedure.dcs-f16c.aim9-pod-cued',
  slug: 'aim9-pod-cued',
  title: 'F-16C — AIM-9: pod-cued shot (SLAVE TGP)',
  objective: 'Find and track a bandit with the targeting pod, with no radar track, slave the AIM-9 to it, range it with the laser, uncage and fire.',
  model: 'aim9-tgp',
  intro: cap('AIM-9M') + 'You want to give the bandit no radar lock to warn it, so the radar tracks nothing. The targeting pod is on the right [MFD](term:mfd) in its air-to-air mode, the stores page on the left. Master arm and laser arm are off.' + SIM,
  description: 'Illustrated DCS F-16C targeting-pod-cued AIM-9 shot: missile override, AIM-9 cooled in SLAVE, the pod’s multi-target and point track, laser ranging, uncage and fire.',
  complete: 'Missile away without a radar track',
  summary: [
    'A radar target of interest takes the seeker ahead of the targeting pod, unless the pod is in A-A mode, in point track and is the SOI.',
    'With no radar track there is no launch zone: range with the laser and judge the shot yourself.',
    'This is a way to stay quiet at longer range. In a close fight, use dogfight mode with radar or helmet cueing.',
  ],
  sources: SRC + '; AIM-9 pod-cued engagement pp. 584–585; targeting pod air-to-air tracking and laser ranging pp. 518–521.',
  steps: [
    call('The AWACS calls: “Viper 1-1, Darkstar, single group [BRAA](term:braa) 008, 6, 28 thousand, hot, hostile.”', 'One aircraft 8° right of your nose, 6 NM, at your height. The pod’s picture shows it {{off the crosshairs|0}}.', ['right-mfd'], ['right-mfd.display' + fcrBox(340, 270, 430, 340)]),
    override(['hud', 'left-mfd']),
    type('left', '2 SRM', 'The SMS shows {{2A-9LM|1}} and the HUD {{2 SRM|2}}, with the {{reticle|3}} and the seeker’s diamond in it, below the boresight cross.'),
    cool('left'),
    arm('left', 'The SMS shows {{RDY|1}} and the HUD {{ARM|2}}. You hear the seeker’s low growl.'),
    { id: 'soi', section: 'Track the bandit', title: 'Make the pod the SOI', control: 'DMS aft (short)', action: 'Press the {{DMS aft|0}}, briefly.',
      expect: 'The [TGP](term:tgp) is the [SOI](term:soi): its {{frame|1}} is drawn.', evidence: G + ' 584', hints: ['stick.dms-ud', 'right-mfd.display' + fcrBox(105, 103, 556, 552)], panels: ['stick:dms', 'right-mfd'], do: { control: 'stick.dms-ud', to: 'aft' }, confirm: 'Pod is the SOI' },
    { id: 'mt', section: 'Track the bandit', title: 'Multi-target track', control: 'Right MFD, OSB 18', action: 'Press the [OSB](term:osb) beside {{MT|0}}.',
      expect: '{{MT|0}} is highlighted: the pod now picks out aircraft by their heat against the background and marks the {{one it has found|1}}.',
      evidence: G + ' 520, 584', hints: ['right-mfd.display' + fcrBox(105, 305, 130, 357), 'right-mfd.display' + fcrBox(355, 272, 405, 322)], panels: ['right-mfd'], do: { control: 'right-mfd.osb-18', to: 'in' }, confirm: 'Aircraft marked' },
    { id: 'slew', section: 'Track the bandit', title: 'Slew to it', control: 'TMS forward (long)', action: 'Press the {{TMS forward|0}} and hold it for a second.',
      expect: 'The pod swings onto the marked aircraft, which is now {{under the crosshairs|1}}.', evidence: G + ' 520', hints: ['stick.tms-ud', 'right-mfd.display' + fcrBox(300, 295, 365, 360)], panels: ['stick:tms', 'right-mfd'], do: { control: 'stick.tms-ud', to: 'fwd', hold: 600, early: 'That was a short press. Push TMS forward again and hold it.' }, confirm: 'On the crosshairs' },
    { id: 'point', section: 'Track the bandit', title: 'Point track', control: 'TMS forward (short)', action: 'Press the {{TMS forward|0}}, briefly.',
      expect: 'The pod is in [point track](term:point-track) and multi-target track switches off. The seeker follows it: in the HUD a {{dotted box|1}}, the pod’s target, with the diamond on it.',
      evidence: G + ' 520, 571, 574, 585', hints: ['stick.tms-ud', HC(srmAt(8, 3))], panels: ['stick:tms', 'right-mfd', 'hud'], do: { control: 'stick.tms-ud', to: 'fwd' }, confirm: 'Dotted box' },
    { id: 'laser', section: 'Range it', title: 'Arm the laser', control: 'LASER ARM switch', action: 'Set the {{LASER ARM switch|0}} to LASER ARM.',
      expect: 'In air-to-air the laser only ranges, in its eye-safe training mode: {{T|1}} shows on the pod’s page. It can take 8 seconds to be ready.',
      caution: 'Firing the laser may reveal you to a bandit with a laser warning receiver. Leave it off if surprise matters more than the range.',
      evidence: G + ' 521, 585', hints: ['misc.laser-arm', 'right-mfd.display' + fcrBox(325, 500, 360, 522)], panels: ['misc', 'right-mfd', 'hud'], do: { control: 'misc.laser-arm', to: 'arm' }, confirm: 'Laser ready' },
    { id: 'range', section: 'Range it', title: 'Fire the laser', control: 'Trigger, first detent', action: 'Squeeze the {{trigger|0}} to its first detent and hold it.',
      expect: 'The pod reads {{L6.0|1}} and the HUD {{L006.0|2}}: 6 NM, measured. There is no missile scale: that needs a radar track.',
      evidence: G + ' 521, 574, 585', hints: ['stick.trigger', 'right-mfd.display' + fcrBox(150, 502, 215, 522), RANGE], panels: ['stick:trigger', 'right-mfd', 'hud'], do: { control: 'stick.trigger', to: 'first', hold: 1000, early: 'Let go too soon: hold the first detent until the range reads.' }, confirm: '6 miles' },
    { id: 'close', section: 'Shoot', title: 'Close on it', control: 'Flight controls', action: 'Turn a little right to keep the box near the nose, and close, ranging again as you go.',
      expect: 'At {{3.0 NM|0}}, hot and closing fast, this scenario calls it a good shot. In the jet the judgement is yours: aspect, closure and height all change the real launch zone.',
      evidence: G + ' 585', hints: [RANGE, HC(srmAt(2, 3))], panels: ['hud', 'right-mfd'], confirm: 'In range' },
    uncage('uncage', 'The {{diamond|1}} grows large and stays on the bandit with a steady high tone: the seeker now tracks it without the pod.', G + ' 573, 585', ['hud'], [HC(srmAt(2, 3))]),
    fire('The SMS steps to {{1A-9LM|1}} on station 8 and the HUD to {{1 SRM|2}}. You may manoeuvre at once.', G + ' 581, 585', ['left-mfd', 'hud'], [TYPE('left'), MODE]),
  ],
};

const VIEW = (x0: number, y0: number, x1: number, y1: number) => 'hmcs-view.display' + `#${[x0 - 284, y0 - 233, x1 - 284, y1 - 233].map(v => +(v / 5.7).toFixed(3)).join(' ')}`;
const helmet: AircraftProcedure = {
  ...base,
  id: 'procedure.dcs-f16c.aim9-helmet-cued',
  slug: 'aim9-helmet-cued',
  title: 'F-16C — AIM-9X: helmet-cued shot (BORE)',
  objective: 'In a close fight, look at a bandit well off the nose, put the helmet’s aiming cross on it, let the AIM-9X seeker find it, uncage and fire.',
  model: 'aim9-helmet',
  intro: cap('AIM-9X') + 'A bandit is about to merge with you off your right side. The stores page is on the right [MFD](term:mfd), master arm is off and the helmet sight ([HMCS](term:hmcs)) is off.' + SIM,
  description: 'Illustrated DCS F-16C helmet-cued AIM-9X shot: HMCS on, dogfight mode, AIM-9X in BORE, the aiming cross on a bandit off the nose, uncage and fire.',
  complete: 'Missile away, off the shoulder',
  summary: [
    'In BORE the seeker looks where your head points. Without the HMCS on it stays at the nose.',
    'Beyond 30° off the nose only the AIM-9X can take the shot.',
    'Holding the cursor switch depressed gives BORE for as long as it is held, if the stores page is set to SLAVE.',
  ],
  sources: SRC + '; AIM-9 helmet-cued engagement pp. 586–587; HMCS control panel p. 57.',
  steps: [
    call('The AWACS calls: “Viper 1-1, Darkstar, [BRAA](term:braa) 060, 2, 28 thousand, hot, hostile.”', 'One aircraft 60° right of your nose, 2 NM, at your height: far outside the HUD, and at the very edge of what the radar can point at.', ['hmcs-view']),
    { id: 'hmcs', section: 'Set up', title: 'Helmet sight on', control: 'HMCS SYMBOLOGY INT knob', action: 'Turn the {{SYMBOLOGY INT knob|0}} up from OFF.',
      expect: 'Symbology appears on your visor and moves with your head, with the {{aiming cross|1}} in the middle of your view.', evidence: G + ' 57, 576, 586',
      hints: ['hmcs.symbology', VIEW(256, 205, 312, 261)], panels: ['hmcs', 'hmcs-view'], do: { control: 'hmcs.symbology', to: '50', through: ['off', '10', '20', '30', '40'] }, confirm: 'Cross on the visor' },
    { id: 'dgft', section: 'Set up', title: 'Select dogfight', control: 'DOG FIGHT switch', action: 'Slide the {{DOG FIGHT switch|0}} outboard, to DOGFIGHT.',
      expect: 'Dogfight mode brings up the gun and the Sidewinder together: {{DGFT|1}} on the visor and HUD, and the SMS page shows {{2A-9X|2}}. The {{seeker diamond|3}}, doubled for the AIM-9X, sits at the nose, below your cross.',
      evidence: G + ' 558–559, 573, 576, 586', hints: ['throttle.dogfight', MODE, TYPE('right'), VIEW(260, 244, 308, 292)], panels: ['throttle:dogfight', 'hud', 'right-mfd', 'hmcs-view'], do: { control: 'throttle.dogfight', to: 'dogfight' }, confirm: 'DGFT' },
    { id: 'bore', section: 'Set up', title: 'Select BORE', control: 'Right MFD, OSB 19', action: 'Press the [OSB](term:osb) beside {{SLAVE|0}}.',
      expect: 'It reads {{BORE|0}} and the {{diamond|1}} jumps up onto the aiming cross: the seeker now looks where you look.', evidence: G + ' 580, 586',
      hints: [LOS('right'), VIEW(262, 211, 306, 255)], panels: ['right-mfd', 'hmcs-view'], do: { control: 'right-mfd.osb-19', to: 'in' }, confirm: 'BORE' },
    { id: 'arm', section: 'Set up', title: 'Master arm on', control: 'MASTER ARM switch', action: 'Set the {{MASTER ARM switch|0}} to MASTER ARM.',
      expect: 'The seeker cools by itself, {{COOL|1}}, and the SMS shows {{RDY|2}}. {{ARM|3}} is on the visor. You hear the AIM-9X’s dark static.', evidence: G + ' 578, 581, 586',
      hints: ['misc.master-arm', COOL('right'), READY('right'), VIEW(95, 285, 150, 308)], panels: ['misc', 'right-mfd', 'hmcs-view', 'hud'], do: { control: 'misc.master-arm', to: 'arm' }, confirm: 'RDY' },
    { id: 'look', section: 'Shoot', title: 'Look at the bandit', control: 'Your head', action: 'Look right, over the canopy rail, and find the bandit.',
      expect: 'The {{bandit|0}} is near the cross. The symbology came with your eyes; the HUD behind you shows no seeker.', evidence: G + ' 576, 586', hints: [VIEW(348, 176, 396, 216)], panels: ['hmcs-view', 'hud'], confirm: 'Bandit in sight' },
    { id: 'aim', section: 'Shoot', title: 'Cross on the bandit', control: 'Your head', action: 'Move your head until the aiming cross and diamond are on the bandit, and hold them there.',
      expect: 'A quick rising three-note tone marks the seeker passing 30° off the nose: high off-boresight. The static changes to a chirping growl, then a steady low, scratchy tone: the seeker can track {{what is under it|0}}. Check that it is the bandit and that no friendly is near.', evidence: G + ' 578, 586–587', hints: [VIEW(256, 205, 312, 261)], panels: ['hmcs-view'], confirm: 'Good tone' },
    uncage('uncage', 'The {{diamond|1}} grows large and stays on the bandit as your head moves. The scratchy tone alternates between high and low: the high off-boresight track tone, because the bandit is more than 30° off the nose. Inside 30° it would be steady and high.', G + ' 573, 578, 587', ['hmcs-view'], [VIEW(290, 194, 346, 250)]),
    fire('The AIM-9X turns off the rail toward the bandit. The SMS steps to {{1A-9X|1}} on station 8. Keep fighting: it needs nothing from you.', G + ' 581, 587', ['right-mfd', 'hmcs-view'], [TYPE('right')], 'the alternating high and low tone'),
  ],
};

const P = NP_SHOT;
const uncued: AircraftProcedure = {
  ...base,
  id: 'procedure.dcs-f16c.aim9-uncued',
  slug: 'aim9-uncued',
  title: 'F-16C — AIM-9P: uncued shot (BORE)',
  objective: 'Fire a Sidewinder that no sensor can steer: point the jet so the bandit sits in the seeker’s view, using the radar only for the launch zone.',
  model: 'aim9-bore',
  intro: cap('AIM-9P3') + 'The radar is on the left [MFD](term:mfd) in CRM at 10 NM, the stores page on the right. Master arm is off.' + SIM,
  description: 'Illustrated DCS F-16C uncued AIM-9P3 shot: missile override, a radar track for the launch zone, the bandit’s tail in the missile reticle, uncage and fire.',
  complete: 'Missile away up the bandit’s tail',
  summary: [
    'The AIM-9P and P3 cannot be cued: the seeker stays at the nose, so you aim the whole jet.',
    'Their seekers need a tail-aspect shot.',
    'A radar track is optional. It does not move the seeker, but it gives you the launch zone.',
  ],
  sources: SRC + '; AIM-9 uncued engagement pp. 588–589.',
  steps: [
    call('The AWACS calls: “Viper 1-1, Darkstar, single group [BRAA](term:braa) 005, 4, 28 thousand, cold, hostile.”', 'One aircraft 5° right of your nose, 4 NM, at your height, flying away. It is on the radar as a {{contact|0}}, and in sight through the HUD.', ['left-mfd', 'hud'], [F(srmContact('swp'))]),
    override(['hud', 'right-mfd']),
    type('right', '2 SRM', 'The SMS shows {{2A-9NP|1}}, two AIM-9P3s, with no line-of-sight or cooling options: nothing steers this seeker and nothing needs switching on. The HUD shows {{2 SRM|2}} and the {{reticle|3}} with the diamond fixed in it.'),
    arm('right', 'The SMS shows {{RDY|1}} and the HUD {{ARM|2}}. You hear the seeker’s low growl.'),
    radarSoi,
    cursor('swp', 'The cursor is on the contact, its altitude under it.'),
    { id: 'bug', section: 'Track the bandit', title: 'Bug it, for the launch zone', control: 'TMS forward (short)', action: 'Press the {{TMS forward|0}}, briefly.',
      expect: 'The HUD puts a {{box|1}} on the bandit and draws the {{missile scale|2}}, but the {{diamond|3}} stays in the middle of the reticle. The radar steps down to its 5 NM scale. At 3.9 NM, closing slowly, the bandit is beyond RMAX1.',
      caution: 'If surprise matters, skip the radar and judge the range by eye.',
      evidence: G + ' 574, 588', hints: ['stick.tms-ud', HC(srmAt(5, 3.4)), SCALE, HC(srmAt(0, 3.2, 12))], panels: ['stick:tms', 'left-mfd', 'hud'], do: { control: 'stick.tms-ud', to: 'fwd' }, confirm: 'Launch zone shown' },
    { id: 'aim', section: 'Shoot', title: 'Bandit into the reticle', control: 'Flight controls', action: 'Turn right until the bandit sits on the diamond, heading 005°, and accelerate after it.',
      expect: 'The bandit is in the {{reticle|0}}, on the seeker, and the growl rises in pitch: it sees the engine’s heat. At 2.9 NM it is inside RMAX1, with a {{time of flight|1}} of 9 seconds: still a long shot.',
      evidence: G + ' 574, 578, 589', hints: [RETICLE, TIME], panels: ['hud', 'left-mfd'], confirm: 'Rising growl' },
    { id: 'close', section: 'Shoot', title: 'Close to the manoeuvre zone', control: 'Flight controls', action: 'Keep it on the diamond and close.',
      expect: 'At 1.5 NM the caret is between RMAX2 and RMIN2 and the {{reticle|0}} flashes.', evidence: G + ' 572, 574, 589', hints: [RETICLE, SCALE, F(srmTarget(P.close))], panels: ['hud', 'left-mfd'], confirm: 'In the manoeuvre zone' },
    uncage('uncage', 'The {{diamond|1}} grows large but stays fixed in the middle of the reticle. The seeker may now follow the bandit off the boresight, though the symbol does not show it. The tone is steady and high.', G + ' 573, 578, 589', ['hud'], [HC(srmAt(0, 3.4))]),
    fire('The SMS steps to {{1A-9NP|1}} on station 8 and the {{timer|2}} counts down to impact.', G + ' 574, 581, 589', ['right-mfd', 'hud'], [TYPE('right'), TIME]),
  ],
};

export const aim9Procedures = [radarCued, podCued, helmet, uncued];
