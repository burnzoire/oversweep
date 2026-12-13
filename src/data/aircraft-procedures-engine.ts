// F-16C engine management and engine emergencies. Panel indications come from the DCS guide; the
// failure, airstart and fire sequences follow published US Air Force accident reports, none of which
// is a Block 50 jet. Gauge readings between the sourced limits are illustrative.
import type { AircraftProcedure } from './aircraft-procedures';

const G = 'Eagle Dynamics pp.';
const R1991 = 'USAF accident report, F-16C 89-2089 (16 December 1991), p. 3';
const R1998 = 'USAF accident report, F-16CG 89-2131 (8 January 1998), p. 3';
const R2017 = 'USAF Accident Investigation Board report, F-16C 87-0306 (5 April 2017), pp. 4–5';
const URL_1991 = 'https://www.nrc.gov/docs/ML0305/ML030580802.pdf';
const URL_1998 = 'https://www.nrc.gov/docs/ML0302/ML030280090.pdf';
const URL_2017 = 'https://www.airandspaceforces.com/PDF/AircraftAccidentReports/Documents/2017/040517_F16_Andrews.pdf';
const GUIDE_TITLE = 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026)';
const COMMON = { airframe: 'f-16c', addedAt: '2026-12-13T00:00:00Z', simVersion: 'DCS build not yet verified', status: 'public-preview', model: 'engine' } as const;
const PANELS_NOTE = 'The panels beside the steps are a teaching simulation, not connected to DCS; readings are illustrative where no limit is given.';

const OIL = 'engine-instruments.oil', NOZ = 'engine-instruments.noz-pos', RPM = 'engine-instruments.rpm', FTIT = 'engine-instruments.ftit';
const FLOW = 'fuel-flow.fuel-flow', HYD_A = 'hyd-pressure.hyd-a', HYD_B = 'hyd-pressure.hyd-b';
const ENGINE = 'right-eyebrow.engine', ENG_FIRE = 'right-eyebrow.eng-fire', HYD_OIL = 'right-eyebrow.hyd-oil-press';
const SEC_LIGHT = 'caution.sec', ENGINE_FAULT = 'caution.engine-fault', OVERHEAT = 'caution.overheat';
const MAIN_GEN = 'elec.main-gen', STBY_GEN = 'elec.stby-gen';
const EPU_RUN = 'epu.epu-run', HYDRAZN = 'epu.hydrazn', EPU_FUEL = 'epu-fuel.epu-fuel';
const THROTTLE = 'sidewall-controls.throttle', JFS = 'eng-jet-start.jfs', JFS_RUN = 'eng-jet-start.jfs-run';
const JETT = 'landing-gear.emer-jett';
const engine = (oil: number, noz: number, rpm: number, ftit: number) =>
  ({ [OIL]: String(oil), [NOZ]: String(noz), [RPM]: String(rpm), [FTIT]: String(ftit) });
const THROTTLE_BACK = ['idle-10'];
const OTHER_LAMPS = [
  ...'flcs dbu-on to-ldg-config canopy oxy-low'.split(' ').map(id => `right-eyebrow.${id}`),
  ...'flcs-fault avionics-fault seat-not-armed elec-sys equip-hot nws-fail probe-heat fuel-oil-hot radar-alt anti-skid cadc inlet-icing iff hook stores-config nuclear obogs atf-not-engaged eec cabin-press fwd-fuel-low buc aft-fuel-low'.split(' ').map(id => `caution.${id}`),
  ...'abcd'.split('').map(id => `test.flcs-pwr-${id}`),
];
const otherLamps = (state: 'on' | 'off') => Object.fromEntries(OTHER_LAMPS.map(id => [id, state]));
const THROTTLE_OFF = ['idle-10', 'idle', 'rolled'];

