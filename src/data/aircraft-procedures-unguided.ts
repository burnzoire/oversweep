// F-16C unguided bomb deliveries: CCIP, CCRP, the offset (VRP) pop-up and the loft (toss). The HUD and SMS pictures are drawn by the shared panels; the cues are in cockpit/f16c/hud.ts.
import type { AircraftProcedure } from './aircraft-procedures';
import { hadSpot } from './cockpit/f16c/mfd-had';
import { hudSpotRef } from './cockpit/f16c/hud';

const G = 'Eagle Dynamics pp.';
const L = (x0: number, y0: number, x1: number, y1: number) => 'left-mfd.display' + hadSpot(x0, y0, x1, y1);
const HC = (x0: number, y0: number, x1: number, y1: number) => 'hud.harm-cues' + hudSpotRef(x0, y0, x1, y1);
const SL = HC(626, 56, 648, 424), CUE = HC(626, 56, 648, 78);
const SLP = HC(572, 56, 606, 424);
const BFL = HC(569, 160, 581, 400), PUAC = HC(587, 185, 613, 205), TDC = HC(565, 404, 585, 416), TDB = HC(618, 258, 656, 294);
const WEAPON = L(500, 170, 556, 198), PROFILE = L(500, 240, 556, 276), FUZE = L(108, 320, 166, 350), SGL = L(500, 320, 556, 350), RS = L(500, 398, 556, 430), RP = L(500, 476, 556, 508);
const APPLICABILITY = 'DCS F-16C Block 50 (circa 2007) carrying two unguided bombs on stations 3 and 7; official guide edition 16 August 2026. In-simulator verification pending.';
const SIM = 'The panels beside the steps are a teaching simulation, not connected to DCS: the terrain, ranges, speeds and angles are illustrative, and the HUD picture holds still while you read each step except in the playbacks.';

const smsCheck = (model: 'm82' | 'm82a') => {
  const air = model === 'm82a', weapon = air ? 'M82AIR' : 'MK82';
  return {
    id: 'sms-check', section: 'Set up the attack', title: 'Check the bomb page', control: 'Left MFD, SMS',
    action: 'Look at the {{weapon|0}}, {{profile|1}}, {{fuze option|2}}, {{single or pair setting|3}}, {{release interval|4}} and {{release pulses|5}} on the [SMS](term:sms) page.',
    expect: `${weapon} is selected, two bombs. PROF1 holds the profile’s settings; here NSTL (nose and tail fuzes), SGL (one bomb at a time), a 50 ft release interval and one release pulse, as an example (the guide does not give the defaults). Press the OSB beside any of them to change it; the jet keeps what you set in the profile.`,
    caution: air
      ? 'The Mk-82 AIR drops retarded, its ballute opening to slow it, when the fuze option is nose and tail or tail; with nose only it drops as a slick. Retarded is what lets a low release get away from its own blast. PAIR would drop stations 3 and 7 together; the interval does nothing while a single bomb or pair goes.'
      : 'PAIR would drop stations 3 and 7 together. The interval (10 to 999 ft) spaces a ripple and does nothing while one bomb or pair is released at a time; the pulses are how many bombs or pairs come off at one press (a setting of 4 is a ripple). Changes are kept for later in the profile selected.',
    evidence: G + ' 617–622', hints: [WEAPON, PROFILE, FUZE, SGL, RS, RP], panels: ['left-mfd'], confirm: `${weapon}, NSTL, SGL`,
  };
};

const aG = (weapon: string) => ({
  id: 'a-g', section: 'Set up the attack', title: 'Select air-to-ground', control: 'ICP, A-G',
  action: 'Press the A-G button on the [ICP](term:icp).',
  expect: `The air-to-ground master mode is selected and the [HUD](term:hud) shows the delivery sub-mode last used, {{CCIP|0}}. With bombs loaded the [SMS](term:sms) page is the A-G page: {{2${weapon}|1}}, two bombs.`,
  evidence: G + ' 99, 618', hints: ['hud.master-mode', L(500, 170, 556, 198)], panels: ['icp', 'hud', 'left-mfd'], do: { control: 'icp.a-g', to: 'in' }, confirm: `A-G, CCIP, 2${weapon}`,
});

