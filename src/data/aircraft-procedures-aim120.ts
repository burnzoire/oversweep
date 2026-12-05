// F-16C AIM-120 at more than one target: two targets (DT SAM) and several (TWS), in the radar procedures' scene.
import type { AircraftProcedure } from './aircraft-procedures';
import { fcrBox } from './cockpit/f16c/mfd-fcr';
import { shotSpot, startSpot } from './cockpit/f16c/mfd-fcr-shots';
import { hudShotSpot, hudSpotRef } from './cockpit/f16c/hud';
import { DT_SHOT, TWS_SHOT, type Moment } from './cockpit/f16c/aim120-multi-scene';
import { smsBox } from './cockpit/f16c/mfd-sms-aa';

type Step = AircraftProcedure['steps'][number];
const G = 'Eagle Dynamics pp.';
const L = (box: string) => 'left-mfd.display' + box;
const FL = (x0: number, y0: number, x1: number, y1: number) => L(fcrBox(x0, y0, x1, y1));
const FS = (x0: number, y0: number, x1: number, y1: number) => 'right-mfd.display' + smsBox(x0, y0, x1, y1);
const HR = (x0: number, y0: number, x1: number, y1: number) => 'hud.harm-cues' + hudSpotRef(x0, y0, x1, y1);
const H = (m: Moment, part: Parameters<typeof hudShotSpot>[1]) => 'hud.harm-cues' + hudShotSpot(m, part);
const AT = (m: Moment, k: Parameters<typeof shotSpot>[1], cata = false) => L(shotSpot(m, k, cata));
const START = (k: Parameters<typeof startSpot>[0], scale?: 40 | 80) => L(startSpot(k, scale));
const DATA = FL(110, 127, 560, 146), TIMER = FL(498, 440, 542, 475), SUB = FL(238, 108, 280, 127);
const SMS_COUNT = FS(470, 248, 556, 266), SMS_STATIONS = FS(105, 462, 556, 482);
const MODE = 'hud.master-mode' + hudSpotRef(420, 311, 470, 327);

const SRC = 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026): master modes and the DOG FIGHT switch pp. 558–559; AIM-120 guidance and launch modes pp. 590–592; MRM HUD and FCR symbology pp. 593–598; SMS air-to-air missile page pp. 599–600';
const SCENARIO = 'Scenario: a combat air patrol (CAP) in the Syria map. You are at 28,000 ft, 0.92 Mach, heading 360° in the NAV master mode. You carry four AIM-120B [AMRAAMs](record:aim-120) on stations 1, 3, 7 and 9 and two AIM-9s on 2 and 8. The [FCR](term:fcr) is on, in [CRM](term:crm) [RWS](term:range-while-search) at 40 NM, A6, on the left [MFD](term:mfd); the [SMS](term:sms) format is on the right MFD. Master arm is off.';
const SIM = ' The panels beside the steps are a teaching simulation, not connected to DCS: the contacts, ranges, launch zone and times are an illustration worked out for these speeds.';