const instruments: AircraftProcedure = {
  ...COMMON,
  id: 'procedure.dcs-f16c.engine-instruments',
  slug: 'engine-instruments',
  title: 'F-16C — Engine instruments and warnings',
  objective: 'Read the engine instruments against their normal figures, test the warning and fire detection lights, and know what each engine warning means.',
  applicability: 'DCS F-16C Block 50 (circa 2007). In-simulator verification pending.',
  intro: `Scenario: the engine has just started and is at idle on the ramp. You are going to check it here and again at the run-up, then learn the lights that report engine trouble. ${PANELS_NOTE}`,
  description: 'Illustrated DCS F-16C engine instruments: RPM, FTIT, nozzle position, oil pressure and fuel flow at idle, the run-up check, and the engine warning and caution lights.',
  complete: 'Engine checked and its warnings understood',
  summary: [
    'At idle on the ground: RPM 62–80%, FTIT 650 °C or less, NOZ POS above 94%, oil at least 15 psi, fuel flow 700–1,700 pounds an hour.',
    'At 90% RPM before takeoff: oil 25–65 psi, FTIT 935 °C or less, both hydraulic systems 2,850–3,250 psi.',
    'ENGINE means RPM below 60% or FTIT above 1,100 °C for 2 seconds. HYD/OIL PRESS means low oil pressure or low pressure in either hydraulic system.',
    'ENG FIRE means fire in the engine compartment; OVERHEAT covers the engine compartment, main gear wheel wells, ECS bay and EPU bay.',
    'Next: [check the backup engine control](procedure:sec-check).',
  ],
  next: 'sec-check',
  sources: `${GUIDE_TITLE}: warning lights p. 46; engine instruments and fuel flow p. 50; caution lights pp. 59–60; TEST panel p. 72; the checks after start pp. 136–137; the takeoff checks p. 716.`,
  initial: { [THROTTLE]: 'idle' },
  steps: [
    {
      id: 'rpm', section: 'At idle', title: 'RPM', control: 'Engine RPM indicator', action: 'Read the {{RPM indicator|0}}, third from the top.',
      expect: 'About 70% here. Idle is 62–80%. Above 65% the scale spreads out and has a tick every 1%.',
      evidence: G + ' 50, 136', hints: [RPM], panels: ['engine-instruments'], confirm: 'RPM in range',
      show: engine(30, 96, 70, 520),
    },
    {
      id: 'ftit', section: 'At idle', title: 'FTIT', control: 'Engine FTIT indicator', action: 'Read the {{FTIT indicator|0}} at the bottom: [fan turbine inlet temperature](term:ftit), in hundreds of degrees Celsius.',
      expect: 'About 520 °C here. At idle it should be 650 °C or less.',
      evidence: G + ' 50, 136', hints: [FTIT], panels: ['engine-instruments'], confirm: 'FTIT in limits',
    },
    {
      id: 'noz', section: 'At idle', title: 'Nozzle position', control: 'Engine NOZ POS indicator', action: 'Read the {{NOZ POS indicator|0}}.',
      expect: 'The exhaust nozzle is wide open at idle, above 94%.',
      evidence: G + ' 50, 136', hints: [NOZ], panels: ['engine-instruments'], confirm: 'Above 94%',
    },
    {
      id: 'oil-flow', section: 'At idle', title: 'Oil pressure and fuel flow', control: 'OIL indicator and FUEL FLOW counter', action: 'Read the {{OIL indicator|0}} at the top and the {{FUEL FLOW counter|1}}.',
      expect: 'Oil pressure is at least 15 psi and fuel flow is 700–1,700 pounds an hour. The counter reads in steps of 100.',
      evidence: G + ' 50, 136', hints: [OIL, FLOW], panels: ['engine-instruments', 'fuel-flow'], confirm: 'Both in range',
      show: { [FLOW]: '1200' },
    },
    {
      id: 'mal-lts', section: 'Test the lights', title: 'Test the warning lights', control: 'MAL & IND LTS test button', action: 'On the TEST panel, press the {{MAL & IND LTS button|0}}.',
      expect: 'The warning, caution and indicator lights come on, among them {{ENGINE|1}}, {{ENG FIRE|2}}, {{HYD/OIL PRESS|3}}, {{SEC|4}} and {{ENGINE FAULT|5}}. In the jet you also hear the voice messages. A lamp that stays dark has failed.',
      evidence: G + ' 72, 137', hints: ['test.mal-ind-lts', ENGINE, ENG_FIRE, HYD_OIL, SEC_LIGHT, ENGINE_FAULT], panels: ['test', 'right-eyebrow', 'caution'],
      do: { control: 'test.mal-ind-lts', to: 'in' }, confirm: 'All lit',
      after: { [ENGINE]: 'on', [ENG_FIRE]: 'on', [HYD_OIL]: 'on', [SEC_LIGHT]: 'on', [ENGINE_FAULT]: 'on', [OVERHEAT]: 'on', ...otherLamps('on') },
    },
    {
      id: 'fire-test', section: 'Test the lights', title: 'Test fire and overheat detection', control: 'FIRE & OHEAT DETECT test button', action: 'Press the {{FIRE & OHEAT DETECT button|0}}.',
      expect: '{{ENG FIRE|1}} and the {{OVERHEAT|2}} caution light come on, which shows that the fire and overheat detection circuits are complete. MASTER CAUTION lights with them in the jet.',
      evidence: G + ' 72, 137', hints: ['test.fire-oheat', ENG_FIRE, OVERHEAT], panels: ['test', 'right-eyebrow', 'caution'],
      show: { [ENGINE]: 'off', [ENG_FIRE]: 'off', [HYD_OIL]: 'off', [SEC_LIGHT]: 'off', [ENGINE_FAULT]: 'off', [OVERHEAT]: 'off', ...otherLamps('off') },
      do: { control: 'test.fire-oheat', to: 'in' }, confirm: 'ENG FIRE and OVERHEAT lit',
      after: { [ENG_FIRE]: 'on', [OVERHEAT]: 'on' },
    },
    {
      id: 'runup', section: 'Before takeoff', title: 'Check at 90% RPM', control: 'Throttle and engine instruments', action: 'Lined up with the brakes held, advance the throttle until RPM reads 90%, then read the {{OIL|0}}, {{FTIT|1}} and {{HYD PRESS|2}} indicators.',
      expect: 'RPM climbs to 90%. Oil is 25–65 psi, FTIT 935 °C or less and both hydraulic systems 2,850–3,250 psi, with {{HYD/OIL PRESS|3}} out.',
      evidence: G + ' 50, 61, 716', hints: [OIL, FTIT, `${HYD_A},${HYD_B}`, HYD_OIL], panels: ['engine-instruments', 'hyd-pressure', 'right-eyebrow'], confirm: 'Engine good for takeoff',
      show: { [ENG_FIRE]: 'off', [OVERHEAT]: 'off', [HYD_A]: '3000', [HYD_B]: '3000' },
      ramp: { to: { [OIL]: 48, [NOZ]: 20, [RPM]: 90, [FTIT]: 830 }, seconds: 4, done: 'The engine is at 90%. Continue.' },
    },
    {
      id: 'engine-light', section: 'When something is wrong', title: 'ENGINE and HYD/OIL PRESS', control: 'Right eyebrow warning lights', action: 'Look at the {{ENGINE|0}} and {{HYD/OIL PRESS|1}} warnings.',
      expect: 'ENGINE lights with RPM below 60%, or FTIT above 1,100 °C for 2 seconds or more: a flameout, stagnation or overtemperature. HYD/OIL PRESS lights with oil below 10 psi for more than 30 seconds (out again above 20 psi), or either hydraulic system below 1,000 psi.',
      caution: 'Both are shown lit here as examples. Neither would be lit with the readings above.',
      evidence: G + ' 46', hints: [ENGINE, HYD_OIL], panels: ['right-eyebrow'], confirm: 'Understood',
      show: { [ENGINE]: 'on', [HYD_OIL]: 'on' },
    },
    {
      id: 'cautions', section: 'When something is wrong', title: 'ENGINE FAULT, SEC and OVERHEAT', control: 'Caution light panel', action: 'Look at {{ENGINE FAULT|0}}, {{SEC|1}} and {{OVERHEAT|2}}.',
      expect: 'ENGINE FAULT reports an engine fault and goes out when you acknowledge it. SEC means the engine is running on its backup control. OVERHEAT means a hot engine compartment, wheel well, ECS bay or EPU bay.',
      evidence: G + ' 59–60', hints: [ENGINE_FAULT, SEC_LIGHT, OVERHEAT], panels: ['caution'], confirm: 'Understood',
      show: { [ENGINE]: 'off', [HYD_OIL]: 'off', [ENGINE_FAULT]: 'on', [SEC_LIGHT]: 'on', [OVERHEAT]: 'on' },
    },
  ],
};

