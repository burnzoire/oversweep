import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as nodeModule from 'node:module';

const skip = !nodeModule.registerHooks;
nodeModule.registerHooks?.({ resolve: (specifier, context, next) => { try { return next(specifier, context); } catch (error) { if (!specifier.startsWith('.')) throw error; return next(`${specifier}.ts`, context); } } });
const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const MODELS = ['fix-hud', 'fix-fcr', 'acal-ralt'];

test('the navigation update procedures sit in their own Navigation group and run on the HTS engine', async () => {
  const [menu, script, route] = await Promise.all([read('src/data/manual-menu.ts'), read('src/scripts/procedure-hts.ts'), read('src/pages/manual/aircraft-procedures/[airframe]/[procedure].astro')]);
  assert.match(menu, /group\('nav-updates', 'Navigation updates \(INS drift\)', \[\{ \.\.\.proc\('fix-hud'\)/);
  assert.doesNotMatch(menu, /INS drift: altitude calibration and fix/);
  for (const m of MODELS) {
    assert.ok(script.includes(`'${m}': {`), m);
    assert.ok(route.includes(`'${m}'`), m);
  }
});

test('every DED and radar page the steps use exists', { skip }, async () => {
  const { navUpdateProcedures } = await import('../src/data/aircraft-procedures-nav-update.ts');
  const { ded } = await import('../src/data/cockpit/f16c/ded.ts');
  const { GM_STATES } = await import('../src/data/cockpit/f16c/mfd-fcr-gm.ts');
  const script = await read('src/scripts/procedure-hts.ts');
  const dedIds = ded.placements.flatMap(p => p.display?.pages ?? []).map(p => p.id);
  const block = script.slice(script.indexOf("'fix-hud': {"), script.indexOf("'straight-in': straightScenario()"));
  for (const [, id] of block.matchAll(/ded: '([a-z0-9-]+)'/g)) assert.ok(dedIds.includes(id), id);
  for (const [, id] of block.matchAll(/left: '([a-z0-9-]+)'/g)) assert.ok(id in GM_STATES, id);
  assert.deepEqual(navUpdateProcedures.map(p => p.model), MODELS);
  for (const p of navUpdateProcedures) for (const s of p.steps) assert.ok(s.confirm, `${p.slug}/${s.id} has a confirm button`);
});

test('the drift matches the 0.67 NM delta, and the steerpoint distance goes from 5 to 4 NM', { skip }, async () => {
  const { FCR_DRIFT, FIX_DRIFT, JET, SPT, bearingRange } = await import('../src/data/cockpit/f16c/mfd-hsd.ts');
  assert.equal(Math.hypot(...FIX_DRIFT).toFixed(2), '0.67');
  assert.equal(Math.hypot(...FCR_DRIFT).toFixed(2), '0.67');
  assert.equal(Math.round(bearingRange(JET.start, FIX_DRIFT).nm), 5);
  assert.equal(Math.round(bearingRange(JET.start, SPT.mark).nm), 4);
  // MED accuracy: between 300 and 6,000 ft.
  const ft = Math.hypot(...FIX_DRIFT) * 6076.12;
  assert.ok(ft > 300 && ft < 6000);
});

test('the FIX and ACAL pages fit the 24-cell DED', { skip }, async () => {
  const { ded } = await import('../src/data/cockpit/f16c/ded.ts');
  const pages = ded.placements.flatMap(p => p.display?.pages ?? []).filter(p => /^(fix|acal)-/.test(p.id));
  assert.equal(pages.length, 10);
  for (const p of pages) for (const line of p.lines) assert.ok(line.replace(/[{}]/g, '').length <= 24, `${p.id}: ${line}`);
});