const ccrpModeStep = (expect: string) => ({ ...ccrpMode, expect, hints: ['stick.msl-step', L(230, 100, 290, 132) + ',hud.master-mode', SLP, SLP] });
const ccrpMode = {
  id: 'sub-mode', section: 'Set up the attack', title: 'Select CCRP', control: 'Missile step button',
  action: 'Press the {{missile step button|0}} on the stick to step the delivery sub-mode from CCIP to CCRP.',
  expect: 'The [SMS](term:sms) page and the [HUD](term:hud) show {{CCRP|1}}: the jet computes the release point for you from a target it is steered to. On the HUD the {{steering line|2}}, with the solution cue at its top, shows 2.4° right of the flight path marker, and the {{target designator box|3}} sits over the target, ahead and below the horizon. When the target drops off the bottom of the glass, a target locator line from the boresight cross points to it instead, with its angle off the nose rounded to the nearest 10°.',
  caution: 'You can also press OSB 2 to open the sub-mode list and pick CCRP. CCRP needs a target to build its solution from: the selected steerpoint, here 4, until you designate another. The sub-modes in the guide’s list are CCIP, CCRP, DTOS, LADD and MAN.',
  evidence: G + ' 619–620, 628', hints: ['stick.msl-step', L(230, 100, 290, 132) + ',hud.master-mode', SL, TDB], panels: ['stick:msl-step', 'left-mfd', 'hud'],
  do: { control: 'stick.msl-step', to: 'in' }, confirm: 'CCRP, steering line on the HUD',
};

const masterArm = (arm: string) => ({
  id: 'master-arm', section: 'Arm', title: 'Master arm to ARM', control: 'MISC panel, MASTER ARM',
  action: 'On the MISC panel (instrument panel, upper left), set the MASTER ARM switch up to ARM.',
  expect: 'The [HUD](term:hud) shows {{ARM|0}} and the [SMS](term:sms) page {{RDY|1}}: a weapon can now be released.',
  caution: arm, evidence: G + ' 47, 91, 624, 628', hints: ['hud.master-arm', L(300, 495, 365, 525)], panels: ['misc', 'hud', 'left-mfd'],
  do: { control: 'misc.master-arm', to: 'arm' }, confirm: 'ARM, RDY',
});

const safe = (remaining: string) => ({
  id: 'safe', section: 'Make safe', title: 'Switches back', control: 'MISC panel; ICP, A-G',
  action: 'Set MASTER ARM to OFF, then press A-G on the [ICP](term:icp) to go back to NAV.',
  expect: `The [HUD](term:hud) is back in {{NAV|0}} and shows no master arm status. ${remaining}`,
  evidence: G + ' 47, 99', hints: ['hud.master-mode'], panels: ['misc', 'icp', 'hud'],
  do: { control: 'misc.master-arm', to: 'off' }, also: [{ control: 'icp.a-g', to: 'in' }], confirm: 'NAV, master arm off',
});

const hold = (extra: string) => ({
  id: 'hold', section: 'Release', title: 'Press and hold the release button', control: 'Weapon release button',
  action: 'When the solution cue starts down the line, about 10 seconds before the release, press and hold the {{weapon release button|0}} on the stick.',
  expect: 'The jet has your consent to release. The {{cue|1}} is at the top of the line and the time to release counts down at the lower right of the HUD.',
  caution: extra, evidence: G + ' 629–630', hints: ['stick.weapon-release', CUE], panels: ['stick:weapon-release', 'hud'], do: { control: 'stick.weapon-release', to: 'in' },
});

const steer = (alt: string) => ({
  id: 'steer', section: 'Fly the run-in', title: 'Fly the marker onto the line', control: 'Stick',
  action: 'Bank right to bring the flight path marker toward the steering line, hold the bank while the line closes, then roll the wings level as the marker reaches it.',
  expect: 'The horizon tilts as you bank, and the line closes on the marker while the time to release runs down. Level the wings just as the line reaches the marker and keep it there: it aligns the jet with the target even though the target is out of sight.',
  caution: alt, evidence: G + ' 629', panels: ['hud'], confirm: 'Marker on the line',
});

const ccrpLook = (what: string) => ({
  id: 'ccrp-look', section: 'Fly the run-in', title: 'Read the CCRP cues', control: 'HUD',
  action: 'Look at the {{steering line|0}}, the {{solution cue|1}} at its top, the {{target designator box|2}}, the {{time to release|3}} and the {{pull-up anticipation cue|4}}.',
  expect: `The steering line is 2.4° right of the {{flight path marker|5}}. The solution cue sits at the top of the line and falls down it in the last 10 seconds before release; the bombs come off when it reaches the marker. As the target slides down the glass the box leaves it and a target locator line takes over. ${what}`,
  caution: 'Watch the pull-up anticipation cue, the dash below the marker: it climbs toward the marker as the jet loses altitude, and a bomb released with the marker below it will not have time to arm and will be a dud.',
  evidence: G + ' 628–629', hints: [SL, CUE, TDB, 'hud.ttg', PUAC, 'hud.flight-path-marker'], panels: ['hud'], confirm: 'Steering line, cue and time to release',
});

