// F-16C ejection decision. The criterion, the seat controls and the ejection sequence come from the DCS guide;
// the scenario, and the lever starting in the up position so the caution can be seen to go out, are this page's own.
import type { AircraftProcedure } from './aircraft-procedures';

const G = 'Eagle Dynamics';
const GUIDE_TITLE = 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026)';
const SEAT = 'seat-arming-lever.arming-lever', SEAT_LIGHT = 'caution.seat-not-armed', T_HANDLE = 'canopy-jettison.handle';

const ejectionDecision: AircraftProcedure = {
  id: 'procedure.dcs-f16c.ejection-decision',
  slug: 'ejection-decision',
  airframe: 'f-16c',
  addedAt: '2026-12-21T00:00:00Z',
  title: 'F-16C — Ejection decision',
  objective: 'Decide whether the jet can still be flown and landed, and if it cannot, make sure the seat is armed and eject.',
  applicability: 'DCS F-16C Block 50 (circa 2007). In-simulator verification pending.',
  simVersion: 'DCS build not yet verified',
  status: 'public-preview',
  model: 'engine',
  intro: 'Scenario: you are airborne in the F-16C and something has gone wrong with the jet. One test separates the two outcomes: a failure you can still fly and land through, and one you cannot. The panels beside the steps are a teaching simulation, not connected to DCS. They draw the arming lever up so you can watch the SEAT NOT ARMED caution go out; in a normal flight the lever has been down since the Before Takeoff checks.',
  description: 'Illustrated DCS F-16C ejection decision: when continued flight or a safe landing is no longer possible or is in doubt, check the seat arming lever and the SEAT NOT ARMED caution, eject with LCtrl+E, and the canopy jettison T-handle if the canopy does not separate.',
  complete: 'Ejected: the seat has left the jet and you are under the parachute',
  summary: [
    'The ejection handle is for an emergency where continued flight or a safe landing is no longer possible or is in doubt. While you can still fly and land, the failure has its own procedure.',
    'Doubt is included: the jet does not have to be certain to be lost.',
    'The seat must be armed for the handle to work: the arming lever down and the SEAT NOT ARMED caution out. It is armed as late as the Before Takeoff checks allow and safed after landing, to prevent an inadvertent ejection on the ground, where other ways out are usually preferable.',
    'In the simulator the ejection starts with LCtrl+E. The canopy goes first, then the seat’s rocket motor fires and you descend under a parachute.',
    'If the canopy does not separate, the CANOPY JETTISON T-handle is the alternate way to jettison it.',
  ],
  sources: `${GUIDE_TITLE}: “Ejection Seat Controls” (the ejection handle, the arming lever, the EMERGENCY MANUAL CHUTE lever) pp. 81–82; the Caution Light panel (SEAT NOT ARMED) p. 59; the CANOPY JETTISON T-handle p. 74; “Before Takeoff” step 12 p. 144; “After Landing” step 4 p. 156. The decision is the guide’s statement of when the ejection handle is used; it gives no further criteria, no altitude or speed limits and no scripted scenario. The scenario and the starting lever position are illustrative.`,
  initial: { [SEAT]: 'disarmed' },
  steps: [
    {
      id: 'flyable', section: 'Decide', title: 'Can you keep flying and land?', control: 'Your assessment of the jet', action: 'Ask whether you can still keep the jet flying and bring it to a safe landing.',
      expect: 'If you can, stay with the jet and work the failure with its own procedure, such as [engine failure](procedure:engine-failure) or [engine fire](procedure:engine-fire). The ejection handle is not for that case.',
      evidence: G + ' p. 81', panels: [], confirm: 'Still flyable: stay with the jet',
    },
    {
      id: 'doubt', section: 'Decide', title: 'No longer possible, or in doubt', control: 'Your assessment of the jet', action: 'If continued flight or a safe landing is no longer possible, or is in doubt, the decision is to eject.',
      expect: 'The ejection handle is for an emergency in which continued flight or a safe landing is no longer possible or is in doubt. Doubt is included: the jet does not have to be certain to be lost.',
      evidence: G + ' p. 81', panels: [], confirm: 'Decision: eject',
    },
    {
      id: 'armed', section: 'Eject', title: 'Check the seat is armed', control: 'Ejection seat arming lever', action: 'Check the {{arming lever|0}}. If it is up, rotate it aft and down, flush with the seat, and look at the {{SEAT NOT ARMED caution|1}}.',
      expect: 'The lever is down and the SEAT NOT ARMED caution is out: the seat is armed and the ejection handle will work. With the lever up the seat is disarmed and the caution is lit. The seat is armed as late as possible before takeoff and safed after landing, to prevent an inadvertent ejection on the ground, where other ways out are usually preferable.',
      evidence: G + ' pp. 59, 81, 144 (step 12), 156 (step 4)', hints: [SEAT, SEAT_LIGHT], panels: ['seat-arming-lever', 'caution'], do: { control: SEAT, to: 'armed' }, confirm: 'SEAT NOT ARMED light out',
      show: { [SEAT_LIGHT]: 'on' }, after: { [SEAT_LIGHT]: 'off' },
    },
    {
      id: 'eject', section: 'Eject', title: 'Eject', control: 'Ejection handle (LCtrl+E in the simulator)', action: 'Pull the ejection handle. In the simulator there is no handle to pull: press LCtrl+E.',
      expect: 'The canopy is jettisoned, then a rocket motor mounted on the seat fires and expels the seat, with you in it, from the cockpit. You descend to the surface under a parachute.',
      evidence: G + ' p. 81', panels: [], confirm: 'Ejected',
    },
    {
      id: 'canopy', section: 'If the canopy stays', title: 'Canopy did not separate: T-handle', control: 'CANOPY JETTISON T-handle', action: 'Only if you have pulled the ejection handle and the canopy has not separated, pull the {{CANOPY JETTISON T-handle|0}}.',
      expect: 'The T-handle is the alternate means of separating the canopy. A canopy that stays on prevents ejection, so this is what lets the sequence go on.',
      evidence: G + ' p. 74', hints: [T_HANDLE], panels: ['canopy-jettison'], do: { control: T_HANDLE, to: 'pulled' },
    },
    {
      id: 'chute', section: 'Descent', title: 'The parachute', control: 'EMERGENCY MANUAL CHUTE lever', action: 'After the seat leaves the jet, the seat separates and the parachute deploys.',
      expect: 'The EMERGENCY MANUAL CHUTE lever lets the pilot start seat separation and parachute deployment by hand, which may be necessary if the sequence does not start automatically or malfunctions. The simulator does not model it, and it is not drawn on these panels.',
      evidence: G + ' pp. 81–82', panels: [], confirm: 'Under the parachute',
    },
  ],
};

export const ejectionProcedures = [ejectionDecision];
