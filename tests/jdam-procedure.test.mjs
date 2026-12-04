import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = async path => (await readFile(new URL(`../${path}`, import.meta.url), 'utf8')).replace(/\r\n/g, '\n');

test('each JDAM release is consented, then runs only while the button is held, with no button to skip it', async () => {
  const data = await read('src/data/aircraft-procedures-jdam.ts'), script = await read('src/scripts/procedure-hts.ts');
  const steps = data.slice(data.indexOf('  steps: ['));
  const order = ["range('range')", "consent('consent')", "release('release'", "id: 'vis'", "id: 'slew'", "id: 'designate'", "range('vis-range')", "consent('vis-consent')", "release('vis-release'", "id: 'safe'"].map(s => steps.indexOf(s));
  assert.ok(order.every((at, i) => at >= 0 && (!i || at > order[i - 1])), `step order ${order}`);
  const release = data.slice(data.indexOf('const release ='), data.indexOf('const consent ='));
  assert.doesNotMatch(release, /confirm:/);
  assert.match(script, /hold: HOLD_RELEASE\.hold, holdPrompt: [^\n]*hung store[^\n]*advance: true \}/);
});

test('the JDAM HUD cue pages are listed on the HUD panel, or they are never drawn', async () => {
  const hud = await read('src/data/cockpit/f16c/hud.ts');
  assert.match(hud, /harmCues\.pages\.push\(\.\.\.JDAM_CUES\)/);
  assert.match(hud, /\.\.\.JDAM_CUES\.map\(c => \(\{ id: c\.id/);
});

test('in VIS the steering line and launch zone wait for designation', async () => {
  const flown = await read('src/scripts/procedure-jdam.ts'), script = await read('src/scripts/procedure-hts.ts');
  assert.match(flown, /const boxAt = [^\n]*\n?[^\n]*undesignated: true/);
  assert.match(script, /designate: flown\(jdamVis\.frame\(0\)\)/);
});

test('every JDAM SMS page the scenario names exists', async () => {
  const script = await read('src/scripts/procedure-hts.ts'), sms = await read('src/data/cockpit/f16c/mfd-sms-jdam.ts');
  const named = new Set(script.match(/sms-jd-[a-z-]+/g));
  assert.ok(named.size >= 8);
  for (const id of named) assert.ok(sms.includes(`'${id}':`), id);
});