const releaseStep = (title: string, expect: string, caution: string, id = 'release') => ({
  id, section: 'Release', title, control: 'Weapon release button, stick', action: 'Keep holding the release button and the marker on the line.',
  expect, caution, evidence: G + ' 630', hints: [WEAPON], panels: ['stick:weapon-release', 'hud', 'left-mfd'], confirm: 'One bomb left',
});

const ccip: AircraftProcedure = {
  id: 'procedure.dcs-f16c.unguided-ccip',
  slug: 'unguided-ccip',
  airframe: 'f-16c',
  addedAt: '2026-12-01T07:00:00Z',
  title: 'F-16C — Unguided bombs: CCIP',
  objective: 'Set up the SMS and the HUD for a CCIP drop, fly the pipper up the bomb fall line onto a truck, release, then use the post-designate technique when the pipper is below the glass.',
  applicability: APPLICABILITY,
  simVersion: 'DCS build not yet verified',
  status: 'public-preview',
  model: 'unguided-ccip',
  intro: `Scenario: a daytime attack on a truck parked by a road in the Syria map. You have rolled in at about 6,400 ft (4,900 ft above the ground) in a 30° dive at 450 knots on a 090° heading, about 1.6 NM short of the truck, with the INS aligned. The jet carries two Mk-82 low-drag bombs on stations 3 and 7. The left [MFD](term:mfd) is on the [SMS](term:sms) page, the master arm switch is OFF and nothing is designated: CCIP needs no designation, only your eye. ${SIM}`,
  description: 'Illustrated DCS F-16C unguided bomb delivery in CCIP: A-G and the SMS bomb page, master arm, the bomb fall line, pipper and pull-up anticipation cue, flying the pipper onto the target, release, and the post-designate technique.',
  complete: 'CCIP delivered: one bomb dropped with the pipper on the truck, a second with the post-designate technique, and the jet is safe again',
  summary: [
    'CCIP shows where a bomb would land if released now: put the pipper on the target and press the release button.',
    'The pipper climbs the bomb fall line toward the flight path marker as you close; keep the marker above the pull-up anticipation cue or the bomb will be a dud.',
    'With the time delay cue showing, the pipper is off the glass: place it over the target anyway and hold the release button to designate, and the jet flies you in CCRP style.',
  ],
  next: 'unguided-ccrp',
  sources: 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026): “Unguided Bombs” and the Mk-82 and Mk-82 AIR p. 617; “Unguided/Laser Guided Bombs SMS Page” pp. 618–622; “Unguided Bombs CCIP Attack” pp. 623–626; “Unguided Bombs CCIP Attack (Post-Designate)” pp. 626–627; CCRP symbology pp. 628–630; MISC panel p. 47; HUD master arm p. 91; HOTAS pp. 83–87; master modes p. 99.',
  steps: [
    aG('MK82'),
    smsCheck('m82'),
    masterArm('Arm only when you are ready to employ weapons. A laser ranging update from the targeting pod can improve the solution when a pod is carried and LASER ARM is set; none is fitted here.'),
    { id: 'ccip-look', section: 'Find the target', title: 'Read the CCIP symbols', control: 'HUD',
      action: 'Look at the {{bomb fall line|0}} down from the flight path marker, the {{time delay cue|1}} across it near the bottom of the glass, and the {{pull-up anticipation cue|2}} under the marker.',
      expect: 'The bombs would land where the pipper is, along the bomb fall line from the {{flight path marker|3}}. The time delay cue means that point is below the HUD’s field of view: the pipper is not drawn and no bomb should be released on it.',
      caution: 'The pull-up anticipation cue shows the altitude the bomb needs to arm, or the altitude to start a pull-up, whichever is more urgent. It moves up toward the marker as the jet loses altitude.',
      evidence: G + ' 623–625', hints: [BFL, TDC, PUAC, 'hud.flight-path-marker'], panels: ['hud'], confirm: 'Time delay cue, no pipper' },
    { id: 'dive', section: 'Find the target', title: 'Hold the dive until the pipper is on the glass', control: 'Stick',
      action: 'Hold the dive toward the truck until the {{time delay cue|0}} goes and the pipper appears on the bomb fall line.',
      expect: 'The time delay cue is gone: the pipper is inside the HUD’s field of view, and where it is, the bombs would land if released now. The truck is farther up the line, beyond the pipper: place the flight path marker ahead of the target and the pipper just short of it.',
      caution: 'Do not release yet: the pipper is short of the target.', evidence: G + ' 624', hints: [TDC], panels: ['hud'], confirm: 'Pipper on the glass, short of the target' },
    { id: 'track', section: 'Fly the pipper', title: 'Let the pipper climb the line onto the target', control: 'Stick',
      action: 'Fly the bomb fall line over the target and let the pipper track straight up the line as the range closes.',
      expect: 'The truck moves down the glass as you close while the pipper climbs the line to meet it. Keep the line over the target with small corrections: the pipper is where the bombs would land.',
      caution: 'Wind and a changing dive angle move the pipper too; correct with the stick, not by releasing early.', evidence: G + ' 624', panels: ['hud'], confirm: 'Pipper on the truck' },
    { id: 'puac', section: 'Fly the pipper', title: 'Check the pull-up anticipation cue', control: 'HUD',
      action: 'Look at the {{pull-up anticipation cue|0}}: it must not be above the {{flight path marker|1}}.',
      expect: 'The pull-up anticipation cue is well below the marker: there is room for the bomb to arm and for you to pull out after the release.',
      caution: 'Releasing a bomb with the marker below the cue does not give it time to arm and results in a dud. If the cue reaches the marker, pull up.',
      evidence: G + ' 625', hints: [PUAC, 'hud.flight-path-marker'], panels: ['hud'], confirm: 'Marker above the cue' },
    { id: 'release', section: 'Release', title: 'Press the release button', control: 'Weapon release button',
      action: 'With the pipper over the target, press and hold the {{weapon release button|0}} on the stick.',
      expect: 'The bomb comes off station 3 and the [SMS](term:sms) page shows {{1MK82|1}}, with station 7 next. The flight path marker flashes after the release.',
      caution: 'Hold the button long enough for all the weapons to come off. With a ripple the pipper is the middle of the stick.',
      evidence: G + ' 625', hints: ['stick.weapon-release', WEAPON], panels: ['stick:weapon-release', 'hud', 'left-mfd'], do: { control: 'stick.weapon-release', to: 'in' }, confirm: 'One bomb away' },
    { id: 'pull-up', section: 'Release', title: 'Pull up and break away', control: 'Stick',
      action: 'Pull up at once and take evasive action.',
      expect: 'The jet levels out and banks away from the target. One Mk-82 is still on station 7.',
      caution: 'Fly away immediately: a bomb dropped low and slick can bring its own fragments up to you, and the target may be shooting back.',
      evidence: G + ' 626', panels: ['hud', 'left-mfd'], confirm: 'Clear of the target' },
    { id: 'pd-tdc', section: 'Post-designate CCIP', title: 'The pipper is off the glass', control: 'HUD',
      action: 'On a second pass, from a shallow dive, the {{time delay cue|0}} stays on the bomb fall line: the impact point is below the glass. Place the pipper over the target anyway.',
      expect: 'The target cannot be seen in the HUD, but the fire control computer still computes the pipper’s position from the bomb fall line. Put the flight path marker where you want the pipper’s ground point to be, and use the {{bomb fall line|1}} to line up.',
      caution: 'This is the second CCIP technique: it is for attacks from a shallow dive angle or a high altitude, where the target cannot be inside the HUD’s field of view at the release.',
      evidence: G + ' 626', hints: [TDC, BFL], panels: ['hud', 'left-mfd'], confirm: 'Time delay cue, bomb fall line over the target' },
    { id: 'pd-hold', section: 'Post-designate CCIP', title: 'Press and hold to designate', control: 'Weapon release button',
      action: 'Press and hold the {{weapon release button|0}}.',
      expect: 'The spot under the pipper is designated as the target and the HUD changes to {{CCRP symbols|1}}: the steering line, the solution cue at its top and the time to release. Keep the flight path marker aligned with the steering line; it points the jet at the target even though the target is out of sight.',
      caution: 'Keep the button held until after the solution cue passes the marker. Release it early and the bomb stays on.',
      evidence: G + ' 626–627', hints: ['stick.weapon-release', SL], panels: ['stick:weapon-release', 'hud'], do: { control: 'stick.weapon-release', to: 'in' } },
    { id: 'pd-release', section: 'Post-designate CCIP', title: 'Hold until the bomb goes', control: 'Weapon release button, stick',
      action: 'Keep holding the release button and the marker on the line.',
      expect: 'The solution cue falls down the line, and the bomb comes off station 7 when it passes the marker. The flight path marker flashes after the release.',
      caution: 'Hold the button long enough for all the weapons to come off. Pull up at once and take evasive action.',
      evidence: G + ' 627', panels: ['stick:weapon-release', 'hud', 'left-mfd'], confirm: 'Both bombs away' },
    { id: 'pd-pull-up', section: 'Post-designate CCIP', title: 'Pull up and break away', control: 'Stick',
      action: 'Pull up at once and take evasive action.', expect: 'The jet levels out and banks away from the target; the bomb has gone to the spot you designated.',
      caution: 'Fly away immediately to avoid the bomb’s fragments and enemy fire.', evidence: G + ' 627', panels: ['hud', 'left-mfd'], confirm: 'Clear of the target' },
    safe('Both bombs are away.'),
  ],
};

