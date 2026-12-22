// F-16C datalink (TNDL): set it up, read its tracks, and send and receive markpoints and SEAD targets.
// The displays each step shows are in its `show`, `after` and `play`; scripts/procedure-states.ts plays them back.
import type { AircraftProcedure } from './aircraft-procedures';
import { DL_SPOTS as S } from './cockpit/f16c/datalink-spots.ts';
import { HADT } from './cockpit/f16c/mfd-had.ts';
import { HUD_TDOA_SPOT } from './cockpit/f16c/hud.ts';

const G = 'Eagle Dynamics pp.';
const GUIDE_TITLE = 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026)';
const HSD = 'right-mfd.display', FCR = 'left-mfd.display', TGP = 'left-mfd.display', DED = 'ded.display', HUD = 'hud.harm-cues', HUD_ON = 'hud.screen';
const hsd = (spot: string) => HSD + spot, fcr = (spot: string) => FCR + spot, hud = (spot: string) => HUD + spot;
const CRUISE = { 'hud.altitude': '22000', 'hud.radar-alt': '21000', 'hud.heading': '0', 'hud.velocity': '350', 'hud.steerpoint': '4', 'hud.steerpoint-distance': '10', 'hud.slant-range': '11', 'hud.ttg': '65' };
// Steerpoint 501, the received markpoint (datalink markpoints are stored from 500, p. 206): 32 NM from the jet.
const TO_501 = { 'hud.steerpoint': '501', 'hud.steerpoint-distance': '32', 'hud.slant-range': '32', 'hud.ttg': '208' };
const down = (pages: string[]) => ({ keys: pages.map(() => 'icp.dcs-ud=down'), pages });
const common = (slug: string): Pick<AircraftProcedure, 'id' | 'slug' | 'airframe' | 'addedAt' | 'applicability' | 'simVersion' | 'status' | 'model'> => ({
  id: `procedure.dcs-f16c.${slug}`,
  slug,
  airframe: 'f-16c',
  addedAt: '2026-12-13T00:00:00Z',
  applicability: 'DCS F-16C Block 50 (circa 2007). In-simulator verification pending.',
  simVersion: 'DCS build not yet verified',
  status: 'public-preview',
  model: 'datalink',
});
const PANELS_NOTE = 'The panels beside the steps are a teaching simulation, not connected to DCS; callsigns, track numbers and positions are made up.';
const IFF_LONG = { control: 'throttle.comm-lr', to: 'right', hold: 600, early: 'That was a short press, which changes the radar’s datalink declutter. Press and hold.' };
const IFF_IN = { control: 'throttle.comm-lr', to: 'right' }, IFF_OUT = { control: 'throttle.comm-lr', to: 'left' };

