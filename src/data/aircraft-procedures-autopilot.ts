// F-16C autopilot modes on a navigation leg: engage, change roll and pitch modes, fly through with the paddle switch, disengage.
import type { AircraftProcedure, ProcedureStep } from './aircraft-procedures';

const G = 'Eagle Dynamics pp.';
const MODES = ['misc', 'hud'];
const PADDLE = ['stick:paddle', 'hud'];

/** A playback step: the reader watches the autopilot fly, then confirms. */
const watch = (id: string, section: string, title: string, panels: string[], confirm: string, expect: string, evidence: string, hints: string[]): ProcedureStep =>
  ({ id, section, title, control: 'HUD and EHSI', action: 'Watch the jet. Replay the playback or drag through it if you want another look.', expect, evidence: `${G} ${evidence}`, hints, panels, confirm });
/** The paddle held while the jet is flown by hand: the playback runs only while it is held. */
const byHand = (id: string, section: string, title: string, action: string, expect: string, caution?: string): ProcedureStep =>
  ({ id, section, title, control: 'Paddle switch and side stick', action, expect, caution, evidence: `${G} 85, 131${caution ? ', 233' : ''}`, hints: ['stick.paddle'], panels: PADDLE });
const letGo = (id: string, section: string, expect: string): ProcedureStep =>
  ({ id, section, title: 'Release the paddle switch', control: 'Paddle switch', action: 'Let go of the {{paddle switch|0}}.', expect, evidence: `${G} 85, 131`, hints: ['stick.paddle'], panels: PADDLE, do: { control: 'stick.paddle', to: 'in', on: 'release' } });

