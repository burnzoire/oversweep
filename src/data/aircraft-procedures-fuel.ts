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
      caution: 'If a needle or the totalizer is off by more than that, or a light stays out, the indicator or the light is faulty.',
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
      expect: '{{AL|0}} shows the aft reservoir and {{FR|1}} the forward reservoir. Each reads about 480 lb. The reservoirs feed the engine, which is why the caution lights watch them: FWD FUEL LOW comes on below 400 lb, AFT FUEL LOW below 250 lb.',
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
      expect: '{{FR|0}} shows the centreline tank, about 1,890 lb when full. {{AL|1}} reads 0 because there is nothing for it to show.',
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
    'Choose the position that draws down the fuller end, and put the knob back to NORM as soon as the needles are level.',
    'The fence check and the pre-combat checks both set ENG FEED to NORM, and the descent checks ask you to check the fuel quantity, transfer and balance.',
  ],
  sources: `${GUIDE_TITLE}: the fuel quantity indicator and imbalance p. 58; FUEL QTY SEL panel p. 54; ENG FEED knob p. 67; the descent and before landing checks pp. 149, 716; the fence check p. 291; the pre-combat checks p. 737. The guide names AFT and FWD as the manual way to shift the centre of gravity; it does not give the size of an imbalance that needs it or how long it takes to clear.`,
  initial: { 'fuel-qty-sel.fuel-qty-sel': 'norm', 'fuel.eng-feed': 'norm' },
  steps: [
    {
      id: 'see', section: 'Spot it', title: 'Read the needles', control: 'Fuel quantity indicator', action: 'Look at {{AL|0}}, {{FR|1}} and the {{TOTAL counter|2}} with the knob at NORM.',
      expect: 'AL reads about 2,200 lb and FR about 3,000 lb: the forward tanks hold much more than the aft. In the real indicator red would show at the base of a needle when they are this far apart. This drawing leaves the red out.',
      evidence: G + ' 54, 58', hints: [AL, FR, TOTAL], panels: GAUGE, confirm: 'Needles apart',
      show: read(2200, 3000, 6200),
    },
    {
      id: 'choose', section: 'Correct it', title: 'Run the forward pump', control: 'ENG FEED knob', action: 'FR is the fuller end. On the FUEL panel, turn the {{ENG FEED knob|0}} to FWD.',
      expect: 'Only the forward boost pump runs. The engine burns forward fuel and fuel moves from the forward tanks to the aft tanks, so FR falls, AL rises and the centre of gravity moves rearward.',
      caution: 'AFT does the reverse: the aft pump runs, fuel moves aft to forward and the centre of gravity moves forward. Use it if AL is the fuller end.',
      evidence: G + ' 58, 67', hints: ['fuel.eng-feed'], panels: ['fuel', ...GAUGE], do: { control: 'fuel.eng-feed', to: 'fwd', through: ['aft'] }, confirm: 'ENG FEED at FWD',
      after: read(2300, 2900, 6180),
    },
    {
      id: 'watch', section: 'Correct it', title: 'Watch the needles close', control: 'Fuel quantity indicator', action: 'Keep flying and glance at {{AL|0}} and {{FR|1}} as the fuel moves.',
      expect: 'The needles come together. This takes a while in the jet; the readings here have jumped ahead.',
      evidence: G + ' 58, 67', hints: [AL, FR], panels: GAUGE, confirm: 'Needles level',
      after: read(2600, 2600, 6160),
    },
    {
      id: 'norm', section: 'Restore', title: 'Back to NORM', control: 'ENG FEED knob', action: 'With the fuel level, turn the {{ENG FEED knob|0}} back to NORM.',
      expect: 'Both boost pumps run and the jet balances the fuel by itself again. Leave the knob at NORM: the fence check and the pre-combat checks both set it there.',
      evidence: G + ' 67, 291, 737', hints: ['fuel.eng-feed'], panels: ['fuel', ...GAUGE], do: { control: 'fuel.eng-feed', to: 'norm', through: ['aft'] }, confirm: 'ENG FEED at NORM',
      after: read(2600, 2600, 6160),
    },
    {
      id: 'recheck', section: 'Restore', title: 'Check the transfer before landing', control: 'Fuel quantity indicator', action: 'Later, before committing to the approach, look at {{AL|0}}, {{FR|1}} and the {{TOTAL|2}} again.',
      expect: 'The descent checks ask for the fuel quantity, transfer and balance. The needles stay level and TOTAL has come down with the fuel burned.',
      evidence: G + ' 149, 716', hints: [AL, FR, TOTAL], panels: GAUGE, confirm: 'Fuel checked',
      after: read(1650, 1650, 4300),
    },
  ],
};

export const fuelProcedures = [fuelCheck, fuelBalance];
