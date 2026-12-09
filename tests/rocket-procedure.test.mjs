import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const data = read('src/data/aircraft-procedures-rockets.ts');
const script = read('src/scripts/procedure-hts.ts');
const scenario = script.slice(script.indexOf("'rockets-ccip': {"), script.indexOf("'cbu87-ccip': {"));

test('the rocket procedure has a scenario, a model dispatch and a menu entry', () => {
  assert.ok(scenario.length > 0);
  assert.ok(read('src/pages/manual/aircraft-procedures/[airframe]/[procedure].astro').includes("config.model === 'rockets-ccip'"));
  assert.ok(read('src/data/manual-menu.ts').includes("proc('rockets-ccip')"));
});

test('the rocket scenario shows only SMS pages that exist', () => {
  const pages = read('src/data/cockpit/f16c/mfd-sms-rocket.ts');
  const used = new Set([...scenario.matchAll(/'(sms-rk-[a-z]+)'/g)].map(m => m[1]));
  assert.equal(used.size, 5);
  for (const id of used) assert.ok(pages.includes(`'${id}':`), id);
});

test('every step the scenario changes the panels on exists', () => {
  const steps = new Set([...data.matchAll(/\{ id: '([a-z-]+)', section/g)].map(m => m[1]));
  const named = [...scenario.matchAll(/(?:^ {6}'?([a-z-]+)'?: (?:flown\(|\{)|span\('([a-z-]+)')/gm)].map(m => m[1] ?? m[2]);
  assert.ok(named.length >= 7);
  for (const id of named) assert.ok(steps.has(id), id);
});

test('the in-range cue is drawn, and boxed for its hint, only in range', { skip: !process.features?.typescript }, async () => {
  const { rocketCue } = await import('../src/data/cockpit/f16c/hud.ts');
  const names = inRange => rocketCue({ id: 'x', pip: 40, inRange }).marks.map(([name]) => name);
  assert.deepEqual(names(false), ['pipper']);
  assert.deepEqual(names(true), ['pipper', 'inrange']);
});
