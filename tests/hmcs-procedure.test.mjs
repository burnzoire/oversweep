import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AIR, GROUND_MARK, between, blanked, helmetPage, project } from '../src/data/cockpit/f16c/helmet.ts';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const data = read('src/data/aircraft-procedures-hmcs.ts');
const script = read('src/scripts/procedure-hts.ts');
const scenarios = script.slice(script.indexOf('const hmcsLock: Scenario'), script.indexOf('const gunStart'));
const on = { head: [24, 2], on: true, mode: 'DGFT', ellipse: false, locked: true, cue: 'none' };
const words = page => page.words.map(w => w.t);

test('both procedures have a scenario, a model dispatch and a menu entry', () => {
  for (const model of ['hmcs-lock', 'hmcs-mark']) assert.ok(script.includes(`'${model}': hmcs`), model);
  assert.ok(read('src/pages/manual/aircraft-procedures/[airframe]/[procedure].astro').includes("config.model.startsWith('hmcs-')"));
  const menu = read('src/data/manual-menu.ts');
  for (const slug of ['hmcs-radar-lock', 'hmcs-markpoint']) assert.ok(menu.includes(`proc('${slug}')`), slug);
});

test('every step a scenario turns the head on exists', () => {
  const steps = new Set([...data.matchAll(/id: '([a-z-]+)', section/g)].map(m => m[1]));
  const named = [...scenarios.matchAll(/step: '([a-z-]+)'/g)].map(m => m[1]);
  assert.equal(named.length, 3);
  for (const id of named) assert.ok(steps.has(id), id);
});

test('a direction under the aiming cross projects to the middle of the view', () => {
  const [x, y] = project(AIR.target, AIR.target);
  assert.ok(Math.hypot(x, y) < 1e-6);
  assert.equal(project([180, 0], [0, 0]), undefined);
  assert.ok(Math.abs(between([0, 0], [90, 0]) - 90) < 1e-6);
});

test('the visor blanks through the HUD and inside the cockpit, not on either target', () => {
  assert.ok(blanked([0, 0]));
  assert.ok(blanked([0, -30]));
  assert.ok(blanked([90, -45]));
  for (const dir of [AIR.target, GROUND_MARK.target, [24, 2], [17, 3]]) assert.ok(!blanked(dir), String(dir));
  assert.deepEqual(helmetPage(AIR, { ...on, head: [0, 0] }).words, []);
});

test('the steerpoint readout has three digits either side', () => {
  assert.ok(words(helmetPage(GROUND_MARK, { ...on, head: GROUND_MARK.target, locked: false, steerpoint: 26 })).includes('003>026'));
});

test('a lock reads the range in hundreds of feet and boxes the target when it is in view', () => {
  const seen = words(helmetPage(AIR, { ...on, head: AIR.target }));
  assert.ok(seen.includes('F 030'));
  assert.ok(seen.includes('28'));
  const away = words(helmetPage(AIR, on));
  assert.ok(away.includes('F 030'));
  assert.ok(!away.includes('28'));
});
