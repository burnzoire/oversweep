// F-16C taxi and lineup, and after landing and engine shutdown. The checklists and the panel indications come
// from the DCS guide; the taxi speeds, the engine readings during shutdown and the run-down times are illustrative.
import type { AircraftProcedure } from './aircraft-procedures';

const G = 'Eagle Dynamics pp.';
const GUIDE_TITLE = 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026)';
const COMMON = { airframe: 'f-16c', addedAt: '2026-12-21T00:00:00Z', simVersion: 'DCS build not yet verified', status: 'public-preview', model: 'engine', applicability: 'DCS F-16C Block 50 (circa 2007). In-simulator verification pending.' } as const;
const PANELS_NOTE = 'The panels beside the steps are a teaching simulation, not connected to DCS; readings are illustrative where no limit is given. Steps that only ask you to read an indication, or that the ground crew or your own hands do, end with a confirm button.';

const THROTTLE = 'sidewall-controls.throttle', SPD_BRK = 'throttle.spd-brk', NWS_BTN = 'stick.msl-step', NWS_LIGHT = 'ar-nws-indicator.ar-nws';
const OIL = 'engine-instruments.oil', NOZ = 'engine-instruments.noz-pos', RPM = 'engine-instruments.rpm', FTIT = 'engine-instruments.ftit';
const SPEED_BRAKE = 'landing-gear.speed-brake', LIGHTS = 'landing-gear.lights', SEAT = 'seat-arming-lever.arming-lever', SEAT_LIGHT = 'caution.seat-not-armed';
const PROBE = 'test.probe-heat', ECM = 'ecm.power', IFF_MASTER = 'iff.master', C_AND_I = 'iff.c-and-i';
const MASTER_ARM = 'misc.master-arm', LASER_ARM = 'misc.laser-arm';
const MAIN_PWR = 'elec.main-pwr', EPU_GEN = 'elec.epu-gen', EPU_PMG = 'elec.epu-pmg', JFS_RUN = 'eng-jet-start.jfs-run';
const SNSR = ['left-hdpt', 'right-hdpt', 'fcr', 'rdr-alt'].map(id => `snsr-pwr.${id}`);
const AVIONICS_SWITCHES = ['dl', 'gps', 'ufc', 'mfd', 'st-sta', 'mmc'].map(id => `avionics-power.${id}`);

