import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as nodeModule from 'node:module';

const skip = !nodeModule.registerHooks;
nodeModule.registerHooks?.({ resolve: (specifier, context, next) => { try { return next(specifier, context); } catch (error) { if (!specifier.startsWith('.')) throw error; return next(`${specifier}.ts`, context); } } });
const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const MODELS = ['ins-align-norm', 'ins-align-inflight', 'ins-align-nogps'];

test('the INS alignment procedures and article are in the menu and run on the HTS engine', async () => {
  const [menu, script, route] = await Promise.all([read('src/data/manual-menu.ts'), read('src/scripts/procedure-hts.ts'), read('src/pages/manual/aircraft-procedures/[airframe]/[procedure].astro')]);
  assert.doesNotMatch(menu, /systems\/navigation-and-ins\//);
  assert.match(menu, /group\('nav-ins-alignment'.*article: true/);
  for (const m of MODELS) {
    assert.ok(script.includes(`'${m}': insAlign`), m);
    assert.ok(route.includes(`'${m}'`), m);
  }
});

test('every DED page the alignment steps use exists and fits the display', { skip }, async () => {
  const { insAlignProcedures } = await import('../src/data/aircraft-procedures-ins-align.ts');
  const { ded } = await import('../src/data/cockpit/f16c/ded.ts');
  const pages = ded.placements.flatMap(p => p.display?.pages ?? []);
  const ids = pages.map(p => p.id);
  const script = await read('src/scripts/procedure-hts.ts');
  const block = script.slice(script.indexOf('const insAlignNorm'), script.indexOf('const SCENARIOS'));
  for (const [, id] of block.matchAll(/(?:ded: |insFrame\()'([a-z0-9-]+)'/g)) assert.ok(ids.includes(id), id);
  for (const p of insAlignProcedures) for (const s of p.steps) for (const id of s.type?.pages ?? []) assert.ok(ids.includes(id), id);
  for (const p of pages.filter(p => p.id.startsWith('align-'))) for (const line of p.lines) assert.ok(line.replace(/[{}]/g, '').length <= 24, `${p.id}: ${line}`);
});

test('the typed entries spell the positions and heading the steps give', { skip }, async () => {
  const { insAlignProcedures } = await import('../src/data/aircraft-procedures-ins-align.ts');
  const typed = (slug, id) => insAlignProcedures.find(p => p.slug === slug).steps.find(s => s.id === id).type;
  const digits = t => t.keys.map(k => k.replace(/^icp\.(key-)?/, '')).join(' ');
  assert.equal(digits(typed('ins-align-norm', 'lat')), '2 3 7 0 0 1 entr');
  assert.equal(digits(typed('ins-align-norm', 'lng')), '6 0 3 5 2 5 6 entr');
  assert.equal(digits(typed('ins-align-nogps', 'heading')), '2 6 7 entr');
  for (const p of insAlignProcedures) for (const s of p.steps) if (s.type) assert.equal(s.type.keys.length, s.type.pages.length, `${p.slug}/${s.id}`);
});