const setup: AircraftProcedure = {
  ...common('datalink-setup'),
  title: 'F-16C — Set up the datalink (TNDL)',
  objective: 'Power the MIDS terminal, confirm it is synchronised with the network, set what your jet transmits, correct a wingman’s track number and see your flight on the HSD.',
  intro: `Scenario: you are Viper 1-2, number two of a four-ship, on the ramp. The [INS](term:ins) is aligned and in NAV, and the GPS has been on long enough to have its time. The brief: your track numbers are 01111 to 01114, lead to four. Number four changed jets an hour ago, so your jet still holds the old number for them. ${PANELS_NOTE}`,
  description: 'Illustrated DCS F-16C datalink set-up: power the MIDS, check network synchronisation, set transmit power and flight member track numbers on the DED, and check the flight appears on the HSD.',
  complete: 'On the network, and your flight is on the HSD',
  summary: [
    'Power the MIDS after the [INS](term:ins) and GPS are ready, or it cannot synchronise by itself.',
    'LIST then ENTR opens the datalink pages; SEQ steps between NET STATUS, TNDL and TNDL STN.',
    'SYNC must reach FINE to both receive and transmit; COARSE only receives.',
    'With XMT at NONE you hear the network but it never hears you.',
    'A wrong track number on the STN page means that jet is not shown as one of your flight.',
    'Next: [read the tracks](procedure:datalink-tracks).',
  ],
  next: 'datalink-tracks',
  sources: `${GUIDE_TITLE}: the network and track numbers pp. 452–457; configuration and the MIDS LVT knob p. 458; the NET STATUS, TNDL and TNDL STN pages pp. 459–461; synchronising and editing the settings pp. 462–465.`,
  initial: { 'avionics-power.gps': 'on', 'avionics-power.ins': 'nav', 'avionics-power.mids': 'off' },
  steps: [
    {
      id: 'mids', section: 'Power and synchronise', title: 'Power the MIDS', control: 'MIDS LVT knob', action: 'On the AVIONICS POWER panel, set the {{MIDS LVT knob|0}} to ON.',
      expect: 'The [TACAN](term:tacan) field appears at the bottom right of the [CNI page](term:cni-page): the MIDS carries the TACAN as well as the datalink.',
      caution: 'Power it with the INS aligned and the GPS already initialised. Otherwise it cannot synchronise by itself and you have to do it by hand on NET STATUS.',
      evidence: G + ' 451, 458, 462', hints: ['avionics-power.mids'], panels: ['avionics-power', 'ded'],
      show: { [DED]: 'cni-blank', [HSD]: 'hsd-dl-tndl' }, do: { control: 'avionics-power.mids', to: 'on' }, after: { [DED]: 'dl-cni-4' },
      confirm: 'TACAN field showing',
    },
    {
      id: 'list', section: 'Power and synchronise', title: 'Open the LIST page', control: 'ICP LIST button', action: 'Press {{LIST|0}} on the [ICP](term:icp).',
      expect: 'The [DED](term:ded) shows the LIST page. {{DLNK|1}} is on it, under the ENTR key.',
      evidence: G + ' 459', hints: ['icp.list', `${DED}@2`], panels: ['icp', 'ded'], do: { control: 'icp.list', to: 'in' }, after: { [DED]: 'list' },
      confirm: 'LIST page',
    },
    {
      id: 'net', section: 'Power and synchronise', title: 'Open NET STATUS', control: 'ICP ENTR button', action: 'Press {{ENTR|0}} with the LIST page showing.',
      expect: 'NET STATUS, page 1. {{GPS TIME is ON|1}}, so the network time comes from the GPS and the TIME field is blank. {{NTR is OFF|2}}: you are not the jet that supplies the time to everyone else. {{SYNC reads INPROG|3}}.',
      evidence: G + ' 459, 462', hints: ['icp.entr', `${DED}@1`, `${DED}@3`, `${DED}@4`], panels: ['icp', 'ded'], do: { control: 'icp.entr', to: 'in' }, after: { [DED]: 'dl-net-inprog' },
      confirm: 'NET STATUS',
    },
    {
      id: 'sync', section: 'Power and synchronise', title: 'Wait for FINE', control: 'DED NET STATUS page', action: 'Watch the {{SYNC field|0}}.',
      expect: 'SYNC goes from INPROG to COARSE, when you can receive but not transmit, and then to FINE, when you can do both.',
      caution: 'If SYNC stays blank, synchronise by hand: GPS TIME OFF, enter the network time in HHMMSS and press ENTR at the moment the jet supplying the time reads it.',
      evidence: G + ' 459, 462', hints: [`${DED}@4`], panels: ['ded'], confirm: 'SYNC FINE',
      play: { frames: [{ [DED]: 'dl-net-coarse' }, { [DED]: 'dl-net-fine' }], seconds: 2, done: 'SYNC is FINE. Continue.' },
    },
    {
      id: 'tndl', section: 'What you transmit', title: 'Go to the TNDL page', control: 'ICP DCS switch', action: 'Set the {{DCS switch|0}} right, to SEQ.',
      expect: 'The TNDL page, page 2. It shows the {{fighter and mission channels, your voice callsign and the flight lead setting|1}}, and the {{transmit power|2}}.',
      caution: 'Channels and the flight lead setting cannot be changed in DCS; they come from the mission.',
      evidence: G + ' 460, 463', hints: ['icp.dcs-lr', `${DED}@1,${DED}@2`, `${DED}@3`], panels: ['icp', 'ded'], do: { control: 'icp.dcs-lr', to: 'seq' }, after: { [DED]: 'dl-tndl-fc' },
      confirm: 'TNDL page',
    },
    {
      id: 'to-xmt', section: 'What you transmit', title: 'Move the asterisks to XMT', control: 'ICP DCS switch and ENTR', action: 'Set the {{DCS switch|0}} down once, press {{ENTR|1}} twice, then set the switch down twice more.',
      expect: 'The asterisks go to your callsign number, along its two letters and through FL. They end on {{XMT, which reads NONE|2}}: you are receiving, and nobody can see you.',
      evidence: G + ' 460, 463\u2013464', hints: ['icp.dcs-ud', 'icp.entr', `${DED}@3`], panels: ['icp', 'ded'],
      type: { keys: ['icp.dcs-ud=down', 'icp.entr', 'icp.entr', 'icp.dcs-ud=down', 'icp.dcs-ud=down'], pages: ['dl-tndl-vnum', 'dl-tndl-let1', 'dl-tndl-let2', 'dl-tndl-fl', 'dl-tndl-xmt'] },
      confirm: 'XMT is NONE',
    },
    {
      id: 'xmt', section: 'What you transmit', title: 'Transmit at high power', control: 'ICP keypad', action: 'Press the {{1 key|0}} once.',
      expect: '{{XMT reads HI|1}}. Any key from 1 to 9 steps it through HI, MED, LO and NONE.',
      evidence: G + ' 460, 464', hints: ['icp.key-1', `${DED}@3`], panels: ['icp', 'ded'], do: { control: 'icp.key-1', to: 'in' }, after: { [DED]: 'dl-tndl-xmt-hi' },
      confirm: 'XMT HI',
    },
    {
      id: 'stn-page', section: 'Your flight', title: 'Go to the STN page', control: 'ICP DCS switch', action: 'Set the {{DCS switch|0}} to SEQ again.',
      expect: 'The TNDL STN page, page 3, with a track number for {{flight members 1 to 4|1}} and {{your own position in the flight, 2|2}}. Number four’s reads 01140, the old one.',
      evidence: G + ' 461, 465', hints: ['icp.dcs-lr', `${DED}@1,${DED}@2,${DED}@3,${DED}@4`, `${DED}@1,${DED}@2`], panels: ['icp', 'ded'], do: { control: 'icp.dcs-lr', to: 'seq' }, after: { [DED]: 'dl-stn' },
      confirm: 'STN page',
    },
    {
      id: 'to-four', section: 'Your flight', title: 'Move to number four', control: 'ICP DCS switch', action: 'Set the {{DCS switch|0}} down until the asterisks are on {{number four’s track number|1}}.',
      expect: 'The asterisks now bracket 01140.',
      evidence: G + ' 465', hints: ['icp.dcs-ud', `${DED}@4`], panels: ['icp', 'ded'],
      type: down(['dl-stn-1', 'dl-stn-2', 'dl-stn-3', 'dl-stn-4']),
      confirm: 'On number four',
    },
    {
      id: 'type-stn', section: 'Your flight', title: 'Enter the new number', control: 'ICP keypad', action: 'Key {{01114|0}}, then press {{ENTR|1}}.',
      expect: 'The field is highlighted while it is being typed, and returns to normal once ENTR accepts it. {{Number four now reads 01114|2}}.',
      caution: 'RCL rejects what you have typed. Every digit of a track number is 0 to 7.',
      evidence: G + ' 461, 465', hints: ['icp.key-0,icp.key-1,icp.key-4', 'icp.entr', `${DED}@4`], panels: ['icp', 'ded'],
      type: { keys: ['icp.key-0', 'icp.key-1', 'icp.key-1', 'icp.key-1', 'icp.key-4', 'icp.entr'], pages: ['dl-stn-4-t1', 'dl-stn-4-t2', 'dl-stn-4-t3', 'dl-stn-4-t4', 'dl-stn-4-t5', 'dl-stn-4-done'] },
      confirm: 'Number four fixed',
    },
    {
      id: 'rtn', section: 'Check it works', title: 'Return to CNI', control: 'ICP DCS switch', action: 'Set the {{DCS switch|0}} left, to RTN.',
      expect: 'The [CNI page](term:cni-page) is back.',
      evidence: G + ' 459–461', hints: ['icp.dcs-lr'], panels: ['icp', 'ded'], do: { control: 'icp.dcs-lr', to: 'rtn' }, after: { [DED]: 'dl-cni-4' },
      confirm: 'Back to CNI',
    },
    {
      id: 'flight', section: 'Check it works', title: 'Airborne: find your flight', control: 'Right MFD (HSD)', action: 'Later, airborne with the flight spread out, read the [HSD](term:hsd) on the right [MFD](term:mfd).',
      expect: 'Cyan circles numbered {{1|0}}, {{3|1}} and {{4|2}} are your flight, each with its altitude in thousands of feet. A circle that is green with a dot in it is {{a donor|3}}: a jet outside your flight whose number was loaded with the mission.',
      caution: 'A wingman whose number is wrong shows as a plain green circle with no number. No circle at all can mean their terminal is off or they are beyond the edge of the screen.',
      evidence: G + ' 453, 457, 468', hints: [hsd(S.hsdM1), hsd(S.hsdM3), hsd(S.hsdM4), hsd(S.hsdDonor)], panels: ['right-mfd'], show: { [HSD]: 'hsd-dl-ppli' }, confirm: 'Flight in sight',
    },
  ],
};

