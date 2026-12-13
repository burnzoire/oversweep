// F-16C fuel management: the quantity check and the balance correction (guide pp. 54, 58, 67, 139, 291, 715–716, 737).
// The needle and totalizer readings each step shows are numeric strings in `show` and `after`; scripts/procedure-states.ts plays them back.
import type { AircraftProcedure } from './aircraft-procedures';

const G = 'Eagle Dynamics pp.';
const AL = 'fuel-qty.al', FR = 'fuel-qty.fr', TOTAL = 'fuel-qty.total';
const GAUGE = ['fuel-qty-sel', 'fuel-qty'];
const LOW = ['caution.fwd-fuel-low', 'caution.aft-fuel-low'];
const read = (al: number, fr: number, total: number) => ({ [AL]: String(al), [FR]: String(fr), [TOTAL]: String(total) });
const COMMON = { airframe: 'f-16c', addedAt: '2026-12-12T00:00:00Z', simVersion: 'DCS build not yet verified', status: 'public-preview', model: 'fuel' } as const;
const GUIDE_TITLE = 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026)';
const PANELS_NOTE = 'The panels beside the steps are a teaching simulation, not connected to DCS: the fuel figures are the guide’s for a full load or, where marked, illustrative.';

const fuelCheck: AircraftProcedure = {
  ...COMMON,
  id: 'procedure.dcs-f16c.fuel-check',
  slug: 'fuel-check',
  title: 'F-16C — Fuel quantity check',
  objective: 'Test the fuel quantity indicator and read each group of tanks in turn with the FUEL QTY SEL knob, then leave it at NORM.',
  applicability: 'DCS F-16C Block 50 (circa 2007), full internal fuel, two external wing tanks and an external centreline tank, JP-8. In-simulator verification pending.',
  intro: `Scenario: you have started the engine at the end of the after-start checks and are about to check the fuel. The jet is fully fuelled with JP-8 and carries two 370-gallon wing tanks and a 300-gallon centreline tank. The FUEL QTY SEL knob is at NORM. ${PANELS_NOTE}`,
  description: 'Illustrated DCS F-16C fuel quantity check: the indicator test, then NORM, reservoirs, internal wing, external wing and external centreline tanks, against the guide’s full-tank readings.',
  complete: 'Fuel checked: the indicator works and every tank reads as expected',
  summary: [
    'The two needles are AL (aft and left) and FR (forward and right). The FUEL QTY SEL knob chooses which tanks they show; the totalizer always shows all of them.',
    'TEST drives both needles to 2,000 lb and the totalizer to 6,000 lb, and lights FWD FUEL LOW and AFT FUEL LOW.',
    'A full jet reads about 2,810 and 3,250 lb at NORM, 480 lb in each reservoir, 550 lb in each internal wing tank, 2,420 lb in each external wing tank and 1,890 lb in the centreline tank.',
    'Leave the knob at NORM for flight: the checklists want it there before takeoff, and only at NORM can the jet work out bingo from the fuselage fuel and detect trapped fuel.',
    'Next: [correct an imbalance](procedure:fuel-balance) when the needles drift apart.',
  ],
  next: 'fuel-balance',
  sources: `${GUIDE_TITLE}: FUEL QTY SEL panel p. 54; fuel quantity indicator p. 58; caution lights p. 60; the check after engine start p. 139; the before takeoff checks p. 715; bingo and trapped fuel at NORM pp. 54, 92. The total shown at NORM is the sum of the guide’s full-tank figures and is illustrative.`,
  initial: { 'fuel-qty-sel.fuel-qty-sel': 'norm', 'fuel-qty-sel.ext-fuel-trans': 'norm' },
  steps: [
    {
      id: 'start', section: 'Indicator test', title: 'Note the starting reading', control: 'Fuel quantity indicator', action: 'With the FUEL QTY SEL knob at NORM, look at the {{two needles|0}} and the {{TOTAL counter|1}}.',
      expect: 'AL shows the aft reservoir and the A-1 fuselage tank, FR the forward reservoir and the F-1 and F-2 fuselage tanks, and TOTAL all the tanks.',
      evidence: G + ' 54, 58', hints: ['fuel-qty.al,fuel-qty.fr', TOTAL], panels: GAUGE, confirm: 'Read the indicator',
      show: read(2810, 3250, 13890),
    },
    {
      id: 'test', section: 'Indicator test', title: 'Test the indicator', control: 'FUEL QTY SEL knob', action: 'Turn the knob to TEST.',
      expect: 'Both {{needles|0}} read 2,000 lb (give or take 100) and {{TOTAL|1}} reads 6,000 lb (give or take 100). The {{FWD FUEL LOW|2}} and {{AFT FUEL LOW|2}} caution lights come on.',
      caution: 'If a needle or the totalizer is off by more than that, or a light stays out, suspect the indicator or the light. The guide gives the test values but not what to do if they are wrong.',
      evidence: G + ' 54, 60, 139 (step 14)', hints: ['fuel-qty.al,fuel-qty.fr', TOTAL, LOW.join()], panels: [...GAUGE, 'caution'],
      do: { control: 'fuel-qty-sel.fuel-qty-sel', to: 'test' }, confirm: 'Test passed',
      after: { ...read(2000, 2000, 6000), [LOW[0]]: 'on', [LOW[1]]: 'on' },
    },
    {
      id: 'norm', section: 'Tank by tank', title: 'NORM', control: 'FUEL QTY SEL knob', action: 'Turn the knob to NORM.',
      expect: 'The caution lights go out. {{AL|0}} reads about 2,810 lb and {{FR|1}} about 3,250 lb: a full load of JP-8 in the fuselage tanks.',
      evidence: G + ' 54, 139', hints: [AL, FR], panels: [...GAUGE, 'caution'], do: { control: 'fuel-qty-sel.fuel-qty-sel', to: 'norm' }, confirm: 'About 2,810 and 3,250 lb',
      after: { ...read(2810, 3250, 13890), [LOW[0]]: 'off', [LOW[1]]: 'off' },
    },
    {
      id: 'rsvr', section: 'Tank by tank', title: 'RSVR', control: 'FUEL QTY SEL knob', action: 'Turn the knob to RSVR.',
      expect: '{{AL|0}} shows the aft reservoir and {{FR|1}} the forward reservoir. Each reads about 480 lb. The FWD FUEL LOW caution comes on below 400 lb in the forward reservoir and AFT FUEL LOW below 250 lb in the aft.',
      evidence: G + ' 54, 60, 139', hints: [AL, FR], panels: GAUGE, do: { control: 'fuel-qty-sel.fuel-qty-sel', to: 'rsvr' }, confirm: 'About 480 lb each',
      after: read(480, 480, 13890),
    },
    {
      id: 'int-wing', section: 'Tank by tank', title: 'INT WING', control: 'FUEL QTY SEL knob', action: 'Turn the knob to INT WING.',
      expect: '{{AL|0}} shows the left internal wing tank and {{FR|1}} the right. Each reads about 550 lb.',
      evidence: G + ' 54, 139', hints: [AL, FR], panels: GAUGE, do: { control: 'fuel-qty-sel.fuel-qty-sel', to: 'int-wing' }, confirm: 'About 550 lb each',
      after: read(550, 550, 13890),
    },
    {
      id: 'ext-wing', section: 'External tanks', title: 'EXT WING', control: 'FUEL QTY SEL knob', action: 'Turn the knob to EXT WING.',
      expect: '{{AL|0}} shows the left external wing tank and {{FR|1}} the right. Each reads about 2,420 lb when full.',
      evidence: G + ' 41, 54, 139', hints: [AL, FR], panels: GAUGE, do: { control: 'fuel-qty-sel.fuel-qty-sel', to: 'ext-wing' }, confirm: 'About 2,420 lb each',
      after: read(2420, 2420, 13890),
    },
    {
      id: 'ext-ctr', section: 'External tanks', title: 'EXT CTR', control: 'FUEL QTY SEL knob', action: 'Turn the knob to EXT CTR.',
      expect: '{{FR|0}} shows the centreline tank, about 1,890 lb when full. {{AL|1}} reads 0 because there is nothing for it to show. In this drawing the red imbalance mark shows with the needles this far apart; that is expected here, since they are not reading the same tanks.',
      caution: 'The EXT FUEL TRANS switch beside the knob sets which external tanks empty first: NORM takes the centreline tank first and then the wing tanks, WING FIRST the other way round.',
      evidence: G + ' 54, 139', hints: [FR, AL], panels: GAUGE, do: { control: 'fuel-qty-sel.fuel-qty-sel', to: 'ext-ctr' }, confirm: 'About 1,890 lb',
      after: read(0, 1890, 13890),
    },
    {
      id: 'back', section: 'Leave it at NORM', title: 'Back to NORM', control: 'FUEL QTY SEL knob', action: 'Turn the knob back to NORM.',
      expect: 'The knob is left at NORM for flight: the before takeoff checks have it there, and at NORM the jet works out bingo from the total fuselage fuel and can detect trapped external fuel.',
      caution: 'The before takeoff checks also have you verify that the external tanks are feeding.',
      evidence: G + ' 54, 92, 715 (steps 7–8)', hints: [AL, FR], panels: GAUGE, do: { control: 'fuel-qty-sel.fuel-qty-sel', to: 'norm' }, confirm: 'Knob at NORM',
      after: read(2810, 3250, 13890),
    },
  ],
};

