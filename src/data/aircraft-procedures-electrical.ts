// F-16C electrical, hydraulic and EPU. Panel indications come from the DCS guide; what each
// hydraulic system powers and the pilot's EPU action come from US Air Force accident reports,
// none of which is a Block 50 jet. Gauge readings between the sourced limits are illustrative.
import type { AircraftProcedure } from './aircraft-procedures';

const G = 'Eagle Dynamics pp.';
const R1991 = 'USAF accident report, F-16C 88-0453 (13 March 1991), pp. 1–4, 7';
const R2020 = 'USAF Accident Investigation Board report, F-16CM 94-0043 (30 June 2020), pp. 10–12, 24–25';
const URL_1991 = 'https://www.f-16.net/downloads/F-16-AIB-Reports/88-0453.pdf';
const URL_2020 = 'https://www.airandspaceforces.com/app/uploads/2020/11/F-16-Mishap-AIB-30-June-2020-Shaw-AFB-ACC.pdf';
const GUIDE_TITLE = 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026)';
const COMMON = { airframe: 'f-16c', addedAt: '2026-12-17T00:00:00Z', simVersion: 'DCS build not yet verified', status: 'public-preview', model: 'engine', applicability: 'DCS F-16C Block 50 (circa 2007). In-simulator verification pending.' } as const;
const PANELS_NOTE = 'The panels beside the steps are a teaching simulation, not connected to DCS; readings are illustrative where no limit is given.';

const HYD_A = 'hyd-pressure.hyd-a', HYD_B = 'hyd-pressure.hyd-b', HYD_OIL = 'right-eyebrow.hyd-oil-press';
const RPM = 'engine-instruments.rpm', FTIT = 'engine-instruments.ftit', OIL = 'engine-instruments.oil', NOZ = 'engine-instruments.noz-pos';
const MASTER = 'left-eyebrow.master-caution', ELEC_SYS = 'caution.elec-sys', SEAT = 'caution.seat-not-armed';
const MAIN_GEN = 'elec.main-gen', STBY_GEN = 'elec.stby-gen', RESET = 'elec.caution-reset';
const BATT_FAIL = 'elec.acft-batt-fail', FLCS_PMG = 'elec.flcs-pmg';
const GUARD = 'epu.epu-guard', EPU = 'epu.epu', EPU_RUN = 'epu.epu-run', HYDRAZN = 'epu.hydrazn', AIR = 'epu.air';
const EPU_FUEL = 'epu-fuel.epu-fuel';
const LG = 'landing-gear.lg-handle', LG_LIGHT = 'landing-gear.gear-handle-light', HOOK = 'landing-gear.hook', ALT_GEAR = 'alt-gear.handle';
const WHEELS = ['nose', 'left', 'right'].map(w => `landing-gear.wheels-${w}`);
const wheels = (v: 'on' | 'off') => Object.fromEntries(WHEELS.map(id => [id, v]));
const CRUISE = { [OIL]: '45', [NOZ]: '15', [RPM]: '88', [FTIT]: '750' };

