// F-16C radios: tuning and transmitting, presets and GUARD, and the UHF backup panel.
// The displays each step shows are in its `show`, `after`, `passing` and `held`; scripts/procedure-states.ts plays them back.
import type { AircraftProcedure, ProcedureStep } from './aircraft-procedures';

const G = 'Eagle Dynamics pp.';
const UFC = ['icp', 'ded'];
const GUARD = ['audio', 'ded', 'icp'];
const BUP = ['uhf', 'iff', 'ded'];
const PANEL = ['uhf'];
const ded = (page: string) => ({ 'ded.display': page });
const keys = (digits: string) => [...digits].map(d => `icp.key-${d}`).concat('icp.entr');
const typed = (id: string, n: number, done: string) => Array.from({ length: n }, (_, i) => `${id}-${i + 1}`).concat(done);
const freq = (shown: string) => ({ 'uhf.freq-display': shown });

const base = (slug: string): Pick<AircraftProcedure, 'id' | 'slug' | 'airframe' | 'addedAt' | 'applicability' | 'simVersion' | 'status' | 'model'> => ({
  id: `procedure.dcs-f16c.${slug}`,
  slug,
  airframe: 'f-16c',
  addedAt: '2026-12-09T00:00:00Z',
  applicability: 'DCS F-16C Block 50 (circa 2007). In-simulator verification pending.',
  simVersion: 'DCS build not yet verified',
  status: 'public-preview',
  model: 'radio',
});

/** A knob on the backup panel turned until it reads `to`; `shown` is the frequency display at each click. */
const digit = (id: string, title: string, control: string, to: string, shown: Record<string, string>, action: string, expect: string, pages = '261–262'): ProcedureStep => ({
  id, section: 'Set a manual frequency', title, control: 'Manual frequency knobs', action, expect, evidence: `${G} ${pages}`, hints: [control, 'uhf.freq-display'], panels: PANEL,
  do: { control, to },
  passing: Object.fromEntries(Object.entries(shown).map(([position, value]) => [position, freq(value)])),
});