const ccrp: AircraftProcedure = {
  id: 'procedure.dcs-f16c.unguided-ccrp',
  slug: 'unguided-ccrp',
  airframe: 'f-16c',
  addedAt: '2026-12-01T07:00:00Z',
  title: 'F-16C — Unguided bombs: CCRP',
  objective: 'Set up the SMS for a CCRP drop on a steerpoint, steer the flight path marker onto the steering line, hold the release button, and let the jet release the bombs at the computed point.',
  applicability: APPLICABILITY,
  simVersion: 'DCS build not yet verified',
  status: 'public-preview',
  model: 'unguided-ccrp',
  intro: `Scenario: a daytime attack on a fictional ammunition store in the Syria map. Steerpoint 4, the target, was set before flight. You are level at 4,500 ft (3,000 ft above the ground) at 450 knots on a 030° track, about 5.8 NM short of the target, in the NAV master mode with the INS aligned. The jet carries two Mk-82 low-drag bombs on stations 3 and 7. The left [MFD](term:mfd) is on the [SMS](term:sms) page (the guide puts it on the right MFD; either works) and the master arm switch is OFF. ${SIM}`,
  description: 'Illustrated DCS F-16C unguided bomb delivery in CCRP: A-G, the CCRP sub-mode and the SMS bomb page, master arm, the steering line, solution cue and time to release, flying the marker onto the line, press and hold, and the automatic release.',
  complete: 'CCRP delivered: the bomb has come off at the computed release point and the jet is safe again',
  summary: [
    'CCRP computes the release point for a designated target, here the selected steerpoint, and releases the bombs for you.',
    'Fly the flight path marker onto the steering line, press and hold the release button when the solution cue starts down, and keep both until the bombs come off.',
    'A bomb released with the marker below the pull-up anticipation cue is a dud.',
  ],
  next: 'unguided-popup',
  sources: 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026): “Unguided/Laser Guided Bombs SMS Page” pp. 618–622; “Unguided Bombs CCRP Attack” pp. 628–630; MISC panel p. 47; HUD master arm p. 91; HOTAS pp. 83–87; master modes p. 99.',
  steps: [
    aG('MK82'),
    ccrpMode,
    smsCheck('m82'),
    masterArm('Arm only when you are ready to employ weapons. Laser ranging from a targeting pod, if carried, would improve the solution; none is fitted here.'),
    { id: 'target', section: 'Designate', title: 'Check the target', control: 'HUD',
      action: 'Look at the {{target designator box|0}}: it is over the target, ahead and below the horizon.',
      expect: 'CCRP builds its solution from the selected steerpoint, 4, because nothing else is designated. The jet’s steering is toward it: the {{steering line|1}} shows how far to turn.',
      caution: 'To use a different target, designate it with the targeting pod, or slew the target designator box in the HUD or the pod’s crosshairs with the RDR CURSOR/ENABLE switch to update its position.',
      evidence: G + ' 628–629', hints: [TDB, SL], panels: ['hud'], confirm: 'Steering to steerpoint 4' },
    ccrpLook('The pod is not used here; the jet is steering to the steerpoint.'),
    steer('Roll out early: a bank held until the line is on the marker overshoots it.'),
    hold('Keep holding the button until after the cue passes the marker. Release it early and the bombs stay on.'),
    releaseStep('Hold the marker on the line until the bomb goes', 'The cue falls to the marker and the bomb comes off station 3, singly. The [SMS](term:sms) page now shows {{1MK82|0}}, with station 7 next.', 'Hold the button long enough for all the weapons to come off. The flight path marker flashes after the release.'),
    { id: 'pull-up', section: 'Release', title: 'Pull up and break away', control: 'Stick',
      action: 'Pull up at once and take evasive action.', expect: 'The jet levels out and banks away from the target; the bomb falls to the point the computer chose.',
      caution: 'Fly away immediately to avoid the bomb’s fragments and enemy fire.', evidence: G + ' 630', panels: ['hud'], confirm: 'Clear of the target' },
    safe('One bomb is still on station 7.'),
  ],
};