const taxi: AircraftProcedure = {
  ...COMMON,
  id: 'procedure.dcs-f16c.taxi-lineup',
  slug: 'taxi-lineup',
  title: 'F-16C — Taxi and lineup',
  objective: 'Engage nosewheel steering, taxi to the runway with small throttle inputs and gentle turns, stop for the before-takeoff checks, then line up and check the engine at 90% before the takeoff roll.',
  intro: `Scenario: you are parked at Incirlik in the Syria map with the engine at idle, the [INS](term:ins) in NAV and the checks done: the state the [Before Taxi](procedure:before-taxi) procedure ends in. The jet is clean and the ground crew has removed the chocks. ${PANELS_NOTE}`,
  description: 'Illustrated DCS F-16C taxi and lineup: engage nosewheel steering with the Missile Step button, start the roll with a small throttle input, hold taxi speed at IDLE, brake before turns, run the before-takeoff checks at the holding point and line up for a 90% RPM engine check.',
  complete: 'Lined up with the engine checked: ready for the takeoff roll',
  summary: [
    'The jet starts the mission with [nosewheel steering](term:nws) disengaged. Press the Missile Step button on the stick: the AR NWS light comes on.',
    'Only small throttle inputs start the roll, and at low weights even IDLE can keep the jet creeping. Once at taxi speed, retard to IDLE to stop gradual acceleration.',
    'Nosewheel steering gets less sensitive as speed rises, and the narrow gear leaves little margin against a roll-over: brake gently to a low speed before turning.',
    'The before-takeoff checks are done at the end-of-runway area or in the queue: [Before Takeoff](procedure:before-takeoff).',
    'Lined up, hold the brakes and advance the throttle to no more than 90% RPM for a last scan of the engine instruments, then release the brakes and go to MIL or AB.',
  ],
  next: 'takeoff',
  sources: `${GUIDE_TITLE}: “Taxi” p. 141; “Takeoff” p. 143; the AR/NWS indicator p. 45; the side stick’s Missile Step / NWS button p. 83; the throttle p. 86; engine instruments p. 50. The 90% RPM figures are those of the engine instruments procedure (p. 716). Taxi speeds are not given in the guide.`,
  initial: { [THROTTLE]: 'idle' },
  steps: [
    {
      id: 'nws', section: 'Roll', title: 'Engage nosewheel steering', control: 'Stick Missile Step / NWS button', action: 'With the engine at idle, press the Missile Step button, the {{NWS button|0}} on the stick, and look at the {{AR NWS light|1}} on top of the instrument panel, right of the HUD.',
      expect: 'The AR NWS light comes on: nosewheel steering is engaged, and the rudder pedals now steer the nosewheel. A mission that starts from parking has it disengaged, so a taxi starts here.',
      evidence: G + ' 45, 83, 141', hints: [NWS_BTN, NWS_LIGHT], panels: ['stick:msl-step', 'ar-nws-indicator'], do: { control: NWS_BTN, to: 'in' }, confirm: 'AR NWS light on',
      show: { [NWS_LIGHT]: 'off' }, after: { [NWS_LIGHT]: 'on' },
    },
    {
      id: 'start', section: 'Roll', title: 'A small throttle input', control: 'Throttle', action: 'Advance the {{throttle|0}} just off IDLE, to begin the roll.',
      expect: 'The jet starts to roll. Only a small input is needed, and at low gross weights it may start to roll forward at IDLE.',
      evidence: G + ' 141', hints: [THROTTLE], panels: ['sidewall-controls'], do: { control: THROTTLE, to: 'idle-10' },
    },
    {
      id: 'idle', section: 'Roll', title: 'Back to IDLE at taxi speed', control: 'Throttle', action: 'When the jet reaches the speed you want, retard the {{throttle|0}} back to IDLE.',
      expect: 'The jet keeps rolling at taxi speed instead of accelerating further. Use the toe brakes to hold the speed down if it creeps up at this weight.',
      caution: 'Leaving the throttle off IDLE makes the speed climb gradually, and the jet gets harder to turn.',
      evidence: G + ' 141', hints: [THROTTLE], panels: ['sidewall-controls'], do: { control: THROTTLE, to: 'idle' },
    },
    {
      id: 'taxi-checks', section: 'Taxi', title: 'Check brakes, heading and instruments', control: 'Toe brakes, HUD, flight instruments', action: 'Early in the taxi, press the toe brakes and check the {{AR NWS light|0}}, then check the heading and the flight instruments.',
      expect: 'The brakes hold, nosewheel steering works, the heading agrees with the direction you are taxiing and the flight instruments work normally. These are the guide’s Taxi checklist items after the throttle.',
      evidence: G + ' 715', hints: [NWS_LIGHT], panels: ['ar-nws-indicator'], confirm: 'Taxi checks done',
    },
    {
      id: 'turn', section: 'Taxi', title: 'Brake before a turn', control: 'Toe brakes, rudder pedals', action: 'Approaching a turn, brake gently to a low speed first, then steer with the rudder pedals. Keep the {{AR NWS light|0}} in view.',
      expect: 'Steering gain is proportional to ground speed, so the faster you go the less a given pedal input turns the nosewheel. The F-16’s landing gear is narrow, so a sharp turn at speed can roll the jet and strike a wingtip or underwing stores.',
      caution: 'If you must taxi fast, brake gently to a lower speed before you turn.',
      evidence: G + ' 141', hints: [NWS_LIGHT], panels: ['ar-nws-indicator'], confirm: 'Slow for turns',
    },
    {
      id: 'checks', section: 'Hold short', title: 'Before-takeoff checks', control: 'Before Takeoff checklist', action: 'At the end-of-runway area, or in the queue on the taxiway, stop and do the before-takeoff checks: configuration, fuel, oxygen, arming the ejection seat and the flight controls.',
      expect: 'They come from their own page, [Before Takeoff](procedure:before-takeoff), and are made just before entering the runway. They also end with the ejection seat armed, so the SEAT NOT ARMED caution is out when you line up.',
      evidence: G + ' 143', panels: [], confirm: 'Checks done',
    },
    {
      id: 'lineup', section: 'Line up', title: 'Line up and hold the brakes', control: 'Toe brakes, rudder pedals', action: 'Enter the runway on the nosewheel steering, line up on the centreline and hold the toe brakes.',
      expect: 'The jet is aligned on the active runway and held on the brakes. The {{AR NWS light|0}} stays on while you steer on the ground.',
      evidence: G + ' 141, 143', hints: [NWS_LIGHT], panels: ['ar-nws-indicator'], confirm: 'Lined up',
      show: { [NWS_LIGHT]: 'on' },
    },
    {
      id: 'ninety', section: 'Line up', title: 'Check the engine at 90%', control: 'Throttle and engine instruments', action: 'With the brakes held, advance the throttle no further than 90% RPM and scan the {{RPM|0}}, {{FTIT|1}}, {{OIL|2}}, {{HYD PRESS|3}} and the {{HYD/OIL PRESS light|4}}.',
      expect: 'RPM reads 90%, oil is 25–65 psi, FTIT 935 °C or less, both hydraulic systems 2,850–3,250 psi and HYD/OIL PRESS is out. This is a last check of a single engine before takeoff; if anything looks wrong, do not go.',
      evidence: G + ' 50, 143, 716', hints: [RPM, FTIT, OIL, 'hyd-pressure.hyd-a,hyd-pressure.hyd-b', 'right-eyebrow.hyd-oil-press'], panels: ['engine-instruments', 'hyd-pressure', 'right-eyebrow'],
      show: { 'hyd-pressure.hyd-a': '3000', 'hyd-pressure.hyd-b': '3000', 'right-eyebrow.hyd-oil-press': 'off' }, confirm: 'Engine good for takeoff',
      ramp: { to: { [OIL]: 48, [NOZ]: 20, [RPM]: 90, [FTIT]: 830 }, seconds: 4, done: 'The engine is at 90%. Continue.' },
    },
    {
      id: 'release', section: 'Line up', title: 'Release the brakes', control: 'Toe brakes, throttle', action: 'Release the toe brakes and advance the throttle to MIL or AB.',
      expect: 'The takeoff roll starts. Gear up and the gear doors closed before 300 knots; the [Takeoff](procedure:takeoff) procedure follows.',
      evidence: G + ' 143', panels: [], confirm: 'Rolling',
    },
  ],
};