export const autopilotProcedure: AircraftProcedure = {
  id: 'procedure.dcs-f16c.autopilot-modes',
  slug: 'autopilot-modes',
  airframe: 'f-16c',
  addedAt: '2026-12-08T11:35:00Z',
  title: 'F-16C — Autopilot modes',
  objective: 'On a navigation leg, engage the autopilot, hold a heading, follow steerpoints, hold bank and pitch attitudes, fly through it with the paddle switch and disengage it.',
  applicability: 'DCS F-16C Block 50 (circa 2007). In-simulator verification pending.',
  simVersion: 'DCS build not yet verified',
  status: 'public-preview',
  model: 'autopilot',
  intro: 'Scenario: a quiet navigation leg in the Syria map. You are level at 20,000 ft, 350 [KCAS](term:kcas), heading 090°, wings level and trimmed, in the NAV master mode with [steerpoint](term:steerpoint) 2 selected. The autopilot is off. The panels beside the steps are a teaching simulation, not connected to DCS: how quickly the jet rolls and pitches, the steerpoints’ places and the speed lost in the climb are illustrative.',
  description: 'Illustrated DCS F-16C autopilot modes: ALT HOLD with HDG SEL, STRG SEL and ATT HOLD, the paddle switch, and how the autopilot disengages.',
  complete: 'Autopilot off: you have the jet',
  summary: [
    'The PITCH switch engages the autopilot: ALT HOLD holds the altitude, ATT HOLD the pitch attitude, A/P OFF disengages it.',
    'The ROLL switch picks what it does in roll: HDG SEL flies to the [EHSI](term:ehsi) heading marker, ATT HOLD keeps the bank, STRG SEL flies to the selected [steerpoint](term:steerpoint).',
    'Hold the paddle switch to fly by hand without switching the autopilot off; when you let go, the autopilot takes up new references.',
    'It disengages by itself, and the PITCH switch springs to A/P OFF, with the AoA above 15°, the bank beyond 60°, the low speed warning, the gear down and locked, a failure, the [FLCS](term:flcs) on digital backup, ALT FLAPS at EXTEND below 400 knots, TRIM/AP DISC at DISC, AIR REFUEL at OPEN or MANUAL PITCH at OVRD.',
    'It does not control speed or fly the route’s altitudes: keep monitoring it.',
  ],
  sources: 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026): autopilot pp. 129–132; the paddle switch p. 85; the TRIM/AP DISC switch p. 72; the EHSI pp. 230–231 and roll inputs with the stick p. 233; the HUD steering symbols p. 229; selecting a steerpoint with the ICP rocker p. 103.',
  initial: { 'misc.roll': 'att-hold', 'misc.pitch': 'off', 'manual-trim.trim-ap-disc': 'norm' },
  steps: [
    { id: 'start', section: 'Before engaging', title: 'Check the jet is ready', control: 'HUD, MISC panel', action: 'Check the {{altitude|0}} and {{heading|1}} on the [HUD](term:hud), and the {{PITCH switch|2}} on the MISC panel.', expect: 'Level at 20,000 ft on heading 090°, with PITCH at A/P OFF. The autopilot holds what the jet is doing or what you have set, so settle the jet before you engage it.', evidence: `${G} 129–131`, hints: ['hud.altitude', 'hud.heading', 'misc.pitch'], panels: MODES, confirm: 'Level, autopilot off' },
    { id: 'hdg-sel', section: 'Hold a heading', title: 'Select HDG SEL', control: 'Autopilot ROLL switch', action: 'Set the {{ROLL switch|0}} up to HDG SEL.', expect: 'Nothing flies yet: ROLL only chooses the mode. On the [EHSI](term:ehsi) the {{heading marker|1}} is at 090°, under the lubber line, so engaging will not start a turn.', evidence: `${G} 130–131`, hints: ['misc.roll', 'ehsi.heading-set'], panels: ['misc', 'ehsi'], do: { control: 'misc.roll', to: 'hdg-sel' } },
    { id: 'engage', section: 'Hold a heading', title: 'Engage with ALT HOLD', control: 'Autopilot PITCH switch', action: 'Set the {{PITCH switch|0}} up to ALT HOLD.', expect: 'The autopilot is engaged: it holds 20,000 ft and heading 090°. The switch is held at ALT HOLD while the autopilot stays engaged.', caution: 'It holds the barometric altitude. The throttle is still yours: the autopilot does not control speed.', evidence: `${G} 129, 131`, hints: ['misc.pitch'], panels: MODES, do: { control: 'misc.pitch', to: 'alt-hold' }, confirm: 'Engaged at 20,000 ft' },
    { id: 'bug', section: 'Hold a heading', title: 'Set a new heading', control: 'EHSI HDG knob', action: 'Turn the {{HDG knob|0}} until the {{heading marker|1}} is at 120°.', expect: 'The marker moves round the compass card. With ROLL at HDG SEL the autopilot turns to it.', evidence: `${G} 130–131, 231`, hints: ['ehsi.hdg', 'ehsi.heading-set'], panels: ['ehsi', 'hud'], turn: { control: 'ehsi.hdg', to: 120, per: 5 } },
    watch('turn', 'Hold a heading', 'Watch it turn', ['ehsi', 'hud'], 'On 120°', 'The jet banks right, no more than 30°, and rolls out with {{120°|0}} on the HUD and the marker under the EHSI lubber line. The altitude stays at 20,000 ft.', '131', ['hud.heading', 'ehsi.heading-set']),
    { id: 'strg-sel', section: 'Follow steerpoints', title: 'Select STRG SEL', control: 'Autopilot ROLL switch', action: 'Set the {{ROLL switch|0}} down to STRG SEL, past the middle position.', expect: 'The autopilot now steers to the selected steerpoint, 2, and ignores the heading marker. PITCH stays at ALT HOLD.', evidence: `${G} 130–131`, hints: ['misc.roll'], panels: MODES, do: { control: 'misc.roll', to: 'strg-sel', through: ['att-hold'] } },
    watch('to-2', 'Follow steerpoints', 'Watch it turn to steerpoint 2', ['hud', 'ehsi'], 'Steering to 2', 'The jet turns left to about 085°, the direct course to steerpoint 2, and rolls out with the {{steerpoint diamond|0}} ahead. It flies directly to the point; it does not rejoin the old leg of the route.', '129–131', ['hud.steerpoint-azimuth']),
    { id: 'next-stpt', section: 'Follow steerpoints', title: 'Step to steerpoint 3', control: 'ICP increment/decrement rocker', action: 'With the [CNI page](term:cni-page) on the [DED](term:ded), press the upper half of the {{rocker|0}} once.', expect: 'The {{DED|1}} shows steerpoint 3. STRG SEL follows whichever steerpoint is selected, so the autopilot turns for it at once.', caution: 'With steerpoint sequencing set to AUTO, the next steerpoint is selected by itself once you are within 2 NM and moving away, and the autopilot turns then. Step early by hand to roll out on the next leg.', evidence: `${G} 103, 129–130`, hints: ['icp.ded-incdec', 'ded.display@0'], panels: ['icp', 'ded', 'hud'], do: { control: 'icp.ded-incdec', to: 'up' } },
    watch('to-3', 'Follow steerpoints', 'Watch it turn to steerpoint 3', ['hud', 'ehsi'], 'Steering to 3', 'The jet turns left to about 030° and rolls out with steerpoint 3’s {{diamond|0}} ahead; the {{EHSI bearing pointer|1}} is under the top lubber line.', '129–131', ['hud.steerpoint-azimuth', 'ehsi.bearing']),
    { id: 'att-roll', section: 'Hold attitude', title: 'Select roll ATT HOLD', control: 'Autopilot ROLL switch', action: 'Set the {{ROLL switch|0}} to the middle, ATT HOLD.', expect: 'The autopilot keeps the bank the jet has now: none, so the wings stay level. It no longer follows the steerpoint or the heading marker.', evidence: `${G} 130–131`, hints: ['misc.roll'], panels: MODES, do: { control: 'misc.roll', to: 'att-hold' }, confirm: 'Wings level held' },
    byHand('bank', 'Hold attitude', 'Hold the paddle and bank right', 'Press and hold the {{paddle switch|0}} at the base of the stick, and roll to about 20° of right bank.', 'While the paddle is held the autopilot lets go and you fly. The PITCH switch stays at ALT HOLD.', 'With ALT HOLD and roll ATT HOLD you can also make roll inputs with the stick, without the paddle.'),
    letGo('bank-release', 'Hold attitude', 'The autopilot takes over again with the bank you left.'),
    watch('banked', 'Hold attitude', 'Watch it keep the bank', ['hud'], 'Holding 20° of bank', 'The jet stays at about {{20° of bank|0}} and keeps turning right at 20,000 ft. ATT HOLD will turn for as long as you leave it.', '130–131', ['hud.heading']),
    { id: 'att-pitch', section: 'Hold attitude', title: 'Select pitch ATT HOLD', control: 'Autopilot PITCH switch', action: 'Set the {{PITCH switch|0}} down to ATT HOLD, past A/P OFF.', expect: 'The autopilot is engaged again, now holding the pitch attitude instead of the altitude, with the same bank.', evidence: `${G} 130–131`, hints: ['misc.pitch'], panels: MODES, do: { control: 'misc.pitch', to: 'att-hold', through: ['off'] } },
    byHand('raise', 'Hold attitude', 'Hold the paddle and start a climb', 'Press and hold the {{paddle switch|0}}, roll the wings level and raise the nose until the flight path marker is 5° above the horizon.', 'You fly the new attitude by hand.', 'Add power for a climb as you need it: the speed here falls a little.'),
    letGo('raise-release', 'Hold attitude', 'The autopilot takes up the new pitch and bank.'),
    watch('climbing', 'Hold attitude', 'Watch it climb', ['hud'], 'Climbing, wings level', 'The wings stay level, the nose stays up and the {{altitude|0}} climbs steadily past 21,000 ft. Pitch ATT HOLD does not stop at any altitude.', '130–131', ['hud.altitude']),
    byHand('level', 'Disengage', 'Hold the paddle and level off', 'Press and hold the {{paddle switch|0}} and lower the nose until the flight path marker is on the horizon.', 'The climb stops at about 21,700 ft.'),
    letGo('level-release', 'Disengage', 'The autopilot holds that pitch attitude and level wings.'),
    { id: 'off', section: 'Disengage', title: 'Switch the autopilot off', control: 'Autopilot PITCH switch', action: 'Set the {{PITCH switch|0}} to the middle, A/P OFF.', expect: 'The autopilot is disengaged, whatever ROLL is set to. Nothing now holds altitude, attitude, heading or course: fly the jet, and watch for it drifting off.', evidence: `${G} 130–131`, hints: ['misc.pitch'], panels: MODES, do: { control: 'misc.pitch', to: 'off' }, confirm: 'Autopilot off' },
    { id: 're-engage', section: 'Disengage', title: 'Engage it again', control: 'Autopilot PITCH switch', action: 'Set the {{PITCH switch|0}} up to ALT HOLD, to see the other way it disengages.', expect: 'Engaged, holding the altitude you levelled at, with ROLL at ATT HOLD keeping the wings level.', evidence: `${G} 131`, hints: ['misc.pitch'], panels: MODES, do: { control: 'misc.pitch', to: 'alt-hold' } },
    { id: 'disc', section: 'Disengage', title: 'Set TRIM/AP DISC to DISC', control: 'TRIM/AP DISC switch (MANUAL TRIM panel)', action: 'Set the {{TRIM/AP DISC switch|0}} to DISC.', expect: 'The autopilot disengages and the {{PITCH switch|1}} springs back to A/P OFF by itself. DISC also disables the trim switch on the stick, and the autopilot cannot be engaged until it is back at NORM.', caution: 'Check the PITCH switch whenever the jet stops holding what you set. The other conditions that trip it include the bank beyond 60°, the AoA above 15° and the gear down and locked.', evidence: `${G} 72, 131–132`, hints: ['manual-trim.trim-ap-disc', 'misc.pitch'], panels: ['manual-trim', 'misc'], do: { control: 'manual-trim.trim-ap-disc', to: 'disc' }, confirm: 'PITCH at A/P OFF' },
    { id: 'norm', section: 'Disengage', title: 'Restore TRIM/AP DISC', control: 'TRIM/AP DISC switch', action: 'Set the {{TRIM/AP DISC switch|0}} back to NORM.', expect: 'Stick trim works again. The {{PITCH switch|1}} stays at A/P OFF: the autopilot does not come back until you engage it.', evidence: `${G} 72, 131–132`, hints: ['manual-trim.trim-ap-disc', 'misc.pitch'], panels: ['manual-trim', 'misc'], do: { control: 'manual-trim.trim-ap-disc', to: 'norm' }, confirm: 'NORM, autopilot off' },
  ],
};
