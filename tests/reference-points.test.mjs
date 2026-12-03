import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as nodeModule from 'node:module';

const skip = !nodeModule.registerHooks;
// The site's own imports leave off the .ts the bundler adds.
nodeModule.registerHooks?.({ resolve: (specifier, context, next) => { try { return next(specifier, context); } catch (error) { if (!specifier.startsWith('.')) throw error; return next(`${specifier}.ts`, context); } } });
const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('reference points: an article in Navigation, parent of the plan entry procedure', async () => {
  const [menu, page, script, route] = await Promise.all([
    read('src/data/manual-menu.ts'), read('src/pages/manual/aircraft-procedures/f-16c/navigation/reference-points/index.astro'),
    read('src/scripts/procedure-hts.ts'), read('src/pages/manual/aircraft-procedures/[airframe]/[procedure].astro'),
  ]);
  assert.match(menu, /nav-reference-points'[^\n]*proc\('attack-plan'\)[^\n]*navigation\/reference-points\/[^\n]*article: true/);
  assert.ok(page.includes('<ReferenceViews />') && page.includes("proc('unguided-popup')"));
  assert.ok(script.includes("'attack-plan': {"));
  assert.match(route, /config\.model === 'attack-plan'/);
});

test('the plan is typed in by its own procedure, and the pop-up only flies it', { skip }, async () => {
  const { attackPlanProcedure } = await import('../src/data/aircraft-procedures-attack-plan.ts');
  const { unguidedProcedures } = await import('../src/data/aircraft-procedures-unguided.ts');
  const popup = unguidedProcedures.find(p => p.slug === 'unguided-popup');
  const ids = attackPlanProcedure.steps.map(s => s.id);
  assert.deepEqual([ids[0], ...ids.slice(-4)], ['brief', 'ded-rtn', 'a-g', 'sub-mode', 'check']);
  for (const id of ['oa-rng-type', 'vrp-on', 'pup-on']) assert.ok(ids.includes(id), id);
  assert.ok(popup.steps.every(s => !s.type && !/^(dest|oa|vrp-(?!look)|pup|ded)/.test(s.id)), 'no data entry in the pop-up');
  assert.ok(popup.intro.includes('(procedure:attack-plan)'));
});

test('every DED page the entry steps open and every HSD page the views use exists', { skip }, async () => {
  const { attackPlanProcedure } = await import('../src/data/aircraft-procedures-attack-plan.ts');
  const { ded } = await import('../src/data/cockpit/f16c/ded.ts');
  const { hsdPages } = await import('../src/data/cockpit/f16c/mfd-hsd.ts');
  const dedPages = ded.placements.flatMap(p => p.display?.pages ?? []).map(p => p.id);
  for (const step of attackPlanProcedure.steps) for (const id of step.type?.pages ?? []) assert.ok(dedPages.includes(id), id);
  const views = await read('src/components/cockpit/ReferenceViews.astro');
  for (const [, id] of views.matchAll(/ded: '([a-z0-9-]+)'/g)) assert.ok(dedPages.includes(id), id);
  for (const [id] of views.matchAll(/hsd-ref-[a-z]+/g)) assert.ok(hsdPages.some(p => p.id === id), id);
});

test('the study view shows all four symbols apart, where the steps’ highlights point', { skip }, async () => {
  const { studySymbols } = await import('../src/scripts/procedure-strike.ts');
  const { STUDY_SPOTS } = await import('../src/data/aircraft-procedures-attack-plan.ts');
  const symbols = studySymbols(), at = Object.keys(STUDY_SPOTS).map(k => {
    const [az, down] = symbols[k];
    assert.ok(Math.abs(az) < 10 && down > -3 && down < 13.5, `${k} is on the glass`);
    const px = [575 + az * 25.9, 52.4 + down * 25.9];
    assert.ok(Math.hypot(px[0] - STUDY_SPOTS[k][0], px[1] - STUDY_SPOTS[k][1]) < 2, `${k} highlight at ${px.map(Math.round)}`);
    return px;
  });
  at.forEach((p, i) => at.slice(i + 1).forEach(q => assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) > 24, 'symbols stand apart')));
});

test('the VRP view is on the target steerpoint and the VIP view on the initial point', { skip }, async () => {
  const { studyView } = await import('../src/scripts/procedure-strike.ts');
  assert.deepEqual([studyView(false).r['hud.steerpoint'], studyView(false).x['hud.master-mode']], [4, 'vrpcrp']);
  assert.deepEqual([studyView(true).r['hud.steerpoint'], studyView(true).x['hud.master-mode']], [3, 'vipcrp']);
});

test('overhead, the jet is on the reference point with the time to the target', { skip }, async () => {
  const { overflyFrame } = await import('../src/scripts/procedure-strike.ts');
  const { r } = overflyFrame(false);
  assert.deepEqual([r['sg.x'], r['sg.y'], r['sg.hdg'], r['hud.ttg']], [0, -25500, 0, 31]);
});

test('two roads cross at the planned reference point', { skip }, async () => {
  const { roads } = await import('../src/data/cockpit/f16c/strike-ground.ts');
  assert.equal(roads.filter(r => r.pts.some(([x, y]) => x === 0 && y === -25500)).length, 2);
});

test('the pop-up and toss draw the reference point diamond on the run-in, where the highlight points', { skip }, async () => {
  const { popup, toss } = await import('../src/scripts/procedure-strike.ts');
  for (const [name, at, spot] of [['pop-up', popup.symbols(-16, false).rp, [611, 186]], ['toss', toss.symbols(-10).rp, [578, 246]]]) {
    const px = [575 + at[0] * 25.9, 52.4 + at[1] * 25.9];
    assert.ok(Math.hypot(px[0] - spot[0], px[1] - spot[1]) < 3, `${name} diamond at ${px.map(Math.round)}`);
  }
});

test('the pop-up flies over the reference point, then asks for the HUD as SOI before designating', { skip }, async () => {
  const { popup } = await import('../src/scripts/procedure-strike.ts');
  const { unguidedProcedures } = await import('../src/data/aircraft-procedures-unguided.ts');
  const { r } = popup.frame(popup.rp, false);
  assert.ok(Math.hypot(r['sg.x'], r['sg.y'] + 25500) < 5, `overhead at ${r['sg.x']}, ${r['sg.y']}`);
  const steps = unguidedProcedures.find(p => p.slug === 'unguided-popup').steps;
  const at = steps.findIndex(s => s.id === 'rp-overfly');
  assert.equal(steps[at - 1].id, 'to-rp');
  assert.match(steps[at].action, /SOI.*DMS forward.*TMS forward/);
});
