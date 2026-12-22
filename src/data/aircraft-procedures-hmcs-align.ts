// F-16C helmet sight alignment (guide pp. 552-555).
import type { AircraftProcedure } from './aircraft-procedures';
import { HUD_ACM_SPOTS } from './cockpit/f16c/hud';
import { HMCS_ALIGN_SPOTS } from './cockpit/f16c/hmcs-view';

type Step = AircraftProcedure['steps'][number];
const G = 'Eagle Dynamics pp.';
const VIEW = (spot: string) => 'hmcs-view.display' + spot;
const HUD_CROSS = 'hud.harm-cues' + HUD_ACM_SPOTS.alignCross;
const MSG = VIEW(HMCS_ALIGN_SPOTS.message);

const msel = (id: string, section: string, title: string, action: string, expect: string, hints: string[], panels: string[], confirm: string): Step => ({
  id, section, title, control: 'ICP 0 / M-SEL', action, expect, evidence: G + ' 554–555',
  hints: ['icp.key-0', ...hints], panels: ['icp', 'ded', ...panels], do: { control: 'icp.key-0', to: 'in' }, confirm,
});

export const hmcsAlignProcedure: AircraftProcedure = {
  id: 'procedure.dcs-f16c.hmcs-alignment',
  slug: 'hmcs-alignment',
  airframe: 'f-16c',
  addedAt: '2026-12-22T01:00:00Z',
  title: 'F-16C — HMCS alignment',
  objective: 'Align the helmet sight after a cold start, so its symbols sit where you look and it cues sensors and weapons to the right place.',
  applicability: 'DCS F-16C Block 50 (circa 2007) on the ground after a cold start, engine running and systems powered. In-simulator verification pending.',
  simVersion: 'DCS build not yet verified',
  status: 'public-preview',
  model: 'hmcs-alignment',
  intro: 'Scenario: you have started the jet from cold and are still parked, in the NAV master mode. The helmet sight ([HMCS](term:hmcs)) has not been aligned, so nothing it points at can be trusted yet. The alignment has three parts, COARSE, AZ/EL and ROLL, all run from one [DED](term:ded) page. The view and panels beside the steps are a teaching simulation, not connected to DCS; move the coarse cross by dragging the helmet view, or click it and use the arrow keys.',
  description: 'Illustrated DCS F-16C helmet sight alignment: the HMCS ALIGN page, the coarse alignment with your head, then azimuth, elevation and roll with the cursor switch.',
  complete: 'Helmet sight aligned',
  summary: [
    'Align after every cold start. It can only be started in the NAV master mode, with the SYMBOLOGY INT knob out of OFF.',
    'COARSE: line the crosses up with your head, press ENABLE, and hold your head still until ALIGN OK.',
    'AZ/EL and ROLL are fine adjustments on the cursor switch: the DX/DY (top) cross onto the HUD cross, then the DROLL cross onto the lower HUD line.',
    'M-SEL starts each part and M-SEL accepts it; the asterisks then move on by themselves.',
  ],
  next: 'hmcs-radar-lock',
  sources: 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026): HMCS control panel p. 57; HMCS settings and alignment pp. 552–555.',
  steps: [
    { id: 'hmcs', section: 'Set up', title: 'Helmet sight on', control: 'HMCS SYMBOLOGY INT knob', action: 'Turn the {{SYMBOLOGY INT knob|0}} up from OFF.',
      expect: 'The helmet sight is powered. The alignment will not show anything on the visor with the knob at OFF. Check the {{HUD|1}} master mode reads NAV.', evidence: G + ' 57, 552, 555',
      hints: ['hmcs.symbology', 'hud.master-mode'], panels: ['hmcs', 'hmcs-view', 'hud'], do: { control: 'hmcs.symbology', to: '50', through: ['off', '10', '20', '30', '40'] }, confirm: 'Knob up, NAV' },
    { id: 'page', section: 'Set up', title: 'Open the HMCS page', control: 'ICP LIST, 0, RCL', action: 'Press LIST on the [ICP](term:icp), then 0 (MISC), then RCL.',
      expect: 'The [DED](term:ded) shows the {{HMCS DISPLAY page|0}}: blanking, declutter level and RWR display for the helmet.', evidence: G + ' 553',
      hints: ['ded.display@0'], panels: ['icp', 'ded'], type: { keys: ['icp.list', 'icp.key-0', 'icp.rcl'], pages: ['list', 'misc', 'hmcs-display'] } },
    { id: 'align-page', section: 'Set up', title: 'Go to HMCS ALIGN', control: 'ICP DCS switch', action: 'Move the {{DCS switch|0}} right, to SEQ.',
      expect: 'The {{HMCS ALIGN page|1}} shows COARSE, AZ/EL and ROLL, with the asterisks on COARSE.', evidence: G + ' 553–554',
      hints: ['icp.dcs-lr', 'ded.display@0'], panels: ['icp', 'ded'], do: { control: 'icp.dcs-lr', to: 'seq' }, confirm: 'ALIGN page, COARSE' },

    msel('coarse-start', 'Coarse alignment', 'Start COARSE', 'Press {{0 / M-SEL|0}}.',
      'COARSE is highlighted. An {{alignment cross|1}} appears in the HUD, and on your visor a {{second cross|2}} with READY under it.',
      [HUD_CROSS, VIEW(HMCS_ALIGN_SPOTS.coarse)], ['hud', 'hmcs-view'], 'READY'),
    { id: 'coarse', section: 'Coarse alignment', title: 'Line the crosses up with your head', control: 'Your head', action: 'Move your head until the {{cross on your visor|0}} sits exactly on the {{HUD cross|1}}: drag the helmet view.',
      expect: 'The two crosses cover each other. In the jet nothing but your head moves the coarse cross.', evidence: G + ' 555',
      hints: [VIEW(HMCS_ALIGN_SPOTS.coarse), VIEW(HMCS_ALIGN_SPOTS.hudCross)], panels: ['hmcs-view', 'hud'] },
    { id: 'enable', section: 'Coarse alignment', title: 'Press ENABLE and hold still', control: 'RDR CURSOR/ENABLE (press)', action: 'With the crosses together, press the {{RDR CURSOR/ENABLE switch|0}} on the throttle, and keep your head still.',
      expect: 'READY changes to {{ALIGNING|1}}, then after several seconds to ALIGN OK. The crosses must stay together the whole time.', evidence: G + ' 555',
      hints: ['throttle.enable', MSG], panels: ['throttle:cursor', 'hmcs-view', 'hud'], do: { control: 'throttle.enable', to: 'in' }, confirm: 'ALIGN OK' },
    msel('coarse-accept', 'Coarse alignment', 'Accept COARSE', 'Press {{0 / M-SEL|0}} to accept.',
      'COARSE is no longer highlighted and the {{asterisks|1}} have moved to AZ/EL by themselves.',
      ['ded.display@0'], ['hmcs-view', 'hud'], 'Asterisks on AZ/EL'),

    msel('azel-start', 'Azimuth and elevation', 'Start AZ/EL', 'Press {{0 / M-SEL|0}} again.',
      'AZ/EL is highlighted. The {{HUD cross|1}} is back, and the visor shows the {{DX/DY cross|2}} with a DROLL cross below it and FA DX/DY along the bottom.',
      [HUD_CROSS, VIEW(HMCS_ALIGN_SPOTS.dxdy)], ['hud', 'hmcs-view'], 'FA DX/DY'),
    { id: 'azel', section: 'Azimuth and elevation', title: 'Put DX/DY on the HUD cross', control: 'RDR CURSOR/ENABLE', action: 'Slew with the {{RDR CURSOR/ENABLE switch|0}}, pressing and dragging it like a joystick, until the {{DX/DY cross|1}} sits on the HUD cross.',
      expect: 'The DX/DY cross covers the HUD cross: the helmet sight now agrees with the jet in azimuth and elevation.', evidence: G + ' 555',
      hints: ['throttle.cursor-ud', VIEW(HMCS_ALIGN_SPOTS.dxdy)], panels: ['throttle:cursor', 'hmcs-view', 'hud'] },
    msel('azel-accept', 'Azimuth and elevation', 'Accept AZ/EL', 'Press {{0 / M-SEL|0}} to accept.',
      'AZ/EL is no longer highlighted and the {{asterisks|1}} move to ROLL.',
      ['ded.display@0'], ['hmcs-view', 'hud'], 'Asterisks on ROLL'),

    msel('roll-start', 'Roll', 'Start ROLL', 'Press {{0 / M-SEL|0}} again.',
      'ROLL is highlighted. The {{HUD cross|1}} is shown, and the visor has one {{DROLL cross|2}} with FA DROLL under it.',
      [HUD_CROSS, VIEW(HMCS_ALIGN_SPOTS.droll)], ['hud', 'hmcs-view'], 'FA DROLL'),
    { id: 'roll', section: 'Roll', title: 'Put DROLL on the lower line', control: 'RDR CURSOR/ENABLE', action: 'Slew sideways with the {{RDR CURSOR/ENABLE switch|0}} until the {{DROLL cross|1}} sits on the lower vertical line of the HUD cross.',
      expect: 'The cross is on the line. A helmet rolled against the jet puts it off to one side.', evidence: G + ' 555',
      hints: ['throttle.cursor-lr', VIEW(HMCS_ALIGN_SPOTS.droll)], panels: ['throttle:cursor', 'hmcs-view', 'hud'] },
    msel('roll-accept', 'Roll', 'Accept ROLL', 'Press {{0 / M-SEL|0}} to accept.',
      'ROLL is no longer highlighted and the {{asterisks|1}} are back on COARSE: the alignment is complete.',
      ['ded.display@0'], ['hmcs-view', 'hud'], 'Alignment complete'),

    { id: 'rtn', section: 'Finish', title: 'Back to CNI', control: 'ICP DCS switch', action: 'Move the {{DCS switch|0}} left, to RTN.',
      expect: 'The [CNI page](term:cni-page) is back. As good practice, check the sight on the ground before you rely on it: look at something you can identify and see that the aiming cross sits on it.', evidence: G + ' 553–555',
      hints: ['icp.dcs-lr'], panels: ['icp', 'ded', 'hmcs-view'], do: { control: 'icp.dcs-lr', to: 'rtn' }, confirm: 'CNI' },
  ],
};
