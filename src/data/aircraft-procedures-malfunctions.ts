// F-16C FLCS fault, fuel feed imbalance and landing gear malfunction. Panel indications come from the DCS guide;
// none of these scenarios has a Block 50 checklist, so what the pilot does is each page's own scenario and says so.
import type { AircraftProcedure } from './aircraft-procedures';

const G = 'Eagle Dynamics pp.';
const GUIDE_TITLE = 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026)';
const COMMON = { airframe: 'f-16c', addedAt: '2026-12-18T00:00:00Z', simVersion: 'DCS build not yet verified', status: 'public-preview', model: 'engine', applicability: 'DCS F-16C Block 50 (circa 2007). In-simulator verification pending.' } as const;
const PANELS_NOTE = 'The panels beside the steps are a teaching simulation, not connected to DCS; readings are illustrative where no limit is given.';

const MASTER = 'left-eyebrow.master-caution', FACK = 'left-eyebrow.f-ack';
const FLCS_WARN = 'right-eyebrow.flcs', DBU_ON = 'right-eyebrow.dbu-on', FLCS_FAULT = 'caution.flcs-fault';
const PFLD = 'pfld.display', DBU_SW = 'flt-control.digital-backup', FLCS_RESET = 'flt-control.flcs-reset';
const FLCS_PANELS = ['left-eyebrow', 'right-eyebrow', 'caution', 'pfld'];

const AL = 'fuel-qty.al', FR = 'fuel-qty.fr', TOTAL = 'fuel-qty.total';
const GAUGE = ['fuel-qty-sel', 'fuel-qty'];
const AFT_LOW = 'caution.aft-fuel-low', FWD_LOW = 'caution.fwd-fuel-low', ENG_FEED = 'fuel.eng-feed', QTY_SEL = 'fuel-qty-sel.fuel-qty-sel';
const read = (al: number, fr: number, total: number) => ({ [AL]: String(al), [FR]: String(fr), [TOTAL]: String(total) });

const LG = 'landing-gear.lg-handle', LG_LIGHT = 'landing-gear.gear-handle-light', ALT_GEAR = 'alt-gear.handle';
const NOSE = 'landing-gear.wheels-nose', MAINS = ['left', 'right'].map(w => `landing-gear.wheels-${w}`);
const TO_LDG = 'right-eyebrow.to-ldg-config';
const ALL_WHEELS = [NOSE, ...MAINS];
const wheels = (v: 'on' | 'off') => Object.fromEntries(ALL_WHEELS.map(id => [id, v]));