const popup: AircraftProcedure = {
  id: 'procedure.dcs-f16c.unguided-popup',
  slug: 'unguided-popup',
  airframe: 'f-16c',
  addedAt: '2026-12-01T07:00:00Z',
  title: 'F-16C — Unguided bombs: offset pop-up',
  objective: 'Fly a low-level run-in to a pre-planned pull-up point, correct the HUD symbols over a visual reference point, pop up, pull down onto the target and release in a dive with CCRP.',
  applicability: APPLICABILITY,
  simVersion: 'DCS build not yet verified',
  status: 'public-preview',
  model: 'unguided-popup',
  intro: `Scenario: a daytime attack on a fictional fuel depot in the Syria map, hidden behind a ridge. Steerpoint 4 is the target. The visual reference point (VRP), a road junction short of the ridge, a pull-up point (PUP) and an offset aimpoint (OA1), a hilltop that marks the pull-down point, were planned before flight on the TGT-TO-VRP and TGT-TO-PUP DED pages and the DEST OA1 page, with VRP and PUP enabled. You are at 1,500 ft (500 ft above the ground) at 480 knots on a 090° heading, in the NAV master mode with the INS aligned. The jet carries two Mk-82 AIR retarded bombs on stations 3 and 7. The master arm is OFF. ${SIM} The pull-up and pull-down are shown by what the HUD shows at each stage, not flown.`,
  description: 'Illustrated DCS F-16C offset pop-up attack with unguided retarded bombs: CCRP and the VRP and PUP sighting symbols, overflying the reference point, the pull-up point, the apex, pull-down onto the target and the release.',
  complete: 'Pop-up delivered: the retarded bomb was released in the dive and the jet has pulled off and made safe',
  summary: [
    'A pop-up from low altitude gives you time to see the target; the pull-up point tells you where to start it.',
    'Overfly the visual reference point and press TMS forward (short) to shift the target, pull-up point and offset aimpoints so that the HUD symbols match the ground.',
    'The jet still releases in CCRP: keep the marker on the steering line and the release button held.',
  ],
  next: 'unguided-toss',
  sources: 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026): “Low Altitude Pop-Up Dive Bombing” p. 288 (Air-to-Ground tactics); sighting points and offset aimpoints pp. 342–344; VRP and VIP sighting modes, the TGT-TO-VRP and TGT-TO-PUP DED pages and designating the RP by overflight pp. 344–350; “Unguided Bombs CCRP Attack” pp. 628–630; Mk-82 AIR p. 617; SMS page pp. 618–622; MISC panel p. 47; HOTAS pp. 83–87; master modes p. 99.',
  steps: [
    aG('M82AIR'),
    { ...ccrpModeStep('The [SMS](term:sms) page and the [HUD](term:hud) show {{CCRP|1}}: the jet computes the release point for you from a target it is steered to. On the HUD the {{steering line|2}}, with the solution cue at its top, shows a little right of the flight path marker.'), caution: 'VRP sighting mode is used with a pre-planned sub-mode such as CCRP. You can also press OSB 2 to open the sub-mode list. The jet is steered to the target steerpoint, 4, because it is selected.' },
    smsCheck('m82a'),
    masterArm('Arm only when you are ready to employ weapons.'),
    { id: 'vrp-look', section: 'Run in', title: 'Read the pop-up symbols', control: 'HUD',
      action: 'Look at the pull-up point circle and the offset aimpoint triangle on the HUD, and the {{steering line|0}} toward the target.',
      expect: 'With VRP sighting mode on, all the sighting point symbols and the pull-up point show on the HUD, whichever one is selected. The circle is where to start the pop-up; the triangle is the offset aimpoint, here marking the pull-down point. The jet is steering you to the target, 4.',
      caution: 'If the circle is outside the HUD’s field of view it is drawn on the edge of the HUD symbology with a mark over it; it is not drawn at all only when the PUP is not enabled.',
      evidence: G + ' 344–346', hints: [SLP], panels: ['hud'], confirm: 'Circle, triangle and steering line' },
    { id: 'rp-overfly', section: 'Run in', title: 'Overfly the reference point and designate it', control: 'TMS forward (short)',
      action: 'Fly the flight path marker over the road junction and press the {{TMS forward|0}}, briefly, as you pass over it.',
      expect: 'The VRP cursor is slewed to put the reference point directly below the jet, which moves the target steerpoint, the pull-up point and the offset aimpoint by the same amount in the same direction. The HUD symbols now sit on the ground features they stand for, and the sighting point goes to the target.',
      caution: 'Without an overfly, correct the symbols by slewing with the RDR CURSOR/ENABLE switch while the HUD, FCR or pod is the sensor of interest.',
      evidence: G + ' 345, 349', hints: ['stick.tms-ud'], panels: ['stick:tms', 'hud'], do: { control: 'stick.tms-ud', to: 'fwd' }, confirm: 'Symbols aligned' },
    { id: 'to-pup', section: 'Run in', title: 'Fly to the pull-up point', control: 'Stick',
      action: 'Stay low and fly the marker along the steering line. Watch the pull-up point circle come down toward the flight path marker.',
      expect: 'The circle moves toward the marker as you close, and the pop-up starts when it reaches the marker. It was planned to give room for the pop-up, the roll over, a look at the target, alignment and a safe escape.',
      caution: 'Stay low until the circle is at the marker: it was planned for room and time to pop up, roll over, see the target and line up.',
      evidence: G + ' 346', panels: ['hud'], confirm: 'Circle at the marker' },
    { id: 'pop', section: 'Pop up', title: 'Pull up at the pull-up point', control: 'Stick',
      action: 'When the circle reaches the marker, pull up into the climb.',
      expect: 'The jet climbs away from the ground, and the offset aimpoint triangle that marks the pull-down point drops down the HUD as you climb.',
      caution: 'Climbing silhouettes the jet against the sky and may expose it to more weapons in the target area, so keep the pop-up short.',
      evidence: G + ' 288, 346', panels: ['hud'], confirm: 'In the climb' },
    { id: 'apex', section: 'Pop up', title: 'Pull down at the offset aimpoint', control: 'Stick',
      action: 'At the top of the climb roll the jet and pull the nose back down toward the target area, using the offset aimpoint triangle as the pull-down point.',
      expect: 'The nose comes down onto the target area and the jet starts the dive. At the apex you may be able to see the target through the canopy.',
      caution: 'Pop-up dive bombing is the most demanding delivery: it carries a risk of hitting the ground on the pull-off.',
      evidence: G + ' 288, 345–346', panels: ['hud'], confirm: 'Nose down on the target' },
    { id: 'td-box', section: 'Attack', title: 'Confirm the target designator box', control: 'HUD',
      action: 'Look through the canopy and check that the target designator box is on the depot.',
      expect: 'The box marks the target the bombs will be aimed at. If it is on the target, the solution will hit it, and the jet is lined up for the release through the steering line.',
      caution: 'If the box is off the target, slew it onto the target before committing.',
      evidence: G + ' 345', panels: ['hud'], confirm: 'Box on the target' },
    { id: 'align', section: 'Attack', title: 'Line up on the steering line', control: 'Stick',
      action: 'Roll upright in the dive and bring the flight path marker onto the steering line.',
      expect: 'The line closes on the marker while the time to release runs down. Level the wings just as the line reaches the marker.',
      caution: 'Watch the pull-up anticipation cue: the marker must stay above it.',
      evidence: G + ' 288, 629', panels: ['hud'], confirm: 'Marker on the line' },
    hold('Keep holding the button until after the cue passes the marker. Release it early and the bombs stay on.'),
    releaseStep('Hold the marker on the line until the bomb goes', 'The cue falls to the marker and the bomb comes off station 3, singly: the ballute opens behind it and slows it. The [SMS](term:sms) page now shows {{1M82AIR|0}}.', 'Hold the button long enough for all the weapons to come off. The flight path marker flashes after the release.'),
    { id: 'pull-off', section: 'Release', title: 'Pull off the target', control: 'Stick',
      action: 'Pull off the target.', expect: 'The retarded bomb falls behind the jet; the ballute slows it so the jet is clear of the blast.',
      caution: 'Pull off at once to avoid weapon effects and enemy fire, and watch the minimum safe altitude.', evidence: G + ' 288, 630', panels: ['hud'], confirm: 'Clear of the target' },
    safe('One bomb is still on station 7.'),
  ],
};