const afterLanding: AircraftProcedure = {
  ...COMMON,
  id: 'procedure.dcs-f16c.after-landing-shutdown',
  slug: 'after-landing-shutdown',
  title: 'F-16C — After landing and shutdown',
  objective: 'Clear of the runway, run the After Landing checks that make the jet safe for ground crews, then at the parking spot run the Engine Shutdown checklist and leave the cockpit.',
  intro: `Scenario: you have landed at Batumi in the Caucasus map and turned off the runway: the state the landing procedures end in. The ejection seat is still armed, the ECM pod is on and the IFF is on NORM. The flow has two parts: After Landing, done as soon as you are clear of the runway or at an arm/de-arm area, and Engine Shutdown, done after you reach the parking spot. ${PANELS_NOTE}`,
  description: 'Illustrated DCS F-16C After Landing and Engine Shutdown: probe heat, ECM, speedbrakes, the ejection seat, IFF, lights and the arming switches; then the C&I knob, sensor and avionics power, engine shutdown, the EPU lights, main power, oxygen and the canopy.',
  complete: 'Parked and shut down: ready to climb out',
  summary: [
    'After Landing is done clear of the runway, or at an arm/de-arm area, before ground crews approach: PROBE HEAT OFF, ECM OFF, speedbrakes closed, ejection seat safed, IFF STBY, lights as required, MASTER ARM and LASER ARM OFF.',
    'The seat is safed so it cannot fire by accident; on the ground a ground egress is usually preferable to ejection.',
    'At the parking spot the ground crew chocks the jet and you shut it down: C & I to BACKUP, sensors and avionics off, INS OFF, then throttle OFF at least 10 seconds after the INS knob so the INU can finish its shutdown.',
    'After the engine stops, check that EPU GEN and EPU PMG are out; lit lights may mean the EPU is about to activate.',
    'Do not put MAIN PWR to OFF until RPM is below 20%, so the nozzle stays open for the crew chief’s inspection.',
  ],
  sources: `${GUIDE_TITLE}: “Aircraft Shutdown” p. 155; “After Landing” p. 156; “Engine Shutdown” p. 157; the ELEC and EPU panels pp. 64–65; the JFS RUN light p. 63; the IFF panel pp. 67–68; the TEST panel p. 73; the SNSR PWR panel p. 75; the OXYGEN panel p. 77; the AVIONICS POWER panel pp. 78–79; the ECM panel p. 706; the Taxi and Takeoff checklists pp. 715–716. The guide marks the DL switch not implemented, but its place in the checklist is kept. The HUD SYM step is a read on the guide’s checklist; the knob is not drawn. The run-down time and the gauge values during it are illustrative.`,
  initial: {
    [PROBE]: 'off', [ECM]: 'opr', [IFF_MASTER]: 'norm', [LIGHTS]: 'taxi', [MASTER_ARM]: 'arm', [LASER_ARM]: 'arm',
    [SEAT]: 'armed', [SPEED_BRAKE]: 'open', [THROTTLE]: 'idle', [C_AND_I]: 'ufc', [MAIN_PWR]: 'main-pwr',
    'avionics-power.ins': 'nav', 'avionics-power.mids': 'on', 'oxygen.supply': 'on', 'oxygen.diluter': 'norm',
    ...Object.fromEntries([...SNSR, ...AVIONICS_SWITCHES].map(id => [id, 'on'])),
  },
  steps: [
    {
      id: 'probe', section: 'After Landing', title: 'Probe heat OFF', control: 'PROBE HEAT switch', action: 'Check the {{PROBE HEAT switch|0}} on the TEST panel.',
      expect: 'It is at OFF. Heating the probes by hand on the ground when icing is not expected can overheat and damage them.',
      evidence: G + ' 73, 156, step 1', hints: [PROBE], panels: ['test'], confirm: 'PROBE HEAT at OFF',
    },
    {
      id: 'ecm', section: 'After Landing', title: 'ECM power OFF', control: 'ECM POWER switch', action: 'On the ECM panel, set the {{POWER switch|0}} to OFF.',
      expect: 'The ECM pod is off.',
      evidence: G + ' 156, step 2; 706', hints: [ECM], panels: ['ecm'], do: { control: ECM, to: 'off' },
    },
    {
      id: 'speedbrakes', section: 'After Landing', title: 'Close the speedbrakes', control: 'SPD BRK switch (throttle)', action: 'Move the {{SPD BRK switch|0}} forward to close the speedbrakes, and check the {{SPEED BRAKE indicator|1}}.',
      expect: 'The indicator reads CLOSED. They were opened for the landing; closing them is part of making the jet safe for ground personnel.',
      evidence: G + ' 57, 87, 156, step 3', hints: [SPD_BRK, SPEED_BRAKE], panels: ['throttle:spd-brk', 'landing-gear'], do: { control: SPD_BRK, to: 'fwd' }, confirm: 'CLOSED',
      show: { [SPEED_BRAKE]: 'open' }, after: { [SPEED_BRAKE]: 'closed' },
    },
    {
      id: 'seat', section: 'After Landing', title: 'Safe the ejection seat', control: 'Ejection seat arming lever', action: 'Rotate the {{arming lever|0}} up, away from the seat, to safe the ejection seat.',
      expect: 'The seat is safe and the {{SEAT NOT ARMED caution|1}} comes on. It is safed after landing so it cannot fire by accident; on the ground a ground egress is usually preferable to ejection.',
      evidence: G + ' 81, 156, step 4', hints: [SEAT, SEAT_LIGHT], panels: ['seat-arming-lever', 'caution'], do: { control: SEAT, to: 'disarmed' }, confirm: 'SEAT NOT ARMED lit',
      show: { [SEAT_LIGHT]: 'off' }, after: { [SEAT_LIGHT]: 'on' },
    },
    {
      id: 'iff', section: 'After Landing', title: 'IFF MASTER to STBY', control: 'IFF MASTER knob', action: 'Turn the {{IFF MASTER knob|0}} to STBY.',
      expect: 'The transponder is in standby and no longer replies to interrogations.',
      caution: 'The guide marks the IFF MASTER knob not implemented in DCS; it stays in the checklist.',
      evidence: G + ' 67–68, 156, step 5', hints: [IFF_MASTER], panels: ['iff'], do: { control: IFF_MASTER, to: 'stby' },
    },
    {
      id: 'lights', section: 'After Landing', title: 'Landing and taxi light', control: 'LANDING TAXI LIGHTS switch', action: 'Set the {{LANDING TAXI LIGHTS switch|0}} as you need it: TAXI to see the way in, OFF when it is not needed.',
      expect: 'The checklist says “as required”. Here you taxi on to the parking area, so leave it at TAXI. The Engine Shutdown checklist has no lights step; switching it OFF when parked is this page’s own choice.',
      evidence: G + ' 57, 156, step 6', hints: [LIGHTS], panels: ['landing-gear'], confirm: 'Light set for taxi',
    },
    {
      id: 'arms', section: 'After Landing', title: 'MASTER ARM and LASER ARM OFF', control: 'MASTER ARM and LASER ARM switches', action: 'On the MISC panel, set the {{LASER ARM switch|0}} and the {{MASTER ARM switch|1}} to OFF.',
      expect: 'Both are OFF: weapon release and laser firing are inhibited (emergency jettison still works). Do this before ground personnel approach the aircraft.',
      evidence: G + ' 47, 156, step 7', hints: [LASER_ARM, MASTER_ARM], panels: ['misc'], do: { control: MASTER_ARM, to: 'off' }, also: [{ control: LASER_ARM, to: 'off' }],
    },
    {
      id: 'park', section: 'Parking', title: 'Park and chock', control: 'Toe brakes', action: 'Taxi to the parking spot, stop on the line and hold the brakes. The ground crew places the wheel chocks.',
      expect: 'The jet is held from rolling by the chocks. From here the pilot shuts down the systems.',
      evidence: G + ' 155', panels: [], confirm: 'Chocked',
    },
    {
      id: 'ci', section: 'Shutdown', title: 'C & I knob to BACKUP', control: 'C & I knob', action: 'On the IFF panel, turn the {{C & I knob|0}} to BACKUP.',
      expect: 'IFF is now controlled from the IFF panel, and the UHF radio from the UHF Backup panel.',
      evidence: G + ' 67–68, 157, step 1', hints: [C_AND_I], panels: ['iff'], do: { control: C_AND_I, to: 'backup' },
    },
    {
      id: 'hud-sym', section: 'Shutdown', title: 'HUD SYM knob to minimum', control: 'HUD SYM knob', action: 'Turn the HUD SYM knob to its minimum.',
      expect: 'The HUD symbology is dimmed to the minimum. This knob is not drawn on any panel here, so there is nothing to ring.',
      evidence: G + ' 157, step 2', panels: [], confirm: 'HUD minimised',
    },
    {
      id: 'snsr', section: 'Shutdown', title: 'Sensors OFF', control: 'SNSR PWR panel', action: 'On the SNSR PWR panel, set the {{LEFT HDPT|0}}, {{RIGHT HDPT|1}}, {{FCR|2}} and {{RDR ALT|3}} switches to OFF.',
      expect: 'The four sensor switches are all OFF: both hardpoint power switches, the fire control radar and the radar altimeter.',
      evidence: G + ' 75, 157, step 3', hints: SNSR, panels: ['snsr-pwr'], do: { control: SNSR[0], to: 'off' }, also: SNSR.slice(1).map(control => ({ control, to: 'off' })),
    },
    {
      id: 'avionics', section: 'Shutdown', title: 'Avionics power OFF', control: 'AVIONICS POWER panel', action: 'On the AVIONICS POWER panel, set the {{INS knob|0}} to OFF, the {{MIDS LVT knob|1}} to OFF and the {{DL|2}}, GPS, UFC, MFD, ST STA and MMC switches to OFF.',
      expect: 'The INS and MIDS are off and the remaining avionics switches are OFF. The INS knob at OFF starts the INU shutdown, so note the time.',
      caution: 'The guide marks the DL switch not implemented in DCS; it stays in the checklist.',
      evidence: G + ' 78–79, 157, step 4', hints: ['avionics-power.ins', 'avionics-power.mids', AVIONICS_SWITCHES[0]], panels: ['avionics-power'],
      do: { control: 'avionics-power.ins', to: 'off' }, also: [{ control: 'avionics-power.mids', to: 'off' }, ...AVIONICS_SWITCHES.map(control => ({ control, to: 'off' }))],
    },
    {
      id: 'wait', section: 'Shutdown', title: 'Wait 10 seconds', control: 'Clock', action: 'Wait at least 10 seconds after the INS knob went to OFF before you shut the engine down.',
      expect: 'The INU needs this time to finish its shutdown sequence before the engine spools down and the generator drops offline.',
      evidence: G + ' 157, step 5 (note)', panels: [], confirm: '10 seconds passed',
    },
    {
      id: 'throttle', section: 'Shutdown', title: 'Throttle OFF', control: 'Throttle', action: 'Move the {{throttle|0}} past the cutoff release to OFF.',
      expect: 'Fuel and ignition stop and the engine starts to run down.',
      evidence: G + ' 86, 157, step 5', hints: [THROTTLE], panels: ['sidewall-controls', 'engine-instruments'], do: { control: THROTTLE, to: 'off' },
      show: { [RPM]: '65', [FTIT]: '480', [OIL]: '40', [NOZ]: '96' },
    },
    {
      id: 'rundown', section: 'Shutdown', title: 'Watch the engine run down', control: 'Engine RPM indicator', action: 'Watch the {{RPM|0}} fall.',
      expect: 'RPM falls toward 20%. Wait for it to go below 20% before the electrical power comes off.',
      evidence: G + ' 50, 157, step 8', hints: [RPM], panels: ['engine-instruments'], confirm: 'RPM below 20%',
      ramp: { to: { [OIL]: 0, [NOZ]: 96, [RPM]: 18, [FTIT]: 200 }, seconds: 6, done: 'RPM is below 20%. Continue.' },
    },
    {
      id: 'jfs', section: 'Shutdown', title: 'JFS RUN light out', control: 'JFS RUN light', action: 'Check that the {{JFS RUN light|0}} is out.',
      expect: 'The jet fuel starter is not running.',
      evidence: G + ' 63, 157, step 6', hints: [JFS_RUN], panels: ['eng-jet-start'], confirm: 'JFS RUN out',
      show: { [JFS_RUN]: 'off' },
    },
    {
      id: 'epu', section: 'Shutdown', title: 'EPU GEN and EPU PMG out', control: 'EPU GEN and EPU PMG lights', action: 'After the main generator has dropped offline, check that the {{EPU GEN and EPU PMG lights|0}} are out.',
      expect: 'Both are out. Lit lights may mean the EPU is about to activate, which is a hazardous condition on the ground.',
      evidence: G + ' 64–65, 157, step 7', hints: [`${EPU_GEN},${EPU_PMG}`], panels: ['elec'], confirm: 'EPU lights out',
      show: { [EPU_GEN]: 'off', [EPU_PMG]: 'off' },
    },
    {
      id: 'main-pwr', section: 'Shutdown', title: 'MAIN PWR OFF', control: 'MAIN PWR switch', action: 'With RPM below 20%, set the {{MAIN PWR switch|0}} to OFF.',
      expect: 'The jet is off its electrical power. Waiting until RPM falls through 20% keeps the exhaust nozzle open, which makes the crew chief’s post-flight inspection easier.',
      evidence: G + ' 64, 157, step 8', hints: [MAIN_PWR], panels: ['elec'], do: { control: MAIN_PWR, to: 'off' },
    },
    {
      id: 'oxygen', section: 'Shutdown', title: 'Oxygen OFF, diluter 100%', control: 'OXYGEN SUPPLY and DILUTER levers', action: 'On the OXYGEN panel, set the {{SUPPLY lever|0}} to OFF and the {{DILUTER lever|1}} to 100%.',
      expect: 'Supply is off and the diluter is at 100%.',
      evidence: G + ' 77, 157, steps 9–10', hints: ['oxygen.supply', 'oxygen.diluter'], panels: ['oxygen'], do: { control: 'oxygen.supply', to: 'off' }, also: [{ control: 'oxygen.diluter', to: '100' }],
    },
    {
      id: 'canopy', section: 'Shutdown', title: 'Open the canopy', control: 'Canopy', action: 'Open the canopy, secure your gear and wait for the ground crew to put the ladder next to the cockpit.',
      expect: 'The F-16 has no built-in boarding ladder: the ground crew places one. Then you tell them of any problems with the jet and leave for the debrief.',
      evidence: G + ' 155, 157, step 11', panels: [], confirm: 'Shut down',
    },
  ],
};

export const groundProcedures = [taxi, afterLanding];