const flcs: AircraftProcedure = {
  ...COMMON,
  id: 'procedure.dcs-f16c.flcs-failure',
  slug: 'flcs-failure',
  title: 'F-16C — FLCS failure',
  objective: 'Recognise a flight control system fault from its lights and the fault list, try one reset and, when the fault stays, know what digital backup shows and head for a runway.',
  intro: `Scenario: in cruise the flight control system detects a fault that will not clear. The jet still flies. ${PANELS_NOTE}`,
  description: 'Illustrated DCS F-16C flight control system (FLCS) fault: MASTER CAUTION, the FLCS warning light and FLCS FAULT caution, the pilot fault list, F-ACK, the FLCS RESET switch and digital backup.',
  complete: 'Fault confirmed, digital backup selected: recover the jet',
  summary: [
    'The FLCS warning light on the right eyebrow means a fault in the flight control processors, power supplies, inputs or air data, a failed FLCS BIT or locked leading-edge flaps.',
    'The pilot fault list names the fault. Bracketed items are FLCS warnings; the others are cautions. F-ACK acknowledges them.',
    'FLCS RESET clears the warning lights and the fault list only if the faults have actually cleared.',
    'DIGITAL BACKUP selects the backup flight control software: DBU ON lights and the HUD flashes WARN.',
    'For a loss of electrical power to the flight controls, see [electrical failure](procedure:electrical-failure) and [EPU activation](procedure:epu-activation).',
  ],
  next: 'electrical-failure',
  sources: `${GUIDE_TITLE}: FLCS and DBU ON warning lights p. 46; PFLD, F-ACK and caution lights p. 59; fuel quantity indicator p. 58; FLT CONTROL panel p. 71. The guide has no FLCS failure checklist and its only fault list example is a failed ground BIT, drawn here as the example. One reset, then digital backup, and landing as soon as practical are this page’s own scenario.`,
  initial: { [DBU_SW]: 'off', [FLCS_RESET]: 'off' },
  steps: [
    {
      id: 'notice', section: 'Recognise it', title: 'MASTER CAUTION', control: 'MASTER CAUTION button', action: 'Press the lit {{MASTER CAUTION button|0}}, then look at the right eyebrow and caution panel.',
      expect: 'MASTER CAUTION goes out. The {{FLCS warning|1}} and {{FLCS FAULT caution|2}} stay lit: the flight control system has a fault.',
      evidence: G + ' 46, 59', hints: [MASTER, FLCS_WARN, FLCS_FAULT], panels: FLCS_PANELS, do: { control: MASTER, to: 'in' }, confirm: 'FLCS lights',
      show: { [MASTER]: 'on', [FLCS_WARN]: 'on', [FLCS_FAULT]: 'on' },
      after: { [MASTER]: 'off' },
    },
    {
      id: 'list', section: 'Recognise it', title: 'Read the fault list', control: 'Pilot fault list display', action: 'Read the {{fault list|0}}.',
      expect: 'The fault is listed inside a bracket, which marks an FLCS warning. This is the guide’s example, a failed BIT; the list names whichever fault the system has found.',
      evidence: G + ' 59', hints: [PFLD], panels: ['pfld', ...FLCS_PANELS.slice(0, 3)], confirm: 'Fault read',
      show: { [PFLD]: 'flcs-bit-fail' },
    },
    {
      id: 'ack', section: 'Recognise it', title: 'Acknowledge it', control: 'F-ACK button', action: 'Press the {{F-ACK button|0}}.',
      expect: 'F-ACK acknowledges the entry on the list. The {{FLCS warning|1}} stays lit: the fault itself is still there.',
      evidence: G + ' 59', hints: [FACK, FLCS_WARN], panels: FLCS_PANELS, do: { control: FACK, to: 'in' }, confirm: 'Warning still lit',
    },
    {
      id: 'reset', section: 'Try a reset', title: 'FLCS RESET', control: 'FLCS RESET switch', action: 'On the FLT CONTROL panel, hold the {{FLCS RESET switch|0}} at RESET, then let go.',
      expect: 'The reset clears the lights and the fault list only if the faults have actually cleared. Here the {{FLCS warning|1}} stays lit: the fault is real.',
      caution: 'One reset is enough. Do not keep cycling a switch that is not clearing the fault.',
      evidence: G + ' 71', hints: [FLCS_RESET, FLCS_WARN], panels: ['flt-control', ...FLCS_PANELS], do: { control: FLCS_RESET, to: 'reset', hold: 1000 }, confirm: 'Still lit',
    },
    {
      id: 'dbu', section: 'Backup', title: 'DIGITAL BACKUP', control: 'DIGITAL BACKUP switch', action: 'Set the {{DIGITAL BACKUP switch|0}} to DIGITAL BACKUP.',
      expect: 'The {{DBU ON warning|1}} lights and the HUD shows a flashing WARN message. The FLCC is now running its backup software. Move the stick and check that all the surfaces respond.',
      caution: 'The HUD’s flashing WARN is described in the guide but is not drawn on the panels here.',
      evidence: G + ' 46, 71', hints: [DBU_SW, DBU_ON], panels: ['flt-control', 'right-eyebrow'], do: { control: DBU_SW, to: 'backup' }, confirm: 'DBU ON lit',
      after: { [DBU_ON]: 'on' },
    },
    {
      id: 'recover', section: 'Recover', title: 'Head for a runway', control: 'Right eyebrow warning lights', action: 'Tell your flight lead, fly gently and keep an eye on the {{FLCS|0}} and {{DBU ON|1}} lights.',
      expect: 'The fault has not cleared and the jet is on backup software. Turn for a suitable runway and land as soon as practical. If you lose control of the jet, eject.',
      evidence: G + ' 46', hints: [FLCS_WARN, DBU_ON], panels: ['right-eyebrow', 'caution'], confirm: 'Recovering',
    },
  ],
};