const tuning: AircraftProcedure = {
  ...base('radio-tuning'),
  title: 'F-16C — Tuning and transmitting',
  objective: 'Tune a UHF preset, step to the next one from the CNI page, key a VHF frequency by hand and transmit on each radio.',
  intro: 'Scenario: airborne on the way to the working area, with the [CNI page](term:cni-page) on the [DED](term:ded). Both radios are powered and controlled from the upfront controls: UHF on 330.50, VHF on 147.25. The brief gives AWACS as UHF preset 5, the tanker as UHF preset 6 and the range controller as VHF 134.25. These channels and frequencies are made up. The panels beside the steps are a teaching simulation, not connected to DCS.',
  description: 'Illustrated DCS F-16C radio tuning: UHF presets, the CNI page rocker, a manual VHF frequency and the transmit switch.',
  complete: 'Both radios tuned',
  next: 'radio-presets',
  nextScenario: 'a separate scenario',
  summary: [
    'COM 1 opens the UHF page and COM 2 the VHF page, from any [DED](term:ded) page.',
    'Type a preset number (1 to 20) or a frequency, then ENTR: the radio tunes it and the DED goes back to the page you were on.',
    'On the [CNI page](term:cni-page), with the symbol beside a radio that is on a preset, the rocker steps through its presets.',
    'The transmit switch on the throttle is held aft to transmit on UHF and forward to transmit on VHF.',
  ],
  sources: 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026): the radios p. 251; the CNI page p. 103; the UHF and VHF pages and tuning pp. 253–259; the transmit switch and radio menus p. 263; AUDIO 1 panel pp. 65–66.',
  initial: { 'audio.comm1-vol': 'v4', 'audio.comm2-vol': 'v4' },
  steps: [
    { id: 'check', section: 'Before tuning', title: 'Read what the radios are on', control: 'DED CNI page', action: 'Read the {{UHF field|0}} and the {{VHF field|1}}.', expect: 'UHF 330.50 and VHF 147.25, with nothing under either label: both are on and controlled from the upfront controls. OFF, GRD or BUP there would mean otherwise.', evidence: `${G} 103`, hints: ['ded.display@0', 'ded.display@2'], panels: ['ded', 'audio'], show: ded('rad-cni'), confirm: 'UHF 330.50, VHF 147.25' },
    { id: 'com1', section: 'Tune a UHF preset', title: 'Open the UHF page', control: 'ICP COM 1 button', action: 'Press {{COM 1|0}}.', expect: 'The {{UHF page|1}} opens: the tuned frequency at the top left, the asterisks round an entry field on the right, and preset 4 with its frequency below.', evidence: `${G} 253, 257`, hints: ['icp.com1', 'ded.display'], panels: UFC, do: { control: 'icp.com1', to: 'in' }, after: ded('rad-uhf') },
    { id: 'preset', section: 'Tune a UHF preset', title: 'Tune preset 5', control: 'ICP keypad, ENTR', action: 'Press 5, then ENTR.', expect: 'The UHF radio is on preset 5 and the DED returns to the [CNI page](term:cni-page), which shows {{5|0}} beside UHF.', caution: 'RCL instead of ENTR rejects what you typed.', evidence: `${G} 257`, hints: ['ded.display@0'], panels: UFC, type: { keys: keys('5'), pages: typed('rad-uhf-t', 1, 'rad-cni-5') } },
    { id: 'symbol', section: 'Step presets on the CNI page', title: 'Move the symbol to UHF', control: 'ICP DCS switch', action: 'Move the {{DCS switch|0}} down once, until the up and down symbol sits beside UHF.', expect: 'The {{symbol|1}} moves from STPT to UHF. The rocker now works on the UHF preset instead of the [steerpoint](term:steerpoint).', evidence: `${G} 103, 257`, hints: ['icp.dcs-ud', 'ded.display@0'], panels: UFC, do: { control: 'icp.dcs-ud', to: 'down' }, after: ded('rad-cni-5-arrow') },
    { id: 'rocker', section: 'Step presets on the CNI page', title: 'Step to preset 6', control: 'ICP increment/decrement rocker', action: 'Press the upper half of the {{rocker|0}} once.', expect: 'UHF shows {{6|1}} and the radio is tuned to it at once, with no ENTR.', caution: 'This works only on a radio that is already tuned to a preset, not to a frequency typed by hand.', evidence: `${G} 103, 257`, hints: ['icp.ded-incdec', 'ded.display@0'], panels: UFC, do: { control: 'icp.ded-incdec', to: 'up' }, after: ded('rad-cni-6-arrow') },
    { id: 'com2', section: 'Tune a VHF frequency', title: 'Open the VHF page', control: 'ICP COM 2 button', action: 'Press {{COM 2|0}}.', expect: 'The {{VHF page|1}} opens, laid out like the UHF page: tuned to 147.25, with the asterisks round the entry field.', evidence: `${G} 255, 259`, hints: ['icp.com2', 'ded.display'], panels: UFC, do: { control: 'icp.com2', to: 'in' }, after: ded('rad-vhf') },
    { id: 'manual', section: 'Tune a VHF frequency', title: 'Key 134.25', control: 'ICP keypad, ENTR', action: 'Press 1, 3, 4, 2, 5, then ENTR.', expect: 'The DED returns to the CNI page and VHF reads {{134.25|0}}. You type the digits in one string with no decimal point, leaving off the final digit.', caution: 'VHF takes 30.00 to 87.975 and 108.000 to 151.975 MHz; UHF takes 225.000 to 399.975 MHz. From 108.000 to 115.975 the VHF radio only receives.', evidence: `${G} 251, 255, 259`, hints: ['ded.display@2'], panels: UFC, type: { keys: keys('13425'), pages: typed('rad-vhf-t', 5, 'rad-cni-vhf') } },
    { id: 'tx-uhf', section: 'Transmit', title: 'Transmit on UHF', control: 'Transmit switch (throttle)', action: 'Hold the {{transmit switch|0}} aft while you speak, then let go.', expect: 'The UHF radio transmits for as long as the switch is held, here to the tanker on preset 6.', caution: 'In DCS the same switch opens the radio menu for that radio, so the unit you call must be on the same frequency. With Easy Communication on, the menu retunes the radio for you.', evidence: `${G} 263`, hints: ['throttle.comm-ud'], panels: ['throttle:comm', 'ded'], do: { control: 'throttle.comm-ud', to: 'aft', on: 'release' } },
    { id: 'tx-vhf', section: 'Transmit', title: 'Transmit on VHF', control: 'Transmit switch (throttle)', action: 'Hold the {{transmit switch|0}} forward while you speak, then let go.', expect: 'The VHF radio transmits on 134.25. Check which radio you mean before you press: forward is VHF, aft is UHF.', evidence: `${G} 89, 263`, hints: ['throttle.comm-ud'], panels: ['throttle:comm', 'ded'], do: { control: 'throttle.comm-ud', to: 'fwd', on: 'release' } },
  ],
};