const toss: AircraftProcedure = {
  id: 'procedure.dcs-f16c.unguided-toss',
  slug: 'unguided-toss',
  airframe: 'f-16c',
  addedAt: '2026-12-01T07:00:00Z',
  title: 'F-16C — Unguided bombs: loft (toss)',
  objective: 'Run in low, pull up into a climb and release the bombs in CCRP while climbing, so they reach farther than a level release, then turn away.',
  applicability: APPLICABILITY,
  simVersion: 'DCS build not yet verified',
  status: 'public-preview',
  model: 'unguided-toss',
  intro: `Scenario: a daytime attack on a fictional radar site in the Syria map. Steerpoint 4, the target, was set before flight and a pull-up point (PUP) was planned short of it, with VRP and PUP enabled on the TGT-TO-VRP and TGT-TO-PUP DED pages (an assumption: the guide gives no toss procedure). You are at 1,500 ft (500 ft above the ground) at 480 knots on a 090° heading, in the NAV master mode with the INS aligned. The jet carries two Mk-82 low-drag bombs on stations 3 and 7. The master arm is OFF. ${SIM} The climb is shown by what the HUD shows at each stage, not flown.`,
  description: 'Illustrated DCS F-16C toss (loft) bombing with unguided bombs in CCRP: the low-level run-in, the pull-up point, releasing in the climb along the steering line, and turning away.',
  complete: 'Toss delivered: the bomb was released in the climb and the jet has turned away and made safe',
  summary: [
    'Toss bombing releases the bomb in a climb, which adds range to the bomb’s ballistic path.',
    'CCRP does the computing: fly the marker on the steering line, keep the release button held, and the bombs come off at the computed point, in the climb.',
    'Toss spreads the bombs over more of the target area: use it when accurate target information is available or with precision weapons.',
  ],
  sources: 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026): “Toss Bombing” and “Low Altitude Pop-Up Toss Bombing” pp. 288–289; pull-up points p. 346; “Unguided Bombs CCRP Attack”, which may be flown from a dive, wings level or nose high, pp. 628–630; “Unguided/Laser Guided Bombs SMS Page” pp. 618–622; MISC panel p. 47; HUD master arm p. 91; HOTAS pp. 83–87; master modes p. 99.',
  steps: [
    aG('MK82'),
    ccrpModeStep('The [SMS](term:sms) page and the [HUD](term:hud) show {{CCRP|1}}: the jet computes the release point for you from a target it is steered to. On the HUD the {{steering line|2}}, with the solution cue at its top, shows a little right of the flight path marker.'),
    smsCheck('m82'),
    masterArm('Arm only when you are ready to employ weapons.'),
    { id: 'run-in', section: 'Run in', title: 'Fly the low-level run-in', control: 'HUD',
      action: 'Stay low, at about 500 ft above the ground, and fly the marker toward the {{steering line|0}}. Watch the pull-up point circle come down toward the marker.',
      expect: 'The jet is steered toward the target, 4, which is out of sight beyond the ridge. The circle marks where the pull-up starts.',
      caution: 'When the target has not been seen, toss relies on accurate information about where it is and what is around it.',
      evidence: G + ' 288, 346', hints: [SLP], panels: ['hud'], confirm: 'Steering line, circle coming down' },
    { id: 'steer', section: 'Run in', title: 'Keep the marker on the line to the pull-up point', control: 'Stick',
      action: 'Stay low and keep the flight path marker on the steering line while the pull-up point circle comes down to the marker.',
      expect: 'The line stays through the marker and the circle comes down the HUD toward it as you close. The pull-up starts when the circle reaches the marker.',
      caution: 'Stay at about 500 ft above the ground until then.', evidence: G + ' 288, 346, 629', panels: ['hud'], confirm: 'Circle at the marker' },
    { id: 'pull-up', section: 'Pull up', title: 'Pull up into the climb', control: 'Stick',
      action: 'When the pull-up point reaches the marker, pull up smoothly into the climb and keep the marker on the steering line.',
      expect: 'The nose and the flight path marker rise on the HUD and the pitch ladder shows a climb. The {{steering line|0}} and the {{solution cue|1}} stay on the HUD: the jet is still computing the release.',
      caution: 'Keep the marker on the line while you climb. Releasing nose-high works in CCRP, but the weapons are spread over more of the target area.',
      evidence: G + ' 288, 628', hints: [SL, CUE], panels: ['hud'], confirm: 'In the climb, marker on the line' },
    hold('Keep holding the button until the bomb has come off, in the climb.'),
    releaseStep('Hold the marker on the line until the bomb goes', 'The cue falls to the marker and the bomb comes off station 3 in the climb and goes up and over before falling toward the target. The [SMS](term:sms) page now shows {{1MK82|0}}.', 'Hold the button long enough for all the weapons to come off. The flight path marker flashes after the release.'),
    { id: 'turn-away', section: 'Release', title: 'Turn away from the target area', control: 'Stick',
      action: 'Roll away and level off once the bomb has gone.',
      expect: 'The jet turns away from the target area and goes back to low level. The bomb flies on to the target.',
      caution: 'Turn away at once after the release to avoid enemy weapons in the target area.', evidence: G + ' 289', panels: ['hud'], confirm: 'Turned away' },
    safe('One bomb is still on station 7.'),
  ],
};

export const unguidedProcedures: AircraftProcedure[] = [ccip, ccrp, popup, toss];
