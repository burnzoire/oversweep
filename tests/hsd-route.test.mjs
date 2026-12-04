import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as nodeModule from 'node:module';

const skip = !nodeModule.registerHooks;
nodeModule.registerHooks?.({ resolve: (specifier, context, next) => { try { return next(specifier, context); } catch (error) { if (!specifier.startsWith('.')) throw error; return next(`${specifier}.ts`, context); } } });
const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('HSD and route management is a procedure in the Navigation group, run by the HTS engine', async () => {
  const [menu, script, route] = await Promise.all([read('src/data/manual-menu.ts'), read('src/scripts/procedure-hts.ts'), read('src/pages/manual/aircraft-procedures/[airframe]/[procedure].astro')]);
  assert.match(menu, /proc\('hsd-route', 'HSD and route management'\)/);
  assert.ok(script.includes("'hsd-route': {"));
  assert.match(route, /config\.model === 'hsd-route'/);
  // The last step is a question: the engine must take its answers, and the step has no confirm button to fall back on.
  assert.ok(script.includes("closest<HTMLButtonElement>('[data-answer]')") && script.includes('ask.wrong') && script.includes('go(step + 1)'));
});

test('every HSD and DED page the route steps use exists, and the cross-check matches the scene', { skip }, async () => {
  const { hsdRouteProcedure } = await import('../src/data/aircraft-procedures-hsd-route.ts');
  const { hsdPages, NAV_PTS, bearingRange } = await import('../src/data/cockpit/f16c/mfd-hsd.ts');
  const { ded } = await import('../src/data/cockpit/f16c/ded.ts');
  const script = await read('src/scripts/procedure-hts.ts');
  const hsd = hsdPages.map(p => p.id), dedIds = ded.placements.flatMap(p => p.display?.pages ?? []).map(p => p.id);
  for (const id of new Set([...script.slice(script.indexOf("'hsd-route': {")).split("'markpoint-manual'")[0].matchAll(/mfd: '([a-z0-9-]+)'/g)].map(m => m[1]))) assert.ok(hsd.includes(id), id);
  for (const id of ['cni-2', 'cni-3']) assert.ok(dedIds.includes(id), id);
  assert.deepEqual(hsdRouteProcedure.steps.map(s => s.id), ['start', 'range-down', 'range-out', 'centre', 'depress', 'dcpl', 'cntl', 'nav1-off', 'nav1-on', 'rings-off', 'rings-on', 'back', 'sel-next', 'check']);
  // Steerpoint 3 is 40 NM on 285° from the jet at the origin: the innermost ring at 120 NM.
  const { nm, brg } = bearingRange([0, 0], NAV_PTS[3]);
  assert.ok(Math.abs(nm - 40) < 0.01 && Math.abs(brg - 285) < 0.01);
  const ask = hsdRouteProcedure.steps.at(-1).ask;
  assert.equal(ask.options[ask.answer], 'On the innermost ring, 40 NM out.');
});