const secCheck: AircraftProcedure = {
  ...COMMON,
  id: 'procedure.dcs-f16c.sec-check',
  slug: 'sec-check',
  title: 'F-16C — Secondary engine control (SEC) check',
  objective: 'Prove that the engine runs and responds on secondary control, then return it to primary.',
  applicability: 'DCS F-16C Block 50 (circa 2007), F110-GE-129 engine. In-simulator verification pending.',
  intro: `Scenario: on the ground after engine start, at idle, holding the toe brakes. In PRI the digital electronic control runs the engine; in SEC only the hydromechanical main engine control does. You are going to try SEC before you might need it. ${PANELS_NOTE}`,
  description: 'Illustrated DCS F-16C SEC engine control check: the ENG CONT guard and switch, the SEC caution light, the throttle snap and the nozzle, and back to PRI.',
  complete: 'SEC checked and the engine back in PRI',
  summary: [
    'ENG CONT has a guarded switch: PRI is normal, SEC is the backup. The control can also drop into SEC by itself after a failure.',
    'In SEC there is no afterburner, the nozzle stays closed, temperature and speed limiting are off, thrust is lower overall but higher at idle.',
    'On the ground check: SEC light on, RPM settles (it may drop up to 10%), the throttle snap is smooth and the nozzle closes to 10% or less within 30 seconds.',
    'Back in PRI the SEC light is out and the nozzle opens above 94%. Verify PRI with the guard down before takeoff.',
  ],
  sources: `${GUIDE_TITLE}: ENG & JET START panel p. 63; caution lights p. 59; the SEC check after engine start p. 138; the before takeoff checks p. 715; the parking brake p. 56.`,
  initial: { [THROTTLE]: 'idle' },
  steps: [
    {
      id: 'guard', section: 'Select SEC', title: 'Lift the guard', control: 'ENG CONT switch guard', action: 'On the ENG & JET START panel, open the red {{guard|0}} over the ENG CONT switch.',
      expect: 'The guard is up and the {{ENG CONT switch|1}} beneath it is at PRI. The engine is idling at about 70% with the nozzle open.',
      evidence: G + ' 63, 136', hints: ['eng-jet-start.eng-cont-guard', 'eng-jet-start.eng-cont'], panels: ['eng-jet-start', 'engine-instruments', 'caution'],
      do: { control: 'eng-jet-start.eng-cont-guard', to: 'open' }, confirm: 'Guard open',
      show: engine(30, 96, 70, 520),
    },
    {
      id: 'sec', section: 'Select SEC', title: 'ENG CONT to SEC', control: 'ENG CONT switch', action: 'Set the {{ENG CONT switch|0}} to SEC.',
      expect: 'The {{SEC|1}} caution light comes on. {{RPM|2}} may drop by up to 10% before it steadies, and settles up to 5% lower than in PRI. The {{nozzle|3}} runs closed.',
      evidence: G + ' 59, 138', hints: ['eng-jet-start.eng-cont', SEC_LIGHT, RPM, NOZ], panels: ['eng-jet-start', 'engine-instruments', 'caution'],
      do: { control: 'eng-jet-start.eng-cont', to: 'sec' }, confirm: 'SEC light on, RPM steady',
      after: { [SEC_LIGHT]: 'on', [RPM]: '67', [NOZ]: '5' },
    },
    {
      id: 'snap-mil', section: 'Check the engine', title: 'Snap to MIL', control: 'Throttle', action: 'Snap the {{throttle|0}} forward to MIL and watch {{RPM|1}}.',
      expect: 'RPM rises smoothly, with normal indications. Do not go into afterburner: there is none in SEC.',
      caution: 'Hold the toe brakes: the parking brake releases once the throttle moves past IDLE. The next move is back to IDLE as RPM reaches 85%.',
      evidence: G + ' 56, 63, 138', hints: [THROTTLE, RPM], panels: ['sidewall-controls', 'engine-instruments'],
      do: { control: THROTTLE, to: 'mil', through: ['idle-10'] }, confirm: 'Throttle at MIL',
      after: { [RPM]: '78', [FTIT]: '700' },
    },
    {
      id: 'snap-idle', section: 'Check the engine', title: 'Back to IDLE at 85%', control: 'Throttle', action: 'When {{RPM|1}} reaches 85%, snap the {{throttle|0}} back to IDLE.',
      expect: 'RPM runs back down to idle smoothly.',
      evidence: G + ' 138', hints: [THROTTLE, RPM], panels: ['sidewall-controls', 'engine-instruments'],
      ramp: { to: { [RPM]: 85, [FTIT]: 760 }, seconds: 4, done: '85% RPM. Snap the throttle to IDLE, then continue.' },
      do: { control: THROTTLE, to: 'idle', through: THROTTLE_BACK }, confirm: 'Engine back at idle',
      after: { [RPM]: '67', [FTIT]: '540' },
    },
    {
      id: 'nozzle', section: 'Check the engine', title: 'Nozzle closed', control: 'Engine NOZ POS indicator', action: 'Read the {{NOZ POS indicator|0}}.',
      expect: 'The nozzle has run closed, to 10% or less. It should get there within 30 seconds of selecting SEC.',
      evidence: G + ' 63, 138', hints: [NOZ], panels: ['engine-instruments'], confirm: 'Nozzle 10% or less',
    },
    {
      id: 'pri', section: 'Return to PRI', title: 'ENG CONT back to PRI', control: 'ENG CONT switch', action: 'Set the {{ENG CONT switch|0}} back to PRI.',
      expect: 'The {{SEC|1}} light goes out and the {{nozzle|2}} opens again, above 94%.',
      evidence: G + ' 138', hints: ['eng-jet-start.eng-cont', SEC_LIGHT, NOZ], panels: ['eng-jet-start', 'engine-instruments', 'caution'],
      do: { control: 'eng-jet-start.eng-cont', to: 'pri' }, confirm: 'SEC off, nozzle open',
      after: { [SEC_LIGHT]: 'off', [NOZ]: '96', [RPM]: '70', [FTIT]: '520' },
    },
    {
      id: 'close', section: 'Return to PRI', title: 'Close the guard', control: 'ENG CONT switch guard', action: 'Close the {{guard|0}}.',
      expect: 'The guard is down over the switch at PRI, which is how the before takeoff checks want it.',
      evidence: G + ' 144, 715', hints: ['eng-jet-start.eng-cont-guard'], panels: ['eng-jet-start', 'engine-instruments', 'caution'],
      do: { control: 'eng-jet-start.eng-cont-guard', to: 'closed' }, confirm: 'PRI, guard down',
    },
  ],
};

