// F-16C designation with the helmet sight: a radar lock (guide pp. 423-428) and a markpoint (pp. 219-222).
import type { AircraftProcedure } from './aircraft-procedures';
import { fcrBox } from './cockpit/f16c/mfd-fcr';
import { HMCS_FCR_TRACK } from './cockpit/f16c/mfd-fcr-gun';

type Step = AircraftProcedure['steps'][number];
const G = 'Eagle Dynamics pp.';
const SIM = ' The view and panels beside the steps are a teaching simulation, not connected to DCS: the scene, ranges and the size of the helmet symbols are an illustration. Turn your head by dragging the helmet view, or click it and use the arrow keys (Shift for small moves).';
const base = { airframe: 'f-16c' as const, addedAt: '2026-12-11T09:00:00Z', applicability: 'DCS F-16C Block 50 (circa 2007) with the helmet sight aligned. In-simulator verification pending.', simVersion: 'DCS build not yet verified', status: 'public-preview' as const };
const SRC = 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026): HMCS control panel p. 57; HMCS symbology and settings pp. 549–552';

const helmetOn = (expect: string): Step => ({
  id: 'hmcs', section: 'Set up', title: 'Helmet sight on', control: 'HMCS SYMBOLOGY INT knob', action: 'Turn the {{SYMBOLOGY INT knob|0}} up from OFF.',
  expect, evidence: G + ' 57, 549–552', hints: ['hmcs.symbology'], panels: ['helmet', 'hmcs'], do: { control: 'hmcs.symbology', to: '50', through: ['off', '10', '20', '30', '40'] }, confirm: 'Cross on the visor',
});

