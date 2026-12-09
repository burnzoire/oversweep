import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = async path => (await readFile(new URL(`../${path}`, import.meta.url), 'utf8')).replace(/\r\n/g, '\n');

test('the first JDAM release is committed to short of range and played while held; the second is a one-second hold', async () => {
  const data = await read('src/data/aircraft-procedures-jdam.ts'), script = await read('src/scripts/procedure-hts.ts'), flown = await read('src/scripts/procedure-jdam.ts');
  const steps = data.slice(data.indexOf('  steps: ['));
  const order = ["id: 'range'", "id: 'hold'", "id: 'release'", "id: 'spot'", "id: 'vis'", "id: 'slew'", "id: 'designate'", "range('vis-range')", "release('vis-release'", "id: 'safe'"].map(s => steps.indexOf(s));
  assert.ok(order.every((at, i) => at >= 0 && (!i || at > order[i - 1])), `step order ${order}`);
  const helper = data.slice(data.indexOf('const release ='), data.indexOf('const range ='));
  assert.match(helper, /hold: 1000, early: /);
  assert.doesNotMatch(helper, /confirm:/);
  assert.match(script, /step: 'release', secs: \[0, JDAM_CUED\.rel - JDAM_CUED\.hold\]/);
  const [, hold, rel] = flown.match(/JDAM_CUED = \{ hold: ([\d.]+), rel: ([\d.]+) \}/).map(Number);
  const slant = t => Math.hypot(62000 - 760 * t, 8000) / 6076.12;
  const max = Number((await read('src/data/cockpit/f16c/hud.ts')).match(/JDAM_DLZ = \{ scale: 15, min: 2, max: ([\d.]+) \}/)[1]);
  assert.equal(rel - hold, 10);
  assert.ok(slant(hold) > max, 'held outside the zone');
  assert.ok(Math.abs(slant(rel) - max) < 0.1, `released at ${slant(rel)} NM`);
  assert.match(script, /'vis-release': flown\(jdamVis\.frame\(jdamVis\.tRel\)/);
});

test('the empty jet is moved to CAT I in the JDAM and CCIP bomb procedures', async () => {
  const jdam = await read('src/data/aircraft-procedures-jdam.ts'), unguided = await read('src/data/aircraft-procedures-unguided.ts');
  assert.equal(jdam.match(/\.\.\.emptyJet/g).length, 1);
  assert.equal(unguided.match(/\.\.\.emptyJet/g).length, 1);
  assert.match(unguided, /control: 'landing-gear\.stores-config', to: 'cat-1'/);
});

test('the gun is watched firing before it is slewed to', async () => {
  const script = await read('src/scripts/procedure-hts.ts');
  assert.match(script, /span\('spot', -9, 0, t => flown\(visBeforeFrame\(t\)\)/);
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