const indications: AircraftProcedure = {
  ...COMMON,
  id: 'procedure.dcs-f16c.electrical-hydraulic-indications',
  slug: 'electrical-hydraulic-indications',
  title: 'F-16C — Electrical, hydraulic and EPU indications',
  objective: 'Read the hydraulic pressures and the EPU fuel, know what each hydraulic system powers, and know what the electrical and EPU lights report.',
  intro: `Scenario: in level flight with everything working. You are going to look over the gauges, panels and lights that report on the electrical system, the two hydraulic systems and the [emergency power unit](term:epu) before anything goes wrong with them. ${PANELS_NOTE}`,
  description: 'Illustrated DCS F-16C electrical, hydraulic and EPU indications: the HYD PRESS gauges and what each system powers, the ELEC panel lights, the EPU panel and the EPU fuel gauge.',
  complete: 'Gauges and lights understood',
  summary: [
    'Both hydraulic systems read 2,850–3,250 psi. Each one can move the flight controls and leading-edge flaps.',
    'System B also powers the landing gear, nosewheel steering, wheel brakes, jet fuel starter, air refuelling system and gun.',
    'MAIN GEN and STBY GEN report the two generators. The EPU starts by itself when both are lost or both hydraulic systems fail.',
    'The EPU supplies hydraulic system A and the emergency buses, for about 10 to 15 minutes on a full tank of hydrazine.',
    'Next: [an electrical failure](procedure:electrical-failure), [a hydraulic failure](procedure:hydraulic-failure) and [the EPU running](procedure:epu-activation). The ground check of the EPU is in [before takeoff](procedure:before-takeoff).',
  ],
  next: 'electrical-failure',
  sources: `${GUIDE_TITLE}: HYD/OIL PRESS p. 46; caution lights pp. 59–60; HYD PRESS and EPU fuel p. 61; EPU and ELEC panels pp. 64–65; fuel flow proportioner p. 67. What each hydraulic system powers is from ${R2020} (${URL_2020}), about an F-16CM whose block the report text does not give.`,
  initial: { 'elec.main-pwr': 'main-pwr', [EPU]: 'norm' },
  steps: [
    {
      id: 'pressure', section: 'Hydraulics', title: 'The two pressures', control: 'HYD PRESS indicators', action: 'Read the {{A|0}} and {{B|1}} hydraulic pressure indicators.',
      expect: 'Both read about 3,100 psi. Normal is 2,850 to 3,250 psi.',
      evidence: G + ' 61', hints: [HYD_A, HYD_B], panels: ['hyd-pressure'], confirm: 'Both normal',
      show: { [HYD_A]: '3100', [HYD_B]: '3100' },
    },
    {
      id: 'users', section: 'Hydraulics', title: 'What each one powers', control: 'HYD PRESS indicators', action: 'Look at the {{A|0}} and {{B|1}} indicators again and note what depends on each.',
      expect: 'Either system can move the flight controls and leading-edge flaps. System B also powers the landing gear, nosewheel steering, wheel brakes, jet fuel starter, air refuelling system and gun. System A also drives the fuel flow proportioner.',
      evidence: R2020 + '; ' + G + ' 67', hints: [HYD_A, HYD_B], panels: ['hyd-pressure'], confirm: 'Understood',
    },
    {
      id: 'warning', section: 'Hydraulics', title: 'HYD/OIL PRESS', control: 'Right eyebrow warning lights', action: 'Look at the {{HYD/OIL PRESS|0}} warning.',
      expect: 'It lights when either hydraulic system is below 1,000 psi, or engine oil pressure is low. The two gauges and the oil pressure indicator tell you which it is.',
      caution: 'It is shown lit here as an example.',
      evidence: G + ' 46', hints: [HYD_OIL], panels: ['right-eyebrow', 'hyd-pressure'], confirm: 'Understood',
      show: { [HYD_OIL]: 'on' },
    },
    {
      id: 'elec', section: 'Electrics', title: 'The generator lights', control: 'ELEC panel and caution lights', action: 'Look at {{MAIN GEN|0}}, {{STBY GEN|1}} and {{ELEC SYS|2}}.',
      expect: 'MAIN GEN means no main or external power on the non-essential AC buses. STBY GEN means the standby generator is not available. ELEC SYS on the caution panel sends you to the ELEC panel to see which light is on.',
      caution: 'They are shown lit here as examples.',
      evidence: G + ' 59, 65', hints: [MAIN_GEN, STBY_GEN, ELEC_SYS], panels: ['elec', 'caution'], confirm: 'Understood',
      show: { [HYD_OIL]: 'off', [MAIN_GEN]: 'on', [STBY_GEN]: 'on', [ELEC_SYS]: 'on' },
    },
    {
      id: 'battery', section: 'Electrics', title: 'Battery and flight control power', control: 'ELEC panel', action: 'Look at the {{battery FAIL|0}} and {{FLCS PMG|1}} lights.',
      expect: 'FAIL means a battery failure in flight, at 20 volts or less. FLCS PMG means no flight control branch is getting power from its own generator.',
      caution: 'They are shown lit here as examples.',
      evidence: G + ' 65', hints: [BATT_FAIL, FLCS_PMG], panels: ['elec'], confirm: 'Understood',
      show: { [MAIN_GEN]: 'off', [STBY_GEN]: 'off', [ELEC_SYS]: 'off', [BATT_FAIL]: 'on', [FLCS_PMG]: 'on' },
    },
    {
      id: 'epu', section: 'Emergency power', title: 'The EPU switch and lights', control: 'EPU panel', action: 'Check the {{EPU switch|0}}, then note the {{run|1}}, {{HYDRAZN|2}} and {{AIR|3}} lights.',
      expect: 'The switch is at NORM under its guard: the EPU starts by itself. The run light shows it is making hydraulic pressure, AIR that it is running on engine bleed air and HYDRAZN that it is burning hydrazine.',
      evidence: G + ' 64', hints: [EPU, EPU_RUN, HYDRAZN, AIR], panels: ['epu'], confirm: 'NORM, lights out',
      show: { [BATT_FAIL]: 'off', [FLCS_PMG]: 'off' },
    },
    {
      id: 'epu-fuel', section: 'Emergency power', title: 'Hydrazine quantity', control: 'EPU FUEL indicator', action: 'Read the {{EPU FUEL gauge|0}}.',
      expect: '100%, which is about 10 to 15 minutes of running.',
      evidence: G + ' 61', hints: [EPU_FUEL], panels: ['epu-fuel', 'epu'], confirm: 'Read',
      show: { [EPU_FUEL]: '100' },
    },
  ],
};