const fuelBalance: AircraftProcedure = {
  ...COMMON,
  id: 'procedure.dcs-f16c.fuel-balance',
  slug: 'fuel-balance',
  title: 'F-16C — Fuel balance',
  objective: 'Spot a fuel imbalance on the fuel quantity indicator, correct it with the ENG FEED knob and return the knob to NORM.',
  applicability: 'DCS F-16C Block 50 (circa 2007), clean of external tanks. In-simulator verification pending.',
  intro: `Scenario: you are cruising on a navigation leg, an hour into the sortie, with no external tanks. The FUEL QTY SEL knob is at NORM and ENG FEED is at NORM. You are doing the fuel check and the needles have drifted apart. ${PANELS_NOTE} The readings and how fast the needles close are illustrative.`,
  description: 'Illustrated DCS F-16C fuel balance: reading the AL and FR needles, correcting an imbalance with the ENG FEED knob and putting it back to NORM.',
  complete: 'Fuel balanced and ENG FEED back at NORM',
  summary: [
    'At NORM the fuel balances itself and keeps the centre of gravity where it should be. If the AL and FR needles drift too far apart, red shows at the base of a needle.',
    'FWD feeds the engine from the forward tank only, so fuel moves from the forward tanks to the aft tanks and the centre of gravity moves rearward. AFT does the opposite.',
    'Choose the position that draws down the fuller end, and put the knob back to NORM once the needles are close. The guide gives no target split (its own normal full load reads FR about 440 lb above AL); here the needles are taken to level for illustration.',
    'The fence check and the pre-combat checks both set ENG FEED to NORM, and the descent checks ask you to check the fuel quantity, transfer and balance.',
  ],
  next: 'bingo-cruise',
  sources: `${GUIDE_TITLE}: the fuel quantity indicator and imbalance p. 58; FUEL QTY SEL panel p. 54; ENG FEED knob p. 67; the descent and before landing checks pp. 149, 716; the fence check p. 291; the pre-combat checks p. 737. The guide names AFT and FWD as the manual way to shift the centre of gravity; it does not give the size of an imbalance that needs it or how long it takes to clear.`,
  initial: { 'fuel-qty-sel.fuel-qty-sel': 'norm', 'fuel.eng-feed': 'norm' },
  steps: [
    {
      id: 'see', section: 'Spot it', title: 'Read the needles', control: 'Fuel quantity indicator', action: 'Look at {{AL|0}}, {{FR|1}} and the {{TOTAL counter|2}} with the knob at NORM.',
      expect: 'AL reads about 2,200 lb and FR about 3,000 lb: the forward tanks hold much more than the aft. The arc on the FR needle no longer covers the red patch on AL, so red shows (the red patch’s size is assumed).',
      evidence: G + ' 54, 58', hints: [AL, FR, TOTAL], panels: GAUGE, confirm: 'Needles apart',
      show: read(2200, 3000, 5400),
    },
    {
      id: 'choose', section: 'Correct it', title: 'Run the forward pump', control: 'ENG FEED knob', action: 'FR is the fuller end. On the FUEL panel, turn the {{ENG FEED knob|0}} to FWD.',
      expect: 'Only the forward boost pump runs. The engine burns forward fuel and fuel moves from the forward tanks to the aft tanks, so FR falls, AL rises and the centre of gravity moves rearward.',
      caution: 'AFT does the reverse: the aft pump runs, fuel moves aft to forward and the centre of gravity moves forward. Use it if AL is the fuller end.',
      evidence: G + ' 58, 67', hints: ['fuel.eng-feed'], panels: ['fuel', ...GAUGE], do: { control: 'fuel.eng-feed', to: 'fwd', through: ['aft'] }, confirm: 'ENG FEED at FWD',
      after: read(2200, 3000, 5400),
    },
    {
      id: 'watch', section: 'Correct it', title: 'Watch the needles close', control: 'Fuel quantity indicator', action: 'Keep flying and glance at {{AL|0}} and {{FR|1}} as the fuel moves.',
      expect: 'The needles come together over about ten seconds here; in the jet it takes much longer. Continue is available once they are level. The guide sets no target: level is used here for illustration.',
      evidence: G + ' 58, 67', hints: [AL, FR], panels: GAUGE, confirm: 'Needles level',
      ramp: { to: { [AL]: 2580, [FR]: 2580, [TOTAL]: 5360 }, seconds: 10, done: 'The needles are level. Continue.' },
      after: read(2580, 2580, 5360),
    },
    {
      id: 'norm', section: 'Restore', title: 'Back to NORM', control: 'ENG FEED knob', action: 'With the needles close, turn the {{ENG FEED knob|0}} back to NORM.',
      expect: 'Both boost pumps run and the jet balances the fuel by itself again. Leave the knob at NORM: the fence check and the pre-combat checks both set it there.',
      evidence: G + ' 67, 291, 737', hints: ['fuel.eng-feed'], panels: ['fuel', ...GAUGE], do: { control: 'fuel.eng-feed', to: 'norm', through: ['aft'] }, confirm: 'ENG FEED at NORM',
      after: read(2580, 2580, 5360),
    },
    {
      id: 'recheck', section: 'Restore', title: 'Check the transfer before landing', control: 'Fuel quantity indicator', action: 'Later, before committing to the approach, look at {{AL|0}}, {{FR|1}} and the {{TOTAL|2}} again.',
      expect: 'The descent checks ask for the fuel quantity, transfer and balance. The needles stay level and TOTAL has come down with the fuel burned.',
      evidence: G + ' 149, 716', hints: [AL, FR, TOTAL], panels: GAUGE, confirm: 'Fuel checked',
      after: read(1650, 1650, 3300),
    },
  ],
};

