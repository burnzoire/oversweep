// F-16C identification: interrogate contacts with the AIFF, and identify a bugged target with NCTR.
// The displays each step shows are in its `show`, `after` and `play`; scripts/procedure-states.ts plays them back.
import type { AircraftProcedure } from './aircraft-procedures';
import { IFF_SPOTS as S } from './cockpit/f16c/iff-spots.ts';

const G = 'Eagle Dynamics pp.';
const GUIDE_TITLE = 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026)';
const FCR = 'left-mfd.display';
const fcr = (spot: string) => FCR + spot;
const PANELS_NOTE = 'The panels beside the steps are a teaching simulation, not connected to DCS; positions are made up.';
const LOS = { control: 'stick.tms-lr', to: 'left', hold: 500, early: 'That was a short press, which scans ±60° about the nose instead. Press and hold.' };
const SCAN = { control: 'stick.tms-lr', to: 'left', short: 500, early: 'That was held long enough to be a line-of-sight interrogation. Press briefly.' };
const common = (slug: string): Pick<AircraftProcedure, 'id' | 'slug' | 'airframe' | 'addedAt' | 'applicability' | 'simVersion' | 'status' | 'model'> => ({
  id: `procedure.dcs-f16c.${slug}`,
  slug,
  airframe: 'f-16c',
  addedAt: '2026-12-14T00:00:00Z',
  applicability: 'DCS F-16C Block 50 (circa 2007). In-simulator verification pending.',
  simVersion: 'DCS build not yet verified',
  status: 'public-preview',
  model: 'iff',
});