const setUp = (call: string, calls: string, group: string, spots: string[]): Step[] => [
  { id: 'braa', section: 'The call', title: 'Take the call', control: 'Radio', action: call, expect: `${calls} The {{radar|0}} is still on 40 NM, so nothing shows yet.`, evidence: G + ' 268–269, 394; brevity: ATP 1-02.1/AFTTP 3-2.5 (BRAA, HOSTILE)', hints: [FL(105, 103, 556, 552)], panels: ['left-mfd'], confirm: 'Group called' },
  { id: 'msl', section: 'Set up the missiles', title: 'Select missile override', control: 'DOG FIGHT switch', action: 'Slide the {{DOG FIGHT switch|0}} on the throttle inboard, to MISSILE OVERRIDE.', expect: '[Missile override](term:missile-override) selects the AIM-120 without your hands leaving the controls. The [HUD](term:hud) shows {{4 MRM|1}}, and with nothing bugged the {{missile reticle|2}} and diamond.', evidence: G + ' 558–559, 593', hints: ['throttle.dogfight', MODE, HR(375, 10, 775, 400)], panels: ['throttle:dogfight', 'hud', 'right-mfd'], do: { control: 'throttle.dogfight', to: 'msl-ovrd' }, confirm: '4 MRM' },
  { id: 'arm', section: 'Set up the missiles', title: 'Check the SMS and arm', control: 'MASTER ARM switch', action: 'On the SMS page check {{4A120B|1}} and {{SLAVE|2}}, then set the {{MASTER ARM switch|0}} to MASTER ARM.', expect: 'Four AIM-120Bs, sent after the radar’s bugged target. With master arm on, {{RDY|3}} shows on the SMS and the radar page, and ARM in the HUD.', evidence: G + ' 599–600, 603, 605', hints: ['misc.master-arm', SMS_COUNT, FS(105, 248, 180, 266), FS(310, 248, 397, 520)], panels: ['misc', 'right-mfd', 'hud'], do: { control: 'misc.master-arm', to: 'arm' }, confirm: 'RDY' },
  { id: 'soi', section: 'Find the group', title: 'Make the FCR the SOI', control: 'DMS aft (short)', action: 'Press the {{DMS aft|0}}, briefly.', expect: 'The FCR is the [SOI](term:soi): its {{frame|1}} is drawn and the cursor switch now works the radar.', evidence: G + ' 84, 331', hints: ['stick.dms-ud', FL(105, 103, 556, 552)], panels: ['stick:dms', 'left-mfd'], do: { control: 'stick.dms-ud', to: 'aft' }, confirm: 'FCR is the SOI' },
  { id: 'range', section: 'Find the group', title: 'Step the range up', control: 'Left MFD, OSB 20 (range up)', action: 'Press the [OSB](term:osb) beside the {{up arrow|0}}.', expect: `At {{80|1}} NM ${group}`, evidence: G + ' 395, 410', hints: [FL(108, 186, 150, 212), FL(108, 212, 150, 234), ...spots], panels: ['left-mfd'], do: { control: 'left-mfd.osb-20', to: 'in' }, confirm: 'Group on the radar' },
];

const slew = (id: string, section: string, title: string, what: string, expect: string, spot: string): Step => ({
  id, section, title, control: 'RDR CURSOR/ENABLE', action: `Steer the cursor onto the {{${what}|1}} with the {{RDR CURSOR/ENABLE switch|0}}: press and drag on it like a joystick.`,
  expect, evidence: G + ' 381, 404', hints: ['throttle.cursor-ud', spot], panels: ['throttle:cursor', 'left-mfd'], confirm: 'Cursor on it',
});

const fire = (id: string, section: string, title: string, m: Moment, after: Moment, expect: string, extra: string[] = []): Step => ({
  id, section, title, control: 'Weapon release button', action: 'With the {{ASC in the ASEC|1}}, press and hold the {{weapon release button|0}} until the missile leaves the rail.',
  expect, evidence: G + ' 595–596, 598, 600, 604, 606', hints: ['stick.weapon-release', H(m, 'asec'), SMS_COUNT, H(after, 'timer'), ...extra],
  panels: ['stick:weapon-release', 'hud', 'left-mfd', 'right-mfd'], do: { control: 'stick.weapon-release', to: 'in', hold: 1000, early: 'Let go too soon: hold the button until the missile leaves the rail.' }, confirm: 'Fox 3',
});