const electrical: AircraftProcedure = {
  ...COMMON,
  id: 'procedure.dcs-f16c.electrical-failure',
  slug: 'electrical-failure',
  title: 'F-16C — Electrical failure',
  objective: 'Recognise a lost main generator, confirm the standby generator has the emergency buses, try one reset and get the jet on the ground.',
  intro: `Scenario: in cruise, the main generator drops off line and will not come back. The engine is running normally. ${PANELS_NOTE}`,
  description: 'Illustrated DCS F-16C main generator failure: MASTER CAUTION and ELEC SYS, the MAIN GEN and STBY GEN lights, one ELEC CAUTION RESET and the recovery.',
  complete: 'Standby power confirmed: recover the jet',
  summary: [
    'MASTER CAUTION and ELEC SYS send you to the ELEC panel.',
    'MAIN GEN on with STBY GEN off: the main generator is lost and the standby generator is holding the emergency buses.',
    'ELEC CAUTION RESET clears the cautions and tries to reset the generators. If MAIN GEN stays on, the failure is real.',
    'BATT on the MAIN PWR switch also disables the standby generator. This page leaves the switch at MAIN PWR.',
    'If STBY GEN lights too, see [EPU activation](procedure:epu-activation).',
  ],
  next: 'epu-activation',
  sources: `${GUIDE_TITLE}: caution lights p. 59; EPU and ELEC panels pp. 64–65; standby generator and emergency buses p. 136. No Block 50 emergency checklist has been used: the single reset, leaving MAIN PWR alone and the decision to recover are this page’s own scenario.`,
  initial: { 'elec.main-pwr': 'main-pwr', [EPU]: 'norm' },
  steps: [
    {
      id: 'notice', section: 'Recognise it', title: 'MASTER CAUTION', control: 'MASTER CAUTION button', action: 'Press the lit {{MASTER CAUTION button|0}}, then look at the caution panel.',
      expect: 'MASTER CAUTION goes out and {{ELEC SYS|1}} stays lit: an electrical fault, with its own light on the ELEC panel.',
      evidence: G + ' 59, 64', hints: [MASTER, ELEC_SYS], panels: ['left-eyebrow', 'caution'], do: { control: MASTER, to: 'in' }, confirm: 'ELEC SYS',
      show: { [MASTER]: 'on', [ELEC_SYS]: 'on' },
      after: { [MASTER]: 'off' },
    },
    {
      id: 'panel', section: 'Recognise it', title: 'Which light', control: 'ELEC panel', action: 'Check the {{MAIN GEN|0}} and {{STBY GEN|1}} lights.',
      expect: 'MAIN GEN is on and STBY GEN is off. The main generator is gone and the non-essential AC buses have lost power. The standby generator is supplying the emergency buses.',
      evidence: G + ' 65, 136', hints: [MAIN_GEN, STBY_GEN], panels: ['elec', 'caution'], confirm: 'Main generator lost',
      show: { [MAIN_GEN]: 'on' },
    },
    {
      id: 'remaining', section: 'Recognise it', title: 'What you still have', control: 'Engine instruments and ELEC panel', action: 'Check {{RPM|0}} and {{STBY GEN|1}}.',
      expect: 'The engine is running normally, so this is not an engine failure. STBY GEN is still off, so the emergency buses are powered and the EPU has no reason to start.',
      evidence: G + ' 64–65, 136', hints: [RPM, STBY_GEN], panels: ['engine-instruments', 'elec', 'epu'], confirm: 'Engine good, standby holding',
      show: { ...CRUISE },
    },
    {
      id: 'reset', section: 'Try a reset', title: 'ELEC CAUTION RESET', control: 'ELEC CAUTION RESET button', action: 'Press the {{ELEC CAUTION RESET button|0}}.',
      expect: 'The ELEC SYS caution clears and the generators are reset. Watch {{MAIN GEN|1}}: here it stays on.',
      evidence: G + ' 65', hints: [RESET, MAIN_GEN], panels: ['elec', 'caution'], do: { control: RESET, to: 'in' }, confirm: 'MAIN GEN still on',
      after: { [ELEC_SYS]: 'off' },
    },
    {
      id: 'leave', section: 'Recover', title: 'Leave MAIN PWR alone', control: 'MAIN PWR switch', action: 'Check that the {{MAIN PWR switch|0}} is at MAIN PWR.',
      expect: 'It is. BATT would reset the main generator but disconnect it and disable the standby generator, leaving only the battery until the EPU took over.',
      evidence: G + ' 64', hints: ['elec.main-pwr'], panels: ['elec'], confirm: 'MAIN PWR',
    },
    {
      id: 'recover', section: 'Recover', title: 'Head for a runway', control: 'ELEC panel', action: 'Tell your flight lead, turn for a suitable runway and keep checking {{STBY GEN|0}}.',
      expect: 'One source of generator power is left. Land while you still have it. If STBY GEN lights as well, the EPU should start.',
      evidence: G + ' 64–65', hints: [STBY_GEN], panels: ['elec', 'epu'], confirm: 'Recovering',
    },
  ],
};

