import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as nodeModule from 'node:module';

const skip = !nodeModule.registerHooks;
nodeModule.registerHooks?.({ resolve: (specifier, context, next) => { try { return next(specifier, context); } catch (error) { if (!specifier.startsWith('.')) throw error; return next(`${specifier}.ts`, context); } } });
const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const MODELS = ['fcr-gm', 'fcr-gmt', 'fcr-sea'];

test('the ground radar procedures sit in the Radar group and run on the HTS engine', async () => {
  const [menu, script, route] = await Promise.all([read('src/data/manual-menu.ts'), read('src/scripts/procedure-hts.ts'), read('src/pages/manual/aircraft-procedures/[airframe]/[procedure].astro')]);
  for (const slug of ['radar-ground-map', 'radar-gmt', 'radar-sea']) assert.ok(menu.includes(`proc('${slug}')`), slug);
  for (const m of MODELS) {
    assert.ok(script.includes(`'${m}': {`), m);
    assert.ok(route.includes(`'${m}'`), m);
  }
});

test('every radar page the steps use exists', { skip }, async () => {
  const { groundRadarProcedures } = await import('../src/data/aircraft-procedures-ground-radar.ts');
  const { GM_STATES } = await import('../src/data/cockpit/f16c/mfd-fcr-gm.ts');
  const script = await read('src/scripts/procedure-hts.ts');
  const block = script.slice(script.indexOf("'fcr-gm': {"), script.indexOf("'markpoint-tgp': {"));
  for (const [, id] of block.matchAll(/(?:left|on|free|done): '([a-z0-9-]+)'/g)) assert.ok(id in GM_STATES, id);
  assert.deepEqual(groundRadarProcedures.map(p => p.model), MODELS);
  for (const p of groundRadarProcedures) for (const s of p.steps) assert.ok(s.confirm, `${p.slug}/${s.id} has a confirm button`);
});

test('each slew target is within reach of its box', { skip }, async () => {
  const { GT_SLEW, GX_SLEW, SE_SLEW } = await import('../src/data/cockpit/f16c/mfd-fcr-gm.ts');
  for (const { start, target, reach, box: [x0, y0, x1, y1] } of [GX_SLEW, GT_SLEW, SE_SLEW]) {
    assert.ok(target[0] > x0 && target[0] < x1 && target[1] > y0 && target[1] < y1, `target ${target}`);
    assert.ok(Math.hypot(target[0] - start[0], target[1] - start[1]) > reach * 2, 'the slew has somewhere to go');
  }
});

test('Doppler beam sharpening is shown far enough off the nose to work', { skip }, async () => {
  const { BASE_TARGET, SCENES } = await import('../src/data/cockpit/f16c/gm-ground.ts');
  const { bearingRange } = await import('../src/data/cockpit/f16c/mfd-hsd.ts');
  const offNose = Math.abs(bearingRange(SCENES.strike.jet, BASE_TARGET).brg - SCENES.strike.heading);
  assert.ok(offNose > 15, `${offNose.toFixed(0)}° off the nose`);
});