const tracks: AircraftProcedure = {
  ...common('datalink-tracks'),
  title: 'F-16C — Read datalink tracks',
  objective: 'Read flight, fighter and AWACS tracks on the HSD and FCR, thin them out on the radar, and make one track your primary datalink track.',
  intro: `Scenario: you are Viper 1-2 on a combat air patrol at 22,000 ft, datalink set up, with an AWACS on your mission channel. The HSD is on the right [MFD](term:mfd), the radar on the left, and a group of two bandits has just appeared to the north. ${PANELS_NOTE}`,
  description: 'Illustrated DCS F-16C datalink tracks: flight member, donor and AWACS symbols on the HSD and FCR, the datalink declutter settings and the primary datalink track.',
  complete: 'Tracks read, and the lead bandit marked and released',
  summary: [
    'Cyan is your flight, green is other friendlies, red triangles are hostile, yellow suspect, white squares unknown.',
    'On the HSD a line joins a flight member to the track they have bugged, and flashes once they have fired an AIM-120; on the radar a number, a callsign or M above the track says who has it.',
    'Throttle IFF IN, short press, steps the radar through ALL, FTR+ and TGTS; IFF OUT switches datalink tracks off and back. The HSD is not affected.',
    'TMS forward over a track on the HSD makes it the PDLT: an octagon on the MFDs and in the HUD, even with no radar track. TMS aft drops it.',
    'Next: [send and receive points](procedure:datalink-share).',
  ],
  next: 'datalink-share',
  sources: `${GUIDE_TITLE}: symbols p. 457; PPLI p. 468; air target and surveillance tracks pp. 469–475; the primary datalink track pp. 476–477; FCR datalink declutter p. 478.`,
  steps: [
    {
      id: 'ppli', section: 'Who is who', title: 'Your flight', control: 'Right MFD (HSD)', action: 'Find your flight on the [HSD](term:hsd).',
      expect: 'The cyan circles are {{1|0}}, {{3|1}} and {{4|2}}, with their altitudes below. {{The green circle with a dot|3}} is a donor from another flight.',
      evidence: G + ' 457, 468', hints: [hsd(S.hsdM1), hsd(S.hsdM3), hsd(S.hsdM4), hsd(S.hsdDonor)], panels: ['right-mfd'], confirm: 'Flight found',
      show: { [HSD]: 'hsd-dl-all', [FCR]: 'fcr-dl-all', [HUD_ON]: 'on', [HUD]: 'hud-dl-nav', ...CRUISE, [DED]: 'dl-cni-4' },
    },
    {
      id: 'surveillance', section: 'Who is who', title: 'What AWACS sees', control: 'Right MFD (HSD)', action: 'Read the tracks that are not your flight.',
      expect: 'The two {{red triangles|0}} are hostile, at 25,000 ft. The {{white square|1}} is unknown: nobody has identified it yet. The {{green circle without a number|2}} is a friendly the AWACS is tracking.',
      caution: 'A surveillance track is coasted for 20 seconds after its last update, then dropped.',
      evidence: G + ' 457, 469, 475', hints: [hsd(S.hsdHostile), hsd(S.hsdUnknown), hsd(S.hsdFriendly)], panels: ['right-mfd'], confirm: 'Picture read',
    },
    {
      id: 'lock-line', section: 'Who is who', title: 'Who has the lead bandit', control: 'Right MFD (HSD)', action: 'Follow {{the line|0}} from number one, then the lines from three and four.',
      expect: 'A dashed line runs from your lead to {{the leading hostile|1}}: lead has it bugged on their radar. Lines from three and four run to the hostile behind: they both have that one.',
      caution: 'Lines are drawn for flight members 1 to 4 only, and not for their secondary radar targets.',
      evidence: G + ' 474', hints: [hsd(S.hsdLockLine), hsd(S.hsdHostile)], panels: ['right-mfd'], confirm: 'Lead has it',
    },
    {
      id: 'shot', section: 'Who is who', title: 'Lead fires', control: 'Right MFD (HSD)', action: 'Watch {{the line|0}} as lead calls the shot.',
      expect: 'The line to {{the leading hostile|1}} flashes: it is now a shot line, for an AIM-120 lead has in the air. It flashes until the missile’s time to impact runs out.',
      caution: 'No more than two shot lines show for each flight member, for their two latest missiles.',
      evidence: G + ' 474', hints: [hsd(S.hsdLockLine), hsd(S.hsdHostile)], panels: ['right-mfd'], confirm: 'Shot in the air',
      play: { frames: [{ [HSD]: 'hsd-dl-shot' }], seconds: 1.5, done: 'The line is flashing. Continue.' },
    },
    {
      id: 'fcr', section: 'Who is who', title: 'The same tracks on radar', control: 'Left MFD (FCR)', action: 'Read the [FCR](term:fcr).',
      expect: '{{1 above the leading bandit|0}} says flight member one has it bugged. {{M above the other|1}} says more than one jet does: sort your own shot accordingly. A donor’s bug would show its four-character callsign.',
      evidence: G + ' 473', hints: [fcr(S.fcrLead), fcr(S.fcrTrail)], panels: ['left-mfd'], confirm: 'Sorted',
    },
    {
      id: 'ftr', section: 'Declutter the radar', title: 'Drop the AWACS tracks', control: 'Throttle transmit switch, IFF IN', action: 'Press the {{transmit switch|0}} to IFF IN and let go, a short press.',
      expect: 'The label at the bottom left reads {{FTR+|1}}: fighter and flight tracks stay, AWACS surveillance tracks go.',
      evidence: G + ' 478', hints: ['throttle.comm-lr', fcr(S.fcrDeclutter)], panels: ['throttle', 'left-mfd'], do: IFF_IN, after: { [FCR]: 'fcr-dl-ftr' },
      confirm: 'FTR+',
    },
    {
      id: 'tgts', section: 'Declutter the radar', title: 'Fighter targets only', control: 'Throttle transmit switch, IFF IN', action: 'Press {{IFF IN|0}} short again.',
      expect: '{{TGTS|1}}: the friendly PPLI symbols go too, and only the fighter radar tracks remain.',
      evidence: G + ' 478', hints: ['throttle.comm-lr', fcr(S.fcrDeclutter)], panels: ['throttle', 'left-mfd'], do: IFF_IN, after: { [FCR]: 'fcr-dl-tgts' },
      confirm: 'TGTS',
    },
    {
      id: 'none', section: 'Declutter the radar', title: 'All datalink off', control: 'Throttle transmit switch, IFF OUT', action: 'Press the {{transmit switch|0}} to IFF OUT, short.',
      expect: '{{NONE|1}}: the radar shows only what your own antenna sees. The HSD still shows everything.',
      evidence: G + ' 478', hints: ['throttle.comm-lr', fcr(S.fcrDeclutter)], panels: ['throttle', 'left-mfd', 'right-mfd'], do: IFF_OUT, after: { [FCR]: 'fcr-dl-none' },
      confirm: 'NONE',
    },
    {
      id: 'restore', section: 'Declutter the radar', title: 'Bring them back', control: 'Throttle transmit switch', action: 'Press {{IFF OUT|0}} short again, then {{IFF IN|0}} short.',
      expect: 'IFF OUT returns the setting you had, TGTS, and IFF IN steps on to {{ALL|1}}. Check that friendlies are back before you shoot.',
      evidence: G + ' 478', hints: ['throttle.comm-lr', fcr(S.fcrDeclutter)], panels: ['throttle', 'left-mfd'],
      type: { keys: ['throttle.comm-lr=left', 'throttle.comm-lr=right'], pages: ['fcr-dl-tgts', 'fcr-dl-all'], display: FCR },
      confirm: 'ALL again',
    },
    {
      id: 'soi', section: 'Primary datalink track', title: 'Take the HSD', control: 'Stick DMS', action: 'Press {{DMS aft|0}}.',
      expect: 'The HSD becomes the [sensor of interest](term:soi): a box frames it and its {{cursor|1}} can be slewed.',
      evidence: G + ' 476', hints: ['stick.dms-ud', hsd(S.hsdCursor)], panels: ['stick', 'right-mfd'], do: { control: 'stick.dms-ud', to: 'aft' }, after: { [HSD]: 'hsd-dl-soi', [FCR]: 'fcr-dl-all-off' },
      confirm: 'HSD is SOI',
    },
    {
      id: 'cursor', section: 'Primary datalink track', title: 'Cursor on the leading bandit', control: 'Throttle RDR CURSOR', action: 'Slew the {{cursor|0}} up and left.',
      expect: 'The cursor sits on {{the leading hostile|1}}.',
      evidence: G + ' 476', hints: ['throttle.cursor-ud', hsd(S.hsdHostile)], panels: ['throttle', 'right-mfd'],
      do: { control: 'throttle.cursor-ud', to: 'up' }, also: [{ control: 'throttle.cursor-lr', to: 'aft' }], after: { [HSD]: 'hsd-dl-cursor' },
      confirm: 'Cursor on it',
    },
    {
      id: 'pdlt', section: 'Primary datalink track', title: 'Designate it', control: 'Stick TMS', action: 'Press {{TMS forward|0}}.',
      expect: 'An octagon surrounds {{the track|1}} on the HSD and {{the radar|2}}: it is your primary datalink track. In the [HUD](term:hud) a {{dashed locator line|3}} and an angle point to it while it is outside the field of view, and the octagon sits over it once you turn that way.',
      caution: 'Designating a track does not lock the radar to it.',
      evidence: G + ' 476–477', hints: ['stick.tms-ud', hsd(S.hsdHostile), fcr(S.fcrLead), hud(S.hudTll)], panels: ['stick', 'right-mfd', 'left-mfd', 'hud'],
      do: { control: 'stick.tms-ud', to: 'fwd' }, after: { [HSD]: 'hsd-dl-pdlt', [FCR]: 'fcr-dl-pdlt', [HUD]: 'hud-dl-pdlt' },
      confirm: 'PDLT set',
    },
    {
      id: 'turn', section: 'Primary datalink track', title: 'Turn toward it', control: 'HUD', action: 'Turn left toward the line, watching the heading.',
      expect: 'The heading comes round to the left and the {{octagon|0}} comes into the HUD over where the bandit is, well before you could see it.',
      evidence: G + ' 477', hints: [hud(S.hudOctagon)], panels: ['hud'], confirm: 'Octagon in the HUD',
      play: { frames: [{ 'hud.heading': '355', [HUD]: 'hud-dl-pdlt-turn' }, { 'hud.heading': '350', [HUD]: 'hud-dl-pdlt-in' }], seconds: 1.2 },
    },
    {
      id: 'drop', section: 'Primary datalink track', title: 'Drop it', control: 'Stick TMS', action: 'Back on heading 360, press {{TMS aft|0}} with the HSD still the sensor of interest.',
      expect: 'The octagons are gone from the HSD, the radar and the HUD.',
      caution: 'It drops by itself if the track stops being received, or if you bug the same aircraft with your radar.',
      evidence: G + ' 476', hints: ['stick.tms-ud'], panels: ['stick', 'right-mfd', 'left-mfd', 'hud'], show: { 'hud.heading': '0', [HUD]: 'hud-dl-pdlt' },
      do: { control: 'stick.tms-ud', to: 'aft' }, after: { [HSD]: 'hsd-dl-cursor', [FCR]: 'fcr-dl-all-off', [HUD]: 'hud-dl-nav' },
      confirm: 'PDLT dropped',
    },
  ],
};