const interrogate: AircraftProcedure = {
  ...common('iff-interrogate'),
  title: 'F-16C — IFF: set up and interrogate',
  objective: 'Check the IFF is ready, interrogate the sky ahead with a SCAN, then interrogate one contact along the radar cursor with a LOS interrogation, and read what a reply and a missing reply mean.',
  intro: `Scenario: you are on a combat air patrol at 28,000 ft, heading north. The radar is on the left [MFD](term:mfd) in [RWS](term:range-while-search) at 40 NM and is the [SOI](term:soi). There are contacts ahead and nobody has told you who they are. ${PANELS_NOTE}`,
  description: 'Illustrated DCS F-16C IFF: check the IFF panel and RF switch, send SCAN and LOS Mode 4 interrogations from the stick, and read the replies on the radar.',
  complete: 'The friendlies have answered; one contact has not',
  summary: [
    'MASTER in NORM, C & I in UFC, the radar showing M4 and the radar as sensor of interest: you can interrogate.',
    'TMS left short is a SCAN, ±60° about the nose. Held longer than half a second it is a LOS interrogation, ±15° about the radar cursor.',
    'A green circle with a 4 is a friend. It shows for two seconds, and can appear where the radar has nothing.',
    'No reply does not make a contact hostile: it can be neutral, civilian, or a friend whose transponder is not answering.',
    'Next: [identify a bugged target](procedure:radar-identify).',
  ],
  next: 'radar-identify',
  sources: `${GUIDE_TITLE}: the IFF panel pp. 67–68; the RF switch p. 48; the stick switches with the radar as SOI p. 88; the AIFF, its interrogations and replies pp. 433–435.`,
  steps: [
    {
      id: 'master', section: 'Is it ready', title: 'Check the MASTER knob', control: 'IFF panel, MASTER knob', action: 'On the IFF panel, check the {{MASTER knob|0}} is at NORM.',
      expect: 'The interrogator and the transponder, which answers other people’s interrogations, are both on. STBY would leave you able to ask but not answer, and OFF does neither.',
      caution: 'DCS may not model this knob: check it, but do not expect moving it to change anything.',
      evidence: G + ' 67, 433–434', hints: ['iff.master'], panels: ['iff'], confirm: 'MASTER at NORM',
      show: { [FCR]: 'fcr-iff-ready' },
    },
    {
      id: 'c-and-i', section: 'Is it ready', title: 'Check the C & I knob', control: 'IFF panel, C & I knob', action: 'Check the {{C & I knob|0}} is at [UFC](term:ufc).',
      expect: 'The IFF and the UHF radio are worked from the upfront controls. BACK UP hands them to this panel and the UHF backup panel.',
      evidence: G + ' 68', hints: ['iff.c-and-i'], panels: ['iff'], confirm: 'C & I at UFC',
    },
    {
      id: 'rf', section: 'Is it ready', title: 'Check the RF switch', control: 'MISC panel, RF switch', action: 'Check the {{RF switch|0}} is at NORM.',
      expect: 'All emissions are allowed.',
      caution: 'In QUIET or SILENT you can still interrogate, but with MASTER at NORM your transponder stops replying: to a friend you are now the contact that does not answer.',
      evidence: G + ' 48, 435', hints: ['misc.rf'], panels: ['misc'], confirm: 'RF at NORM',
    },
    {
      id: 'm4', section: 'Is it ready', title: 'Find the mode status', control: 'Left MFD, FCR format', action: 'Find the {{mode status|0}} at the lower left of the radar format.',
      expect: 'It reads M4: interrogations go out in Mode 4, the encrypted military mode, which is the only one DCS uses. OFF here would mean the MASTER knob is off.',
      evidence: G + ' 433–434', hints: [fcr(S.mode)], panels: ['left-mfd'], confirm: 'M4 showing',
    },
    {
      id: 'scan', section: 'Scan', title: 'Interrogate the sky ahead', control: 'TMS left (short)', action: 'Press the {{TMS left|0}}, briefly.',
      expect: '{{SCAN|1}} shows under M4 while the antennas on the nose sweep ±60° either side and ±60° up and down.',
      caution: 'The radar must be the sensor of interest for TMS left to interrogate.',
      evidence: G + ' 88, 434', hints: ['stick.tms-lr', fcr(S.status)], panels: ['stick:tms', 'left-mfd'], do: SCAN, after: { [FCR]: 'fcr-iff-scan' },
      confirm: 'SCAN showing',
    },
    {
      id: 'replies', section: 'Scan', title: 'Read the replies', control: 'Left MFD, FCR format', action: 'Watch for green circles.',
      expect: 'Two green circles, each with a 4: two correct Mode 4 replies, so two friends. {{One sits by a radar return|0}}. {{The other has no return|1}}: the radar has not detected that aircraft, but it answered. {{The radar return right of centre|2}} has not answered.',
      caution: 'The replies show for two seconds, a snapshot, and are less precise than the radar: a circle can sit a little off its return. Interrogate again if you missed them. They stay up here so you can read them.',
      evidence: G + ' 434–435', hints: [fcr(S.friend), fcr(S.ghost), fcr(S.unknown)], panels: ['left-mfd'], confirm: 'Two friends',
      play: { frames: [{ [FCR]: 'fcr-iff-replies' }], seconds: 1, done: 'Two replies are showing. Continue.' },
    },
    {
      id: 'cursor', section: 'One contact', title: 'Put the cursor on the silent one', control: 'RDR CURSOR/ENABLE', action: 'Steer the radar cursor onto the {{contact that did not answer|1}} with the {{RDR CURSOR/ENABLE switch|0}}: up and right.',
      expect: 'The cursor brackets it. The green circles have gone.',
      evidence: G + ' 434–435', hints: ['throttle.cursor-ud', fcr(S.unknown)], panels: ['throttle:cursor', 'left-mfd'],
      show: { [FCR]: 'fcr-iff-ready' }, do: { control: 'throttle.cursor-ud', to: 'up' }, also: [{ control: 'throttle.cursor-lr', to: 'fwd' }], after: { [FCR]: 'fcr-iff-cursor' },
      confirm: 'Cursor on it',
    },
    {
      id: 'los', section: 'One contact', title: 'Ask along the cursor', control: 'TMS left (held)', action: 'Press and hold the {{TMS left|0}} for more than half a second.',
      expect: '{{LOS|1}} shows: a line-of-sight interrogation, only ±15° either side of the cursor, still ±60° up and down.',
      evidence: G + ' 434', hints: ['stick.tms-lr', fcr(S.status)], panels: ['stick:tms', 'left-mfd'], do: LOS, after: { [FCR]: 'fcr-iff-los' },
      confirm: 'LOS showing',
    },
    {
      id: 'no-reply', section: 'One contact', title: 'Nothing comes back', control: 'Left MFD, FCR format', action: 'Watch {{the contact|0}}.',
      expect: 'No circle. It has twice failed to give a correct Mode 4 reply.',
      caution: 'That does not make it hostile. It can be a neutral or a civilian aircraft, or a friendly whose transponder is off, quiet or not giving the right code. A missing reply is one piece of evidence, to weigh with its type, its speed and height, where it came from, AWACS and the datalink, under your [rules of engagement](term:roe).',
      evidence: G + ' 435', hints: [fcr(S.unknown)], panels: ['left-mfd'], confirm: 'Still unknown',
      play: { frames: [{ [FCR]: 'fcr-iff-los-reply' }], seconds: 1.5, done: 'No reply. Continue.' },
    },
  ],
};