const FCR = (x0: number, y0: number, x1: number, y1: number) => 'left-mfd.display' + fcrBox(x0, y0, x1, y1);
const lock: AircraftProcedure = {
  ...base,
  id: 'procedure.dcs-f16c.hmcs-radar-lock',
  slug: 'hmcs-radar-lock',
  title: 'F-16C — HMCS: radar lock by looking',
  objective: 'Lock the radar onto an aircraft outside the HUD by putting the helmet’s aiming cross on it, using the air combat mode’s BORE sub-mode.',
  model: 'hmcs-lock',
  intro: 'Scenario: you are at 28,000 ft, heading 360° in the NAV master mode, and a hostile aircraft passes close by on your right. You want the radar on it without turning the jet. The radar is on the left [MFD](term:mfd), and the helmet sight ([HMCS](term:hmcs)) is off.' + SIM,
  description: 'Illustrated DCS F-16C helmet-cued radar lock: HMCS on, dogfight mode, ACM BORE cued to the helmet, and a single-target track on an aircraft off the nose.',
  complete: 'Locked, without turning the jet',
  summary: [
    'In ACM BORE, the first TMS forward starts the radar at the nose; the second cues it to the helmet’s aiming cross, with the bore ellipse round it.',
    'The radar locks the first thing it detects in the ellipse. Be sure it is the aircraft you mean: the radar format in ACM shows no friendly datalink tracks.',
    'After the lock, the target box and the locator line lead your eyes back to it. TMS aft rejects the track.',
  ],
  sources: SRC + '; air combat mode and BORE with HMCS cueing pp. 423–424, 428; radar antenna limits p. 381; A-A target box and locator line p. 406.',
  steps: [
    { id: 'call', section: 'The call', title: 'Find the bandit', control: 'Your eyes', action: 'A wingman calls a hostile at your two o’clock, slightly high, very close. Read the picture before touching anything.',
      expect: 'It is about 50° right of your nose: far outside the HUD, so the nose-fixed radar sub-modes cannot reach it without a hard turn. The radar can point its antenna up to 60° off the nose.', evidence: G + ' 381, 423', panels: ['helmet'], confirm: 'Copy, two o’clock' },
    helmetOn('Looking just right of the HUD, you see the symbology on your visor, and it goes wherever your head goes: the aiming cross in the middle, airspeed to the left, altitude to the right and your head’s heading below. Look through the HUD or down into the cockpit and it blanks, so it never covers them.'),
    { id: 'dgft', section: 'Set up', title: 'Select dogfight', control: 'DOG FIGHT switch', action: 'Slide the {{DOG FIGHT switch|0}} on the throttle outboard, to DOGFIGHT.',
      expect: 'The radar goes into air combat mode, {{ACM|1}}, in its 30 × 20 sub-mode and not radiating. The visor reads DGFT.', evidence: G + ' 423, 551',
      hints: ['throttle.dogfight', FCR(105, 125, 160, 175)], panels: ['helmet', 'throttle:dogfight', 'left-mfd'], do: { control: 'throttle.dogfight', to: 'dogfight' }, confirm: 'DGFT, ACM' },
    { id: 'soi', section: 'Cue the radar', title: 'Make the FCR the SOI', control: 'DMS aft (short)', action: 'Press the {{DMS aft|0}}, briefly.',
      expect: 'The [FCR](term:fcr) is the [SOI](term:soi): its {{frame|1}} is drawn and the target management switch now commands the radar.', caution: 'Keep it short: held for more than half a second, DMS aft turns the helmet symbology off or on.',
      evidence: G + ' 84, 424, 549', hints: ['stick.dms-ud', FCR(105, 103, 556, 552)], panels: ['stick:dms', 'left-mfd'], do: { control: 'stick.dms-ud', to: 'aft' }, confirm: 'FCR is the SOI' },
    { id: 'bore', section: 'Cue the radar', title: 'Radiate in BORE', control: 'TMS forward (short)', action: 'Press the {{TMS forward|0}}, briefly.',
      expect: 'The radar transmits in {{BORE|1}}, its antenna fixed just below the nose, out to 20 NM. Nothing is there.', evidence: G + ' 423–424, 428',
      hints: ['stick.tms-ud', FCR(105, 125, 190, 175)], panels: ['helmet', 'stick:tms', 'left-mfd'], do: { control: 'stick.tms-ud', to: 'fwd' }, confirm: 'BORE' },
    { id: 'cue', section: 'Cue the radar', title: 'Hand the radar to your head', control: 'TMS forward (short)', action: 'Press the {{TMS forward|0}}, briefly, a second time.',
      expect: 'The antenna follows the helmet, and the bore ellipse appears round the aiming cross: about the width of the radar beam.', evidence: G + ' 428',
      hints: ['stick.tms-ud'], panels: ['helmet', 'stick:tms', 'left-mfd'], do: { control: 'stick.tms-ud', to: 'fwd' }, confirm: 'Ellipse on the visor' },
    { id: 'look', section: 'Lock', title: 'Put the ellipse on the bandit', control: 'Your head', action: 'Look right and a little up. Drag the view until the aiming cross is on the aircraft.',
      expect: '“Lock.” The radar goes to [single target track](term:single-target-track) on the first thing in the ellipse: a {{box|0}} marks it on your visor with its altitude in thousands of feet, and the range reads F 030, 3,000 ft.', evidence: G + ' 406, 424, 428, 552',
      hints: [HMCS_FCR_TRACK], panels: ['helmet', 'left-mfd'], confirm: 'Locked' },
    { id: 'ahead', section: 'Keep it', title: 'Look back toward the nose', control: 'Your head', action: 'Turn your head back toward the front: drag the view until you are looking just right of the HUD.',
      expect: 'The box leaves your view and a locator line runs from the aiming cross toward the target: follow it to find the aircraft again. Turn on to the HUD and the helmet symbols blank. The radar keeps tracking however you move your head.',
      caution: 'Identify it before you shoot. the radar format in ACM shows no datalink friendlies, so interrogate with IFF or confirm it by eye. TMS aft with the radar as SOI rejects the track.',
      evidence: G + ' 406, 424, 552–553', panels: ['helmet', 'left-mfd'], confirm: 'Line points to it' },
  ],
};

