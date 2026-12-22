import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as nodeModule from 'node:module';

const skip = !nodeModule.registerHooks;
nodeModule.registerHooks?.({ resolve: (specifier, context, next) => { try { return next(specifier, context); } catch (error) { if (!specifier.startsWith('.')) throw error; return next(`${specifier}.ts`, context); } } });
const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('Bullseye is a Navigation procedure run by the HTS engine', async () => {
  const [menu, route] = await Promise.all([read('src/data/manual-menu.ts'), read('src/pages/manual/aircraft-procedures/[airframe]/[procedure].astro')]);
  assert.match(menu, /proc\('bullseye', 'Bullseye'\)/);
  assert.match(route, /config\.model === 'bullseye'/);
});

test('every HSD and DED page the steps use exists, and the text reads the scene', { skip }, async () => {
  const { bullseyeProcedure } = await import('../src/data/aircraft-procedures-bullseye.ts');
  const { hsdPages, HSD_BULL, bearingRange } = await import('../src/data/cockpit/f16c/mfd-hsd.ts');
  const { ded } = await import('../src/data/cockpit/f16c/ded.ts');
  const script = await read('src/scripts/procedure-hts.ts');
  const scene = script.slice(script.indexOf('  bullseye: {')).split("'hsd-route'")[0];
  const hsd = hsdPages.map(p => p.id), dedIds = ded.placements.flatMap(p => p.display?.pages ?? []).map(p => p.id);
  for (const [, id] of scene.matchAll(/(?:mfd|on|free|done): '(hsd-[a-z-]+)'/g)) assert.ok(hsd.includes(id), id);
  for (const [, id] of scene.matchAll(/ded: '([a-z0-9-]+)'/g)) assert.ok(dedIds.includes(id), id);
  for (const [p, brg, nm] of [[HSD_BULL.jet, 230, 31], [HSD_BULL.call, 135, 22]]) {
    const read = bearingRange(HSD_BULL.bull, p);
    assert.equal(Math.round(read.brg), brg);
    assert.equal(Math.round(read.nm), nm);
  }
  assert.match(bullseyeProcedure.steps.find(s => s.id === 'own').expect, /230 031/);
  assert.match(bullseyeProcedure.steps.find(s => s.id === 'slew').expect, /135 22/);
});
