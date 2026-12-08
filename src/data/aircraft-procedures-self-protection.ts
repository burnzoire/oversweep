// F-16C self-protection: the radar warning receiver, chaff and flares, and the ECM pod (guide pp. 693–708).
// The displays each step shows are in its `show` and `after`; scripts/procedure-self-protection.ts plays them back.
import type { AircraftProcedure } from './aircraft-procedures';

const G = 'Eagle Dynamics pp.';
const SCOPE = 'threat-warning-azimuth.scope';
const AUX = 'threat-warning-aux';
const PRIME = 'threat-warning-prime';
const GO = 'cmds.status-go';
const RDY = 'cmds.status-dispense';
const QTY = 'cmds.quantity';
const DED = 'ded.display';
const ECM_LIGHT = 'misc.ecm';
const FCR = 'left-mfd.display';
const THREAT = ['threat-warning-azimuth', 'threat-warning-aux'];

const COMMON = {
  airframe: 'f-16c',
  addedAt: '2026-12-08T00:00:00Z',
  simVersion: 'DCS build not yet verified',
  status: 'public-preview',
  model: 'self-protection',
} as const;
const PANELS_NOTE = 'The panels beside the steps are a teaching simulation, not connected to DCS: the threats, their timing and the expendable counts are illustrative.';
const GUIDE_TITLE = 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026)';

