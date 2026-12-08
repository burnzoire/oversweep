import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const data = read('src/data/aircraft-procedures-jsow.ts');
const pages = read('src/data/cockpit/f16c/mfd-sms-jsow.ts');

test('the JSOW scenario shows only SMS pages that exist', () => {
  const used = new Set([...(read('src/scripts/procedure-hts.ts') + data).matchAll(/'(sms-js-[a-z0-9-]+)'/g)].map(m => m[1]));
  assert.ok(used.size >= 12);
  for (const id of used) assert.ok(pages.includes(`'${id}'`), id);
});

test('typing the spacing presses the buttons beside 5, 0, 0 and ENTR', () => {
  assert.match(data, /keys: \['left-mfd\.osb-16', 'left-mfd\.osb-10', 'left-mfd\.osb-10', 'left-mfd\.osb-2'\]/);
});

test('the held release goes as the target comes into the launch zone', () => {
  const flight = read('src/scripts/procedure-jsow.ts');
  const [, hold, rel] = flight.match(/JSOW_T = \{ hold: ([\d.]+), rel: ([\d.]+) \}/).map(Number);
  const [, start] = flight.match(/sitePath = run\(SITE, -(\d+) \* NM/).map(Number);
  const [, speed] = flight.match(/SPEED = (\d+)/).map(Number);
  const [, max] = flight.match(/max: (\d+), label: 'JIZ'/).map(Number);
  const range = t => start - (speed * t) / 6076.12;
  assert.equal(rel - hold, 10);
  assert.ok(range(hold) > max, `held at ${range(hold)} NM, outside the zone`);
  assert.ok(Math.abs(range(rel) - max) < 0.5, `released at ${range(rel)} NM`);
  assert.ok(rel < 80, 'the flight model runs for 80 s');
});

test('releasing in range is a short hold, followed by the wing drop and trim', () => {
  assert.match(data, /id: 'release2'[\s\S]*?hold: 800, early: /);
  assert.match(data, /id: 'wing'[\s\S]*?id: 'trim'[\s\S]*?stick\.trim-lr', to: 'left'/);
});
