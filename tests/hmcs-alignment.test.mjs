import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as nodeModule from 'node:module';

const skip = !nodeModule.registerHooks;
nodeModule.registerHooks?.({ resolve: (specifier, context, next) => { try { return next(specifier, context); } catch (error) { if (!specifier.startsWith('.')) throw error; return next(`${specifier}.ts`, context); } } });
const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('HMCS alignment is in the menu and run by the HTS engine', async () => {
  const [menu, route] = await Promise.all([read('src/data/manual-menu.ts'), read('src/pages/manual/aircraft-procedures/[airframe]/[procedure].astro')]);
  assert.match(menu, /proc\('hmcs-alignment', 'HMCS alignment'\)/);
  assert.match(route, /config\.model === 'hmcs-alignment'/);
});

test('every view and DED page the alignment uses exists', { skip }, async () => {
  const { hmcsView } = await import('../src/data/cockpit/f16c/hmcs-view.ts');
  const { ded } = await import('../src/data/cockpit/f16c/ded.ts');
  const script = await read('src/scripts/procedure-hts.ts');
  const scene = script.slice(script.indexOf('const hmcsAlignment = ')).split('const helmetStart')[0];
  const pages = spec => [...spec.controls, ...spec.indicators].flatMap(c => c.pages ?? []).map(p => p.id);
  const views = pages(hmcsView), deds = pages(ded);
  for (const [, id] of scene.matchAll(/'(hv-align-[a-z-]+)'/g)) assert.ok(views.includes(id), id);
  for (const [, id] of scene.matchAll(/ded: '(hmcs-[a-z-]+)'/g)) assert.ok(deds.includes(id), id);
});