const share: AircraftProcedure = {
  ...common('datalink-share'),
  title: 'F-16C — Send and receive markpoints and SEAD targets',
  objective: 'Send a steerpoint, a targeting pod point and a radar site to your flight, and collect the points they send you.',
  intro: `Scenario: you are Viper 1-2 on a [SEAD](term:sead) sortie with the datalink set up, the [HSD](term:hsd) on the right [MFD](term:mfd), the targeting pod on the left and an [HTS](term:hts) pod aboard. Lead wants three things from you, and will send two back. ${PANELS_NOTE}`,
  description: 'Illustrated DCS F-16C datalink sharing: transmit a steerpoint, a targeting pod point and an HTS radar site, then receive a markpoint and a SEAD target and select each as a steerpoint.',
  complete: 'Points sent, received and selected',
  summary: [
    'XMT on the HSD must read TNDL.',
    'Transmit is IFF IN held for more than half a second. What goes is chosen by your sensors: a designated HAD radar with HAD as SOI, else a TGP or FCR point, else the selected steerpoint.',
    'A received markpoint or SEAD target sounds "Data" and shows MKPT and a steerpoint number in the HUD. WARN RESET clears it.',
    'Select it with TMS forward over its symbol on the HSD, or by number on the STPT page. SEAD targets go to steerpoints 107 to 127.',
  ],
  sources: `${GUIDE_TITLE}: symbols p. 457; markpoints pp. 479–481; SEAD targets pp. 482–483.`,
  steps: [
    {
      id: 'xmt', section: 'Send a steerpoint', title: 'Point XMT at the datalink', control: 'Right MFD, OSB 6', action: 'Press the [OSB](term:osb) beside {{XMT SMDL|0}} on the HSD.',
      expect: 'The label reads {{XMT TNDL|0}}: what you send now goes over the tactical datalink.',
      evidence: G + ' 479', hints: [hsd(S.hsdXmt)], panels: ['right-mfd'], show: { [HSD]: 'hsd-dl-smdl', [TGP]: 'tgp-soi', [DED]: 'dl-cni-4', [HUD_ON]: 'on', [HUD]: 'hud-dl-nav', ...CRUISE },
      do: { control: 'right-mfd.osb-6', to: 'in' }, after: { [HSD]: 'hsd-dl-tndl' },
      confirm: 'XMT TNDL',
    },
    {
      id: 'send-stpt', section: 'Send a steerpoint', title: 'Send steerpoint 4', control: 'Throttle transmit switch, IFF IN', action: 'With steerpoint 4 selected and the pod not tracking, press and hold {{IFF IN|0}} for more than half a second.',
      expect: 'Your flight receives {{steerpoint 4|1}} as a markpoint. With no sensor tracking the ground, the selected steerpoint is what goes.',
      caution: 'If a radar is designated on the HAD, move the sensor of interest off the HAD first, or it is that radar you send.',
      evidence: G + ' 479', hints: ['throttle.comm-lr', `${DED}@0`], panels: ['throttle', 'ded', 'left-mfd'], do: IFF_LONG,
      confirm: 'Steerpoint sent',
    },
    {
      id: 'track', section: 'Send a sensor point', title: 'Hold the point with the pod', control: 'Left MFD (TGP)', action: 'The pod now holds {{the point lead wants|0}} in point track.',
      expect: 'The pod’s point of interest, not your steerpoint, is now what a transmission carries. A radar in fixed or moving target track does the same.',
      evidence: G + ' 479–480', hints: [TGP], panels: ['left-mfd'], show: { [TGP]: 'tgp-mark-runway' }, confirm: 'Pod tracking',
    },
    {
      id: 'send-spi', section: 'Send a sensor point', title: 'Send it', control: 'Throttle transmit switch, IFF IN', action: 'Press and hold {{IFF IN|0}}.',
      expect: 'The pod’s point goes as a markpoint marked as locked on, so your flight sees a line from your symbol to it for 30 seconds.',
      evidence: G + ' 479–480', hints: ['throttle.comm-lr'], panels: ['throttle', 'left-mfd'], do: IFF_LONG,
      confirm: 'Point sent',
    },
    {
      id: 'had-soi', section: 'Send a SEAD target', title: 'Take the HAD', control: 'Stick DMS', action: 'With the [HAD](term:had) now on the left MFD, press {{DMS aft|0}}.',
      expect: 'The HAD is the sensor of interest. It shows the radars the HTS pod has found.',
      evidence: G + ' 482', hints: ['stick.dms-ud'], panels: ['stick', 'left-mfd'], show: { [TGP]: 'had-dl-not-soi' }, do: { control: 'stick.dms-ud', to: 'aft' }, after: { [TGP]: 'had-dl-free' },
      confirm: 'HAD is SOI',
    },
    {
      id: 'had-cursor', section: 'Send a SEAD target', title: 'Cursor on the SA-6', control: 'Throttle RDR CURSOR', action: 'Slew the {{cursor|0}} up and left onto the SA-6, shown as 6.',
      expect: 'The cursor rests on the radar and its data appears.',
      evidence: G + ' 482', hints: ['throttle.cursor-ud'], panels: ['throttle', 'left-mfd'],
      do: { control: 'throttle.cursor-ud', to: 'up' }, also: [{ control: 'throttle.cursor-lr', to: 'aft' }], after: { [TGP]: 'had-dl-hover' },
      confirm: 'On the SA-6',
    },
    {
      id: 'had-designate', section: 'Send a SEAD target', title: 'Designate it', control: 'Stick TMS', action: 'Press {{TMS forward|0}}.',
      expect: 'A box surrounds the 6: the radar is designated.',
      evidence: G + ' 482', hints: ['stick.tms-ud'], panels: ['stick', 'left-mfd'], do: { control: 'stick.tms-ud', to: 'fwd' }, after: { [TGP]: 'had-dl-designated' },
      confirm: 'Designated',
    },
    {
      id: 'send-sead', section: 'Send a SEAD target', title: 'Send the SEAD target', control: 'Throttle transmit switch, IFF IN', action: 'Keep the HAD as sensor of interest and press and hold {{IFF IN|0}}.',
      expect: 'Your flight receives an SA-6 as a SEAD target. Had the HAD not been the sensor of interest, they would have received a markpoint instead.',
      evidence: G + ' 482', hints: ['throttle.comm-lr'], panels: ['throttle', 'left-mfd'], do: IFF_LONG,
      confirm: 'SEAD target sent',
    },
    {
      id: 'rx-mark', section: 'Receive a markpoint', title: 'Lead sends a point', control: 'HUD and HSD', action: 'Wait for lead’s markpoint.',
      expect: 'You hear "Data", the [HUD](term:hud) shows {{MKPT501 DATA|0}}, and a {{white X|1}} appears on the HSD. It is stored as steerpoint 501: received markpoints go from 500 up. Lead sent it with a sensor locked on the point, so a {{dashed line|2}} runs back to lead for 30 seconds.',
      evidence: G + ' 206, 457, 479, 481', hints: [hud(S.hudMkpt), hsd(S.hsdMkpt), hsd(S.hsdMkptLine)], panels: ['hud', 'right-mfd'], confirm: 'Point received',
      play: { frames: [{ [HUD]: 'hud-dl-mkpt', [HSD]: 'hsd-dl-mkpt' }], seconds: 2, done: 'Markpoint received. Continue.' },
    },
    {
      id: 'ack', section: 'Receive a markpoint', title: 'Clear the message', control: 'ICP DRIFT C/O and WARN RESET switch', action: 'Move the {{switch|0}} to WARN RESET.',
      expect: 'The MKPT message leaves the HUD. The point stays stored.',
      evidence: G + ' 481', hints: ['icp.drift-warn'], panels: ['icp', 'hud'], do: { control: 'icp.drift-warn', to: 'warn-reset' }, after: { [HUD]: 'hud-dl-nav' },
      confirm: 'Message cleared',
    },
    {
      id: 'mark-soi', section: 'Receive a markpoint', title: 'Take the HSD', control: 'Stick DMS', action: 'Press {{DMS aft|0}}.',
      expect: 'The sensor of interest moves to the HSD.',
      evidence: G + ' 481', hints: ['stick.dms-ud'], panels: ['stick', 'right-mfd'], do: { control: 'stick.dms-ud', to: 'aft' }, after: { [HSD]: 'hsd-dl-mkpt-soi' },
      confirm: 'HSD is SOI',
    },
    {
      id: 'mark-cursor', section: 'Receive a markpoint', title: 'Cursor on the X', control: 'Throttle RDR CURSOR', action: 'Slew the {{cursor|0}} up and right onto {{the X|1}}.',
      expect: 'The cursor sits on lead’s point.',
      evidence: G + ' 481', hints: ['throttle.cursor-ud', hsd(S.hsdMkpt)], panels: ['throttle', 'right-mfd'],
      do: { control: 'throttle.cursor-ud', to: 'up' }, also: [{ control: 'throttle.cursor-lr', to: 'fwd' }], after: { [HSD]: 'hsd-dl-mkpt-cursor' },
      confirm: 'On the X',
    },
    {
      id: 'mark-select', section: 'Receive a markpoint', title: 'Steer to it', control: 'Stick TMS', action: 'Press {{TMS forward|0}}.',
      expect: 'The markpoint is the selected steerpoint: the [CNI page](term:cni-page) reads {{STPT 501|1}}.',
      evidence: G + ' 481', hints: ['stick.tms-ud', `${DED}@0`], panels: ['stick', 'right-mfd', 'ded'], do: { control: 'stick.tms-ud', to: 'fwd' }, after: { [HSD]: 'hsd-dl-mkpt-sel', [DED]: 'dl-cni-501', ...TO_501 },
      confirm: 'STPT 501',
    },
    {
      id: 'rx-sead', section: 'Receive a SEAD target', title: 'A radar site arrives', control: 'HUD and HSD', action: 'Wait for number one’s SEAD target.',
      expect: 'The [HUD](term:hud) shows {{MKPT 107 DATA|0}} and the HSD a {{yellow 6 with a slash|1}}. Received SEAD targets fill steerpoints 107 to 127, the oldest being overwritten once all are full.',
      evidence: G + ' 457, 483', hints: [hud(S.hudMkpt), hsd(S.hsdSead)], panels: ['hud', 'right-mfd'], confirm: 'SEAD target received',
      play: { frames: [{ [HUD]: 'hud-dl-sead', [HSD]: 'hsd-dl-sead' }], seconds: 2, done: 'SEAD target received. Continue.' },
    },
    {
      id: 'ack-sead', section: 'Receive a SEAD target', title: 'Clear the message', control: 'ICP DRIFT C/O and WARN RESET switch', action: 'Move the {{switch|0}} to WARN RESET.',
      expect: 'The HUD message clears.',
      evidence: G + ' 483', hints: ['icp.drift-warn'], panels: ['icp', 'hud'], do: { control: 'icp.drift-warn', to: 'warn-reset' }, after: { [HUD]: 'hud-dl-nav' },
      confirm: 'Message cleared',
    },
    {
      id: 'stpt-page', section: 'Receive a SEAD target', title: 'Open the STPT page', control: 'ICP keypad, 4', action: 'This time select by number: press {{4 (STPT)|0}}.',
      expect: 'The STPT page shows the selected steerpoint, 501.',
      evidence: G + ' 483', hints: ['icp.key-4', `${DED}@0`], panels: ['icp', 'ded'], do: { control: 'icp.key-4', to: 'in' }, after: { [DED]: 'dl-stpt-open' },
      confirm: 'STPT page',
    },
    {
      id: 'stpt-type', section: 'Receive a SEAD target', title: 'Call up 107', control: 'ICP keypad', action: 'Key {{107|0}} and press {{ENTR|1}}.',
      expect: 'The page shows steerpoint {{107|2}}, the radar’s position. It is now the selected steerpoint, ready for the pod or a weapon.',
      evidence: G + ' 483', hints: ['icp.key-1,icp.key-0,icp.key-7', 'icp.entr', `${DED}@0`], panels: ['icp', 'ded', 'right-mfd'],
      type: { keys: ['icp.key-1', 'icp.key-0', 'icp.key-7', 'icp.entr'], pages: ['dl-stpt-t1', 'dl-stpt-t2', 'dl-stpt-t3', 'dl-stpt-107'] },
      after: { [HSD]: 'hsd-dl-sead-sel' },
      confirm: 'Steerpoint 107',
    },
  ],
};