const failure: AircraftProcedure = {
  ...COMMON,
  id: 'procedure.dcs-f16c.engine-failure',
  slug: 'engine-failure',
  title: 'F-16C — Engine failure and flameout',
  objective: 'Recognise a lost engine, trade speed for height, lighten the jet, confirm the EPU has taken over and decide whether to relight.',
  applicability: 'DCS F-16C Block 50 (circa 2007), F110-GE-129 engine, with external tanks. In-simulator verification pending.',
  intro: `Scenario: you are at low level and high speed with two wing tanks, a long way from the field, when the thrust stops. The engine instruments are what tell you. ${PANELS_NOTE}`,
  description: 'Illustrated DCS F-16C engine failure: the RPM and FTIT rolling back, the ENGINE warning, climbing, jettisoning stores, the EPU and the decision to relight.',
  complete: 'Height gained, jet lightened, EPU running: ready to relight',
  summary: [
    'The signs are a loss of thrust with RPM and FTIT running down, or FTIT running away upward, then the ENGINE warning.',
    'First: zoom, to turn speed into height and time, and jettison stores to glide farther.',
    'With both generators lost the EPU starts by itself at NORM and powers hydraulic system A and the electrics, for about 10 to 15 minutes.',
    'If the engine has seized, with RPM at zero, it will not restart. If it is turning, try to relight while you have the height.',
    'Next: [relight the engine](procedure:engine-relight).',
  ],
  next: 'engine-relight',
  sources: `${GUIDE_TITLE}: warning lights p. 46; engine instruments p. 50; EPU fuel gauge p. 61; EPU and ELEC panels p. 64; EMER STORES JETTISON button p. 56. Actions in order from ${R1991} (${URL_1991}), ${R1998} (${URL_1998}) and ${R2017} (${URL_2017}). Those jets are not Block 50s and have different engines or engine controls; no Block 50 checklist has been used.`,
  initial: { [THROTTLE]: 'mil', 'landing-gear.lg-handle': 'up', 'epu.epu': 'norm' },
  steps: [
    {
      id: 'notice', section: 'Recognise it', title: 'The thrust is gone', control: 'Engine instruments', action: 'You feel the jet slow down. Look at {{RPM|0}} and {{FTIT|1}}.',
      expect: 'Both are running down although the throttle has not moved. The engine has flamed out.',
      caution: 'A stalled engine can instead show FTIT climbing past 1,100 °C with RPM rolling back.',
      evidence: G + ' 50; ' + R1998, hints: [RPM, FTIT], panels: ['engine-instruments'], confirm: 'Engine lost',
      show: engine(48, 15, 90, 820),
      ramp: { to: { [RPM]: 42, [FTIT]: 450, [OIL]: 20, [NOZ]: 80 }, seconds: 5, done: 'RPM and FTIT have run down. Continue.' },
      after: { [ENGINE]: 'on' },
    },
    {
      id: 'warning', section: 'Recognise it', title: 'The ENGINE warning', control: 'Right eyebrow warning lights', action: 'Look at the {{ENGINE|0}} warning light.',
      expect: 'ENGINE is lit: RPM is below 60%. It confirms what the gauges show and goes out if the engine recovers.',
      evidence: G + ' 46', hints: [ENGINE], panels: ['right-eyebrow', 'engine-instruments'], confirm: 'ENGINE lit',
      show: { [ENGINE]: 'on' },
    },
    {
      id: 'zoom', section: 'Buy time', title: 'Zoom', control: 'Stick', action: 'Pull up into a climb, turning toward a place to land, and let the airspeed wash off into height.',
      expect: 'You gain altitude and time. In one accident the climb topped out about 5,800 feet above the ground at 220 knots.',
      evidence: R1991 + '; ' + R1998 + '; for the turn, ' + R2017, panels: [], confirm: 'Climbing toward the field',
    },
    {
      id: 'jettison', section: 'Buy time', title: 'Jettison the stores', control: 'EMER STORES JETTISON button', action: 'Press and hold the {{EMER STORES JETTISON button|0}} for one second.',
      expect: 'The tanks and air-to-ground stores on stations 3 to 7 come off. The lighter, cleaner jet glides farther. For what goes and what stays, see [emergency stores jettison](procedure:emergency-jettison).',
      evidence: G + ' 56; ' + R2017, hints: [JETT], panels: ['landing-gear'], do: { control: JETT, to: 'in', hold: 1000, early: 'Let go too soon: hold the button for one full second.' }, confirm: 'Stores gone',
    },
    {
      id: 'epu', section: 'Check the backup power', title: 'The EPU has taken over', control: 'EPU and ELEC panels', action: 'Check the {{EPU run light|0}}, the {{HYDRAZN light|1}} and the {{MAIN GEN|2}} and {{STBY GEN|3}} lights.',
      expect: 'Both generator lights are on, so the engine is no longer making electrical power. With its switch at NORM the EPU started by itself. It is running on hydrazine and supplies hydraulic system A and the electrics.',
      caution: 'The guarded ON position of the EPU switch commands the EPU on by hand.',
      evidence: G + ' 64, 136; ' + R2017, hints: [EPU_RUN, HYDRAZN, MAIN_GEN, STBY_GEN], panels: ['epu', 'elec'], confirm: 'EPU running',
      show: { [MAIN_GEN]: 'on', [STBY_GEN]: 'on', [EPU_RUN]: 'on', [HYDRAZN]: 'on' },
    },
    {
      id: 'epu-fuel', section: 'Check the backup power', title: 'Watch the hydrazine', control: 'EPU FUEL indicator', action: 'Read the {{EPU FUEL gauge|0}}.',
      expect: 'It is falling from 100%, which is about 10 to 15 minutes of running. That is the longest you have to get the engine back or get on the ground. The gauge falls much faster here than in the jet.',
      evidence: G + ' 61, 64', hints: [EPU_FUEL], panels: ['epu-fuel', 'epu'], confirm: 'Time noted',
      show: { [EPU_FUEL]: '100' },
      ramp: { to: { [EPU_FUEL]: 90 }, seconds: 5, done: 'The hydrazine is running down. Continue.' },
    },
    {
      id: 'decide', section: 'Decide', title: 'Relight or not', control: 'Engine RPM indicator', action: 'Read {{RPM|0}} again.',
      expect: 'The engine is still turning, at about 25%, and you have height: relight it. An engine that has seized shows RPM at zero and will not start, which leaves a flameout landing if a runway is within reach, and a controlled ejection if it is not.',
      caution: 'Make that choice early, while there is still height to eject.',
      evidence: R1998, hints: [RPM], panels: ['engine-instruments'], confirm: 'Engine turning: relight',
      ramp: { to: { [RPM]: 25, [FTIT]: 350, [OIL]: 10 }, seconds: 3, done: 'The engine is windmilling. Continue.' },
    },
  ],
};

