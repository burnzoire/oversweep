import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as nodeModule from 'node:module';

const skip = !nodeModule.registerHooks;
nodeModule.registerHooks?.({ resolve: (specifier, context, next) => { try { return next(specifier, context); } catch (error) { if (!specifier.startsWith('.')) throw error; return next(`${specifier}.ts`, context); } } });
const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('the autopilot procedure sits under Flight control system and runs on the HTS engine', async () => {
  const [menu, script, route] = await Promise.all([read('src/data/manual-menu.ts'), read('src/scripts/procedure-hts.ts'), read('src/pages/manual/aircraft-procedures/[airframe]/[procedure].astro')]);
  assert.match(menu, /group\('f16c-flcs', 'Flight control system', \[proc\('autopilot-modes'\)\]/);
  assert.match(script, /\n {2}autopilot: \{/);
  assert.ok(route.includes("config.model === 'autopilot'"));
});

test('the autopilot stays inside 30 degrees of bank and holds altitude in its turns', { skip }, async () => {
  const { LEGS, BANK_LIMIT } = await import('../src/data/cockpit/f16c/autopilot-motion.ts');
  for (const leg of [LEGS.heading, LEGS.steer2, LEGS.steer3]) {
    for (let t = 0; t <= leg.secs; t += 0.5) assert.ok(Math.abs(leg.at(t).roll) <= BANK_LIMIT);
    assert.equal(leg.end.alt, 20000);
    assert.equal(leg.end.roll, 0);
  }
});

test('the flight reaches the headings and altitudes the steps name', { skip }, async () => {
  const { LEGS, bearingTo } = await import('../src/data/cockpit/f16c/autopilot-motion.ts');
  assert.equal(LEGS.heading.end.hdg, 120);
  assert.equal(Math.round(LEGS.steer2.end.hdg / 5) * 5, 85);
  assert.equal(Math.round(LEGS.steer3.end.hdg / 5) * 5, 30);
  assert.ok(Math.abs(bearingTo(LEGS.steer3.end, 3).brg - LEGS.steer3.end.hdg) < 0.5);
  assert.equal(LEGS.holdBank.end.roll, 20);
  assert.ok(LEGS.climb.end.alt > 21000);
  assert.ok(Math.abs(LEGS.levelByHand.end.alt - 21700) < 100);
  assert.equal(LEGS.levelByHand.end.gamma, 0);
});

test('turns go the way the steps say', { skip }, async () => {
  const { LEGS, START, turnBy } = await import('../src/data/cockpit/f16c/autopilot-motion.ts');
  assert.ok(turnBy(START.hdg, LEGS.heading.end.hdg) > 0, 'right to 120');
  assert.ok(turnBy(LEGS.heading.end.hdg, LEGS.steer2.end.hdg) < 0, 'left to steerpoint 2');
  assert.ok(turnBy(LEGS.steer2.end.hdg, LEGS.steer3.end.hdg) < 0, 'left to steerpoint 3');
});

test('every step either takes a move, turns the knob, is confirmed or is flown with the paddle', { skip }, async () => {
  const { autopilotProcedure } = await import('../src/data/aircraft-procedures-autopilot.ts');
  const byHand = ['bank', 'raise', 'level'];
  for (const s of autopilotProcedure.steps) assert.ok(s.do || s.turn || s.confirm || byHand.includes(s.id), s.id);
});