const DED = 'ded.display';
const HUD_ON = { 'hud.screen': 'on' };

const bingoCruise: AircraftProcedure = {
  ...COMMON,
  id: 'procedure.dcs-f16c.bingo-cruise',
  slug: 'bingo-cruise',
  title: 'F-16C — Bingo fuel and cruise planning',
  objective: 'Set the bingo fuel on the BNGO page, read the CRUS pages for the fuel expected at a steerpoint, at the home point and at bingo, and acknowledge the FUEL warning when it comes.',
  applicability: 'DCS F-16C Block 50 (circa 2007). In-simulator verification pending.',
  intro: `Scenario: you are on a navigation leg with the DED on the CNI page, steerpoint 5 selected, steerpoint 12 set as the home point, and the bingo set to 2,500 lb. Your plan gives a bingo of 3,500 lb: the fuel to fly home from the furthest point, plus your reserve. ${PANELS_NOTE} The figures on the DED pages are the guide's examples.`,
  description: 'Illustrated DCS F-16C bingo fuel and cruise planning: setting the bingo on the BNGO page, the CRUS RNG, HOME and EDR pages, and the HUD FUEL warning.',
  complete: 'Bingo set, the CRUS pages read and the FUEL warning acknowledged',
  summary: [
    'The BNGO page (LIST, then 2) holds the bingo fuel. The jet warns you with FUEL and a voice call when the total drops below it.',
    'The CRUS pages (5 from the CNI page, then SEQ) estimate the fuel at the selected steerpoint (RNG), at the home point (HOME) and the time to bingo (EDR). Only one CRUS mode is enabled at a time. A fourth, TOS, is not covered here.',
    'HOME also gives the optimum cruise altitude; EDR gives the Mach number for the longest endurance.',
    'With the landing gear down the CRUS fields stop updating and hold their last value.',
    'WARN RESET clears the flashing FUEL warning; the FUEL advisory at the bottom left stays.',
  ],
  sources: `${GUIDE_TITLE}: BNGO page and the FUEL warning p. 118; CRUS RNG p. 110, CRUS HOME pp. 112–113 and CRUS EDR pp. 114–115; HUD fuel and home bingo status p. 92; the LIST page pp. 105, 117; bingo and endurance formulas p. 773. A bingo value being typed is drawn highlighted and right-aligned, which is assumed.`,
  next: 'trapped-fuel',
  initial: { 'fuel-qty-sel.fuel-qty-sel': 'norm' },
  steps: [
    {
      id: 'list', section: 'Set the bingo', title: 'Call the LIST page', control: 'ICP LIST button', action: 'On the {{DED|0}}, which shows the CNI page, press the {{LIST button|1}}.',
      expect: 'The DED shows the LIST page, with BNGO on the top row beside the 2 key.',
      evidence: G + ' 105, 117, 118', hints: ['ded.display', 'icp.list'], panels: ['icp', 'ded'], do: { control: 'icp.list', to: 'in' }, confirm: 'LIST page',
      show: { [DED]: 'cni' }, after: { [DED]: 'list' },
    },
    {
      id: 'bngo', section: 'Set the bingo', title: 'Open the BNGO page', control: 'ICP 2 / ALOW', action: 'Press {{2|0}} on the keypad.',
      expect: 'The BNGO page shows the {{bingo setting|1}}, 2,500 lb here, with asterisks round it, and the {{total fuel|2}} in all tanks, 10,636 lb, with the external tanks.',
      evidence: G + ' 118', hints: ['icp.key-2', 'ded.display@2', 'ded.display@3'], panels: ['icp', 'ded'], do: { control: 'icp.key-2', to: 'in' }, confirm: 'BNGO page',
      after: { [DED]: 'bngo' },
    },
    {
      id: 'type', section: 'Set the bingo', title: 'Enter 3,500 lb', control: 'ICP keypad', action: 'Type {{3500|0}} on the keypad, then press ENTR.',
      expect: 'The new bingo shows highlighted while you type; ENTR accepts it and the highlight goes. RCL would reject it.',
      caution: 'The guide’s formula for the planning figure is the time to fly home in minutes, divided by 60, multiplied by the fuel flow in pounds per hour. Adding a reserve on top is general practice, not from the guide.',
      evidence: G + ' 118, 773', hints: ['ded.display@2'], panels: ['icp', 'ded'],
      type: { keys: ['icp.key-3', 'icp.key-5', 'icp.key-0', 'icp.key-0', 'icp.entr'], pages: ['bngo-t1', 'bngo-t2', 'bngo-t3', 'bngo-t4', 'bngo-done'] }, confirm: 'Bingo 3,500 lb',
    },
    {
      id: 'rtn', section: 'Read the CRUS pages', title: 'Back to the CNI page', control: 'ICP DCS switch', action: 'Move the DCS switch to RTN.',
      expect: 'The DED returns to the CNI page.',
      evidence: G + ' 118', hints: ['icp.dcs-lr'], panels: ['icp', 'ded'], do: { control: 'icp.dcs-lr', to: 'rtn' }, confirm: 'CNI page',
      after: { [DED]: 'cni-5' },
    },
    {
      id: 'rng', section: 'Read the CRUS pages', title: 'Fuel at the steerpoint', control: 'ICP 5 / CRUS', action: 'Press {{5|0}}.',
      expect: 'The CRUS RNG page shows the {{fuel remaining|1}} when you reach steerpoint 5: 1,709 lb, worked out from your ground speed, the range, the current fuel use and the wind. The figures on these pages are separate examples from the guide, not one consistent flight. It is not a mode yet: CRUS RNG is enabled by putting the asterisks round RNG and pressing 0 / M-SEL.',
      caution: 'Which CRUS page appears first when no mode is enabled is not stated in the guide; RNG is drawn here.',
      evidence: G + ' 110', hints: ['icp.key-5', 'ded.display@2'], panels: ['icp', 'ded'], do: { control: 'icp.key-5', to: 'in' }, confirm: 'RNG page',
      after: { [DED]: 'crus-rng' },
    },
    {
      id: 'home', section: 'Read the CRUS pages', title: 'Fuel at home', control: 'ICP DCS switch', action: 'Move the DCS switch to SEQ.',
      expect: 'The CRUS HOME page shows the home point, 12, and the {{fuel over it|0}}, 3,533 lb, if you fly straight there at the optimum speed and altitude, and the {{optimum cruise altitude|1}}, 38,968 ft. The HUD also shows this fuel in hundreds of pounds, and with HOME enabled, speed and altitude carets for the profile to fly.',
      evidence: G + ' 110, 112–113', hints: ['ded.display@2', 'ded.display@3'], panels: ['icp', 'ded'], do: { control: 'icp.dcs-lr', to: 'seq' }, confirm: 'HOME page',
      after: { [DED]: 'crus-home' },
    },
    {
      id: 'edr', section: 'Read the CRUS pages', title: 'Time to bingo', control: 'ICP DCS switch', action: 'Move the DCS switch to SEQ again.',
      expect: 'The CRUS EDR page shows the {{time to bingo|0}}, 44 minutes 9 seconds at the current fuel use, and the {{optimum Mach|1}} for the longest endurance, 0.52 at this altitude.',
      caution: 'Only one CRUS mode can be enabled at a time: enabling EDR disables any other.',
      evidence: G + ' 114–115', hints: ['ded.display@2', 'ded.display@3'], panels: ['icp', 'ded'], do: { control: 'icp.dcs-lr', to: 'seq' }, confirm: 'EDR page',
      after: { [DED]: 'crus-edr' },
    },
    {
      id: 'warning', section: 'At bingo', title: 'The FUEL warning', control: 'HUD', action: 'Much later, the total falls below 3,500 lb. Look at the {{HUD|0}}.',
      expect: 'A FUEL {{advisory|1}} shows at the bottom left, in place of the bullseye bearing and range, a {{FUEL warning|2}} flashes in the centre, and a “Bingo… bingo” voice call sounds.',
      caution: 'The warning fires when either the fuselage fuel or the total is below the bingo. A bingo set above about 6,070 lb with the FUEL QTY SEL knob at NORM, or above 6,667 lb at any other position, fires at once.',
      evidence: G + ' 92, 118', hints: ['hud.screen', 'hud.fuel-status', 'hud.fuel-warn'], panels: ['hud'], confirm: 'FUEL showing',
      show: { ...HUD_ON, 'hud.fuel-status': 'fuel', 'hud.fuel-warn': 'on' },
    },
    {
      id: 'reset', section: 'At bingo', title: 'Acknowledge it', control: 'ICP WARN RESET', action: 'Set the {{DRIFT C/O – WARN RESET switch|0}} on the ICP to WARN RESET for a moment.',
      expect: 'The flashing FUEL in the centre goes out. The FUEL advisory stays at the bottom left: you are still below bingo.',
      evidence: G + ' 118', hints: ['icp.drift-warn'], panels: ['icp', 'hud'], do: { control: 'icp.drift-warn', to: 'warn-reset' }, confirm: 'Warning acknowledged',
      after: { 'hud.fuel-warn': 'none' },
    },
  ],
};

