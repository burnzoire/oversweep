// F-16C bullseye: switching it on at the BULL page and reading positions from it (guide pp. 356-357).
import type { AircraftProcedure } from './aircraft-procedures';
import { HSD_BULL_SPOTS } from './cockpit/f16c/mfd-hsd';

const G = 'Eagle Dynamics pp.';
const HSD = 'right-mfd.display';
const HUD_BULL = ['hud.bullseye-bearing', 'hud.bullseye-range'];

export const bullseyeProcedure: AircraftProcedure = {
  id: 'procedure.dcs-f16c.bullseye',
  slug: 'bullseye',
  airframe: 'f-16c',
  addedAt: '2026-12-22T00:00:00Z',
  title: 'F-16C — Bullseye',
  objective: 'Switch the bullseye references on, read your own position from bullseye on the HUD and HSD, put the HSD cursor on a group called from bullseye and report your position.',
  applicability: 'DCS F-16C Block 50 (circa 2007). In-simulator verification pending.',
  simVersion: 'DCS build not yet verified',
  status: 'public-preview',
  model: 'bullseye',
  intro: 'Scenario: you are on a combat air patrol in the NAV master mode, heading 087°, with steerpoint 2 selected. The controller will call contacts from [bullseye](term:bullseye), a point everyone on the frequency knows, and you have not yet switched the bullseye references on. The [DED](term:ded) shows the [CNI page](term:cni-page) and the right [MFD](term:mfd) the [HSD](term:hsd); no radar page is up. The positions are illustrative. The panels beside the steps are a teaching simulation, not connected to DCS.',
  description: 'Illustrated DCS F-16C bullseye: the BULL DED page, ownship bearing and range from bullseye on the HUD and HSD, and the HSD cursor on a called position.',
  complete: 'Bullseye on, the called group found and your own position reported',
  summary: [
    'A bullseye position is a magnetic bearing from the bullseye point, then the distance from it in nautical miles.',
    'LIST, 0, 8 opens the BULL page; M-SEL switches the references on. Steerpoint 25 is normally the bullseye.',
    'Your own bearing and range show on the HUD and at the lower left of the HSD.',
    'With the HSD as sensor of interest, its cursor reads bearing and range from bullseye at the right.',
  ],
  next: 'hsd-route',
  sources: 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026): “Bullseye” reference point and BULL DED page pp. 356–357; the HSD format and cursor pp. 358–361; LIST and MISC pages p. 121; DMS and the cursor switch p. 373.',
  steps: [
    { id: 'start', section: 'Before you switch it on', title: 'Look for your position', control: 'HUD, right MFD (HSD)', action: 'Look at the bottom of the {{HUD|0}} and the lower left of the [HSD](term:hsd).',
      expect: 'Neither gives a position from bullseye yet: the HUD has no bearing and range at the lower left, and the HSD has its {{steering symbol|1}} at the lower left. A call from bullseye would mean nothing to you without them.',
      evidence: G + ' 356–357', hints: ['hud.screen', HSD + HSD_BULL_SPOTS.ownship], panels: ['hud', 'right-mfd'], confirm: 'No bullseye yet' },
    { id: 'list', section: 'Switch it on', title: 'Open the LIST page', control: 'ICP, LIST', action: 'Press LIST on the [ICP](term:icp).',
      expect: 'The [DED](term:ded) shows the {{LIST page|0}}.', evidence: G + ' 121', hints: ['ded.display'], panels: ['icp', 'ded'], do: { control: 'icp.list', to: 'in' } },
    { id: 'misc', section: 'Switch it on', title: 'Open the MISC page', control: 'ICP, 0 (M-SEL)', action: 'Press 0 on the keypad.',
      expect: 'The [DED](term:ded) shows the {{MISC page|0}}. BULL is on the 8 key.', evidence: G + ' 121, 357', hints: ['ded.display'], panels: ['icp', 'ded'], do: { control: 'icp.key-0', to: 'in' } },
    { id: 'bull', section: 'Switch it on', title: 'Open the BULL page', control: 'ICP, 8 (FIX)', action: 'Press 8 on the keypad.',
      expect: 'The [DED](term:ded) shows the {{BULLSEYE page|0}}. The asterisks are round BULLSEYE, which is not highlighted: the references are off. BULL 25 below is the steerpoint used as the bullseye.',
      evidence: G + ' 357', hints: ['ded.display'], panels: ['icp', 'ded'], do: { control: 'icp.key-8', to: 'in' } },
    { id: 'on', section: 'Switch it on', title: 'Switch the references on', control: 'ICP, 0 (M-SEL)', action: 'Press M-SEL, the 0 key, with the asterisks round BULLSEYE.',
      expect: '{{BULLSEYE|0}} is highlighted: the references are on. The HUD now has a bearing and range at the lower left, and the HSD draws the {{bullseye symbol|1}}.',
      evidence: G + ' 356–357', hints: ['ded.display', HSD + HSD_BULL_SPOTS.symbol], panels: ['icp', 'ded', 'hud', 'right-mfd'], do: { control: 'icp.key-0', to: 'in' }, confirm: 'Bullseye on' },
    { id: 'point', section: 'Switch it on', title: 'Check the bullseye steerpoint', control: 'DED BULL page', action: 'Check that {{BULL 25|0}} matches the bullseye in your brief.',
      expect: 'Steerpoint 25 is set up as the bullseye when a mission loads. If the brief names another steerpoint, change it here with the increment/decrement rocker. Everyone must be using the same point, or every call is wrong.',
      evidence: G + ' 357', hints: ['ded.display'], panels: ['ded'], confirm: 'Steerpoint 25' },
    { id: 'rtn', section: 'Switch it on', title: 'Return to the CNI page', control: 'ICP DCS switch', action: 'Move the DCS switch to RTN.',
      expect: 'The [DED](term:ded) returns to the {{CNI page|0}}. The bullseye references stay on.', evidence: G + ' 357', hints: ['ded.display'], panels: ['icp', 'ded'], do: { control: 'icp.dcs-lr', to: 'rtn' } },
    { id: 'own', section: 'Read your position', title: 'Read where you are', control: 'HUD, right MFD (HSD)', action: 'Read the {{HUD bearing and range|0}}, then the {{circle at the lower left|2}} of the [HSD](term:hsd).',
      expect: 'The HUD reads 230 031: you are on the 230° bearing from bullseye, 31 NM from it. The HSD says the same: 31 inside the circle, 230 under it, with a pointer on the circle toward the bullseye.',
      caution: 'The bearing is from bullseye to you, not the way to it. To fly to bullseye you would head about 050°.',
      evidence: G + ' 356–357', hints: [...HUD_BULL, HSD + HSD_BULL_SPOTS.ownship], panels: ['hud', 'right-mfd'], confirm: '230, 31' },
    { id: 'soi', section: 'Find the call', title: 'Make the HSD the SOI', control: 'DMS aft (short)', action: 'Press the {{DMS aft|0}}, briefly.',
      expect: 'A {{frame|1}} round the [HSD](term:hsd) shows it is the sensor of interest ([SOI](term:soi)), with its {{cursor|2}} on your own position. The cursor’s bearing and range from bullseye show at the {{right|3}}: 230 31, the same as yours. If the frame goes to the other MFD, press again.',
      evidence: G + ' 356, 360–361, 373', hints: ['stick.dms-ud', HSD, HSD + HSD_BULL_SPOTS.cursor, HSD + HSD_BULL_SPOTS.cursorReadout], panels: ['stick:dms', 'right-mfd'], do: { control: 'stick.dms-ud', to: 'aft' }, confirm: 'HSD is SOI' },
    { id: 'slew', section: 'Find the call', title: 'Put the cursor on the call', control: 'RDR CURSOR/ENABLE', action: 'The controller calls: “Group, bullseye one-three-five, twenty-two.” Press and drag on the {{RDR CURSOR/ENABLE switch|0}} like a joystick until the [HSD](term:hsd) cursor reads 135 22 at the right.',
      expect: 'The {{cursor|1}} sits on the called position and its readout shows {{135 22|2}}. Its place against your own symbol shows where the group is from you, without any arithmetic.',
      evidence: G + ' 356, 360–361, 373', hints: ['throttle.cursor-ud', HSD + HSD_BULL_SPOTS.call, HSD + HSD_BULL_SPOTS.cursorReadout], panels: ['throttle:cursor', 'right-mfd'], confirm: 'Cursor on 135 22' },
    { id: 'report', section: 'Report', title: 'Report your position', control: 'Radio', action: 'Read your own {{bearing and range|0}} and answer the controller with them.',
      expect: 'Say it the way it was said to you, bearing then range: “Viper one-one, bullseye two-three-zero, thirty-one.” Add your altitude if asked.',
      evidence: G + ' 356', hints: [...HUD_BULL], panels: ['hud', 'right-mfd'], confirm: 'Position reported' },
  ],
};