const relight: AircraftProcedure = {
  ...COMMON,
  id: 'procedure.dcs-f16c.engine-relight',
  slug: 'engine-relight',
  title: 'F-16C — Engine relight',
  objective: 'Restart the engine in flight with the jet fuel starter and the throttle, recognise a start that hangs, try again and finish with the JFS off.',
  applicability: 'DCS F-16C Block 50 (circa 2007), F110-GE-129 engine. In-simulator verification pending.',
  intro: `Scenario: the engine has flamed out. You have zoomed, jettisoned your stores and the EPU is running. The engine is still turning. The first start will hang so that you can see what that looks like; the second works. ${PANELS_NOTE}`,
  description: 'Illustrated DCS F-16C engine relight: throttle off, JFS START 2, the RUN light, throttle idle, a hung start and a successful one, and switching the JFS off.',
  complete: 'Engine relit and the JFS off',
  summary: [
    'Throttle OFF, then airspeed as required, JFS START 2 and throttle IDLE.',
    'START 2 uses both brake/JFS accumulators and is required below 20,000 feet. The RUN light comes on within 30 seconds.',
    'A good start shows RPM and FTIT climbing and the ENGINE warning going out above 60%. A hung start shows RPM stuck well below idle. This page then goes back to OFF and tries again while there is height, and abandons a start the same way if FTIT runs past its limits; no checklist has been used for either.',
    'This page does not cover what to do with the EPU after the engine relights.',
    'In flight the JFS does not switch itself off: set it to OFF.',
    'If it will not start and you cannot reach a runway, eject while you still have the height.',
  ],
  sources: `${GUIDE_TITLE}: warning lights p. 46; ENG & JET START panel p. 63; throttle p. 86; EPU p. 64. The order of actions, and a start that stagnated at about 38% RPM, are from ${R1991} (${URL_1991}); a second attempt, made after an over-temperature rather than a hung start, is described in ${R1998} (${URL_1998}). Those jets are not Block 50s and have different engines or engine controls; no Block 50 checklist has been used. No relight airspeed or altitude window is given here.`,
  initial: { [THROTTLE]: 'mil', 'eng-jet-start.jfs': 'off' },
  steps: [
    {
      id: 'start', section: 'Set up', title: 'Where you are', control: 'Engine instruments and warnings', action: 'Check the {{RPM|0}}, the {{FTIT|1}} and the {{ENGINE|2}} warning.',
      expect: 'RPM about 25%, FTIT low, ENGINE lit. The throttle is still where it was when the engine quit.',
      evidence: G + ' 46, 50', hints: [RPM, FTIT, ENGINE], panels: ['engine-instruments', 'right-eyebrow'], confirm: 'Engine out, still turning',
      show: { ...engine(10, 80, 25, 350), [ENGINE]: 'on', [EPU_RUN]: 'on' },
    },
    {
      id: 'off', section: 'First attempt', title: 'Throttle OFF', control: 'Throttle', action: 'Bring the {{throttle|0}} all the way back to OFF.',
      expect: 'Ignition and fuel flow stop.',
      caution: 'Set the airspeed you need for the start and the glide while you do it.',
      evidence: G + ' 86; ' + R1991, hints: [THROTTLE], panels: ['sidewall-controls', 'engine-instruments'], do: { control: THROTTLE, to: 'off', through: THROTTLE_OFF }, confirm: 'Throttle OFF',
    },
    {
      id: 'jfs', section: 'First attempt', title: 'JFS to START 2', control: 'JFS switch', action: 'On the ENG & JET START panel, set the {{JFS switch|0}} to START 2.',
      expect: 'Both brake/JFS accumulators spin up the jet fuel starter. The {{RUN light|1}} comes on within 30 seconds.',
      caution: 'START 2 is required for a restart below 20,000 feet.',
      evidence: G + ' 63', hints: [JFS, JFS_RUN], panels: ['eng-jet-start', 'engine-instruments'], do: { control: JFS, to: 'start-2' }, confirm: 'RUN light on',
      after: { [JFS_RUN]: 'on' },
    },
    {
      id: 'idle', section: 'First attempt', title: 'Throttle IDLE', control: 'Throttle', action: 'Move the {{throttle|0}} to IDLE.',
      expect: 'The DCS guide gives IDLE as the throttle position for an air start. Fuel and ignition return.',
      evidence: G + ' 86; ' + R1991, hints: [THROTTLE], panels: ['sidewall-controls', 'engine-instruments'], do: { control: THROTTLE, to: 'idle', through: ['rolled'] }, confirm: 'Throttle at IDLE',
    },
    {
      id: 'hung', section: 'First attempt', title: 'The start hangs', control: 'Engine instruments', action: 'Watch {{RPM|0}} and {{FTIT|1}}.',
      expect: 'RPM creeps up and stops at about 38%, far short of idle, and ENGINE stays lit. This start has failed.',
      caution: 'Watch FTIT too: in a 1998 accident the pilot pulled the throttle back when it again ran past its limits. With a fire, do not keep trying: see [engine fire](procedure:engine-fire).',
      evidence: R1991 + '; ' + R1998, hints: [RPM, FTIT], panels: ['engine-instruments', 'right-eyebrow'], confirm: 'Start failed',
      ramp: { to: { [RPM]: 38, [FTIT]: 500 }, seconds: 6, done: 'RPM has stopped rising. Continue.' },
    },
    {
      id: 'off-again', section: 'Second attempt', title: 'Back to OFF', control: 'Throttle', action: 'Bring the {{throttle|0}} back to OFF.',
      expect: 'The failed start is abandoned and FTIT falls. The JFS is still running. The 1991 pilot ejected at this stage; with height to spare, this page tries again.',
      evidence: G + ' 63; ' + R1991 + '; ' + R1998, hints: [THROTTLE], panels: ['sidewall-controls', 'engine-instruments'], do: { control: THROTTLE, to: 'off', through: ['rolled'] }, confirm: 'Throttle OFF',
      after: { [FTIT]: '350', [RPM]: '28' },
    },
    {
      id: 'idle-again', section: 'Second attempt', title: 'IDLE again', control: 'Throttle', action: 'Move the {{throttle|0}} to IDLE once more.',
      expect: 'Fuel and ignition return for a second start. A 1998 pilot tried midrange on a second attempt; it failed, because that engine had seized.',
      evidence: G + ' 86; ' + R1998, hints: [THROTTLE], panels: ['sidewall-controls', 'engine-instruments'], do: { control: THROTTLE, to: 'idle', through: ['rolled'] }, confirm: 'Throttle at IDLE',
    },
    {
      id: 'lit', section: 'Second attempt', title: 'The engine lights', control: 'Engine instruments', action: 'Watch {{RPM|0}} and {{FTIT|1}}.',
      expect: 'This time both keep rising, to idle.',
      evidence: G + ' 46, 136', hints: [RPM, FTIT], panels: ['engine-instruments', 'right-eyebrow'], confirm: 'Engine running',
      ramp: { to: { [RPM]: 72, [FTIT]: 600, [OIL]: 30, [NOZ]: 90 }, seconds: 6, done: 'The engine is at idle. Continue.' },
      after: { [ENGINE]: 'off' },
    },
    {
      id: 'recovered', section: 'Recover', title: 'Check the recovery', control: 'Warnings and ELEC panel', action: 'Check {{ENGINE|0}}, {{MAIN GEN|1}} and {{STBY GEN|2}}.',
      expect: 'All three are out: RPM is above 60% and the engine is making electrical power again. The EPU is still running; this page does not cover what to do with it.',
      evidence: G + ' 46, 64, 136', hints: [ENGINE, MAIN_GEN, STBY_GEN], panels: ['right-eyebrow', 'elec', 'engine-instruments'], confirm: 'Lights out',
      show: { [ENGINE]: 'off', [MAIN_GEN]: 'off', [STBY_GEN]: 'off' },
    },
    {
      id: 'jfs-off', section: 'Recover', title: 'JFS OFF', control: 'JFS switch', action: 'Set the {{JFS switch|0}} to OFF.',
      expect: 'The starter shuts down and the {{RUN light|1}} goes out. Then take the jet to the nearest suitable runway.',
      caution: 'On a ground start the JFS switches itself off. After a restart in flight it does not.',
      evidence: G + ' 63', hints: [JFS, JFS_RUN], panels: ['eng-jet-start', 'engine-instruments'], do: { control: JFS, to: 'off' }, confirm: 'JFS off',
      after: { [JFS_RUN]: 'off' },
    },
  ],
};