const fuelFeed: AircraftProcedure = {
  ...COMMON,
  model: 'fuel',
  id: 'procedure.dcs-f16c.fuel-system-malfunction',
  slug: 'fuel-system-malfunction',
  title: 'F-16C — Fuel system malfunction',
  objective: 'Recognise a fuel feed imbalance from AFT FUEL LOW and the diverging needles, and use the ENG FEED knob to feed the engine from the full end.',
  intro: `Scenario: in cruise the aft reservoir runs low while the forward tanks stay full, and the jet is not balancing itself. ${PANELS_NOTE}`,
  description: 'Illustrated DCS F-16C fuel feed malfunction: AFT FUEL LOW, the AL and FR needles, checking the reservoirs with the FUEL QTY SEL knob and shifting the feed with the ENG FEED knob.',
  complete: 'Aft reservoir recovering, needles level: recheck the fuel',
  summary: [
    'AFT FUEL LOW means the aft reservoir is below 250 lb; FWD FUEL LOW means the forward one is below 400 lb.',
    'AL against FR shows which end is empty. The RSVR position of the FUEL QTY SEL knob shows the reservoirs alone.',
    'ENG FEED at FWD feeds the engine from the forward tanks and moves fuel aft: the centre of gravity shifts rearward. AFT does the opposite.',
    'Back to NORM when the needles are close, and keep watching the total. The normal fix for a drifting balance is in [fuel balance](procedure:fuel-balance).',
  ],
  next: 'fuel-balance',
  sources: `${GUIDE_TITLE}: caution lights p. 60; FUEL QTY SEL panel p. 54; fuel quantity indicator p. 58; ENG FEED knob and fuel flow proportioner p. 67. The guide has no fuel system failure checklist. Choosing FWD when the aft reservoir is low is the guide’s description of the position applied to this page’s own scenario.`,
  initial: { [QTY_SEL]: 'norm', [ENG_FEED]: 'norm' },
  steps: [
    {
      id: 'notice', section: 'Recognise it', title: 'AFT FUEL LOW', control: 'MASTER CAUTION and caution panel', action: 'Press the lit {{MASTER CAUTION button|0}} and look at the caution panel.',
      expect: 'MASTER CAUTION goes out and {{AFT FUEL LOW|1}} stays lit: the aft reservoir is below 250 lb.',
      evidence: G + ' 60', hints: [MASTER, AFT_LOW], panels: ['left-eyebrow', 'caution'], do: { control: MASTER, to: 'in' }, confirm: 'AFT FUEL LOW',
      show: { [MASTER]: 'on', [AFT_LOW]: 'on', [FWD_LOW]: 'off', ...read(900, 3300, 4200) },
      after: { [MASTER]: 'off' },
    },
    {
      id: 'needles', section: 'Recognise it', title: 'Read the needles', control: 'Fuel quantity indicator', action: 'Look at {{AL|0}}, {{FR|1}} and the {{TOTAL counter|2}}.',
      expect: 'AL is far below FR and TOTAL shows the sum: the jet has plenty of fuel but it is in the wrong end. The aft tanks are low and the forward tanks are full.',
      evidence: G + ' 58', hints: [AL, FR, TOTAL], panels: GAUGE, confirm: 'Aft end low',
    },
    {
      id: 'rsvr', section: 'Check', title: 'Look at the reservoirs', control: 'FUEL QTY SEL knob', action: 'Turn the {{FUEL QTY SEL knob|0}} to RSVR.',
      expect: 'The needles now show the two reservoirs alone: AL, the aft one, is low, and FR, the forward one, is not.',
      evidence: G + ' 54', hints: [QTY_SEL, AL, FR], panels: GAUGE, do: { control: QTY_SEL, to: 'rsvr' }, confirm: 'Aft reservoir low',
      show: { ...read(900, 3300, 4200) },
      after: read(200, 480, 4200),
    },
    {
      id: 'back', section: 'Check', title: 'Back to NORM', control: 'FUEL QTY SEL knob', action: 'Turn the {{knob|0}} back to NORM.',
      expect: 'The needles show the fuselage fuel again. Leave the knob at NORM: the bingo and trapped fuel warnings are detected only there.',
      evidence: G + ' 54, 92, 118', hints: [QTY_SEL], panels: GAUGE, do: { control: QTY_SEL, to: 'norm', through: ['test'] }, confirm: 'NORM',
      after: read(900, 3300, 4200),
    },
    {
      id: 'fwd', section: 'Shift the feed', title: 'Feed from the forward tanks', control: 'ENG FEED knob', action: 'On the FUEL panel, turn the {{ENG FEED knob|0}} to FWD.',
      expect: 'Only the forward boost pump runs. The engine burns forward fuel and fuel moves from the forward tanks to the aft, so AL rises. The centre of gravity moves rearward.',
      caution: 'AFT does the reverse: use it only if the forward end is the low one.',
      evidence: G + ' 67', hints: [ENG_FEED], panels: ['fuel', ...GAUGE], do: { control: ENG_FEED, to: 'fwd', through: ['aft'] }, confirm: 'ENG FEED at FWD',
    },
    {
      id: 'watch', section: 'Shift the feed', title: 'Watch it recover', control: 'Fuel quantity indicator and caution panel', action: 'Keep flying and watch {{AL|0}}, {{FR|1}} and {{AFT FUEL LOW|2}}.',
      expect: 'AL climbs and FR falls. {{AFT FUEL LOW|2}} goes out once the aft reservoir is above its limit. The needles come together over about ten seconds here; in the jet it takes much longer.',
      evidence: G + ' 58, 60, 67', hints: [AL, FR, AFT_LOW], panels: [...GAUGE, 'caution', 'fuel'], confirm: 'Aft end recovered',
      ramp: { to: { [AL]: 2100, [FR]: 2100, [TOTAL]: 4200 }, seconds: 10, done: 'The needles are close and the caution has gone. Continue.' },
      after: { [AFT_LOW]: 'off', ...read(2100, 2100, 4200) },
    },
    {
      id: 'norm', section: 'Restore', title: 'Back to NORM', control: 'ENG FEED knob', action: 'Turn the {{ENG FEED knob|0}} back to NORM, then check {{AL|1}} and {{FR|2}} again a little later.',
      expect: 'Both boost pumps run and the jet balances the fuel by itself again. If AFT FUEL LOW comes back, the feed is still failing: shift it again, watch the total and land where you can.',
      evidence: G + ' 67', hints: [ENG_FEED, AL, FR], panels: ['fuel', ...GAUGE], do: { control: ENG_FEED, to: 'norm', through: ['aft'] }, confirm: 'Rechecked',
    },
  ],
};