const RIGHT = 'right-mfd.display';
const T = HADT.spots;
// The TDOA notice sits where the flight path marker is by default, so the marker is drawn lower (p. 543).
const tdoaHud = (cue: string) => ({ [HUD]: cue, 'hud.fpm-elevation': '-5.3' });
// The HAD draws nose-up, so the HUD heading and own bullseye position have to match its two pictures.
const TDOA_SUPPORT = { 'hud.heading': '145', 'hud.bullseye-bearing': '66', 'hud.bullseye-range': '50' };
const TDOA_LEAD = { 'hud.heading': '251', 'hud.bullseye-bearing': '59', 'hud.bullseye-range': '53' };
const press = (k: number, key: 'dcs-ud=down' | 'key-1') => ({ keys: [`icp.${key}`], pages: [`dl-stn-t${k}${key === 'key-1' ? '-on' : ''}`] });

const tdoa: AircraftProcedure = {
  ...common('hts-tdoa'),
  addedAt: '2026-12-22T00:00:00Z',
  title: 'F-16C — TDOA ranging with the HTS',
  objective: 'Set your TDOA sub-team, support your lead’s time-difference-of-arrival ranging of a radar, then range one yourself to PGM1.',
  intro: `Scenario: you are Viper 1-2 on a [SEAD](term:sead) sortie in a flight of four, the datalink set up and synchronised, an [HTS](term:hts) pod on your jet and on your flight members’. TDOA (time difference of arrival) ranging compares when each jet’s pod hears the same radar, and needs at least three of them. First you support lead, who has picked an SA-6. Later you lead the ranging yourself. ${PANELS_NOTE}`,
  description: 'Illustrated DCS F-16C HTS TDOA ranging: set the TDOA sub-team, accept a TDOA request, turn to support it, then designate a radar and range it with other jets to PGM1.',
  complete: 'Supported lead’s ranging, and ranged a radar to PGM1 yourself',
  summary: [
    'TDOA needs three HTS jets keeping the radar inside each pod’s field of regard, the half circle ahead.',
    'Mark your sub-team with T on the TNDL STN page. OSB 18 on the HAD chooses whose requests you accept: NO, TM (sub-team) or AL (all).',
    'To start a ranging: designate the radar on the HAD, then hold TMS left. TD-M shows you are the master; TD-S that you are supporting.',
    'At PGM1 the symbol gains a + and the position is good enough to bomb.',
    'TMS aft short ends the ranging and drops the target; held, it ends the ranging and keeps it. A supporting jet holds TMS aft or sets OSB 18 to NO.',
  ],
  sources: `${GUIDE_TITLE}: the TNDL STN page p. 461; TDOA and its three-jet minimum p. 529; OSB 18 p. 533; designation p. 539; weapon accuracy p. 540; the ranging jet p. 542; the supporting jet p. 543; the TDOA sub-team and control steps pp. 545–546.`,
  steps: [
    {
      id: 'stn', section: 'Set the sub-team', title: 'Open the TNDL STN page', control: 'ICP LIST, ENTR and DCS switch', action: 'Press {{LIST|0}}, then {{ENTR|1}}, then set the {{DCS switch|2}} to SEQ twice.',
      expect: 'The TNDL STN page, with the {{track numbers of flight members 1 to 4|3}}. The asterisks are on member 1’s T field.',
      evidence: G + ' 545', hints: ['icp.list', 'icp.entr', 'icp.dcs-lr', `${DED}@1,${DED}@2,${DED}@3,${DED}@4`], panels: ['icp', 'ded'],
      show: { [DED]: 'dl-cni-4', [RIGHT]: 'hads-pre-no-not-soi', [HUD_ON]: 'on', [HUD]: 'hud-dl-nav', 'hud.fpm-elevation': '-3.42', ...CRUISE, ...TDOA_SUPPORT },
      type: { keys: ['icp.list', 'icp.entr', 'icp.dcs-lr=seq', 'icp.dcs-lr=seq'], pages: ['list', 'dl-net-fine', 'dl-tndl-fc', 'dl-stn-t1'] },
      confirm: 'STN page',
    },
    {
      id: 'team-1', section: 'Set the sub-team', title: 'Add member 1', control: 'ICP keypad', action: 'Press the {{1 key|0}}.',
      expect: 'A {{T|1}} appears beside member 1. Any key from 1 to 9 adds or removes it.',
      evidence: G + ' 545', hints: ['icp.key-1', `${DED}@1`], panels: ['icp', 'ded'], type: press(1, 'key-1'), confirm: 'Lead added',
    },
    {
      id: 'team-rest', section: 'Set the sub-team', title: 'Add members 2 to 4', control: 'ICP DCS switch and keypad', action: 'For each of members 2, 3 and 4, set the {{DCS switch|0}} down until the asterisks are on that member’s T field, passing the track number above, then press {{1|1}}.',
      expect: 'All four are marked T: requests from any of them are accepted with OSB 18 at TM.',
      evidence: G + ' 545', hints: ['icp.dcs-ud', 'icp.key-1'], panels: ['icp', 'ded'],
      type: { keys: [2, 3, 4].flatMap(() => ['icp.dcs-ud=down', 'icp.dcs-ud=down', 'icp.key-1']), pages: [2, 3, 4].flatMap(k => [`dl-stn-t${k}-stn`, `dl-stn-t${k}`, `dl-stn-t${k}-on`]) },
      confirm: 'Sub-team set',
    },
    {
      id: 'rtn', section: 'Set the sub-team', title: 'Return to CNI', control: 'ICP DCS switch', action: 'Set the {{DCS switch|0}} left, to RTN.',
      expect: 'The [CNI page](term:cni-page) is back.',
      evidence: G + ' 545', hints: ['icp.dcs-lr'], panels: ['icp', 'ded'], do: { control: 'icp.dcs-lr', to: 'rtn' }, after: { [DED]: 'dl-cni-4' }, confirm: 'Back to CNI',
    },
    {
      id: 's-soi', section: 'Support lead', title: 'Take the HAD', control: 'Stick DMS', action: 'With the [HAD](term:had) on the right [MFD](term:mfd), press {{DMS aft|0}}.',
      expect: 'The HAD is the sensor of interest. {{OSB 18|1}} reads NO: you will not take part in anyone’s ranging.',
      evidence: G + ' 546', hints: ['stick.dms-ud', RIGHT + T.osb18], panels: ['stick', 'right-mfd'], do: { control: 'stick.dms-ud', to: 'aft' }, after: { [RIGHT]: 'hads-pre-no' }, confirm: 'HAD is SOI',
    },
    {
      id: 'available', section: 'Support lead', title: 'Accept your sub-team', control: 'Right MFD, OSB 18', action: 'Press {{OSB 18|0}} once, to TM.',
      expect: 'The label reads TM: requests from your sub-team are accepted. AL accepts them from any flight member or donor.',
      evidence: G + ' 545–546', hints: [RIGHT + T.osb18], panels: ['right-mfd'], do: { control: 'right-mfd.osb-18', to: 'in' }, after: { [RIGHT]: 'hads-pre-tm' }, confirm: 'TM set',
    },
    {
      id: 'request', section: 'Support lead', title: 'Lead asks for help', control: 'HUD and HAD', action: 'Wait for lead’s request.',
      expect: 'You hear "Data". The [HUD](term:hud) shows {{TDOA-->|0}}: the radar is outside your pod’s field of regard, and you must turn right. {{TD-S|1}} shows you are supporting, and a {{red line|2}} runs from lead toward the radar until your pod can range it.',
      evidence: G + ' 543', hints: [HUD + HUD_TDOA_SPOT, RIGHT + T.td, RIGHT + T.slaveRed], panels: ['hud', 'right-mfd'], confirm: 'Turn right',
      play: { frames: [{ ...tdoaHud('tdoa-r'), [RIGHT]: 'hads-red' }], seconds: 2, done: 'Lead’s request is in. Continue.' },
    },
    {
      id: 'turn', section: 'Support lead', title: 'Turn toward the radar', control: 'Side stick', action: 'Turn right until the arrow goes. The turn is flown for you.',
      expect: 'The HUD shows {{TDOA|0}} alone: the radar is in front of the pod. A {{dashed cyan line|1}} runs from lead to the SA-6, shown as 6, and a solid white one from you.',
      caution: 'Keep the radar inside the field of regard while the ranging runs. Spacing out from the other jets speeds it up.',
      evidence: G + ' 543, 546', hints: [HUD + HUD_TDOA_SPOT, RIGHT + T.slaveLock], panels: ['hud', 'right-mfd'], confirm: 'Radar in view',
      play: { frames: [{ 'hud.heading': '175' }, { 'hud.heading': '205' }, { ...tdoaHud('tdoa'), [RIGHT]: 'hads-lock', 'hud.heading': '235' }], seconds: 3, done: 'The radar is in the field of regard. Continue.' },
    },
    {
      id: 's-ack', section: 'Support lead', title: 'Clear the HUD', control: 'ICP DRIFT C/O and WARN RESET switch', action: 'Move the {{switch|0}} to WARN RESET.',
      expect: 'TDOA leaves the HUD. The ranging carries on.',
      evidence: G + ' 543', hints: ['icp.drift-warn'], panels: ['icp', 'hud'], do: { control: 'icp.drift-warn', to: 'warn-reset' }, after: { [HUD]: 'none' }, confirm: 'HUD clear',
    },
    {
      id: 's-cursor', section: 'Support lead', title: 'Watch the quality', control: 'Throttle RDR CURSOR', action: 'Slew the {{cursor|0}} up and right onto the {{6|1}}.',
      expect: '{{The data along the top|2}} shows the error ellipse and the position quality, {{PGM2|3}} so far.',
      evidence: G + ' 543', hints: ['throttle.cursor-ud', RIGHT + T.slave6, RIGHT + T.data, RIGHT + T.pgm], panels: ['throttle', 'right-mfd'],
      do: { control: 'throttle.cursor-ud', to: 'up' }, also: [{ control: 'throttle.cursor-lr', to: 'fwd' }], after: { [RIGHT]: 'hads-hover' }, confirm: 'PGM2',
    },
    {
      id: 's-pgm1', section: 'Support lead', title: 'Wait for PGM1', control: 'HAD', action: 'Hold the radar in view and watch the quality.',
      expect: 'The quality reaches {{PGM1|1}} and the symbol becomes {{+6|0}}.',
      evidence: G + ' 543', hints: [RIGHT + T.slave6, RIGHT + T.pgm], panels: ['right-mfd'], confirm: '+6 shown',
      play: { frames: [{ [RIGHT]: 'hads-pgm1' }], seconds: 3, done: 'PGM1. Continue.' },
    },
    {
      id: 's-end', section: 'Support lead', title: 'Stop supporting', control: 'Stick TMS', action: 'Press and hold {{TMS aft|0}}.',
      expect: '{{OSB 18|1}} goes back to NO and your support ends. Cycling OSB 18 to NO does the same.',
      evidence: G + ' 543, 546', hints: ['stick.tms-ud', RIGHT + T.osb18], panels: ['stick', 'right-mfd'],
      do: { control: 'stick.tms-ud', to: 'aft', hold: 600, early: 'That was a short press. Press and hold.' }, after: { [RIGHT]: 'hads-end' }, confirm: 'Support ended',
    },
    {
      id: 'm-soi', section: 'Lead the ranging', title: 'Your turn to lead', control: 'Stick DMS', action: 'On a later pass you lead the ranging, with members 1 and 3 behind you and available, member 4 off the picture, and OSB 18 back at TM. With the HAD on the right MFD, press {{DMS aft|0}}.',
      expect: 'The HAD is the sensor of interest.',
      evidence: G + ' 545', hints: ['stick.dms-ud'], panels: ['stick', 'right-mfd'], show: { [RIGHT]: 'hadt-not-soi', [HUD]: 'none', ...TDOA_LEAD }, do: { control: 'stick.dms-ud', to: 'aft' }, after: { [RIGHT]: 'hadt' }, confirm: 'HAD is SOI',
    },
    {
      id: 'm-cursor', section: 'Lead the ranging', title: 'Cursor on the SA-6', control: 'Throttle RDR CURSOR', action: 'Slew the {{cursor|0}} up and left onto the SA-6, shown as 6.',
      expect: '{{The data along the top|1}} shows the radar’s position quality, {{PGM2|2}}.',
      evidence: G + ' 545', hints: ['throttle.cursor-ud', RIGHT + T.data, RIGHT + T.pgm], panels: ['throttle', 'right-mfd'],
      do: { control: 'throttle.cursor-ud', to: 'up' }, also: [{ control: 'throttle.cursor-lr', to: 'aft' }], after: { [RIGHT]: 'hadt-hover' }, confirm: 'On the SA-6',
    },
    {
      id: 'm-designate', section: 'Lead the ranging', title: 'Designate it', control: 'Stick TMS', action: 'Press {{TMS forward|0}}.',
      expect: 'A {{box|1}} surrounds the 6: it is the SEAD target.',
      evidence: G + ' 539, 545', hints: ['stick.tms-ud', RIGHT + T.masterBox], panels: ['stick', 'right-mfd'], do: { control: 'stick.tms-ud', to: 'fwd' }, after: { [RIGHT]: 'hadt-des' }, confirm: 'Designated',
    },
    {
      id: 'm-start', section: 'Lead the ranging', title: 'Start TDOA', control: 'Stick TMS', action: 'Press and hold {{TMS left|0}} for more than half a second.',
      expect: '{{TDOA|1}} shows in the HUD and your request goes to the flight. {{TD-M|2}} shows you are the master; it appears only if at least two other HTS jets are available.',
      caution: 'A short press of TMS left opens the SEAD DED page and starts nothing.',
      evidence: G + ' 539, 542, 545', hints: ['stick.tms-lr', HUD + HUD_TDOA_SPOT, RIGHT + T.td], panels: ['stick', 'right-mfd', 'hud'],
      do: { control: 'stick.tms-lr', to: 'left', hold: 600, early: 'That was a short press. Press and hold.' }, after: { ...tdoaHud('tdoa'), [RIGHT]: 'hadt-m' }, confirm: 'TD-M',
    },
    {
      id: 'm-lock', section: 'Lead the ranging', title: 'The others join', control: 'HAD', action: 'Wait for members 1 and 3.',
      expect: '{{Dashed white lines|0}} join the target to {{members 1 and 3|1}}: their pods are contributing.',
      evidence: G + ' 542', hints: [RIGHT + T.masterLocks, RIGHT + T.masterMembers], panels: ['right-mfd'], confirm: 'Both joined',
      play: { frames: [{ [RIGHT]: 'hadt-m-lock' }], seconds: 3, done: 'Members 1 and 3 are ranging with you. Continue.' },
    },
    {
      id: 'm-ack', section: 'Lead the ranging', title: 'Clear the HUD', control: 'ICP DRIFT C/O and WARN RESET switch', action: 'Move the {{switch|0}} to WARN RESET.',
      expect: 'TDOA leaves the HUD. The ranging carries on.',
      evidence: G + ' 542', hints: ['icp.drift-warn'], panels: ['icp', 'hud'], do: { control: 'icp.drift-warn', to: 'warn-reset' }, after: { [HUD]: 'none' }, confirm: 'HUD clear',
    },
    {
      id: 'm-pgm1', section: 'Lead the ranging', title: 'Wait for PGM1', control: 'HAD', action: 'Watch the {{quality|0}} at the top.',
      expect: 'It reaches PGM1. The symbol becomes {{+6|1}} and {{PGM1|2}} shows at the bottom right: the pod has fixed the position in three dimensions.',
      evidence: G + ' 542', hints: [RIGHT + T.pgm, RIGHT + T.masterBox, RIGHT + T.corner], panels: ['right-mfd'], confirm: 'PGM1',
      play: { frames: [{ [RIGHT]: 'hadt-m-pgm1' }], seconds: 3, done: 'PGM1. Continue.' },
    },
    {
      id: 'm-end', section: 'Lead the ranging', title: 'End it, keep the target', control: 'Stick TMS', action: 'Press and hold {{TMS aft|0}}.',
      expect: 'The ranging ends and the supporting jets are told. The {{+6|1}} stays designated for the attack.',
      caution: 'A short press would end the ranging and drop the designation too.',
      evidence: G + ' 542, 545', hints: ['stick.tms-ud', RIGHT + T.masterBox], panels: ['stick', 'right-mfd'],
      do: { control: 'stick.tms-ud', to: 'aft', hold: 600, early: 'That was a short press, which would drop the target. Press and hold.' }, after: { [RIGHT]: 'hadt-keep' }, confirm: 'Target kept',
    },
  ],
};

export const datalinkProcedures: AircraftProcedure[] = [setup, tracks, share, tdoa];
