import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as nodeModule from 'node:module';

const skip = !nodeModule.registerHooks;
nodeModule.registerHooks?.({ resolve: (specifier, context, next) => { try { return next(specifier, context); } catch (error) { if (!specifier.startsWith('.')) throw error; return next(`${specifier}.ts`, context); } } });
const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('selective jettison and ACM are in the menu and run by the HTS engine', async () => {
  const [menu, route] = await Promise.all([read('src/data/manual-menu.ts'), read('src/pages/manual/aircraft-procedures/[airframe]/[procedure].astro')]);
  for (const slug of ['selective-jettison', 'radar-acm']) {
    assert.match(menu, new RegExp(`proc\\('${slug}'`));
    assert.match(route, new RegExp(`config\\.model === '${slug}'`));
  }
});

test('every MFD page the two scenarios use exists', { skip }, async () => {
  const { f16cCockpit, builtPanels } = await import('../src/data/cockpit/f16c/index.ts');
  const spec = builtPanels(f16cCockpit).find(b => b.spec.id === 'left-mfd').spec;
  const pages = new Set(spec.indicators.find(i => i.id === 'display').pages.map(p => p.id));
  const script = await read('src/scripts/procedure-hts.ts');
  for (const [, id] of script.matchAll(/'(sms-(?:sj|inv)[a-z0-9-]*|acm-norad(?:-not-soi)?)'/g)) assert.ok(pages.has(id), id);
  for (const sub of ['20', '60', 'bore', 'slew']) for (const id of [`acm-${sub}`, `acm-stt-${sub}`]) assert.ok(pages.has(id), id);
});

test('every indicator page the HTS engine names literally exists', { skip }, async () => {
  const { f16cCockpit, builtPanels } = await import('../src/data/cockpit/f16c/index.ts');
  const pages = new Map(builtPanels(f16cCockpit).flatMap(b => b.spec.indicators.filter(i => i.pages).map(i => [`${b.spec.id}.${i.id}`, new Set(i.pages.map(p => p.id))])));
  const script = await read('src/scripts/procedure-hts.ts');
  const named = [...script.matchAll(/'([a-z0-9-]+\.[a-z0-9-]+)': (?:\w+ \? '([^']+)' : )?'([^']+)'/g)].flatMap(m => [m[2], m[3]].filter(Boolean).map(id => [m[1], id])).filter(([ref]) => pages.has(ref));
  assert.ok(named.some(([ref]) => ref === 'hud.declutter'));
  for (const [ref, id] of named) assert.ok(pages.get(ref).has(id), `${ref}: ${id}`);
});