const identify: AircraftProcedure = {
  ...common('radar-identify'),
  title: 'F-16C — Radar: identify a bugged target (NCTR)',
  objective: 'Use non-cooperative target recognition to find the aircraft type of a bugged target, meet its range and aspect limits, and interrogate it at the same time.',
  intro: `Scenario: you are on a combat air patrol at 28,000 ft. The radar is the [SOI](term:soi). You have bugged a contact ahead in [SAM](term:situation-awareness-mode), with the radar cursor on it, and your [rules of engagement](term:roe) need it identified before you shoot. ${PANELS_NOTE}`,
  description: 'Illustrated DCS F-16C non-cooperative target recognition: check the aspect and range limits, run NCTR with a held TMS left, and read an invalid result and then an aircraft type.',
  complete: 'The bugged target is a MiG-29',
  summary: [
    'With a target bugged, TMS left held runs NCTR on it and a LOS interrogation along the cursor together.',
    'NCTR needs the target within 25 NM, and nose-on or tail-on: aspect 3L to 3R, or 15L to 15R.',
    'INVL: outside those limits. UKN: inside them, but no match. A code such as MG29: the type.',
    'The symbol takes the shape and colour the jet holds for that type: hostile, suspect, friendly or unknown. Datalink tracks can change it.',
    'That is a preset for the type, not proof of its side: check who flies it in this fight.',
  ],
  sources: `${GUIDE_TITLE}: the stick switches with the radar as SOI p. 88; the bugged target and its data pp. 404–405; NCTR, its limits, symbols and type codes pp. 431–432; the AIFF pp. 433–435.`,
  steps: [
    {
      id: 'aspect', section: 'The limits', title: 'Read the aspect angle', control: 'Left MFD, FCR format', action: 'Find the {{aspect angle|0}} at the left of the data along the top.',
      expect: 'It reads 16R: you are 160° round from its tail, on its right, so it is nearly nose-on. NCTR reads the turning blades of an engine, so it works only from near the nose or near the tail: 0° to 30° or 150° to 180°, shown as 3L to 3R or 15L to 15R.',
      evidence: G + ' 405, 431', hints: [fcr(S.aspect)], panels: ['left-mfd'], confirm: 'Aspect is good',
      show: { [FCR]: 'fcr-nctr-far' },
    },
    {
      id: 'try', section: 'Too far', title: 'Try it now', control: 'TMS left (held)', action: 'The {{target|1}} is about 32 NM out. Press and hold the {{TMS left|0}} for more than half a second.',
      expect: '{{LOS|2}} shows: the jet interrogates along the cursor and runs NCTR on the bugged target at once.',
      evidence: G + ' 431', hints: ['stick.tms-lr', fcr(S.bug), fcr(S.status)], panels: ['stick:tms', 'left-mfd'], do: LOS, after: { [FCR]: 'fcr-nctr-far-los' },
      confirm: 'LOS showing',
    },
    {
      id: 'invl', section: 'Too far', title: 'Read INVL', control: 'Left MFD, top row', action: 'Watch the {{aircraft type field|0}} in the data along the top.',
      expect: 'It reads INVL, invalid: the target is outside the range or aspect limits, here the 25 NM range limit. The symbol does not change, and no green circle has appeared by it.',
      evidence: G + ' 431', hints: [fcr(S.type)], panels: ['left-mfd'], confirm: 'Too far',
      play: { frames: [{ [FCR]: 'fcr-nctr-invl' }], seconds: 1.5, done: 'INVL. Continue.' },
    },
    {
      id: 'close', section: 'In range', title: 'Close inside 25 NM', control: 'Left MFD, FCR format', action: 'Hold your heading and watch {{the target|0}} come down the screen.',
      expect: 'It is now about 23 NM out, still nearly nose-on.',
      caution: 'You are closing on an aircraft you have not identified. Keep your own weapon limits, and its likely ones, in mind.',
      evidence: G + ' 431', hints: [fcr(S.near)], panels: ['left-mfd'], confirm: 'Inside 25 NM',
      play: { frames: [{ [FCR]: 'fcr-nctr-close-1' }, { [FCR]: 'fcr-nctr-close-2' }, { [FCR]: 'fcr-nctr-near' }], seconds: 1.5, done: 'Inside 25 NM. Continue.' },
    },
    {
      id: 'again', section: 'In range', title: 'Run it again', control: 'TMS left (held)', action: 'Press and hold the {{TMS left|0}} again.',
      expect: '{{LOS|1}} shows again.',
      evidence: G + ' 431', hints: ['stick.tms-lr', fcr(S.status)], panels: ['stick:tms', 'left-mfd'], do: LOS, after: { [FCR]: 'fcr-nctr-near-los' },
      confirm: 'LOS showing',
    },
    {
      id: 'type', section: 'In range', title: 'Read the type', control: 'Left MFD, FCR format', action: 'Read the {{aircraft type field|0}}, then look at {{the symbol|1}}.',
      expect: 'MG29: a MiG-29. The symbol is now a red triangle: the jet holds that type as hostile, and there is still no Mode 4 reply.',
      caution: 'The other shapes are a green circle for friendly, a yellow square for suspect and a white square for unknown. Datalink information can change what is shown.',
      evidence: G + ' 431–432', hints: [fcr(S.type), fcr(S.nearSymbol)], panels: ['left-mfd'], confirm: 'MiG-29',
      play: { frames: [{ [FCR]: 'fcr-nctr-id' }], seconds: 1.5, done: 'MG29. Continue.' },
    },
    {
      id: 'decide', section: 'Decide', title: 'Put it together', control: 'Left MFD, FCR format', action: 'Weigh what you now have.',
      expect: 'A MiG-29, hot, with no friendly reply. Whether that is enough depends on your [rules of engagement](term:roe) and on who flies MiG-29s in this fight: the red triangle goes by the type alone, not by who is flying it. AWACS or a datalink track can add to it. UKN in place of a type would mean NCTR ran within its limits and matched nothing it holds.',
      evidence: G + ' 431–432, 435', hints: [], panels: ['left-mfd'], confirm: 'Done',
    },
  ],
};

export const iffProcedures: AircraftProcedure[] = [interrogate, identify];