const mark: AircraftProcedure = {
  ...base,
  id: 'procedure.dcs-f16c.hmcs-markpoint',
  slug: 'hmcs-markpoint',
  title: 'F-16C — HMCS: markpoint by looking',
  objective: 'Store a markpoint on a landmark out to the side, outside the HUD, by putting the helmet’s aiming cross on it.',
  model: 'hmcs-mark',
  intro: 'Scenario: Syria map, level at 3,000 ft above the ground, heading 212°. Abu al-Duhur air base is passing off your right side and you want its runway as a [markpoint](term:markpoint) without turning toward it. The NAV master mode is selected with steerpoint 3, and the helmet sight ([HMCS](term:hmcs)) is off.' + SIM,
  description: 'Illustrated DCS F-16C markpoint with the helmet sight: MARK page, HMCS as sensor of interest, aiming cross on a runway off to the side, ground-stabilise and store.',
  complete: 'Markpoint 26 stored off your wing',
  summary: [
    'The helmet places the HUD’s mark cue where the HUD cannot reach: open MARK with HUD as the sensor, then hold TMS forward.',
    'One short TMS forward pins the cue to the ground; a second stores the markpoint. TMS aft cages the cue back to the aiming cross instead.',
    'M-SEL makes the markpoint the selected steerpoint, and its diamond marks the spot on your visor.',
  ],
  sources: SRC + '; MARK page and storing a markpoint with the HUD and HMCS pp. 219–222; HMCS cursor p. 340.',
  steps: [
    helmetOn('Looking just right of the HUD, you see the symbology on your visor: aiming cross, airspeed, altitude, your head’s heading and NAV. It blanks when you look through the HUD or down into the cockpit.'),
    { id: 'mark', section: 'Set up the mark', title: 'Open the MARK page', control: 'ICP 7 / MARK', action: 'With the [CNI page](term:cni-page) showing, press 7 / MARK on the [ICP](term:icp). If the sensor option does not read HUD, move the DCS switch right (SEQ) until it does.',
      expect: 'The {{sensor option|0}} reads HUD (the page opens on it here) and slot 26 is empty. The jet goes into the VIS sub-mode with the HUD as [SOI](term:soi) and the [mark cue](term:mark-cue) on the flight path marker.',
      evidence: G + ' 219–222', hints: ['ded.display@0'], panels: ['icp', 'ded', 'hud'], do: { control: 'icp.key-7', to: 'in' }, confirm: 'MARK: HUD, VIS' },
    { id: 'soi', section: 'Set up the mark', title: 'Give the cue to the helmet', control: 'TMS forward (long)', action: 'Press the {{TMS forward|0}} and hold it for more than half a second.',
      expect: 'The HMCS is now the SOI, and the mark cue rides on your aiming cross.', caution: 'A short press here would pin the cue to the ground in front of you. TMS aft (short) cages it again.',
      evidence: G + ' 222, 340', hints: ['stick.tms-ud'], panels: ['helmet', 'stick:tms', 'hud'], do: { control: 'stick.tms-ud', to: 'fwd', hold: 600, early: 'That was a short press. Push TMS forward again and hold it.' }, confirm: 'Cue on the cross' },
    { id: 'look', section: 'Designate', title: 'Cross onto the runway', control: 'Your head', action: 'Look right and a little down, past the canopy rail. Drag the view, or use the arrow keys (Shift for small moves), until the cross is on the middle of the runway.',
      expect: 'The cue sits on the runway’s midpoint, 2.5 NM off to your right. Your heading scale shows where you are looking, not where the jet is going.',
      evidence: G + ' 222, 552', panels: ['helmet'], confirm: 'On the runway' },
    { id: 'pin', section: 'Designate', title: 'Pin the cue to the ground', control: 'TMS forward (short)', action: 'Press the {{TMS forward|0}}, briefly.',
      expect: 'The cue is ground-stabilised: move your head and it stays on the runway. Check it is where you want it.',
      caution: 'To fine-tune it, slew with the RDR CURSOR/ENABLE switch. To start again, TMS aft (short) cages it back to the aiming cross.',
      evidence: G + ' 222', hints: ['stick.tms-ud'], panels: ['helmet', 'stick:tms'], do: { control: 'stick.tms-ud', to: 'fwd' }, confirm: 'Cue on the ground' },
    { id: 'store', section: 'Designate', title: 'Store the markpoint', control: 'TMS forward (short)', action: 'Press the {{TMS forward|0}}, briefly, a second time.',
      expect: 'Markpoint 26 is stored. The MARK page shows its {{latitude|1}}, {{longitude|2}} and {{elevation|3}}.',
      evidence: G + ' 205, 219–220, 222', hints: ['stick.tms-ud', 'ded.display@1', 'ded.display@2', 'ded.display@3'], panels: ['helmet', 'stick:tms', 'ded'], do: { control: 'stick.tms-ud', to: 'fwd' }, confirm: 'Markpoint 26 stored' },
    { id: 'select', section: 'Call it up', title: 'Make it the selected steerpoint', control: 'ICP 0 / M-SEL', action: 'With the asterisks round the sensor option, press 0 / M-SEL.',
      expect: '{{STPT|0}} appears on the [DED](term:ded). On your visor the steerpoint diamond sits on the runway, with 003>026 below: steerpoint 26, about 3 NM. Look away and it waits at the edge of your view, crossed through, pointing the way back.',
      evidence: G + ' 219–220, 550–552', hints: ['ded.display@0'], panels: ['helmet', 'icp', 'ded'], do: { control: 'icp.key-0', to: 'in' }, confirm: 'Diamond on the runway' },
  ],
};

export const hmcsProcedures = [lock, mark];