const rwr: AircraftProcedure = {
  ...COMMON,
  id: 'procedure.dcs-f16c.rwr',
  slug: 'rwr',
  title: 'F-16C — Radar Warning Receiver',
  objective: 'Power the radar warning receiver, set what it shows, and read a radar as it goes from searching to tracking to guiding a missile.',
  applicability: 'DCS F-16C Block 50 (circa 2007). In-simulator verification pending.',
  intro: `Scenario: you are airborne at medium to high altitude, approaching hostile territory with the radar warning receiver still off. An SA-6 surface-to-air missile battery and a MiG-29 are out there. The jet's [RWR](term:radar-warning-receiver) is the [ALR-56M](record:alr-56). ${PANELS_NOTE}`,
  description: 'Illustrated DCS F-16C radar warning receiver: power it, read the azimuth indicator, set Search and altitude modes, and recognise track and missile launch.',
  complete: 'You can read the threat warning display',
  summary: [
    'Top of the display is the nose. The closer a symbol is to the centre, the more dangerous it is: outside is searching, boxed is tracking, circled inside the ring is guiding a missile.',
    'A chevron marks an airborne radar. The diamond marks the highest priority threat.',
    'The receiver shows radar signals only. It does not tell you the radar has seen you, and a missile that homes on heat gives it nothing.',
    'It cannot hear a radar more than 45° above or below you, so a symbol can vanish while the threat is still there.',
    'Next: answer a threat with [chaff and flares](procedure:chaff-flare) and the [ECM pod](procedure:ecm-pod).',
  ],
  sources: `${GUIDE_TITLE}: radar warning receiver, threat prioritisation and coverage p. 693; azimuth indicator p. 694; Threat Warning Prime panel pp. 695–696; Threat Warning Auxiliary panel p. 696; threat symbols pp. 749–752.`,
  next: 'chaff-flare',
  nextScenario: 'a new scenario',
  steps: [
    {
      id: 'power', section: 'Power and set up', title: 'Power the receiver', control: 'THREAT WARNING AUX, POWER', action: 'On the left auxiliary console, press the {{POWER button|0}}.',
      expect: '{{SYSTEM POWER|1}} lights. The azimuth indicator, upper left of the instrument panel, is live and empty: nothing is painting you yet.',
      evidence: G + ' 696', hints: [AUX + '.power', AUX + '.system-power'], panels: [AUX, 'threat-warning-azimuth'], do: { control: AUX + '.power', to: 'in' }, confirm: 'Powered',
      show: { [SCOPE]: 'off' },
      after: { [SCOPE]: 'clear', [AUX + '.system-power']: 'on', [AUX + '.rwr-power']: 'on', [AUX + '.alt']: 'on', [PRIME + '.open']: 'on', [PRIME + '.handoff-diamond']: 'on' },
    },
    {
      id: 'read', section: 'Read the display', title: 'Read bearing and type', control: 'Azimuth indicator', action: 'Radars appear. Find the {{symbols|0}} and work out where each is from you.',
      expect: 'You are at the centre and the nose is at the top. The 6 is an SA-6 at two o’clock; the 29, with a chevron for an airborne radar, is a MiG-29 behind you and to the left. Both sit round the outside: they are searching. In this scenario the diamond marks the SA-6 as the highest priority.',
      caution: 'A new threat also sounds a tone, set with the THREAT knob on the AUDIO 1 panel. HANDOFF on the prime panel turns the diamond off and on.',
      evidence: G + ' 694–695', hints: [SCOPE], panels: ['threat-warning-azimuth'], confirm: 'Two radars',
      show: { [SCOPE]: 'search', [AUX + '.search-s']: 'flash' },
    },
    {
      id: 'search-on', section: 'Choose what it shows', title: 'Show the search radars', control: 'THREAT WARNING AUX, SEARCH', action: 'The {{S on the SEARCH button|0}} is flashing: radars are being hidden. Press {{SEARCH|1}}.',
      expect: 'S shows steadily on the button and in the centre of the display, and {{BB|2}} appears at ten o’clock: an SA-10’s long-range search radar.',
      evidence: G + ' 694, 696', hints: [AUX + '.search-s', AUX + '.search', SCOPE], panels: [...THREAT], do: { control: AUX + '.search', to: 'in' }, confirm: 'BB shown',
      after: { [AUX + '.search-s']: 'on', [SCOPE]: 'search-s' },
    },
    {
      id: 'search-off', section: 'Choose what it shows', title: 'Hide them again', control: 'THREAT WARNING AUX, SEARCH', action: 'Press {{SEARCH|0}} again to unclutter the display.',
      expect: 'BB goes and the S on the button flashes again, a reminder that something is being left off.',
      evidence: G + ' 696', hints: [AUX + '.search'], panels: [...THREAT], do: { control: AUX + '.search', to: 'in' }, confirm: 'Hidden',
      after: { [AUX + '.search-s']: 'flash', [SCOPE]: 'search' },
    },
    {
      id: 'low', section: 'Choose what it shows', title: 'Try the low altitude table', control: 'THREAT WARNING AUX, ALTITUDE', action: 'Press {{ALTITUDE|0}}.',
      expect: '{{LOW|1}} lights above ALT and an L shows in the centre of the display. Short-range, low-altitude air defences now rank above long-range ones.',
      evidence: G + ' 696', hints: [AUX + '.altitude', AUX + '.low'], panels: [...THREAT], do: { control: AUX + '.altitude', to: 'in' }, confirm: 'L shown',
      after: { [AUX + '.low']: 'on', [SCOPE]: 'search-l' },
    },
    {
      id: 'high', section: 'Choose what it shows', title: 'Back to high altitude', control: 'THREAT WARNING AUX, ALTITUDE', action: 'You are staying high. Press {{ALTITUDE|0}} again.',
      expect: 'LOW goes out and ALT stays lit: the high altitude table.',
      evidence: G + ' 696', hints: [AUX + '.altitude'], panels: [...THREAT], do: { control: AUX + '.altitude', to: 'in' }, confirm: 'ALT only',
      after: { [AUX + '.low']: 'off', [SCOPE]: 'search' },
    },
    {
      id: 'priority', section: 'Choose what it shows', title: 'Select Priority', control: 'Threat Warning Prime, MODE', action: 'Beside the azimuth indicator, press {{MODE|0}}.',
      expect: '{{PRIORITY|1}} replaces OPEN. The display now keeps only the 5 highest priority radars instead of 16. With two radars up, nothing changes yet.',
      evidence: G + ' 695', hints: [PRIME + '.mode', PRIME + '.priority'], panels: [PRIME, 'threat-warning-azimuth'], do: { control: PRIME + '.mode', to: 'in' }, confirm: 'PRIORITY',
      after: { [PRIME + '.priority']: 'on', [PRIME + '.open']: 'off' },
    },
    {
      id: 'track', section: 'The threat builds', title: 'The SA-6 starts tracking', control: 'Azimuth indicator, ACT/PWR', action: 'Watch the {{6|0}}.',
      expect: 'It moves in to just outside the solid ring and gains a box: the radar is tracking. {{ACTIVITY|1}} lights.',
      caution: 'The receiver cannot say whether that radar is tracking you or another aircraft on the same bearing.',
      evidence: G + ' 693–694, 696', hints: [SCOPE, AUX + '.activity'], panels: [...THREAT], confirm: 'Tracking',
      show: { [SCOPE]: 'track', [AUX + '.activity']: 'on' },
    },
    {
      id: 'launch', section: 'The threat builds', title: 'Missile guidance', control: 'Azimuth indicator, LAUNCH', action: 'Watch the {{6|0}} and the {{LAUNCH button|1}}.',
      expect: 'The 6 is inside the ring with a circle round it, and MISSILE LAUNCH flashes: the radar is guiding a missile. This is the symbol to deal with first.',
      caution: 'Act now: manoeuvre, [dispense](procedure:chaff-flare) and [jam](procedure:ecm-pod). An M on the display is a missile’s own radar seeker, which needs the same response.',
      evidence: G + ' 694–695, 752', hints: [SCOPE, PRIME + '.launch'], panels: [PRIME, 'threat-warning-azimuth'], confirm: 'Launch',
      show: { [SCOPE]: 'launch', [PRIME + '.missile-launch']: 'flash' },
    },
    {
      id: 'clear', section: 'The threat builds', title: 'The warning ends', control: 'Azimuth indicator', action: 'The SA-6 drops its lock. Check the {{display|0}}.',
      expect: 'The launch warning and ACTIVITY go out and the 6 is back round the outside, searching.',
      caution: 'Coverage is all round but only 45° above and below. Hard pitch or bank can put a radar in a blind spot and remove a warning while the missile is still coming.',
      evidence: G + ' 693', hints: [SCOPE], panels: [PRIME, ...THREAT], confirm: 'Searching again',
      show: { [SCOPE]: 'search', [AUX + '.activity']: 'off', [PRIME + '.missile-launch']: 'off' },
    },
  ],
};