const D = DT_SHOT;
const twoTargets: AircraftProcedure = {
  id: 'procedure.dcs-f16c.aim120-two',
  slug: 'aim120-two-targets',
  airframe: 'f-16c',
  addedAt: '2026-12-05T12:00:00Z',
  title: 'F-16C — AIM-120: two targets (DT SAM)',
  objective: 'Track a pair in DT SAM, fire an AIM-120 at the lead, step to the wingman and fire a second, then crank and support both missiles until they go active.',
  applicability: 'DCS F-16C Block 50 (circa 2007). In-simulator verification pending.',
  simVersion: 'DCS build not yet verified',
  status: 'public-preview',
  model: 'aim120-two',
  intro: SCENARIO + SIM,
  description: 'Illustrated DCS F-16C two-target AIM-120 shot: missile override, DT SAM on a pair, a shot on the primary, TMS right to the second target, a second shot, crank, and both missiles going active.',
  complete: 'Two missiles away, both active',
  summary: [
    'In [DT SAM](term:dt-sam) the radar holds two targets, and the weapon symbols follow whichever one is the primary.',
    'TMS right swaps the primary, so you fire at one, swap, steer again and fire at the other.',
    'The tail on each target shows a missile in flight to it and flashes once that missile is active.',
    'The timer under the scale follows the missile with longest to go, so support lasts until the last one is active.',
  ],
  sources: SRC + '; AIM-120 dual-target engagement pp. 603–604; the crank pp. 269–270; FCR target of interest pp. 405–406; DT SAM p. 419.',
  steps: [
    ...setUp('The AWACS calls: “Viper 1-1, Darkstar, group [BRAA](term:braa) 340, 45, 25 thousand, hot, hostile, two contacts.”', 'The group bears 340°, 20° left of your nose, 45 NM away at 25,000 ft, pointing at you.', 'the pair shows: the {{lead|2}} 45 NM out, 20° left, and its {{wingman|3}} to the right, 47 NM out.', [START('lead'), START('wing')]),
    slew('slew', 'Bug both', 'Put the cursor on the lead', 'lead', 'The cursor brackets the lead, its altitude, 25, under it.', START('lead')),
    { id: 'bug', section: 'Bug both', title: 'Bug the lead', control: 'TMS forward (short)', action: 'Press the {{TMS forward|0}}, briefly.', expect: 'The lead is the primary target of [SAM](term:situation-awareness-mode), with its {{data|1}} along the top. The {{missile scale|2}}, [ASEC](term:asec) and [ASC](term:asc) appear on the radar, and in the HUD a {{locator line|3}} points to it.', evidence: G + ' 405, 418, 593–594, 598', hints: ['stick.tms-ud', DATA, FL(480, 215, 540, 480), H(D.bugged, 'target')], panels: ['stick:tms', 'left-mfd', 'hud'], do: { control: 'stick.tms-ud', to: 'fwd' }, confirm: 'Lead bugged' },
    slew('slew-wing', 'Bug both', 'Put the cursor on the wingman', 'wingman', 'The cursor brackets the wingman, level with the lead at 25,000 ft. The lead stays bugged.', START('wing')),
    { id: 'second', section: 'Bug both', title: 'Designate the second target', control: 'TMS forward (short)', action: 'Press the {{TMS forward|0}}, briefly.', expect: 'The wingman is the secondary target: the radar is in [DT SAM](term:dt-sam). The {{ring|1}} and the data stay on the lead, the primary, and every weapon cue refers to it. The {{wingman|2}} is tracked too. The [two targets](procedure:radar-two-targets) radar procedure covers the format.', evidence: G + ' 419, 598', hints: ['stick.tms-ud', AT(D.bugged, 'lead'), START('wing')], panels: ['stick:tms', 'left-mfd'], do: { control: 'stick.tms-ud', to: 'fwd' }, confirm: 'Two targets' },
    { id: 'turn', section: 'First shot', title: 'Turn to centre the ASC', control: 'Flight controls', action: 'Turn left until the {{ASC|0}} is in the middle of the {{ASEC|1}}. Heading 347°.', expect: 'You are on the lead’s collision course. The lead is in the HUD in the {{TD box|2}} with the missile diamond on it, and closure is 943 kt. The wingman is 7° right of the nose.', evidence: G + ' 594, 604', hints: [H(D['turned-1'], 'asec'), H(D['turned-1'], 'asec'), H(D['turned-1'], 'target')], panels: ['hud', 'left-mfd'], confirm: 'ASC centred' },
    { id: 'close', section: 'First shot', title: 'Close to RPI', control: 'HUD and FCR, missile scale', action: 'Keep the ASC centred and watch the range caret come down the scale to the top of the bar.', expect: 'At 32 NM the lead is at [RPI](term:rpi), the {{ASEC|1}} is at its biggest and the ASC gives up and down steering. Under the scale, a shot now would go active with the target at {{22 NM after 39 seconds|0}}. The radar has stepped down to 40 NM on its own.', caution: 'An optional loft, 40° before RAERO or 20° before ROPT, buys range. This scenario shoots level at RPI.', evidence: G + ' 405, 594–596, 604', hints: [H(D['rpi-1'], 'timer'), H(D['rpi-1'], 'asec')], panels: ['hud', 'left-mfd'], confirm: 'At RPI' },
    fire('shoot', 'First shot', 'Fire at the lead', D['rpi-1'], D['fox-1'], '“Viper 1-1, [FOX](term:fox) 3.” The SMS steps to {{3A120B|2}}. The lead gets a {{tail|4}}: a missile is in flight to it. Under the scale the post-launch pole and {{timer|3}} follow that missile: active in 39 seconds, with the lead then 23 NM away.', [AT(D['fox-1'], 'lead')]),
    { id: 'swap', section: 'Second shot', title: 'Step to the wingman', control: 'TMS right (short)', action: 'Press the {{TMS right|0}}, briefly.', expect: 'The wingman is now the primary: the {{ring|1}}, {{data|2}} and all the weapon cues move to it, 33.7 NM out. The {{ASC|3}} is against its stop on the right. The lead keeps its tail, and the radar keeps tracking it to support the first missile.', evidence: G + ' 419, 596, 604', hints: ['stick.tms-lr', AT(D['swap-1'], 'wing'), DATA, H(D['swap-1'], 'asec')], panels: ['stick:tms', 'left-mfd', 'hud'], do: { control: 'stick.tms-lr', to: 'right' }, confirm: 'Wingman primary' },
    { id: 'turn-2', section: 'Second shot', title: 'Steer onto the wingman', control: 'Flight controls', action: 'Turn right until the {{ASC|0}} is back in the ASEC, about heading 022°, and let the wingman close to 32 NM.', expect: 'The wingman is at [RPI](term:rpi). The lead has slid out to 43° left, still inside the radar’s ±60° {{scan|1}}. Turn much further and the radar loses the first missile’s target.', evidence: G + ' 269–270, 604', hints: [H(D['rpi-2'], 'asec'), AT(D['rpi-2'], 'lead')], panels: ['hud', 'left-mfd'], confirm: 'ASC centred, at RPI' },
    fire('shoot-2', 'Second shot', 'Fire at the wingman', D['rpi-2'], D['fox-2'], '“Viper 1-1, FOX 3.” The SMS steps to {{2A120B|2}}. Both targets now carry a {{tail|4}} and {{another|5}}. The {{timer|3}} switches to the second missile, the one with longest to go: it is the missile of interest.', [AT(D['fox-2'], 'wing'), AT(D['fox-2'], 'lead')]),
    { id: 'crank', section: 'Support both', title: 'Crank', control: 'Flight controls', action: 'Turn right until the lead, the target furthest left, is 50° left of the nose, about heading 027°, and hold it there.', expect: 'The [crank](term:crank) keeps both targets inside the scan, the {{lead|0}} near its edge and the {{wingman|1}} 27° left, while you close more slowly. Both missiles still need the radar’s updates.', caution: 'With two missiles to support, the crank is set by the target nearest the edge of the scan.', evidence: G + ' 269–270, 591, 603', hints: [AT(D.cranked, 'lead'), AT(D.cranked, 'wing')], panels: ['left-mfd', 'hud'], confirm: 'Both in the scan' },
    { id: 'support', section: 'Support both', title: 'First missile active', control: 'Left MFD, FCR format', action: 'Hold the crank and watch the two tails.', expect: 'The lead’s {{tail|0}} flashes: the first missile’s own radar is active. The {{timer|1}} still counts down for the second, 10 seconds from going active, so keep supporting.', evidence: G + ' 596, 598', hints: [AT(D['first-active'], 'lead'), TIMER], panels: ['left-mfd', 'hud'], confirm: 'Lead tail flashing' },
    { id: 'active', section: 'Support both', title: 'Both missiles active', control: 'Left MFD, FCR format', action: 'Watch the radar page.', expect: 'Both tails flash. The {{timer|2}} now reads T, the seconds to the second missile’s intercept. The {{lead|0}} has an X over it: the first missile has less than 8 seconds to run. Neither needs the radar any longer, so you may turn away.', caution: 'The X marks the end of the missile’s time of flight, not a hit.', evidence: G + ' 596, 598', hints: [AT(D['all-active'], 'lead'), AT(D['all-active'], 'wing'), TIMER], panels: ['left-mfd', 'hud'], confirm: 'Both active' },
  ],
};

