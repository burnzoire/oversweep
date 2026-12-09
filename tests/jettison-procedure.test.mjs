import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const data = read('src/data/aircraft-procedures-jettison.ts');
const script = read('src/scripts/procedure-hts.ts');
const scenario = script.slice(script.indexOf("'ordnance-jettison': {"), script.indexOf("'cbu87-ccip': {"));

test('the jettison procedure has a scenario, a model dispatch and a menu entry', () => {
  assert.ok(scenario.length > 0);
  assert.ok(read('src/pages/manual/aircraft-procedures/[airframe]/[procedure].astro').includes("config.model === 'ordnance-jettison'"));
  assert.ok(read('src/data/manual-menu.ts').includes("proc('emergency-jettison')"));
});

test('the scenario shows only SMS pages that exist', () => {
  const pages = read('src/data/cockpit/f16c/mfd-sms-ej.ts');
  for (const id of new Set([...scenario.matchAll(/'(sms-ej[a-z-]*)'/g)].map(m => m[1]))) assert.ok(pages.includes(`id: '${id}'`), id);
});

test('every step the scenario changes the panels on exists', () => {
  const steps = new Set([...data.matchAll(/\{ id: '([a-z-]+)', section/g)].map(m => m[1]));
  const named = [...scenario.matchAll(/^\s+(?:after: \{ |enter: \{ )([a-z-]+):/gm)].map(m => m[1]);
  assert.ok(named.length >= 2);
  for (const id of named) assert.ok(steps.has(id), id);
});

test('the emergency jettison step needs the one-second hold the guide gives', () => {
  assert.match(data, /do: \{ control: BUTTON, to: 'in', hold: 1000, early:/);
  assert.match(data, /BUTTON = 'landing-gear\.emer-jett'/);
});