const chaffFlare: AircraftProcedure = {
  ...COMMON,
  id: 'procedure.dcs-f16c.chaff-flare',
  slug: 'chaff-flare',
  title: 'F-16C — Chaff and Flares',
  objective: 'Power the countermeasures dispenser, check its programs, then dispense by hand, with your consent in semi-automatic and continuously in automatic.',
  applicability: 'DCS F-16C Block 50 (circa 2007) with the radar warning receiver on. In-simulator verification pending.',
  intro: `Scenario: airborne and short of the threat area, with the radar warning receiver on and the countermeasures dispenser, the [ALE-47](record:ale-47), still off. You carry 60 [chaff](term:chaff) and 60 flares. ${PANELS_NOTE} What each program releases depends on how it has been set up.`,
  description: 'Illustrated DCS F-16C chaff and flares: CMDS modes, the bingo and program pages, the CMS on the stick, the CHAFF/FLARE button, SEMI and AUTO.',
  complete: 'Chaff and flares under control',
  summary: [
    'STBY powers the dispenser without letting it dispense; change the manual programs and bingo values there.',
    'Hands on: CMS forward gives the program on the PRGM knob (1–4), CMS left gives program 6, the button on the left wall gives program 5.',
    'SEMI asks with DISPENSE RDY and waits for CMS aft. AUTO starts with consent given and keeps dispensing while you are locked; CMS right stops it.',
    'Automatic programs stop once chaff reads LO. The JETT switch dumps everything at once in any mode, and if the other modes have failed, BYP gives one chaff and one flare per CMS forward press.',
  ],
  sources: `${GUIDE_TITLE}: countermeasures dispensing set and control panel pp. 697–699; CMDS DED pages pp. 700–702; hands-on controls and the CHAFF/FLARE button p. 708; azimuth indicator p. 694.`,
  initial: { 'cmds.mode': 'off', 'cmds.prgm': '1' },
  next: 'ecm-pod',
  nextScenario: 'a new scenario',
  steps: [
    {
      id: 'stby', section: 'Power up', title: 'Power the dispenser', control: 'CMDS MODE knob', action: 'Turn the {{MODE knob|0}} from OFF to STBY.',
      expect: '{{GO|1}} lights and the {{counts|2}} show above CH and FL: 60 and 60. Nothing can be dispensed yet, except by JETT.',
      evidence: G + ' 697–698', hints: ['cmds.mode', GO, QTY], panels: ['cmds'], do: { control: 'cmds.mode', to: 'stby' }, confirm: 'GO, 60 and 60',
      show: { [GO]: 'off', [RDY]: 'off', [QTY]: 'off', [DED]: 'cni', [SCOPE]: 'clear' },
      after: { [GO]: 'lit', [QTY]: 'ch-fl' },
    },
    {
      id: 'switches', section: 'Power up', title: 'Check the switches', control: 'CMDS RWR, CH and FL switches', action: 'Check that {{CH and FL|0}} are ON, and {{RWR|1}} with them.',
      expect: 'CH and FL let chaff and flares leave the aircraft. RWR lets the dispenser use what the warning receiver hears when it picks a program in SEMI and AUTO.',
      evidence: G + ' 698', hints: ['cmds.ch,cmds.fl', 'cmds.rwr'], panels: ['cmds'], confirm: 'All on',
    },
    {
      id: 'list', section: 'Check the programs', title: 'Open the LIST page', control: 'ICP LIST', action: 'Press {{LIST|0}} on the [ICP](term:icp).',
      expect: 'The [DED](term:ded) lists CMDS against key 7.',
      evidence: G + ' 700', hints: ['icp.list'], panels: ['icp', 'ded'], do: { control: 'icp.list', to: 'in' }, confirm: 'LIST',
      after: { [DED]: 'list' },
    },
    {
      id: 'bingo', section: 'Check the programs', title: 'Read the bingo values', control: 'ICP 7', action: 'Press {{7|0}} on the keypad.',
      expect: 'CMDS BINGO: {{LO|1}} will show when chaff is down to 20 or flares to 10. With the voice messages ON you also hear “Chaff flare”, “Counter”, “Low” and “Out”.',
      evidence: G + ' 700', hints: ['icp.key-7', DED], panels: ['icp', 'ded'], do: { control: 'icp.key-7', to: 'in' }, confirm: 'Bingo read',
      after: { [DED]: 'cmds-bingo' },
    },
    {
      id: 'program', section: 'Check the programs', title: 'Read manual program 1', control: 'ICP DCS switch', action: 'Move the {{DCS switch|0}} to SEQ.',
      expect: 'CMDS CHAFF, program 1: 4 cartridges (BQ) 0.5 s apart (BI), done twice (SQ) 2 s apart (SI), so 8 chaff a press. SEQ again would give the flare half of the program.',
      caution: 'To change a value, set CMDS MODE to STBY first, as it is now.',
      evidence: G + ' 701', hints: ['icp.dcs-lr'], panels: ['icp', 'ded'], do: { control: 'icp.dcs-lr', to: 'seq' }, confirm: 'Program read',
      after: { [DED]: 'cmds-chaff-1' },
    },
    {
      id: 'rtn', section: 'Check the programs', title: 'Return to the CNI page', control: 'ICP DCS switch', action: 'Move the {{DCS switch|0}} to RTN.',
      expect: 'The [DED](term:ded) is back on the [CNI page](term:cni-page).',
      evidence: G + ' 700–701', hints: ['icp.dcs-lr'], panels: ['icp', 'ded'], do: { control: 'icp.dcs-lr', to: 'rtn' },
      after: { [DED]: 'cni' },
    },
    {
      id: 'man', section: 'Dispense by hand', title: 'Select manual', control: 'CMDS MODE knob', action: 'Check the {{PRGM knob|0}} is at 1, then turn {{MODE|1}} to MAN.',
      expect: 'The dispenser will release only the manual programs you ask for.',
      evidence: G + ' 698', hints: ['cmds.prgm', 'cmds.mode'], panels: ['cmds'], do: { control: 'cmds.mode', to: 'man' }, confirm: 'MAN',
    },
    {
      id: 'cms-fwd', section: 'Dispense by hand', title: 'Program 1 from the stick', control: 'CMS forward', action: 'Push the {{CMS|0}} forward.',
      expect: 'Program 1 runs and the {{counts|1}} fall, to 52 chaff and 58 flares here.',
      evidence: G + ' 698, 708', hints: ['stick.cms-ud', QTY], panels: ['stick:cms', 'cmds'], do: { control: 'stick.cms-ud', to: 'fwd' }, confirm: '52 and 58',
      after: { [QTY]: 'ch52-fl58' },
    },
    {
      id: 'cms-left', section: 'Dispense by hand', title: 'Program 6', control: 'CMS left', action: 'Push the {{CMS|0}} left.',
      expect: 'Program 6 runs whatever the PRGM knob says: here it is set up as flares only, 4 of them, leaving 54.',
      evidence: G + ' 701–702, 708', hints: ['stick.cms-lr'], panels: ['stick:cms', 'cmds'], do: { control: 'stick.cms-lr', to: 'left' }, confirm: '52 and 54',
      after: { [QTY]: 'ch52-fl54' },
    },
    {
      id: 'button', section: 'Dispense by hand', title: 'Program 5 from the wall', control: 'CHAFF/FLARE dispense button', action: 'Press the {{CHAFF/FLARE button|0}} on the left cockpit wall, above the throttle.',
      expect: 'Program 5 runs, 2 chaff and 2 flares here. The button works without the stick.',
      evidence: G + ' 701, 708', hints: ['sidewall-controls.chaff-flare'], panels: ['sidewall-controls', 'cmds'], do: { control: 'sidewall-controls.chaff-flare', to: 'in' }, confirm: '50 and 52',
      after: { [QTY]: 'ch50-fl52' },
    },
    {
      id: 'semi', section: 'Semi-automatic', title: 'Select SEMI', control: 'CMDS MODE knob', action: 'Turn {{MODE|0}} to SEMI.',
      expect: 'The dispenser will now choose an automatic program for a radar threat, but will not release it until you agree.',
      evidence: G + ' 699', hints: ['cmds.mode'], panels: ['cmds'], do: { control: 'cmds.mode', to: 'semi' },
    },
    {
      id: 'prompt', section: 'Semi-automatic', title: 'The prompt', control: 'CMDS status, azimuth indicator', action: 'An SA-6 locks on. Check the {{display|0}} and the {{CMDS panel|1}}.',
      expect: 'The 6 is boxed, {{DISPENSE RDY|1}} lights and you hear “Counter”.',
      evidence: G + ' 697, 699', hints: [SCOPE, RDY], panels: ['cmds', 'threat-warning-azimuth'], confirm: 'DISPENSE RDY',
      show: { [SCOPE]: 'track', [RDY]: 'lit' },
    },
    {
      id: 'consent', section: 'Semi-automatic', title: 'Give consent', control: 'CMS aft', action: 'Pull the {{CMS|0}} aft.',
      expect: 'One automatic program runs, to 42 and 50 here. {{DISPENSE RDY|1}} comes back, asking again while the threat remains.',
      caution: 'With the ECM pod set to deception jamming, the same press also lets the pod jam.',
      evidence: G + ' 699, 708', hints: ['stick.cms-ud', RDY], panels: ['stick:cms', 'cmds'], do: { control: 'stick.cms-ud', to: 'aft' }, confirm: '42 and 50',
      after: { [QTY]: 'ch42-fl50' },
    },
    {
      id: 'auto', section: 'Automatic', title: 'Select AUTO', control: 'CMDS MODE knob', action: 'With the radar still locked on, turn {{MODE|0}} to AUTO.',
      expect: 'Consent is given the moment you select AUTO, so the automatic program repeats on its own and the {{counts|1}} keep falling.',
      evidence: G + ' 699', hints: ['cmds.mode', QTY], panels: ['cmds', 'threat-warning-azimuth'], do: { control: 'cmds.mode', to: 'auto' }, confirm: 'Dispensing',
      after: { [RDY]: 'off', [QTY]: 'ch26-fl46' },
    },
    {
      id: 'stop', section: 'Automatic', title: 'Stop it', control: 'CMS right', action: 'Push the {{CMS|0}} right.',
      expect: 'Consent is withdrawn and the program in progress is cut off, leaving 26 chaff, just above the bingo of 20, and 46 flares. CMS aft would give consent again.',
      evidence: G + ' 699, 708', hints: ['stick.cms-lr'], panels: ['stick:cms', 'cmds'], do: { control: 'stick.cms-lr', to: 'right' }, confirm: 'Stopped',
    },
  ],
};

