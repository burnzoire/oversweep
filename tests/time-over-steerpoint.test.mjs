import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as nodeModule from 'node:module';

const skip = !nodeModule.registerHooks;
nodeModule.registerHooks?.({ resolve: (specifier, context, next) => { try { return next(specifier, context); } catch (error) { if (!specifier.startsWith('.')) throw error; return next(`${specifier}.ts`, context); } } });
const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('Time over steerpoint is in the menu and run by the HTS engine', async () => {
  const [menu, route] = await Promise.all([read('src/data/manual-menu.ts'), read('src/pages/manual/aircraft-procedures/[airframe]/[procedure].astro')]);
  assert.match(menu, /proc\('time-over-steerpoint'/);
  assert.match(route, /config\.model === 'time-over-steerpoint'/);
});

test('every DED page the steps use exists', { skip }, async () => {
  const { ded } = await import('../src/data/cockpit/f16c/ded.ts');
  const { tosProcedure } = await import('../src/data/aircraft-procedures-tos.ts');
  const ids = new Set(ded.placements.flatMap(p => p.display?.pages ?? []).map(p => p.id));
  const script = await read('src/scripts/procedure-hts.ts');
  const scene = script.slice(script.indexOf('const timeOverSteerpoint = ')).split('const helmetStart')[0];
  const used = [...scene.matchAll(/'((?:tos|crus)-[a-z0-9-]+)'/g)].map(m => m[1]).concat(tosProcedure.steps.flatMap(s => s.type?.pages ?? []));
  assert.ok(used.length > 10);
  for (const id of used) assert.ok(ids.has(id), id);
});
