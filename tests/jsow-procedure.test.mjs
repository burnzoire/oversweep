import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = async path => (await readFile(new URL(`../${path}`, import.meta.url), 'utf8')).replace(/\r\n/g, '\n');

test('every JSOW SMS page the scenario names exists', async () => {
  const script = await read('src/scripts/procedure-hts.ts'), sms = await read('src/data/cockpit/f16c/mfd-sms-jsow.ts');
  const named = new Set(script.match(/sms-js-[a-z-]+/g));
  assert.ok(named.size >= 6);
  for (const id of named) assert.ok(sms.includes(`'${id}':`), id);
});

test('the JSOW release is a held button with no confirm', async () => {
  const data = await read('src/data/aircraft-procedures-jsow.ts');
  const release = data.slice(data.indexOf("{ id: 'release'"), data.indexOf("{ id: 'away'"));
  assert.match(release, /hold: 1000, early: /);
  assert.doesNotMatch(release, /confirm:/);
});

test('the JSOW run-in releases inside its launch zone and inside the flown path', async () => {
  const flown = await read('src/scripts/procedure-jdam.ts');
  const [, start, height, speed] = flown.match(/jsowPath = run\(PRE, -(\d+) \* NM, [\d.]+, (\d+), (\d+)\)/).map(Number);
  const [, rel] = flown.match(/JSOW_T = \{ range: \d+, rel: (\d+) \}/).map(Number);
  const [, min, max] = flown.match(/JSOW_DLZ = \{ scale: \d+, min: (\d+), max: (\d+)/).map(Number);
  const NM = 6076.12, slant = Math.hypot(start * NM - speed * rel, height) / NM;
  assert.ok(rel < 80, 'the flight model runs for 80 s');
  assert.ok(slant > min && slant < max, `released at ${slant} NM`);
});