const bands = (to: string) => [2, 3, 4, 5].map(n => ({ control: `ecm.band-${n}`, to }));

const ecmPod: AircraftProcedure = {
  ...COMMON,
  id: 'procedure.dcs-f16c.ecm-pod',
  slug: 'ecm-pod',
  title: 'F-16C — ECM Pod',
  objective: 'Warm up the jamming pod, then use its deception and noise modes with the CMDS and the stick, and see what each costs you.',
  applicability: 'DCS F-16C Block 50 (circa 2007) carrying an AN/ALQ-131 or AN/ALQ-184 pod. In-simulator verification pending.',
  intro: `Scenario: airborne with an [ALQ-184](record:alq-184) jamming pod, still off. The radar warning receiver is on and the CMDS is at STBY. The [ALQ-131](record:alq-131) is worked the same way. ${PANELS_NOTE}`,
  description: 'Illustrated DCS F-16C ECM pod: warm up, module buttons, XMIT 1, 2 and 3, consent with the CMS, the ECM light, and the RF switch.',
  complete: 'The pod is set up and you know its modes',
  summary: [
    'Warm it up at STBY early: about 3 minutes, and it will not jam until that is done.',
    'XMIT 1 and 2 are [deception jamming](term:deception-jamming): CMDS at SEMI or AUTO, and it answers a radar that has you locked. 1 keeps your radar working at shorter range; 2 puts it in standby unless an AIM-120 is selected.',
    'XMIT 3 is [noise jamming](term:noise-jamming): CMDS at MAN, radar in standby, transmitting all the time you leave it on, which also gives your position away.',
    'CMS aft lets it transmit and CMS right stops it, except in AUTO, where it needs no consent. The ECM light on the MISC panel tells you it is transmitting.',
    'Jamming buys time. Close enough to the radar, your return burns through it.',
  ],
  sources: `${GUIDE_TITLE}: RF switch and ECM light pp. 47–48; CMDS modes pp. 698–699; jamming and burnthrough pp. 703–705; ECM control panel pp. 706–707; hands-on controls p. 708.`,
  initial: { 'cmds.mode': 'stby' },
  steps: [
    {
      id: 'stby', section: 'Warm up', title: 'Warm up the pod', control: 'ECM power switch', action: 'On the left console, set the {{ECM power switch|0}} to STBY.',
      expect: 'The pod is powered and starts warming up, about 3 minutes. It neither processes threats nor transmits.',
      evidence: G + ' 706', hints: ['ecm.power'], panels: ['ecm'], do: { control: 'ecm.power', to: 'stby' },
      show: { [GO]: 'lit', [RDY]: 'off', [QTY]: 'ch-fl', [SCOPE]: 'search', [FCR]: 'fcr-not-soi' },
    },
    {
      id: 'semi', section: 'Warm up', title: 'CMDS to SEMI', control: 'CMDS MODE knob', action: 'Turn the {{CMDS MODE knob|0}} to SEMI.',
      expect: 'At OFF and STBY the dispenser holds the pod silent. SEMI allows deception jamming, with your consent.',
      evidence: G + ' 698–699', hints: ['cmds.mode'], panels: ['cmds'], do: { control: 'cmds.mode', to: 'semi' },
    },
    {
      id: 'opr', section: 'Deception jamming', title: 'Pod to OPR', control: 'ECM power switch', action: 'With the warm-up over, set the {{power switch|0}} to OPR.',
      expect: 'The pod now processes threat signals. Selected early, it would wait out the rest of the warm-up before transmitting.',
      evidence: G + ' 706', hints: ['ecm.power'], panels: ['ecm'], do: { control: 'ecm.power', to: 'opr' },
    },
    {
      id: 'bands', section: 'Deception jamming', title: 'Enable the modules', control: 'ECM module buttons 1–5', action: 'Press in module buttons {{1 to 5|0}}.',
      expect: 'Each latches in and its band may transmit. Which bands you pick makes no difference against a given threat in DCS.',
      evidence: G + ' 706–707', hints: ['ecm.band-1,ecm.band-4,ecm.band-5'], panels: ['ecm'], do: { control: 'ecm.band-1', to: 'in' }, also: bands('in'), confirm: 'Modules in',
    },
    {
      id: 'xmit', section: 'Deception jamming', title: 'Check XMIT is at 1', control: 'XMIT switch', action: 'Check the {{XMIT switch|0}} is at 1.',
      expect: 'Deception jamming with avionics priority: your radar keeps working, with shorter detection and lock ranges.',
      evidence: G + ' 706', hints: ['ecm.xmit'], panels: ['ecm', 'left-mfd'], confirm: 'XMIT 1',
    },
    {
      id: 'lock', section: 'Deception jamming', title: 'A radar locks on', control: 'Azimuth indicator, ECM light', action: 'An SA-6 starts tracking you. Check the {{display|0}} and the {{ECM light|1}}.',
      expect: 'The 6 is boxed and DISPENSE RDY lights, but the ECM light stays dark: in SEMI the pod is waiting for your consent.',
      evidence: G + ' 699', hints: [SCOPE, ECM_LIGHT], panels: ['threat-warning-azimuth', 'misc', 'cmds'], confirm: 'Locked, not jamming',
      show: { [SCOPE]: 'track', [RDY]: 'lit' },
    },
    {
      id: 'consent', section: 'Deception jamming', title: 'Let it jam', control: 'CMS aft', action: 'Pull the {{CMS|0}} aft.',
      expect: 'The {{ECM light|1}} comes on: the pod is transmitting against the radar that has you. The same press dispenses one automatic countermeasure program.',
      evidence: G + ' 47, 699, 708', hints: ['stick.cms-ud', ECM_LIGHT], panels: ['stick:cms', 'misc', 'cmds'], do: { control: 'stick.cms-ud', to: 'aft' }, confirm: 'ECM light on',
      after: { [ECM_LIGHT]: 'on', [QTY]: 'ch52-fl58' },
    },
    {
      id: 'revoke', section: 'Deception jamming', title: 'Stop it', control: 'CMS right', action: 'Push the {{CMS|0}} right.',
      expect: 'The {{ECM light|1}} goes out and stays out until you give consent again.',
      evidence: G + ' 699, 708', hints: ['stick.cms-lr', ECM_LIGHT], panels: ['stick:cms', 'misc'], do: { control: 'stick.cms-lr', to: 'right' }, confirm: 'Light out',
      after: { [ECM_LIGHT]: 'off' },
    },
    {
      id: 'xmit-2', section: 'Deception jamming', title: 'Give the pod priority', control: 'XMIT switch', action: 'Set {{XMIT|0}} to 2.',
      expect: 'Still deception jamming, but now your radar goes to {{standby|1}}. With an AIM-120 selected it keeps working, as in position 1.',
      evidence: G + ' 706', hints: ['ecm.xmit', FCR], panels: ['ecm', 'left-mfd'], do: { control: 'ecm.xmit', to: '2' }, confirm: 'Radar standby',
      after: { [FCR]: 'fcr-stby' },
    },
    {
      id: 'xmit-3', section: 'Noise jamming', title: 'Select noise', control: 'XMIT switch', action: 'Set {{XMIT|0}} to 3.',
      expect: 'Noise jamming: continuous, ahead of any lock, with the radar in standby.',
      evidence: G + ' 704, 706', hints: ['ecm.xmit'], panels: ['ecm', 'left-mfd'], do: { control: 'ecm.xmit', to: '3' },
    },
    {
      id: 'man', section: 'Noise jamming', title: 'CMDS to MAN', control: 'CMDS MODE knob', action: 'Turn the {{CMDS MODE knob|0}} to MAN.',
      expect: 'Noise jamming works only in MAN, and you switch it on and off yourself.',
      evidence: G + ' 698, 706', hints: ['cmds.mode'], panels: ['cmds'], do: { control: 'cmds.mode', to: 'man' },
      after: { [RDY]: 'off' },
    },
    {
      id: 'noise-on', section: 'Noise jamming', title: 'Noise on', control: 'CMS aft', action: 'Pull the {{CMS|0}} aft.',
      expect: 'The {{ECM light|1}} comes on and stays on.',
      caution: 'Noise can show hostile radars and aircraft where you are before they would otherwise have found you.',
      evidence: G + ' 698, 704, 706', hints: ['stick.cms-ud', ECM_LIGHT], panels: ['stick:cms', 'misc'], do: { control: 'stick.cms-ud', to: 'aft' }, confirm: 'Jamming',
      after: { [ECM_LIGHT]: 'on' },
    },
    {
      id: 'noise-off', section: 'Noise jamming', title: 'Noise off', control: 'CMS right', action: 'Push the {{CMS|0}} right.',
      expect: 'The {{ECM light|1}} goes out.',
      evidence: G + ' 698, 708', hints: ['stick.cms-lr', ECM_LIGHT], panels: ['stick:cms', 'misc'], do: { control: 'stick.cms-lr', to: 'right' }, confirm: 'Light out',
      after: { [ECM_LIGHT]: 'off' },
    },
    {
      id: 'quiet', section: 'Emissions control', title: 'Go quiet', control: 'RF switch', action: 'The threat has gone. On the MISC panel, set the {{RF switch|0}} to QUIET.',
      expect: 'In MAN and SEMI, consent to transmit is withdrawn; CMS aft would still restore it. In AUTO the pod could not transmit at all while the switch is out of NORM.',
      caution: 'QUIET silences more than the pod: the radar transmits only in tracking and air combat modes, IFF replies stop except in EMER, TACAN only receives and datalink drops to low power.',
      evidence: G + ' 47–48', hints: ['misc.rf'], panels: ['misc', 'threat-warning-azimuth'], do: { control: 'misc.rf', to: 'quiet' }, confirm: 'QUIET',
      show: { [SCOPE]: 'search' },
    },
    {
      id: 'auto', section: 'Emissions control', title: 'Leave it in automatic', control: 'RF switch, XMIT switch, CMDS MODE knob', action: 'Set the {{RF switch|0}} to NORM, {{XMIT|1}} to 1 and the {{CMDS MODE knob|2}} to AUTO.',
      expect: 'With the pod at OPR it will now deception-jam any radar that locks you, with no consent needed, and your radar stays available.',
      caution: 'AUTO also gives consent to dispense: a lock now runs chaff and flare programs repeatedly until you push CMS right or chaff reaches bingo.',
      evidence: G + ' 699, 706', hints: ['misc.rf', 'ecm.xmit', 'cmds.mode'], panels: ['misc', 'ecm', 'cmds'], do: { control: 'misc.rf', to: 'norm' }, also: [{ control: 'ecm.xmit', to: '1' }, { control: 'cmds.mode', to: 'auto' }], confirm: 'Set',
      after: { [FCR]: 'fcr-not-soi' },
    },
  ],
};

export const selfProtectionProcedures: AircraftProcedure[] = [rwr, chaffFlare, ecmPod];
