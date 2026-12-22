// F-16C selective jettison from the SMS (guide pp. 369-370).
import type { AircraftProcedure } from './aircraft-procedures';
import { sjSpot } from './cockpit/f16c/mfd-sms-sj';

type Step = AircraftProcedure['steps'][number];
const G = 'Eagle Dynamics pp.';
const MODE = 'hud.master-mode';
const STATION = (k: Parameters<typeof sjSpot>[0]) => 'left-mfd.display' + sjSpot(k);

const osb = (id: string, section: string, title: string, n: number, action: string, expect: string, hints: string[], confirm: string, extra: Partial<Step> = {}): Step => ({
  id, section, title, control: `Left MFD, OSB ${n}`, action, expect, evidence: G + ' 369–370',
  hints: [`left-mfd.osb-${n}`, ...hints], panels: ['left-mfd'], do: { control: `left-mfd.osb-${n}`, to: 'in' }, confirm, ...extra,
});
const release = (id: string, section: string, title: string, action: string, expect: string, hints: string[], confirm: string, extra: Partial<Step> = {}): Step => ({
  id, section, title, control: 'Weapon release button', action, expect, evidence: G + ' 370',
  hints: ['stick.weapon-release', ...hints], panels: ['stick:weapon-release', 'left-mfd'], do: { control: 'stick.weapon-release', to: 'in' }, confirm, ...extra,
});

export const selectiveJettisonProcedure: AircraftProcedure = {
  id: 'procedure.dcs-f16c.selective-jettison',
  slug: 'selective-jettison',
  airframe: 'f-16c',
  addedAt: '2026-12-22T01:00:00Z',
  title: 'F-16C — Selective jettison',
  objective: 'Choose stations on the SMS Selective Jettison page and drop first the bombs and racks, then the fuel tanks, leaving what you want on the jet.',
  applicability: 'DCS F-16C Block 50 (circa 2007) in flight, carrying two 370-gallon tanks, a TER with GBU-12 bombs and a BRU with GBU-38 JDAMs, with an ECM pod on the centreline and air-to-air missiles outboard. In-simulator verification pending.',
  simVersion: 'DCS build not yet verified',
  status: 'public-preview',
  model: 'selective-jettison',
  intro: 'Scenario: you are level at 15,000 ft in the NAV master mode, and the strike is off: a threat is closing and you need to fight or run. The bombs have to go now. The tanks can stay until they are dry, and the missiles stay on. The left [MFD](term:mfd) shows the stores inventory. The altitude, speed and loadout are illustrative. The panels beside the steps are a teaching simulation, not connected to DCS.',
  description: 'Illustrated DCS F-16C selective jettison: the SMS S-J page, choosing stores and racks by station, releasing them with the weapon release button, then the fuel tanks, and leaving the mode.',
  complete: 'Bombs and tanks gone, missiles kept, back in NAV',
  summary: [
    'OSB 11 on the stores page opens Selective Jettison; the HUD reads JETT. The same button leaves it.',
    'One press of a station’s button selects its lowest store; a second adds the rack above it; a third clears the station.',
    'The weapon release button drops what is highlighted, unarmed, whatever the master arm switch says.',
    'Air-to-air missiles, their rails and ECM or travel pods are never listed and never go.',
  ],
  next: 'emergency-jettison',
  initial: { 'landing-gear.lg-handle': 'up' },
  sources: 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026): SMS Inventory page p. 366; SMS Selective Jettison page pp. 369–371.',
  steps: [
    { id: 'look', section: 'Look first', title: 'Read what you are carrying', control: 'Left MFD', action: 'Read the {{stores inventory|0}} before you drop anything.',
      expect: 'Tanks on stations 4 and 6, a TER with two GBU-12 on station 3, a BRU with two GBU-38 on station 7, an ECM pod on the centreline and missiles outboard.', evidence: G + ' 366',
      hints: ['left-mfd.display'], panels: ['left-mfd'], confirm: 'Loadout read' },
    osb('sj', 'Open the page', 'Open Selective Jettison', 11, 'Press {{OSB 11, S-J|0}}.',
      'The page lists only what can be dropped: tanks, air-to-ground weapons and their racks. The {{HUD|1}} master mode reads JETT.',
      [MODE], 'S-J, JETT', { panels: ['left-mfd', 'hud'] }),
    osb('st3', 'Choose the bombs', 'Select station 3', 18, 'Press {{OSB 18|0}}, beside station 3, once.',
      'The {{two GBU-12|1}} are highlighted white: the lowest store on the station. The TER would stay on the jet.', [STATION(3)], 'GBU-12 highlighted'),
    osb('st7a', 'Choose the bombs', 'Select station 7', 8, 'Press {{OSB 8|0}}, beside station 7, once.',
      'The {{two GBU-38|1}} are highlighted.', [STATION(7)], 'GBU-38 highlighted'),
    osb('st7b', 'Choose the bombs', 'Take the rack too', 8, 'Press {{OSB 8|0}} again.',
      'The {{BRU|1}} is highlighted as well, so the rack goes with its bombs. A third press would clear the whole station.', [STATION(7)], 'BRU and GBU-38 highlighted'),
    release('drop-bombs', 'Jettison', 'Drop them', 'Press the {{weapon release button|0}}.',
      'The highlighted stores leave the jet unarmed. Station 3 keeps its empty TER; station 7 is bare.',
      [STATION(3), STATION(7)], 'Bombs gone', { evidence: G + ' 369–371', caution: 'The release works with the master arm switch in any position. Some checklists still set it to MASTER ARM before release, and back afterwards.' }),
    osb('tank4', 'The tanks', 'Select station 4', 19, 'Later, with the tanks dry, press {{OSB 19|0}}.',
      '{{Station 4’s tank|1}} is highlighted.', [STATION(4)], 'Left tank highlighted'),
    osb('tank6', 'The tanks', 'Select station 6', 7, 'Press {{OSB 7|0}}.',
      '{{Station 6’s tank|1}} is highlighted too. Good practice is to drop tanks as a pair, so the jet stays balanced.', [STATION(6)], 'Both tanks highlighted'),
    release('drop-tanks', 'The tanks', 'Drop the tanks', 'Press the {{weapon release button|0}} again.',
      'Both tanks are gone. Only the TER is left to list.', [STATION(3)], 'Tanks gone'),
    osb('exit', 'Finish', 'Leave Selective Jettison', 11, 'Press {{OSB 11|0}} again.',
      'The jet returns to the master mode it was in: the {{HUD|1}} reads NAV, and the inventory shows the TER still on station 3, only the MAU pylon on station 7, and nothing on 4 and 6.',
      [MODE], 'Back in NAV', { panels: ['left-mfd', 'hud'], caution: 'Selecting any other master mode also leaves Selective Jettison.' }),
  ],
};