const hydraulic: AircraftProcedure = {
  ...COMMON,
  id: 'procedure.dcs-f16c.hydraulic-failure',
  slug: 'hydraulic-failure',
  title: 'F-16C — Hydraulic failure',
  objective: 'Recognise the loss of hydraulic system B, work out what has gone with it, get the gear down with the ALT GEAR handle and plan the stop.',
  intro: `Scenario: on the way home, hydraulic system B loses its pressure. System A is good, so the jet still flies normally. ${PANELS_NOTE}`,
  description: 'Illustrated DCS F-16C hydraulic system B failure: the HYD PRESS gauges and HYD/OIL PRESS warning, what is lost, lowering the gear with the ALT GEAR handle and the hook.',
  complete: 'Gear down on the alternate system, hook down: land',
  summary: [
    'HYD/OIL PRESS means low oil pressure or a hydraulic system below 1,000 psi. Read both gauges to tell which.',
    'With system A good the flight controls still work.',
    'Losing system B takes the normal gear extension, nosewheel steering, wheel brake and gun power, and the jet fuel starter’s supply.',
    'The ALT GEAR handle releases the landing gear. Confirm three green lights.',
    'With no nosewheel steering and limited braking, this page lowers the hook to stop on a cable.',
    'If both systems fail, the EPU should start: see [EPU activation](procedure:epu-activation).',
  ],
  sources: `${GUIDE_TITLE}: gear extension below 300 knots p. 26; HYD/OIL PRESS p. 46; HYD PRESS indicators p. 61; landing gear panel p. 56; ALT GEAR handle p. 57; brake/JFS accumulators p. 63. What system B powers is from ${R2020} (${URL_2020}). No Block 50 emergency checklist has been used: lowering the handle before pulling ALT GEAR, and using the hook for this failure, are this page’s own scenario.`,
  initial: { [LG]: 'up', [ALT_GEAR]: 'stowed', [HOOK]: 'up', [EPU]: 'norm', 'landing-gear.speed-brake': 'closed' },
  steps: [
    {
      id: 'notice', section: 'Recognise it', title: 'HYD/OIL PRESS', control: 'HYD PRESS indicators', action: 'Watch the {{B|0}} indicator and the right eyebrow warning lights.',
      expect: 'System B runs down toward zero and {{HYD/OIL PRESS|1}} comes on: a system is below 1,000 psi.',
      evidence: G + ' 46, 61', hints: [HYD_B, HYD_OIL], panels: ['right-eyebrow', 'hyd-pressure'], confirm: 'System B failing',
      show: { [HYD_A]: '3100', [HYD_B]: '3100' },
      ramp: { to: { [HYD_B]: 0 }, seconds: 5, done: 'System B has no pressure. Continue.' },
      after: { [HYD_OIL]: 'on' },
    },
    {
      id: 'which', section: 'Recognise it', title: 'Which system', control: 'HYD PRESS and OIL indicators', action: 'Read {{A|0}} and the {{OIL pressure|1}}.',
      expect: 'A is normal and so is oil pressure, so the warning is system B alone.',
      evidence: G + ' 46, 61', hints: [HYD_A, OIL], panels: ['hyd-pressure', 'engine-instruments'], confirm: 'B only',
      show: { [HYD_OIL]: 'on', ...CRUISE },
    },
    {
      id: 'lost', section: 'Plan', title: 'What has gone', control: 'HYD PRESS indicators', action: 'Before turning for home, list what system {{B|0}} powered.',
      expect: 'Normal gear extension, nosewheel steering, wheel brakes, the jet fuel starter, air refuelling and the gun. The flight controls run on system A. Tell your flight lead and head for a runway with a cable.',
      evidence: R2020, hints: [HYD_B], panels: ['hyd-pressure'], confirm: 'Understood',
    },
    {
      id: 'handle', section: 'Gear', title: 'Gear handle down', control: 'LG handle', action: 'Below 300 knots, set the {{LG handle|0}} to DN.',
      expect: 'The handle’s {{red light|1}} comes on and stays on, and no green WHEELS light appears: there is no pressure to move the gear.',
      evidence: G + ' 26, 56; ' + R2020, hints: [LG, LG_LIGHT], panels: ['landing-gear', 'hyd-pressure'], do: { control: LG, to: 'dn' }, confirm: 'Gear not down',
      after: { [LG_LIGHT]: 'on' },
    },
    {
      id: 'alt', section: 'Gear', title: 'Pull ALT GEAR', control: 'ALT GEAR handle', action: 'Pull the {{ALT GEAR handle|0}}.',
      expect: 'The gear is released. The three green {{WHEELS lights|1}} come on and the red light goes out.',
      evidence: G + ' 57', hints: [ALT_GEAR, WHEELS.join()], panels: ['alt-gear', 'landing-gear'], do: { control: ALT_GEAR, to: 'pulled' }, confirm: 'Three green',
      after: { [LG_LIGHT]: 'off', ...wheels('on') },
    },
    {
      id: 'hook', section: 'Stopping', title: 'Hook down', control: 'HOOK switch', action: 'Before the approach, set the {{HOOK switch|0}} to DN.',
      expect: 'The hook drops and the {{HOOK|1}} caution comes on. Plan to engage the approach-end cable.',
      caution: 'Do not count on steering on the ground, and expect only limited braking from the brake accumulators.',
      evidence: G + ' 56, 60, 63; ' + R2020, hints: [HOOK, 'caution.hook'], panels: ['landing-gear', 'caution'], do: { control: HOOK, to: 'dn' }, confirm: 'Hook down',
      after: { 'caution.hook': 'on' },
    },
  ],
};