const fire: AircraftProcedure = {
  ...COMMON,
  id: 'procedure.dcs-f16c.engine-fire',
  slug: 'engine-fire',
  title: 'F-16C — Engine fire',
  objective: 'Lighten the jet and turn back when the thrust goes, act on the fire warning, stop the fuel and decide whether the jet can be landed.',
  applicability: 'DCS F-16C Block 50 (circa 2007), F110-GE-129 engine, with external tanks. In-simulator verification pending.',
  intro: `Scenario: just after takeoff with two wing tanks, about 6,500 feet above sea level, the engine surges and then the thrust goes. The run of events follows a 2017 accident in which the engine ran away and caught fire. That pilot heard of the fire from a wingman; here the ENG FIRE warning comes on as well. ${PANELS_NOTE}`,
  description: 'Illustrated DCS F-16C engine fire: the loss of thrust, jettisoning stores, the ENG FIRE warning, confirming the fire, throttle OFF, the EPU and the eject-or-land decision.',
  complete: 'Fire out, engine off and the decision made: eject',
  summary: [
    'Thrust lost low down: jettison the stores and turn toward a runway straight away.',
    'ENG FIRE means fire detected in the engine compartment. Check the engine instruments and ask a wingman to look: a fire can show in the cockpit as no more than a high FTIT.',
    'Throttle OFF cuts the fuel feeding the fire. The EPU then powers the flight controls.',
    'With the engine off, a runway out of glide range means a controlled ejection, over open ground.',
    'If the engine stops without a fire, see [engine failure and flameout](procedure:engine-failure).',
  ],
  sources: `${GUIDE_TITLE}: ENG FIRE and ENGINE warnings p. 46; engine instruments p. 50; OVERHEAT p. 60; EPU and ELEC panels p. 64; throttle p. 86; EMER STORES JETTISON button p. 56. The course of events is from ${R2017} (${URL_2017}): a Block 30 with an F110-GE-100C engine, whose pilot had no cockpit sign of the fire beyond the high FTIT. The ENG FIRE light in this scenario is the DCS indication, not something that report records. The throttle position to use before cutting off, and when to shut down, depend on the flight manual's checklist, which has not been used.`,
  initial: { [THROTTLE]: 'mil', 'landing-gear.lg-handle': 'up', 'epu.epu': 'norm' },
  steps: [
    {
      id: 'loss', section: 'Thrust lost', title: 'The engine gives out', control: 'Engine instruments', action: 'The engine has been accelerating by itself and now the thrust goes. Look at {{RPM|0}}.',
      expect: 'RPM rolls back to about 61%, below idle. Tell your flight lead the engine is giving out.',
      evidence: R2017, hints: [RPM], panels: ['engine-instruments'], confirm: 'Thrust lost',
      show: engine(45, 20, 100, 900),
      ramp: { to: { [RPM]: 61 }, seconds: 4, done: 'RPM has rolled back. Continue.' },
    },
    {
      id: 'jettison', section: 'Thrust lost', title: 'Jettison and turn back', control: 'EMER STORES JETTISON button', action: 'Turn back toward the field and press and hold the {{EMER STORES JETTISON button|0}} for one second.',
      expect: 'The tanks come off, which lightens the jet and increases how far it will glide.',
      caution: 'Jettisoned tanks land somewhere: over a town, think about where.',
      evidence: G + ' 56; ' + R2017, hints: [JETT], panels: ['landing-gear'], do: { control: JETT, to: 'in', hold: 1000, early: 'Let go too soon: hold the button for one full second.' }, confirm: 'Tanks gone, turning back',
    },
    {
      id: 'warning', section: 'The fire', title: 'ENG FIRE', control: 'Right eyebrow warning lights', action: 'Look at the {{ENG FIRE|0}} warning light.',
      expect: 'ENG FIRE is lit: fire has been detected in the engine compartment. Your wingman, rejoining, calls that you are on fire.',
      caution: 'OVERHEAT on the caution panel is a different light, for a hot engine compartment, wheel well, ECS bay or EPU bay.',
      evidence: G + ' 46, 60; ' + R2017, hints: [ENG_FIRE], panels: ['right-eyebrow', 'engine-instruments'], confirm: 'ENG FIRE lit',
      show: { [ENG_FIRE]: 'on' },
    },
    {
      id: 'confirm', section: 'The fire', title: 'Confirm it', control: 'Engine instruments', action: 'Check {{FTIT|0}}.',
      expect: 'FTIT climbs far past its normal range. With the wingman seeing flame, the fire is real.',
      evidence: R2017, hints: [FTIT], panels: ['engine-instruments', 'right-eyebrow'], confirm: 'Fire confirmed',
      ramp: { to: { [FTIT]: 1200 }, seconds: 5, done: 'FTIT is at the top of the scale. Continue.' },
      after: { [ENGINE]: 'on' },
    },
    {
      id: 'cutoff', section: 'Stop the fuel', title: 'Throttle OFF', control: 'Throttle', action: 'With the fire confirmed and still burning, bring the {{throttle|0}} to OFF.',
      expect: 'The fuel stops and the engine runs down. Here the fire goes out; it may not always.',
      evidence: G + ' 86; ' + R2017, hints: [THROTTLE], panels: ['sidewall-controls', 'engine-instruments', 'right-eyebrow'], do: { control: THROTTLE, to: 'off', through: THROTTLE_OFF }, confirm: 'Fire out',
      after: { ...engine(10, 80, 25, 450), [ENG_FIRE]: 'off' },
    },
    {
      id: 'epu', section: 'Stop the fuel', title: 'Check the EPU', control: 'EPU and ELEC panels', action: 'Check the {{EPU run light|0}} and the {{MAIN GEN|1}} and {{STBY GEN|2}} lights.',
      expect: 'The generators are off line and the EPU is running, so you still have hydraulics for the flight controls.',
      evidence: G + ' 64; ' + R2017, hints: [EPU_RUN, MAIN_GEN, STBY_GEN], panels: ['epu', 'elec'], confirm: 'EPU running',
      show: { [MAIN_GEN]: 'on', [STBY_GEN]: 'on', [EPU_RUN]: 'on', [HYDRAZN]: 'on' },
    },
    {
      id: 'decide', section: 'Decide', title: 'Can you make the field?', control: 'Flight instruments', action: 'You are at about 180 knots and 4,800 feet, with the field several miles away. Judge the glide, and ask your wingman.',
      expect: 'You cannot make it. With the engine shut down for a fire, the accident pilot did not restart it: turn toward open ground and eject in control of the jet.',
      caution: 'The accident pilot ejected at 1,950 feet above sea level, after steering away from populated areas.',
      evidence: R2017, panels: [], confirm: 'Eject over open ground',
    },
  ],
};

export const engineProcedures = [instruments, secCheck, failure, relight, fire];