const presets: AircraftProcedure = {
  ...base('radio-presets'),
  title: 'F-16C — Presets and GUARD',
  objective: 'Change the frequency stored in a UHF preset, tune it, set the guard receiver and put either radio on GUARD.',
  intro: 'Scenario: airborne, with the [CNI page](term:cni-page) on the [DED](term:ded), UHF on 330.50 and VHF on 147.25. The tanker has moved to 360.40, and you want it stored as UHF preset 6. The frequencies are made up, apart from the two GUARD frequencies. The panels beside the steps are a teaching simulation, not connected to DCS.',
  description: 'Illustrated DCS F-16C radio presets and GUARD: edit a UHF preset, tune it, select MAIN or BOTH and use the AUDIO 1 mode knobs.',
  complete: 'Preset stored and both radios off GUARD',
  next: 'radio-backup',
  nextScenario: 'a separate scenario',
  summary: [
    'Editing a preset does not retune the radio: enter the preset number in the entry field to use it.',
    'On the UHF page, SEQ switches between MAIN and BOTH; BOTH also listens to 243.0 MHz.',
    'The COMM 1 mode knob at GD tunes UHF to 243.0 MHz; the COMM 2 mode knob at GD tunes VHF to 121.5 MHz.',
    'Set the mode knob back to SQL to return to your own channel or frequency.',
  ],
  sources: 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026): preset editing p. 258; the UHF and VHF pages pp. 253–256; preset tuning p. 257; AUDIO 1 panel pp. 65–66; CNI radio status p. 103.',
  initial: { 'audio.comm1-vol': 'v4', 'audio.comm2-vol': 'v4' },
  steps: [
    { id: 'open', section: 'Edit a preset', title: 'Open the UHF page', control: 'ICP COM 1 button', action: 'Press {{COM 1|0}}.', expect: 'The {{UHF page|1}} shows preset 4 and its frequency in the lower lines.', evidence: `${G} 253, 258`, hints: ['icp.com1', 'ded.display'], panels: UFC, show: ded('rad-cni'), do: { control: 'icp.com1', to: 'in' }, after: ded('rad-uhf') },
    { id: 'select', section: 'Edit a preset', title: 'Bring up preset 6', control: 'ICP increment/decrement rocker', action: 'Press the upper half of the {{rocker|0}} twice.', expect: 'The {{preset number|1}} reads 6, with its old frequency, 269.00, below. The radio stays on 330.50: this only chooses which preset you are looking at.', evidence: `${G} 253, 258`, hints: ['icp.ded-incdec', 'ded.display@3'], panels: UFC, type: { keys: ['icp.ded-incdec=up', 'icp.ded-incdec=up'], pages: ['rad-uhf-p5', 'rad-uhf-p6'] } },
    { id: 'field', section: 'Edit a preset', title: 'Move the asterisks to the preset frequency', control: 'ICP DCS switch', action: 'Move the {{DCS switch|0}} down twice.', expect: 'The asterisks pass the preset number and finish round the {{preset frequency|1}}.', evidence: `${G} 258`, hints: ['icp.dcs-ud', 'ded.display@4'], panels: UFC, type: { keys: ['icp.dcs-ud=down', 'icp.dcs-ud=down'], pages: ['rad-uhf-num', 'rad-uhf-freq'] } },
    { id: 'enter', section: 'Edit a preset', title: 'Store 360.40', control: 'ICP keypad, ENTR', action: 'Press 3, 6, 0, 4, 0, then ENTR.', expect: 'Preset 6 now holds {{360.40|0}}. The {{tuned frequency|1}} is still 330.50.', evidence: `${G} 253, 258`, hints: ['ded.display@4', 'ded.display@1'], panels: UFC, type: { keys: keys('36040'), pages: typed('rad-uhf-edit', 5, 'rad-uhf-edited') } },
    { id: 'back', section: 'Edit a preset', title: 'Leave the UHF page', control: 'ICP COM 1 button', action: 'Press {{COM 1|0}} again.', expect: 'The DED returns to the page you came from, the CNI page.', evidence: `${G} 104, 253`, hints: ['icp.com1'], panels: UFC, do: { control: 'icp.com1', to: 'in' }, after: ded('rad-cni') },
    { id: 'reopen', section: 'Tune the preset', title: 'Open the UHF page again', control: 'ICP COM 1 button', action: 'Press {{COM 1|0}}.', expect: 'The UHF page opens with the asterisks back round the entry field, and preset 6 below reads 360.40.', evidence: `${G} 257`, hints: ['icp.com1'], panels: UFC, do: { control: 'icp.com1', to: 'in' }, after: ded('rad-uhf-reopen') },
    { id: 'tune', section: 'Tune the preset', title: 'Tune preset 6', control: 'ICP keypad, ENTR', action: 'Press 6, then ENTR.', expect: 'The DED returns to the CNI page with UHF on {{preset 6|0}}, now 360.40.', evidence: `${G} 254, 257`, hints: ['ded.display@0'], panels: UFC, type: { keys: keys('6'), pages: typed('rad-uhf-tune', 1, 'rad-cni-pre6') } },
    { id: 'mode-page', section: 'Guard receiver', title: 'Check MAIN or BOTH', control: 'ICP COM 1 button', action: 'Press {{COM 1|0}} and read the {{mode|1}} at the top of the page.', expect: 'BOTH: the radio works on preset 6 and a second receiver listens to 243.0 MHz at the same time. The top left reads 6: on a preset the page shows the channel, and its frequency is on the bottom line.', evidence: `${G} 254`, hints: ['icp.com1', 'ded.display@0'], panels: UFC, do: { control: 'icp.com1', to: 'in' }, after: ded('rad-uhf-both') },
    { id: 'main', section: 'Guard receiver', title: 'Select MAIN', control: 'ICP DCS switch', action: 'Move the {{DCS switch|0}} to SEQ.', expect: 'The mode reads {{MAIN|1}}: the guard receiver is off and on UHF you hear only preset 6.', evidence: `${G} 253–254`, hints: ['icp.dcs-lr', 'ded.display@0'], panels: UFC, do: { control: 'icp.dcs-lr', to: 'seq' }, after: ded('rad-uhf-main') },
    { id: 'both', section: 'Guard receiver', title: 'Go back to BOTH', control: 'ICP DCS switch', action: 'Move the {{DCS switch|0}} to SEQ again.', expect: 'BOTH again, so a distress call on 243.0 MHz reaches you.', evidence: `${G} 253–254`, hints: ['icp.dcs-lr'], panels: UFC, do: { control: 'icp.dcs-lr', to: 'seq' }, after: ded('rad-uhf-both') },
    { id: 'rtn', section: 'Guard receiver', title: 'Return to the CNI page', control: 'ICP DCS switch', action: 'Move the {{DCS switch|0}} to RTN.', expect: 'The CNI page, with UHF on preset 6.', evidence: `${G} 103, 253`, hints: ['icp.dcs-lr'], panels: UFC, do: { control: 'icp.dcs-lr', to: 'rtn' }, after: ded('rad-cni-pre6') },
    { id: 'uhf-guard', section: 'GUARD', title: 'Put UHF on GUARD', control: 'COMM 1 mode knob (AUDIO 1 panel)', action: 'Turn the {{COMM 1 mode knob|0}} to GD.', expect: 'UHF is tuned to 243.0 MHz, and the CNI page shows {{GRD|1}} under UHF. The transmit switch held aft now speaks on GUARD.', caution: 'GD does nothing while the C & I knob on the IFF panel is at BACK UP: use the GRD position on the UHF backup panel instead.', evidence: `${G} 65, 103, 254`, hints: ['audio.comm1-mode', 'ded.display@1'], panels: GUARD, do: { control: 'audio.comm1-mode', to: 'gd' }, after: ded('rad-cni-uhf-grd'), confirm: 'UHF on GUARD' },
    { id: 'uhf-normal', section: 'GUARD', title: 'Return UHF to its preset', control: 'COMM 1 mode knob', action: 'Turn the {{COMM 1 mode knob|0}} back to SQL.', expect: 'GRD goes and UHF is back on preset 6, with squelch on.', evidence: `${G} 65, 103`, hints: ['audio.comm1-mode'], panels: GUARD, do: { control: 'audio.comm1-mode', to: 'sql' }, after: ded('rad-cni-pre6') },
    { id: 'vhf-guard', section: 'GUARD', title: 'Put VHF on GUARD', control: 'COMM 2 mode knob (AUDIO 1 panel)', action: 'Turn the {{COMM 2 mode knob|0}} to GD.', expect: 'VHF is tuned to 121.5 MHz, and the CNI page shows {{GRD|1}} under VHF.', evidence: `${G} 66, 103`, hints: ['audio.comm2-mode', 'ded.display@3'], panels: GUARD, do: { control: 'audio.comm2-mode', to: 'gd' }, after: ded('rad-cni-vhf-grd'), confirm: 'VHF on GUARD' },
    { id: 'vhf-page', section: 'GUARD', title: 'See the VHF page in GUARD', control: 'ICP COM 2 button', action: 'Press {{COM 2|0}}.', expect: 'The page reads {{AM GUARD|1}}. The ICP cannot retune the VHF radio while the knob is at GD.', evidence: `${G} 256`, hints: ['icp.com2', 'ded.display'], panels: GUARD, do: { control: 'icp.com2', to: 'in' }, after: ded('rad-vhf-guard'), confirm: 'AM GUARD shown' },
    { id: 'vhf-normal', section: 'GUARD', title: 'Return VHF to its frequency', control: 'COMM 2 mode knob, ICP COM 2', action: 'Turn the {{COMM 2 mode knob|0}} back to SQL and press {{COM 2|1}} again.', expect: 'The CNI page, with VHF on 147.25 and UHF on preset 6.', evidence: `${G} 66, 104`, hints: ['audio.comm2-mode', 'icp.com2'], panels: GUARD, do: { control: 'audio.comm2-mode', to: 'sql' }, also: [{ control: 'icp.com2', to: 'in' }], after: ded('rad-cni-pre6') },
  ],
};

