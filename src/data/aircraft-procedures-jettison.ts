// F-16C emergency stores jettison (guide pp. 55-56, 329-330, 372).
import type { AircraftProcedure } from './aircraft-procedures';
import { hadSpot } from './cockpit/f16c/mfd-had';

const G = 'Eagle Dynamics pp.';
const LEFT = (x0: number, y0: number, x1: number, y1: number) => 'left-mfd.display' + hadSpot(x0, y0, x1, y1);
const TANKS = LEFT(205, 244, 470, 308), TER = LEFT(150, 312, 245, 354), BRU = LEFT(430, 312, 515, 354), PAGE_NAME = LEFT(165, 108, 206, 128);
const BUTTON = 'landing-gear.emer-jett', MODE = 'hud.master-mode';

export const jettisonProcedure: AircraftProcedure = {
  id: 'procedure.dcs-f16c.ordnance-jettison',
  slug: 'emergency-jettison',
  airframe: 'f-16c',
  addedAt: '2026-12-09T12:00:00Z',
  title: 'F-16C — Emergency stores jettison',
  objective: 'Drop the fuel tanks, racks and air-to-ground weapons from stations 3 to 7 in one action with the EMER STORES JETTISON button, then confirm what the SMS reports.',
  applicability: 'DCS F-16C Block 50 (circa 2007) in flight, carrying two 370-gallon tanks, a TER with GBU-12 bombs and a BRU with GBU-38 JDAMs, with air-to-air missiles on the wingtips. In-simulator verification pending.',
  simVersion: 'DCS build not yet verified',
  status: 'public-preview',
  model: 'ordnance-jettison',
  intro: 'Scenario: you are level at 15,000 ft on a 090° heading at 420 knots, in the NAV master mode, and the jet is heavy: two 370-gallon tanks and a load of air-to-ground bombs. You need them gone now. The master arm switch is OFF, and you have no time to build a selection on the SMS. The tanks, a TER with GBU-12 bombs and a BRU with GBU-38 JDAMs are what the SMS lists; air-to-air missiles are carried too. Your displays are set up to show the stores page on the left [MFD](term:mfd). The altitude, speed and loadout are illustrative. The panels beside the steps are a teaching simulation, not connected to DCS.',
  description: 'Illustrated DCS F-16C emergency stores jettison: the EMER STORES JETTISON button, the one-second hold, the E-J page and JETT on the HUD, what goes and what stays, and the return to the previous master mode.',
  complete: 'Tanks, racks and bombs gone from stations 3 to 7, the master mode back to NAV',
  summary: [
    'EMER STORES JETTISON needs no arming and no selection: the master arm switch can be OFF.',
    'Hold the button for one full second. It is the one master mode that overrides all the others, and it lasts only while you hold the button.',
    'It takes the external tanks, carted racks and free-fall ordnance on stations 3 to 7. Air-to-air missiles, their launchers and ECM pods stay on.',
    'Letting go returns the jet to the master mode it was in.',
  ],
  next: 'rockets-ccip',
  initial: { 'landing-gear.lg-handle': 'up' },
  sources: 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026): MISC panel p. 47; Left Auxiliary Console panel p. 55, EMER STORES JETTISON button and GND JETT ENABLE switch p. 56; master modes and Emergency Jettison mode pp. 329–330; SMS Emergency Jettison page p. 372.',
  steps: [
    { id: 'find', section: 'Find it', title: 'Find the EMER STORES JETTISON button', control: 'Left auxiliary console, landing gear panel', action: 'Find the {{EMER STORES JETTISON button|0}}, the square with yellow and black stripes at the top of the landing gear panel on the left auxiliary console.',
      expect: 'It is the one big square button on that panel. Nothing else needs doing first: the jet need not be armed, and the {{master arm|1}} switch can stay OFF.',
      caution: 'On the ground with weight on wheels it works only with the GND JETT ENABLE switch at ENABLE. In the air it needs no switch first.',
      evidence: G + ' 47, 55–56', hints: [BUTTON, 'misc.master-arm'], panels: ['landing-gear', 'misc'], confirm: 'Button found, master arm OFF' },
    { id: 'press', section: 'Jettison', title: 'Press and hold the button', control: 'EMER STORES JETTISON button', action: 'Press and hold the {{EMER STORES JETTISON button|0}} for one full second.',
      expect: 'Emergency Jettison overrides every other master mode: while the button is held the {{HUD|1}} shows JETT and the left MFD shows the {{E-J|2}} page, and after a full second the sequence starts and the external tanks, racks and bombs come off stations 3 to 7. Read the page: the {{tanks|3}}, the {{TER and GBU-12|4}} and the {{BRU and GBU-38|5}} all read 0, so they are gone. The page lists only stores that can be jettisoned and have been.',
      caution: 'The sequence starts after a full second of holding, so hold the button that long. There is nothing to select first: it takes every tank, rack and air-to-ground weapon on those stations. Not every store need leave at the same instant: with a tank on station 6 and weapons on stations 3 and 7, the tank comes off a moment after the rest. If something is still on the jet, press and hold again. Air-to-air missiles, their launchers and ECM or travel pods cannot be jettisoned and are never listed on the page.',
      evidence: G + ' 56, 329–330, 372; DCS forum, “Emergency Jettison Delay” (19–24 Jun 2020), relaying the Falcon BMS -34 (secondary)', hints: [BUTTON, MODE, PAGE_NAME, TANKS, TER, BRU], panels: ['landing-gear', 'hud', 'left-mfd'], do: { control: BUTTON, to: 'in', hold: 1000, early: 'Let go too soon: hold the button for one full second.' }, confirm: 'JETT, all counts 0' },
    { id: 'back', section: 'Return', title: 'Check the master mode is back', control: 'HUD', action: 'With the button up, look at the {{master mode|0}} on the [HUD](term:hud).',
      expect: 'The jet has returned to the master mode it was in before: the HUD reads NAV again and the left MFD is back on its earlier format. The jet is lighter and cleaner, with only the air-to-air missiles left on it.',
      caution: 'The master mode comes back only once the button is up. Hold it and the jet stays in JETT.',
      evidence: G + ' 330, 372', hints: [MODE], panels: ['hud', 'left-mfd'], confirm: 'Back in NAV' },
  ],
};