const trappedFuel: AircraftProcedure = {
  ...COMMON,
  id: 'procedure.dcs-f16c.trapped-fuel',
  slug: 'trapped-fuel',
  title: 'F-16C — Trapped fuel',
  objective: 'Recognise the TRP FUEL message and work through the guide’s remedies for fuel that will not transfer from an external tank.',
  applicability: 'DCS F-16C Block 50 (circa 2007), with two external wing tanks and an external centreline tank. In-simulator verification pending.',
  intro: `Scenario: you are in cruise with two wing tanks and a centreline tank still holding fuel. TRP FUEL has appeared on the HUD. The FUEL QTY SEL knob is at NORM, AIR REFUEL is at CLOSE, ENG FEED at NORM and the EXT FUEL TRANS switch at NORM. ${PANELS_NOTE} The guide lists the remedies but does not say which one clears the message, so in this drawing it clears at the last.`,
  description: 'Illustrated DCS F-16C trapped fuel: the TRP FUEL message and the remedies, in the guide’s order.',
  complete: 'TRP FUEL gone: the external fuel is feeding again',
  summary: [
    'TRP FUEL means fuel is trapped in one or more external tanks and cannot move inside. The guide says it can be detected only with the FUEL QTY SEL knob at NORM.',
    'The guide’s remedies, any of which may clear it: reduce fuel consumption (ease the throttle), check AIR REFUEL is at CLOSE and ENG FEED at NORM, select TANK INERTING, and set EXT FUEL TRANS to WING FIRST.',
    'Check the external tanks are feeding before takeoff, with the before takeoff checks.',
    'The guide does not say what to do if none of them clears it.',
  ],
  sources: `${GUIDE_TITLE}: TRP FUEL and its remedies, and its detection at NORM, p. 92; FUEL QTY SEL panel and EXT FUEL TRANS pp. 54, 139; FUEL panel p. 67; the before takeoff checks p. 715. Which remedy clears the message is not stated; the order here is the guide's.`,
  initial: { 'fuel-qty-sel.fuel-qty-sel': 'norm', 'fuel-qty-sel.ext-fuel-trans': 'norm', 'fuel.air-refuel': 'close', 'fuel.eng-feed': 'norm', 'fuel.tank-inerting': 'off' },
  steps: [
    {
      id: 'see', section: 'Recognise it', title: 'TRP FUEL', control: 'HUD', action: 'Look at the bottom left of the {{HUD|0}}.',
      expect: '{{TRP FUEL|0}} has replaced the bullseye bearing and range: fuel is trapped in an external tank and cannot be transferred inside.',
      evidence: G + ' 92', hints: ['hud.fuel-status'], panels: ['hud'], confirm: 'TRP FUEL showing',
      show: { ...HUD_ON, 'hud.fuel-status': 'trp' },
    },
    {
      id: 'norm', section: 'Check', title: 'Check the knob is at NORM', control: 'FUEL QTY SEL knob', action: 'Check that the {{FUEL QTY SEL knob|0}} is at NORM.',
      expect: 'It is. A trapped fuel condition can be detected only at NORM, so the message would not show at another position even with fuel trapped.',
      evidence: G + ' 54, 92', hints: ['fuel-qty-sel.fuel-qty-sel'], panels: ['fuel-qty-sel', 'fuel-qty'], confirm: 'Knob at NORM',
      show: read(1900, 2300, 9400),
    },
    {
      id: 'throttle', section: 'The remedies', title: 'Reduce fuel consumption', control: 'Throttle', action: 'Ease the throttle back.',
      expect: 'The guide’s first remedy is to reduce fuel consumption by reducing the throttle position. {{TRP FUEL|0}} is still showing here.',
      evidence: G + ' 92', hints: ['hud.fuel-status'], panels: ['hud'], confirm: 'Throttle eased',
    },
    {
      id: 'checks', section: 'The remedies', title: 'AIR REFUEL and ENG FEED', control: 'FUEL panel', action: 'Check the {{AIR REFUEL switch|0}} is at CLOSE and the {{ENG FEED knob|1}} is at NORM.',
      expect: 'Both are. At OPEN, AIR REFUEL reduces internal tank pressurisation and depressurises the external tanks. TRP FUEL is still showing.',
      evidence: G + ' 67, 92', hints: ['fuel.air-refuel', 'fuel.eng-feed'], panels: ['fuel', 'hud'], confirm: 'Both as they should be',
    },
    {
      id: 'inert', section: 'The remedies', title: 'Select TANK INERTING', control: 'TANK INERTING switch', action: 'On the FUEL panel, set the {{TANK INERTING switch|0}} to TANK INERTING.',
      expect: 'Halon is pumped into the tanks. {{TRP FUEL|1}} is still showing here.',
      caution: 'TANK INERTING is meant for the risk of fire, for example after battle damage; it is also the guide’s third remedy for trapped fuel. The pre-combat checks also set it.',
      evidence: G + ' 67, 92, 737', hints: ['fuel.tank-inerting', 'hud.fuel-status'], panels: ['fuel', 'hud'], do: { control: 'fuel.tank-inerting', to: 'on' }, confirm: 'TANK INERTING on',
    },
    {
      id: 'wing', section: 'The remedies', title: 'Empty the wing tanks first', control: 'EXT FUEL TRANS switch', action: 'On the FUEL QTY SEL panel, set the {{EXT FUEL TRANS switch|0}} to WING FIRST.',
      expect: 'The external wing tanks now transfer before the centreline tank. In this drawing {{TRP FUEL|1}} goes out and the external fuel is feeding.',
      caution: 'At NORM the centreline tank empties first and then the wing tanks. If the message stays, the guide gives nothing further.',
      evidence: G + ' 54, 92', hints: ['fuel-qty-sel.ext-fuel-trans', 'hud.fuel-status'], panels: ['fuel-qty-sel', 'hud'], do: { control: 'fuel-qty-sel.ext-fuel-trans', to: 'wing-first' }, confirm: 'TRP FUEL gone',
      after: { 'hud.fuel-status': 'none' },
    },
  ],
};

export const fuelProcedures = [fuelCheck, fuelBalance, bingoCruise, trappedFuel];