const backup: AircraftProcedure = {
  ...base('radio-backup'),
  title: 'F-16C — UHF backup panel',
  objective: 'With the upfront controls unusable, take the UHF radio on the backup panel and tune a preset, a manual frequency and GUARD.',
  intro: 'Scenario: airborne, and the [ICP](term:icp) has stopped tuning the radios. The UHF radio is powered, and preset 6 holds the tanker on 360.40. You need the tanker, then approach on 251.10. These frequencies are made up. The panels beside the steps are a teaching simulation, not connected to DCS.',
  description: 'Illustrated DCS F-16C UHF backup control panel: C & I to BACK UP, tune a preset and a manual frequency, and select GUARD.',
  complete: 'UHF radio handled from the backup panel',
  summary: [
    'C & I to BACK UP gives the UHF radio to the backup panel. On battery power alone it has it whatever the knob says.',
    'PRESET mode follows the CHAN knob; hold STATUS to see the frequency you are on.',
    'MNL mode takes the frequency from the knobs; GRD mode tunes 243.0 MHz.',
    'There is no backup control for VHF.',
    'Set the panel up before combat: if main power fails, the radio takes whatever it is set to.',
  ],
  sources: 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026): upfront controls and BACKUP page pp. 253–254; communications management p. 252; UHF backup control panel and tuning pp. 260–262; CNI status p. 103.',
  initial: { 'audio.comm1-vol': 'v4', 'uhf.function': 'main', 'uhf.mode': 'preset', 'uhf.chan': '1', 'uhf.freq-1': '3', 'uhf.freq-2': '3', 'uhf.freq-3': '0', 'uhf.freq-4': '5', 'uhf.freq-5': '00' },
  steps: [
    { id: 'c-and-i', section: 'Take the radio', title: 'Select BACK UP', control: 'C & I knob (IFF panel)', action: 'Turn the {{C & I knob|0}} to BACK UP.', expect: 'The UHF radio now follows the backup panel, which is set to preset 1. The CNI page shows {{BUP|1}} under UHF and VHF, and for the IFF.', caution: 'VHF stays powered but cannot be controlled in this mode.', evidence: `${G} 103–104, 253`, hints: ['iff.c-and-i', 'ded.display@1'], panels: ['iff', 'ded'], show: { ...ded('rad-cni'), 'uhf.chan-display': '01', ...freq('330.500') }, do: { control: 'iff.c-and-i', to: 'backup' }, after: ded('rad-cni-bup') },
    { id: 'function', section: 'Take the radio', title: 'Select BOTH', control: 'Function knob', action: 'Turn the {{function knob|0}} to BOTH.', expect: 'The radio works on the selected preset and also listens to 243.0 MHz.', caution: 'OFF would remove power from the UHF radio itself while the C & I knob is at BACK UP.', evidence: `${G} 260–262`, hints: ['uhf.function'], panels: PANEL, do: { control: 'uhf.function', to: 'both' } },
    { id: 'chan', section: 'Tune a preset', title: 'Select channel 6', control: 'CHAN knob', action: 'With the {{mode knob|0}} at PRESET, turn the {{CHAN knob|1}} until the {{CHAN display|2}} reads 06.', expect: 'The radio is on preset 6. The frequency display still shows what the manual knobs are set to, not what you are tuned to.', evidence: `${G} 260–262`, hints: ['uhf.mode', 'uhf.chan', 'uhf.chan-display'], panels: PANEL, do: { control: 'uhf.chan', to: '6' }, passing: Object.fromEntries([2, 3, 4, 5, 6].map(n => [String(n), { 'uhf.chan-display': `0${n}` }])), after: ded('rad-cni-bup-6') },
    { id: 'status', section: 'Tune a preset', title: 'Check the frequency', control: 'STATUS button', action: 'Press and hold {{STATUS|0}}, read the {{frequency display|1}}, then let go.', expect: '360.400 shows while the button is held: preset 6 is the tanker.', evidence: `${G} 261–262`, hints: ['uhf.status', 'uhf.freq-display'], panels: PANEL, do: { control: 'uhf.status', to: 'in', on: 'release' }, held: freq('360.400'), confirm: 'Preset 6 is 360.400' },
    { id: 'ded-bup', section: 'Tune a preset', title: 'See it on the DED', control: 'ICP COM 1 button', action: 'If the DED still works, press {{COM 1|0}}.', expect: 'The UHF page is in its {{BACKUP|1}} format, with channel 6 and 360.40. It only reports: the ICP does nothing to the radio.', evidence: `${G} 254`, hints: ['icp.com1', 'ded.display'], panels: ['icp', 'ded'], do: { control: 'icp.com1', to: 'in' }, after: ded('rad-uhf-bup'), confirm: 'BACKUP, 6, 360.40' },
    { id: 'mnl', section: 'Set a manual frequency', title: 'Select MNL', control: 'Mode knob', action: 'Turn the {{mode knob|0}} to MNL.', expect: 'The {{CHAN display|1}} goes blank and the radio takes the frequency in the {{frequency display|2}}, 330.500.', evidence: `${G} 260–262`, hints: ['uhf.mode', 'uhf.chan-display', 'uhf.freq-display'], panels: PANEL, do: { control: 'uhf.mode', to: 'mnl' }, after: { 'uhf.chan-display': 'off' } },
    digit('first', 'Set the first digit to 2', 'uhf.freq-1', '2', { '2': '230.500' }, 'Turn the {{A-3-2 knob|0}}, at the left, to 2.', 'The {{display|1}} reads 230.500. The first digit can only be 2 or 3; A is the anti-jam setting, which does nothing in DCS.', '260–262'),
    digit('second', 'Set the second digit to 5', 'uhf.freq-2', '5', { '4': '240.500', '5': '250.500' }, 'Turn the {{second knob|0}} to 5.', 'The {{display|1}} reads 250.500.'),
    digit('third', 'Set the third digit to 1', 'uhf.freq-3', '1', { '1': '251.500' }, 'Turn the {{third knob|0}} to 1.', 'The {{display|1}} reads 251.500.'),
    digit('fourth', 'Set the fourth digit to 1', 'uhf.freq-4', '1', { '4': '251.400', '3': '251.300', '2': '251.200', '1': '251.100' }, 'Turn the {{fourth knob|0}} down to 1. The right-hand knob stays at 00.', 'The {{display|1}} reads 251.100 and the radio is on approach’s frequency.'),
    { id: 'grd', section: 'GUARD', title: 'Select GRD', control: 'Mode knob', action: 'Turn the {{mode knob|0}} to GRD, past PRESET.', expect: 'The radio is on 243.0 MHz for a distress call, whatever the channel and frequency knobs say.', caution: 'On the backup panel use this, not GD on the COMM 1 mode knob, which does nothing while the C & I knob is at BACK UP.', evidence: `${G} 65, 261`, hints: ['uhf.mode'], panels: PANEL, do: { control: 'uhf.mode', to: 'grd' }, passing: { preset: { 'uhf.chan-display': '06' }, grd: { 'uhf.chan-display': 'off' } } },
    { id: 'grd-status', section: 'GUARD', title: 'Check GUARD', control: 'STATUS button', action: 'Press and hold {{STATUS|0}}, read the {{frequency display|1}}, then let go.', expect: '243.000 while the button is held.', evidence: `${G} 260–261`, hints: ['uhf.status', 'uhf.freq-display'], panels: PANEL, do: { control: 'uhf.status', to: 'in', on: 'release' }, held: freq('243.000'), confirm: 'On 243.000' },
    { id: 'restore', section: 'Leave it ready', title: 'Return to PRESET', control: 'Mode knob', action: 'Turn the {{mode knob|0}} back to PRESET.', expect: 'The radio is on preset 6 again and the {{CHAN display|1}} reads 06.', evidence: `${G} 252, 261`, hints: ['uhf.mode', 'uhf.chan-display'], panels: PANEL, do: { control: 'uhf.mode', to: 'preset' }, after: { 'uhf.chan-display': '06' }, confirm: 'Tanker preset selected' },
  ],
};

export const radioProcedures: AircraftProcedure[] = [tuning, presets, backup];