const T = TWS_SHOT;
const sys = (id: string, title: string, expect: string, spot: string): Step => ({
  id, section: 'Build the shoot list', title, control: 'TMS forward (short)', action: 'Press the {{TMS forward|0}}, briefly.', expect, evidence: G + ' 414–415, 605', hints: ['stick.tms-ud', spot], panels: ['stick:tms', 'left-mfd'], do: { control: 'stick.tms-ud', to: 'fwd' }, confirm: 'System track',
});
const several: AircraftProcedure = {
  id: 'procedure.dcs-f16c.aim120-tws',
  slug: 'aim120-tws',
  airframe: 'f-16c',
  addedAt: '2026-12-05T12:00:01Z',
  title: 'F-16C — AIM-120: several targets (TWS)',
  objective: 'Build a three-target shoot list in Track While Scan, fire an AIM-120 at each in turn, then crank and support the missiles until all are active.',
  applicability: 'DCS F-16C Block 50 (circa 2007). In-simulator verification pending.',
  simVersion: 'DCS build not yet verified',
  status: 'public-preview',
  model: 'aim120-tws',
  intro: SCENARIO + SIM,
  description: 'Illustrated DCS F-16C Track While Scan AIM-120 engagement of three targets: system tracks, bugging, a shot on each with TMS right between them, crank, and all three missiles going active.',
  complete: 'Three missiles away, all active',
  summary: [
    'A target has to be a [system track](term:system-track) before it can be bugged and shot: promote each one first.',
    'Fire at the bugged target, press TMS right for the next, steer, and fire again.',
    'With a bug the radar searches only ±25° about it, so keep every target you are supporting inside that.',
    'TWS tracks are estimates between scans. A target that manoeuvres hard can drop out and leave its missile without updates.',
  ],
  sources: SRC + '; AIM-120 multi-target engagement pp. 605–606; the crank pp. 269–270; TWS pp. 413–416.',
  steps: [
    ...setUp('The AWACS calls: “Viper 1-1, Darkstar, group [BRAA](term:braa) 340, 45, 25 thousand, hot, hostile, three contacts.”', 'The nearest bears 340°, 20° left of your nose, 45 NM away at 25,000 ft, pointing at you.', 'the group shows: the {{lead|2}} 45 NM out, its {{wingman|3}} to the right at 47, and a {{third|4}} between them in trail at 50.', [START('lead'), START('wing'), START('trail')]),
    { id: 'mode', section: 'Build the shoot list', title: 'Select TWS', control: 'Left MFD, OSB 2 (sub-mode)', action: 'Press the [OSB](term:osb) above {{RWS|0}} twice, one press at a time.', expect: 'The first press gives VSR, the second {{TWS|0}}, [track while scan](term:track-while-scan). The [TWS procedure](procedure:radar-tws) covers the format step by step.', evidence: G + ' 409, 413, 605', hints: [SUB], panels: ['left-mfd'], do: { control: 'left-mfd.osb-2', to: 'in', times: 2 }, confirm: 'TWS' },
    { id: 'tracks', section: 'Build the shoot list', title: 'Let the tracks form', control: 'Left MFD, FCR format', action: 'Wait through a few scans.', expect: 'The three contacts become yellow track targets: {{lead|0}}, {{wingman|1}} and {{third|2}}, each turned to its course with its altitude under it.', evidence: G + ' 404, 414, 605', hints: [START('lead'), START('wing'), START('trail')], panels: ['left-mfd'], confirm: 'Three tracks' },
    slew('slew', 'Build the shoot list', 'Put the cursor on the lead', 'lead’s track', 'The cursor brackets the lead’s track.', START('lead')),
    sys('sys-lead', 'Promote the lead', 'The {{lead|1}} turns white, a [system track](term:system-track), and the radar narrows to A2, three bars, about the cursor.', START('lead')),
    slew('slew-wing', 'Build the shoot list', 'Move to the wingman', 'wingman’s track', 'The cursor is on an ordinary track, so the scan widens again.', START('wing')),
    sys('sys-wing', 'Promote the wingman', 'The {{wingman|1}} turns white.', START('wing')),
    slew('slew-trail', 'Build the shoot list', 'Move to the third', 'third track', 'The cursor brackets the contact in trail.', START('trail')),
    sys('sys-trail', 'Promote the third', 'The {{third|1}} turns white: all three are on the shoot list.', START('trail')),
    { id: 'bug', section: 'First shot', title: 'Bug the closest', control: 'TMS right (short)', action: 'Press the {{TMS right|0}}, briefly.', expect: 'With no bug, TMS right bugs the closest system track: the {{lead|1}}. Its {{data|2}} runs along the top, the {{missile scale|3}}, ASEC and ASC appear, and the scan is now ±25° about it, which takes in the other two.', evidence: G + ' 415–416, 598, 605', hints: ['stick.tms-lr', AT(T.bugged, 'lead'), DATA, FL(480, 215, 540, 480)], panels: ['stick:tms', 'left-mfd', 'hud'], do: { control: 'stick.tms-lr', to: 'right' }, confirm: 'Lead bugged' },
    { id: 'turn', section: 'First shot', title: 'Turn to centre the ASC', control: 'Flight controls', action: 'Turn left until the {{ASC|0}} is in the middle of the ASEC. Heading 347°.', expect: 'You are on the lead’s collision course, closing at 943 kt, with the lead in the {{TD box|1}} in the HUD.', evidence: G + ' 594, 606', hints: [H(T['turned-1'], 'asec'), H(T['turned-1'], 'target')], panels: ['hud', 'left-mfd'], confirm: 'ASC centred' },
    { id: 'close', section: 'First shot', title: 'Close to RPI', control: 'HUD and FCR, missile scale', action: 'Keep the ASC centred and watch the range caret come down the scale to the top of the bar.', expect: 'At 32 NM the {{ASEC|0}} is at its biggest and the radar has stepped down to 40 NM.', evidence: G + ' 405, 594–596, 606', hints: [H(T['rpi-1'], 'asec')], panels: ['hud', 'left-mfd'], confirm: 'At RPI' },
    fire('shoot', 'First shot', 'Fire at the lead', T['rpi-1'], T['fox-1'], '“Viper 1-1, [FOX](term:fox) 3.” The SMS steps to {{3A120B|2}}, the lead gets a {{tail|4}}, and the {{timer|3}} starts: active in 39 seconds.', [AT(T['fox-1'], 'lead')]),
    { id: 'step', section: 'Second shot', title: 'Step to the wingman', control: 'TMS right (short)', action: 'Press the {{TMS right|0}}, briefly.', expect: 'The bug steps to the next system track, the {{wingman|1}}, 33.7 NM out. The {{ASC|2}} is against its stop on the right.', evidence: G + ' 416, 606', hints: ['stick.tms-lr', AT(T['swap-1'], 'wing'), H(T['swap-1'], 'asec')], panels: ['stick:tms', 'left-mfd', 'hud'], do: { control: 'stick.tms-lr', to: 'right' }, confirm: 'Wingman bugged' },
    { id: 'turn-2', section: 'Second shot', title: 'Steer onto the wingman', control: 'Flight controls', action: 'Turn right until the {{ASC|0}} is back in the ASEC, about heading 022°, with the wingman at 32 NM.', expect: 'The wingman is at RPI. The {{lead|1}} and the third are still inside the narrow scan about it.', evidence: G + ' 415, 606', hints: [H(T['rpi-2'], 'asec'), AT(T['rpi-2'], 'lead')], panels: ['hud', 'left-mfd'], confirm: 'ASC centred, at RPI' },
    fire('shoot-2', 'Second shot', 'Fire at the wingman', T['rpi-2'], T['fox-2'], '“Viper 1-1, FOX 3.” The SMS steps to {{2A120B|2}}, the wingman gets a {{tail|4}}, and the {{timer|3}} switches to this missile, the one with longest to go.', [AT(T['fox-2'], 'wing')]),
    { id: 'step-2', section: 'Third shot', title: 'Step to the third', control: 'TMS right (short)', action: 'Press the {{TMS right|0}}, briefly.', expect: 'The bug steps on to the {{third|1}}, 33.8 NM out, and the {{ASC|2}} swings to the left stop.', evidence: G + ' 416, 606', hints: ['stick.tms-lr', AT(T['swap-2'], 'trail'), H(T['swap-2'], 'asec')], panels: ['stick:tms', 'left-mfd', 'hud'], do: { control: 'stick.tms-lr', to: 'right' }, confirm: 'Third bugged' },
    { id: 'turn-3', section: 'Third shot', title: 'Steer onto the third', control: 'Flight controls', action: 'Turn left until the {{ASC|0}} is back in the ASEC, about heading 003°, with the target at 32 NM.', expect: 'The third is at RPI, with the lead 25° left and the wingman nearly on the nose.', evidence: G + ' 606', hints: [H(T['rpi-3'], 'asec')], panels: ['hud', 'left-mfd'], confirm: 'ASC centred, at RPI' },
    fire('shoot-3', 'Third shot', 'Fire at the third', T['rpi-3'], T['fox-3'], '“Viper 1-1, FOX 3.” The SMS steps to {{1A120B|2}}, all three targets carry a tail, the newest on the {{third|4}}, and the {{timer|3}} follows the newest missile.', [AT(T['fox-3'], 'trail')]),
    { id: 'crank', section: 'Support them', title: 'Crank', control: 'Flight controls', action: 'Turn right until the lead is 50° left of the nose, about heading 026°, and hold it there.', expect: 'All three are inside the scan, the {{lead|0}} furthest left at 50°, the third 37° left and the wingman 25° left.', caution: 'The scan is still centred on the bugged third target. A crank that carries any target outside it stops the updates to that missile.', evidence: G + ' 269–270, 415, 605', hints: [AT(T.cranked, 'lead')], panels: ['left-mfd', 'hud'], confirm: 'All three in the scan' },
    { id: 'support', section: 'Support them', title: 'First missile active', control: 'Left MFD, FCR format', action: 'Hold the crank and watch the tails.', expect: 'The lead’s {{tail|0}} flashes: the first missile is active. The {{timer|1}} counts down for the last missile fired.', evidence: G + ' 596, 598', hints: [AT(T['first-active'], 'lead'), TIMER], panels: ['left-mfd', 'hud'], confirm: 'Lead tail flashing' },
    { id: 'active', section: 'Support them', title: 'All missiles active', control: 'Left MFD, FCR format', action: 'Watch the radar page.', expect: 'Every tail flashes and the {{timer|2}} reads T. The {{lead’s X|0}} flashes, its missile’s flight time over, and the {{wingman|1}} has an X: less than 8 seconds to run. No missile needs the radar any longer.', caution: 'The X marks the end of a missile’s time of flight, not a hit.', evidence: G + ' 596, 598', hints: [AT(T['all-active'], 'lead'), AT(T['all-active'], 'wing'), TIMER], panels: ['left-mfd', 'hud'], confirm: 'All active' },
  ],
};

export const aim120MultiProcedures = [twoTargets, several];