const gearMalfunction: AircraftProcedure = {
  ...COMMON,
  id: 'procedure.dcs-f16c.landing-gear-malfunction',
  slug: 'landing-gear-malfunction',
  title: 'F-16C — Landing gear malfunction',
  objective: 'Recognise a nose gear that has not locked down from the WHEELS lights and the handle light, try the handle once more, then release the gear with the ALT GEAR handle and return to the normal landing.',
  intro: `Scenario: on the approach you lower the gear and the nose gear does not show down and locked. The jet is otherwise normal and carries no weapons. ${PANELS_NOTE}`,
  description: 'Illustrated DCS F-16C landing gear malfunction: the WHEELS lights, the gear handle light and TO/LDG CONFIG, one more cycle of the gear handle and the ALT GEAR handle.',
  complete: 'Three green: continue with the normal landing',
  summary: [
    'Three green WHEELS lights mean all three legs are down and locked. A dark light is a leg that is not.',
    'The gear handle light stays on while the gear is in transit or has failed to lock where it was commanded.',
    'TO/LDG CONFIG and the gear horn mean the gear is not down (or the trailing-edge flaps are not fully down) below 10,000 feet and 190 knots while descending.',
    'The ALT GEAR handle releases the gear in a hydraulic failure or when the gear handle cannot lower it.',
    'With three green, carry on with the [straight-in approach](procedure:straight-in-approach). A hydraulic failure is in [hydraulic failure](procedure:hydraulic-failure).',
  ],
  next: 'straight-in-approach',
  sources: `${GUIDE_TITLE}: gear extension below 300 knots p. 26; LG handle light and WHEELS lights p. 56; horn silencer p. 57; ALT GEAR handle p. 57; TO/LDG CONFIG p. 46; landing p. 153. The guide has no gear malfunction checklist and does not model a single leg failing to lock: the nose gear failing, one cycle of the handle and then ALT GEAR are this page’s own scenario.`,
  initial: { [LG]: 'up', [ALT_GEAR]: 'stowed', ...wheels('off') },
  steps: [
    {
      id: 'lower', section: 'Recognise it', title: 'Gear down', control: 'LG handle', action: 'Below 300 knots, set the {{LG handle|0}} to DN and wait for the gear.',
      expect: 'The handle’s {{red light|1}} comes on while the gear moves. The two main {{WHEELS lights|2}} come on green.',
      evidence: G + ' 26, 56', hints: [LG, LG_LIGHT, MAINS.join()], panels: ['landing-gear'], do: { control: LG, to: 'dn' }, confirm: 'Two green',
      after: { [LG_LIGHT]: 'on', [MAINS[0]]: 'on', [MAINS[1]]: 'on' },
    },
    {
      id: 'nose', section: 'Recognise it', title: 'The nose light', control: 'WHEELS lights', action: 'Look at the {{nose WHEELS light|0}} and the handle light.',
      expect: 'The nose light stays dark and the handle’s {{red light|1}} stays on: the nose gear has not locked down. A dark light means a leg that is not down and locked.',
      evidence: G + ' 56', hints: [NOSE, LG_LIGHT], panels: ['landing-gear'], confirm: 'Nose not down',
    },
    {
      id: 'config', section: 'Recognise it', title: 'TO/LDG CONFIG', control: 'Right eyebrow and horn silencer', action: 'Look at {{TO/LDG CONFIG|0}} and press the {{HORN SILENCER button|1}}.',
      expect: 'TO/LDG CONFIG is lit and the gear horn has been sounding: below 10,000 feet and 190 knots, descending, with the gear not down. The silencer silences the horn.',
      evidence: G + ' 46, 56–57', hints: [TO_LDG, 'landing-gear.horn-silencer'], panels: ['right-eyebrow', 'landing-gear'], do: { control: 'landing-gear.horn-silencer', to: 'in' }, confirm: 'Horn silenced',
      show: { [TO_LDG]: 'on' },
    },
    {
      id: 'up', section: 'Try again', title: 'Raise the handle', control: 'LG handle', action: 'Tell your flight lead, climb away from the field and raise the {{LG handle|0}}.',
      expect: 'The gear and doors move in transit, then the {{WHEELS lights|1}} go out as the gear retracts.',
      caution: 'Stay below 300 knots with the gear out. One more cycle is this page’s own step; do not keep cycling.',
      evidence: G + ' 26, 56', hints: [LG, ALL_WHEELS.join()], panels: ['landing-gear'], do: { control: LG, to: 'up' }, confirm: 'Gear up',
      after: { ...wheels('off'), [LG_LIGHT]: 'off', [TO_LDG]: 'off' },
    },
    {
      id: 'again', section: 'Try again', title: 'Lower it again', control: 'LG handle', action: 'Set the {{LG handle|0}} to DN again.',
      expect: 'The two mains come down and lock; the {{nose WHEELS light|1}} stays dark and the handle’s red light stays on. The fault is still there.',
      evidence: G + ' 56', hints: [LG, NOSE], panels: ['landing-gear'], do: { control: LG, to: 'dn' }, confirm: 'Nose still dark',
      after: { [LG_LIGHT]: 'on', [MAINS[0]]: 'on', [MAINS[1]]: 'on' },
    },
    {
      id: 'alt', section: 'Alternate gear', title: 'Pull ALT GEAR', control: 'ALT GEAR handle', action: 'Pull the {{ALT GEAR handle|0}}.',
      expect: 'The gear is released. The {{nose WHEELS light|1}} comes on green with the others and the handle’s red light goes out.',
      evidence: G + ' 57', hints: [ALT_GEAR, NOSE], panels: ['alt-gear', 'landing-gear'], do: { control: ALT_GEAR, to: 'pulled' }, confirm: 'Three green',
      after: { [LG_LIGHT]: 'off', ...wheels('on') },
    },
    {
      id: 'land', section: 'Land', title: 'Confirm three green and land', control: 'WHEELS lights', action: 'Check for {{three green|0}} lights again before you commit to the approach.',
      expect: 'Three green: all three legs are down and locked. The normal landing follows. The gear stays down.',
      evidence: G + ' 57, 153', hints: [ALL_WHEELS.join()], panels: ['landing-gear'], confirm: 'Landing',
    },
  ],
};

export const malfunctionProcedures = [flcs, fuelFeed, gearMalfunction];