const epuActivation: AircraftProcedure = {
  ...COMMON,
  id: 'procedure.dcs-f16c.epu-activation',
  slug: 'epu-activation',
  title: 'F-16C — EPU activation',
  objective: 'Recognise the loss of both generators, command the EPU on when it has not started, stretch its hydrazine and land while it lasts.',
  intro: `Scenario: both generators fail in flight, the engine keeps running and the EPU does not start by itself. ${PANELS_NOTE}`,
  description: 'Illustrated DCS F-16C EPU activation: both generator lights, the EPU guard and ON switch, the run and HYDRAZN lights, saving hydrazine with engine bleed air and landing.',
  complete: 'EPU on bleed air alone: land now',
  summary: [
    'MAIN GEN and STBY GEN both on: the EPU should start by itself at NORM.',
    'If the run light stays dark, open the guard and set the EPU switch to ON.',
    'HYDRAZN means it is burning hydrazine, about 10 to 15 minutes of it. AIR means it is using engine bleed air; raising engine RPM lets bleed air do the work alone.',
    'The EPU supplies hydraulic system A and the emergency buses. Land as soon as you can, and be ready to eject: in a 1991 accident the EPU did not respond.',
  ],
  sources: `${GUIDE_TITLE}: EPU fuel gauge p. 61; EPU and ELEC panels pp. 64–65. A pilot switching the EPU ON when it was not running is from ${R1991} (${URL_1991}): a Block 40-era jet that had also lost hydraulic pressure and did not recover.`,
  initial: { 'elec.main-pwr': 'main-pwr', [GUARD]: 'closed', [EPU]: 'norm' },
  steps: [
    {
      id: 'notice', section: 'Recognise it', title: 'Both generators', control: 'ELEC panel', action: 'Check the {{MAIN GEN|0}} and {{STBY GEN|1}} lights.',
      expect: 'Both are on. No generator is supplying the jet.',
      evidence: G + ' 65', hints: [MAIN_GEN, STBY_GEN], panels: ['elec', 'caution'], confirm: 'Both lost',
      show: { [MAIN_GEN]: 'on', [STBY_GEN]: 'on', [ELEC_SYS]: 'on', [SEAT]: 'off' },
    },
    {
      id: 'dark', section: 'Recognise it', title: 'No EPU', control: 'EPU panel', action: 'Look at the {{EPU run light|0}}.',
      expect: 'It is dark. With the switch at NORM the EPU should have started by now.',
      evidence: G + ' 64; ' + R1991, hints: [EPU_RUN], panels: ['epu', 'elec'], confirm: 'EPU not running',
    },
    {
      id: 'guard', section: 'Command it on', title: 'Open the guard', control: 'EPU switch guard', action: 'Lift the red {{guard|0}} over the EPU switch.',
      expect: 'The switch is free to move.',
      evidence: G + ' 64', hints: [GUARD], panels: ['epu', 'elec'], do: { control: GUARD, to: 'open' }, confirm: 'Guard open',
    },
    {
      id: 'on', section: 'Command it on', title: 'EPU switch ON', control: 'EPU switch', action: 'Set the {{EPU switch|0}} to ON.',
      expect: 'The {{run light|1}} comes on, with {{HYDRAZN|2}} and {{AIR|3}}: it is running on hydrazine and engine bleed air, supplying hydraulic system A and the emergency buses. {{EPU GEN and EPU PMG|4}} stay off.',
      evidence: G + ' 64; ' + R1991, hints: [EPU, EPU_RUN, HYDRAZN, AIR, 'elec.epu-gen,elec.epu-pmg'], panels: ['epu', 'elec'], do: { control: EPU, to: 'on' }, confirm: 'EPU running',
      after: { [EPU_RUN]: 'on', [HYDRAZN]: 'on', [AIR]: 'on' },
    },
    {
      id: 'fuel', section: 'Stretch it', title: 'Watch the hydrazine', control: 'EPU FUEL indicator', action: 'Read the {{EPU FUEL gauge|0}}.',
      expect: 'It is falling from 100%. The gauge falls much faster here than in the jet.',
      evidence: G + ' 61, 64', hints: [EPU_FUEL], panels: ['epu-fuel', 'epu'], confirm: 'Hydrazine running down',
      show: { [EPU_FUEL]: '100' },
      ramp: { to: { [EPU_FUEL]: 92 }, seconds: 5, done: 'The hydrazine is running down. Continue.' },
    },
    {
      id: 'bleed', section: 'Stretch it', title: 'Raise the RPM', control: 'Throttle and EPU panel', action: 'Advance the throttle, using the speed brakes to hold your speed, and watch {{RPM|0}} climb past 90%.',
      expect: 'With enough bleed air, {{HYDRAZN|1}} goes out and {{AIR|2}} stays on. Hydrazine is usually needed below about 82 to 90% RPM, depending on height.',
      evidence: G + ' 64', hints: [RPM, HYDRAZN, AIR], panels: ['engine-instruments', 'epu', 'epu-fuel'], confirm: 'Bleed air alone',
      show: { ...CRUISE, [RPM]: '78' },
      ramp: { to: { [RPM]: 92, [FTIT]: 800 }, seconds: 4, done: 'The EPU is on bleed air. Continue.' },
      after: { [HYDRAZN]: 'off' },
    },
    {
      id: 'land', section: 'Recover', title: 'Land now', control: 'EPU panel', action: 'Declare the emergency, turn for the nearest suitable runway and keep checking the {{run light|0}}.',
      expect: 'Pulling the throttle back for the approach brings HYDRAZN back, so the remaining hydrazine is your reserve for the landing. If you lose control of the jet, eject.',
      evidence: G + ' 64; ' + R1991, hints: [EPU_RUN], panels: ['epu', 'epu-fuel'], confirm: 'Recovering',
    },
  ],
};

export const electricalProcedures = [indications, electrical, hydraulic, epuActivation];
