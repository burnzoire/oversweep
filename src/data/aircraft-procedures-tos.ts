// F-16C time over steerpoint with CRUS TOS (guide pp. 108-109).
import type { AircraftProcedure } from './aircraft-procedures';

type Step = AircraftProcedure['steps'][number];
const G = 'Eagle Dynamics pp.';
const DED = (row: number) => `ded.display@${row}`;

const icp = (id: string, section: string, title: string, control: string, action: string, expect: string, move: Step['do'], hints: string[], confirm: string, evidence: string): Step => ({
  id, section, title, control, action, expect, evidence, hints: [move!.control, ...hints], panels: ['icp', 'ded'], do: move, confirm,
});

export const tosProcedure: AircraftProcedure = {
  id: 'procedure.dcs-f16c.time-over-steerpoint',
  slug: 'time-over-steerpoint',
  airframe: 'f-16c',
  addedAt: '2026-12-22T02:00:00Z',
  title: 'F-16C — Time over steerpoint',
  objective: 'Arrive over a steerpoint at a set time: enter the time against the steerpoint, turn CRUS TOS on and fly the HUD speed caret.',
  applicability: 'DCS F-16C Block 50 (circa 2007) in flight in the NAV master mode. In-simulator verification pending.',
  simVersion: 'DCS build not yet verified',
  status: 'public-preview',
  model: 'time-over-steerpoint',
  intro: 'Scenario: your package briefs a push over steerpoint 5 at 10:15:00 system time. You are on the way there at 300 knots on the velocity scale, and it is 10:03:40. Arrive early and you are alone at the push; arrive late and the others have gone. The speeds and distance are illustrative. The panels beside the steps are a teaching simulation, not connected to DCS.',
  description: 'Illustrated DCS F-16C time over steerpoint: the desired TOS on the STPT page, the CRUS TOS page, the HUD speed caret and ETA, and slowing to arrive on time.',
  complete: 'On time over steerpoint 5',
  summary: [
    'The desired time belongs to the steerpoint: enter it on the STPT page, then enable CRUS TOS with M-SEL.',
    'With TOS on, the HUD shows an ETA in place of time to go, and a caret on the velocity scale at the speed you need.',
    'Caret below the pointer: you are early, so slow until they meet. Above it: speed up.',
    'Times are system time. Lowering the gear removes the caret.',
  ],
  sources: 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026): STPT page and TOS entry pp. 207–208; CRUS TOS page and HUD speed caret pp. 108–109; the other CRUS pages pp. 110, 112 and 114.',
  steps: [
    { id: 'brief', section: 'The tasking', title: 'Note the time you have to make', control: 'DED', action: 'Read the {{CNI page|0}}: the selected steerpoint and the system time.',
      expect: 'Steerpoint 5 is selected and the system time reads 10:03:40. You have a little over eleven minutes.', evidence: G + ' 103, 108', hints: ['ded.display'], panels: ['ded', 'hud'], confirm: 'STPT 5, 10:03:40' },
    icp('stpt', 'Enter the time', 'Open the STPT page', 'ICP 4 / STPT', 'Press {{4 / STPT|0}}.',
      'The {{STPT page|1}} for steerpoint 5 shows its position, elevation and TOS, which reads 00:00:00 for now.', { control: 'icp.key-4', to: 'in' }, [DED(0)], 'STPT 5', G + ' 207'),
    icp('field', 'Enter the time', 'Move to TOS', 'ICP DCS switch', 'Move the {{DCS switch|0}} down four times.',
      'The {{asterisks|1}} are round TOS.', { control: 'icp.dcs-ud', to: 'down', times: 4 }, [DED(4)], 'Asterisks on TOS', G + ' 207'),
    { id: 'type', section: 'Enter the time', title: 'Type 10:15:00', control: 'ICP keypad', action: 'Type 101500 on the keypad, then press ENTR.',
      expect: 'The digits show highlighted as you type, and after ENTR {{TOS reads 10:15:00|0}}.', evidence: G + ' 108, 207–208', hints: [DED(4)], panels: ['icp', 'ded'],
      type: { keys: ['icp.key-1', 'icp.key-0', 'icp.key-1', 'icp.key-5', 'icp.key-0', 'icp.key-0', 'icp.entr'], pages: ['tos-stpt-t1', 'tos-stpt-t2', 'tos-stpt-t3', 'tos-stpt-t4', 'tos-stpt-t5', 'tos-stpt-t6', 'tos-stpt-done'] }, confirm: 'TOS 10:15:00' },
    icp('back', 'Turn TOS on', 'Back to CNI', 'ICP DCS switch', 'Move the {{DCS switch|0}} left, to RTN.',
      'The {{CNI page|1}} is back.', { control: 'icp.dcs-lr', to: 'rtn' }, [DED(0)], 'CNI', G + ' 103'),
    icp('crus', 'Turn TOS on', 'Open the CRUS pages', 'ICP 5 / CRUS', 'Press {{5 / CRUS|0}}.',
      'With no cruise mode enabled, a {{CRUS page|1}} opens. TOS is one of four.', { control: 'icp.key-5', to: 'in' }, [DED(0)], 'CRUS page', G + ' 108'),
    icp('seq', 'Turn TOS on', 'Step to CRUS TOS', 'ICP DCS switch', 'Move the {{DCS switch|0}} right, to SEQ until CRUS TOS shows, three times here.',
      'The {{CRUS TOS page|1}} shows the system time, your desired TOS, the ETA to steerpoint 5 at your present speed and the ground speed you need.', { control: 'icp.dcs-lr', to: 'seq', times: 3 }, [DED(0)], 'CRUS TOS', G + ' 108, 110, 112, 114'),
    { id: 'enable', section: 'Turn TOS on', title: 'Enable CRUS TOS', control: 'ICP 0 / M-SEL', action: 'With the asterisks on TOS, press {{0 / M-SEL|0}}.',
      expect: '{{TOS is highlighted|1}}. On the HUD a {{speed caret|2}} appears on the velocity scale and {{ETA|3}} takes the place of time to go.', evidence: G + ' 108–109',
      hints: ['icp.key-0', DED(0), 'hud.speed-caret', 'hud.eta'], panels: ['icp', 'ded', 'hud'], do: { control: 'icp.key-0', to: 'in' }, confirm: 'TOS on' },
    { id: 'read', section: 'Fly it', title: 'Read the caret', control: 'HUD', action: 'Compare the {{speed caret|0}} with your speed, and read the {{ETA|1}}.',
      expect: 'The caret sits below the pointer and the ETA reads 10:14:15: at this speed you arrive 45 seconds early. The DED’s REQ G/S of 391 is a ground speed: fly the caret on the HUD scale, not that number.', evidence: G + ' 109',
      hints: ['hud.speed-caret', 'hud.eta'], panels: ['hud', 'ded'], confirm: '45 seconds early' },
    { id: 'slow', section: 'Fly it', title: 'Slow to the caret', control: 'Throttle', action: 'Ease the throttle back until the pointer meets the {{speed caret|0}}, at about 285 knots.',
      expect: 'The speed comes back, the ETA walks later, and it reads {{10:15:00|1}} when the pointer is on the caret.', evidence: G + ' 109',
      hints: ['hud.speed-caret', 'hud.eta'], panels: ['hud', 'ded'], confirm: 'ETA 10:15:00' },
    { id: 'hold', section: 'Fly it', title: 'Hold it there', control: 'HUD and DED', action: 'Keep the pointer on the {{caret|0}} and check the ETA now and then.',
      expect: 'The speed needed depends on the ground speed and distance left, so expect the caret to move with wind and turns, and keep following it.',
      caution: 'With the gear down the caret is removed from the HUD.', evidence: G + ' 109',
      hints: ['hud.speed-caret'], panels: ['hud', 'ded'], confirm: 'On time' },
  ],
};
