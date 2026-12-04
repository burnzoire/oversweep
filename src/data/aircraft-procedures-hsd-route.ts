// F-16C: reading the HSD along a short route, changing its range and route view, and stepping to the next steerpoint.
import type { AircraftProcedure } from './aircraft-procedures';
import { HSD_STATES, NAV_PTS, hsdBox, hsdSpot } from './cockpit/f16c/mfd-hsd';

const G = 'Eagle Dynamics pp.';
const HS = (state: keyof typeof HSD_STATES, n: keyof typeof NAV_PTS, r?: number) => 'right-mfd.display' + hsdSpot(HSD_STATES[state], NAV_PTS[n], r);
const HB = (x0: number, y0: number, x1: number, y1: number) => 'right-mfd.display' + hsdBox(x0, y0, x1, y1);
/** Label boxes in the HSD figure's pixels: the range arrows and scale (left), CNTL (top), NAV1 on the Control page. */
const UP = HB(108, 186, 150, 212), DOWN = HB(108, 234, 150, 258), SCALE = HB(110, 212, 148, 234), CNTL = HB(450, 106, 506, 130), NAV1 = HB(106, 174, 162, 203), OWN = HB(314, 400, 352, 446);

export const hsdRouteProcedure: AircraftProcedure = {
  id: 'procedure.dcs-f16c.hsd-route',
  slug: 'hsd-route',
  airframe: 'f-16c',
  addedAt: '2026-12-04T05:00:00Z',
  title: 'F-16C — HSD and route management',
  objective: 'Read the route on the HSD, change its range scale and route view, step to the next steerpoint, and check the picture against the EHSI.',
  applicability: 'DCS F-16C Block 50 (circa 2007); official guide edition 16 August 2026. In-simulator verification pending.',
  simVersion: 'DCS build not yet verified',
  status: 'public-preview',
  model: 'hsd-route',
  intro: 'Scenario: a transit leg in the Syria map, in the NAV master mode with the INS aligned. Navigation route 1 has four steerpoints, and steerpoint 2 is selected, 22 NM dead ahead. You are heading 270° and the radar is silent. The [DED](term:ded) shows the [CNI page](term:cni-page), the right [MFD](term:mfd) the [HSD](term:hsd) at its 60 NM range scale, depressed, and the [EHSI](term:ehsi) is in NAV mode. The panels beside the steps are a teaching simulation, not connected to DCS: the route, ranges and bearings are made up, and the picture holds still while you work.',
  description: 'Illustrated DCS F-16C HSD route management: read the route and selected steerpoint, change the range scale, switch route 1 off and on from the HSD Control page, select the next steerpoint with the ICP rocker and cross-check the HSD against the EHSI.',
  complete: 'Steerpoint 3 selected, and the HSD, DED and EHSI agree',
  sources: 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026): navigation routes pp. 226–227; navigation by steerpoints and “Selecting a Steerpoint” pp. 228–229 and 234; HSD navigation information p. 230; EHSI pp. 230–231; the HSD format, range scales and symbols pp. 358–359; HSD Control page 1 p. 362.',
  steps: [
    { id: 'start', section: 'Read the picture', title: 'Find the route on the HSD', control: 'DED CNI page, right MFD (HSD), EHSI',
      action: 'Read the [CNI page](term:cni-page), then the [HSD](term:hsd), then the [EHSI](term:ehsi).',
      expect: 'CNI: {{STPT 2|0}}. The HSD is heading up, like the view ahead: you are the {{cyan symbol|1}} low on the screen and the magenta rings round you are 20, 40 and 60 NM. {{Steerpoint 2|2}}, the selected steerpoint, is the solid white circle, 22 NM ahead. {{Steerpoint 1|3}} is a hollow circle behind you, {{steerpoint 3|4}} a hollow circle farther on, and the white line is route 1 joining them. Steerpoint 4 is beyond the top edge of the screen. EHSI: range 22.0 NM, bearing pointer dead ahead.',
      evidence: G + ' 226, 230, 358–359 (items 6, 11, 13, 14)', hints: ['ded.display@0', OWN, HS('hsd-nav-60', 2), HS('hsd-nav-60', 1), HS('hsd-nav-60', 3)], panels: ['ded', 'right-mfd', 'ehsi'], confirm: 'Steerpoint 2 ahead' },
    { id: 'range-down', section: 'Change the range', title: 'Bring the range in', control: 'Right MFD, OSB 19 (range down)',
      action: 'On the [HSD](term:hsd), press the [OSB](term:osb) beside the {{down arrow|0}}.',
      expect: 'The scale between the arrows reads {{30|1}}: the rings are now 10, 20 and 30 NM and everything is drawn twice as far from you. {{Steerpoint 2|2}} is still the solid circle, now just outside the 20 NM ring. Steerpoints 3 and 4 are past the edge of the screen, and the route line runs off the top toward them.',
      caution: 'The scale only changes how much of the route you see. The selected steerpoint, the steering and the DED are not affected.',
      evidence: G + ' 358–359 (items 6, 7)', hints: [DOWN, SCALE, HS('hsd-nav-30', 2)], panels: ['right-mfd'], do: { control: 'right-mfd.osb-19', to: 'in' }, confirm: 'Route runs off the top' },
    { id: 'range-out', section: 'Change the range', title: 'Take the range out to 120', control: 'Right MFD, OSB 20 (range up), twice',
      action: 'Press the [OSB](term:osb) beside the {{up arrow|0}} twice: 30 to 60, then 60 to 120.',
      expect: 'The scale reads {{120|1}}: the rings are 40, 80 and 120 NM. The whole route is on the screen: {{steerpoint 4|2}} is the farthest, 70 NM ahead, and {{steerpoint 3|3}} sits on the innermost ring, 40 NM away. Steerpoint 2 is still the solid circle.',
      caution: 'Depressed scales are 15, 30, 60, 120 and 240 NM. At the highest or lowest the arrow that cannot be used is removed.',
      evidence: G + ' 358–359 (item 7)', hints: [UP, SCALE, HS('hsd-nav-120', 4), HS('hsd-nav-120', 3)], panels: ['right-mfd'], do: { control: 'right-mfd.osb-20', to: 'in', times: 2 }, confirm: '120 NM, route in view' },
    { id: 'cntl', section: 'Change the route view', title: 'Open the Control page', control: 'Right MFD, OSB 5 (CNTL)',
      action: 'Press the [OSB](term:osb) beside {{CNTL|0}}.',
      expect: 'The [HSD](term:hsd) Control page shows. Down its left side are {{NAV1|1}}, NAV2 and NAV3, the three navigation routes a mission can carry; an option that is on is in reverse video. NAV1 is on: it is the route you have been looking at.',
      evidence: G + ' 358 (item 5), 362', hints: [CNTL, NAV1], panels: ['right-mfd'], do: { control: 'right-mfd.osb-5', to: 'in' }, confirm: 'NAV1 on' },
    { id: 'nav1-off', section: 'Change the route view', title: 'Switch route 1 off', control: 'Right MFD, OSB 20 (NAV1)',
      action: 'Press the [OSB](term:osb) beside {{NAV1|0}}.',
      expect: 'NAV1 is no longer in reverse video, and route 1 is gone from the picture: the white line and the hollow circles are not drawn. {{Steerpoint 2|1}}, the selected steerpoint, stays as a solid circle.',
      caution: 'This changes only what the HSD draws. The route is still loaded and steerpoint 2 is still the one you are steering to: the [DED](term:ded) still reads STPT 2. The jet steers to the selected steerpoint whether or not it is in a drawn route. Drawn here as an assumption: the selected steerpoint stays on the screen with its route switched off.',
      evidence: G + ' 226, 359 (items 13–14), 362 (NAV1)', hints: [NAV1, HS('hsd-nav-cntl-off', 2)], panels: ['right-mfd', 'ded'], do: { control: 'right-mfd.osb-20', to: 'in' }, confirm: 'Route 1 hidden' },
    { id: 'nav1-on', section: 'Change the route view', title: 'Switch route 1 back on', control: 'Right MFD, OSB 20 (NAV1)',
      action: 'Press the [OSB](term:osb) beside {{NAV1|0}} again.',
      expect: 'NAV1 is back in reverse video and the route is drawn again, as it was.',
      evidence: G + ' 362 (NAV1)', hints: [NAV1], panels: ['right-mfd'], do: { control: 'right-mfd.osb-20', to: 'in' }, confirm: 'Route back' },
    { id: 'back', section: 'Change the route view', title: 'Return to the HSD', control: 'Right MFD, OSB 5 (CNTL)',
      action: 'Press the [OSB](term:osb) beside {{CNTL|0}} again.',
      expect: 'The [HSD](term:hsd) base page is back, at 120 NM, with route 1 and steerpoint 2 selected.',
      evidence: G + ' 358 (item 5)', hints: [CNTL], panels: ['right-mfd'], do: { control: 'right-mfd.osb-5', to: 'in' }, confirm: 'HSD again' },
    { id: 'sel-next', section: 'Change the steerpoint', title: 'Select the next steerpoint', control: 'ICP DED increment/decrement rocker',
      action: 'With the [CNI page](term:cni-page) showing, press the upper half of the [DED](term:ded) increment/decrement rocker once.',
      expect: 'The CNI page reads {{STPT 3|0}}. On the [HSD](term:hsd), {{steerpoint 2|1}} is hollow and {{steerpoint 3|2}} is the solid circle. The steering line beside the {{W at the lower left|3}} moves a little to the right of the W: steerpoint 3 is 15° right of your nose.',
      caution: 'The rocker works because the increment/decrement symbol is beside the steerpoint number on the CNI page. The STPT page (4 on the ICP) takes a number from the keypad instead.',
      evidence: G + ' 234, 358–359 (items 12–13)', hints: ['ded.display@0', HS('hsd-nav-120-3', 2), HS('hsd-nav-120-3', 3), HB(108, 500, 160, 544)], panels: ['icp', 'ded', 'right-mfd'], do: { control: 'icp.ded-incdec', to: 'up' }, confirm: 'STPT 3' },
    { id: 'check', section: 'Cross-check', title: 'Check the HSD against the EHSI', control: 'EHSI, right MFD, DED',
      action: 'Read the {{range|0}} and {{bearing pointer|1}} on the [EHSI](term:ehsi), then find steerpoint 3 on the [HSD](term:hsd).',
      expect: 'The EHSI in NAV mode gives the range and bearing to the selected steerpoint: 40.0 NM, 15° right of the nose. The {{course deviation bar|2}} is pushed to the right-hand end of its scale, because steerpoint 3 is more than 10° off the course, which is still set to 270°. The DED, the HSD and the EHSI now all point at steerpoint 3.',
      evidence: G + ' 230–231 (items 1, 3), 358–359 (items 6, 13)', hints: ['ehsi.range', 'ehsi.bearing', 'ehsi.deviation'], panels: ['ded', 'right-mfd', 'ehsi'],
      ask: { question: 'The EHSI reads 40.0 NM to steerpoint 3. The HSD is at 120 NM, with rings at 40, 80 and 120. Where should the solid circle sit?', options: ['On the outer ring, 120 NM out.', 'On the innermost ring, 40 NM out.', 'On the middle ring, 80 NM out.'], answer: 1, right: 'Right. The rings are a third, two thirds and all of the scale, so 40 NM is the innermost ring, and the circle sits on it.', wrong: 'Not quite: at 120 NM the three rings are 40, 80 and 120. The EHSI range is the range to the selected steerpoint, so the circle belongs on the ring that matches it.' } },
  ],
};
