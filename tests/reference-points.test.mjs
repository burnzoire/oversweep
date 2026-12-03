import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as nodeModule from 'node:module';

const skip = !nodeModule.registerHooks;
// The site's own imports leave off the .ts the bundler adds.
nodeModule.registerHooks?.({ resolve: (specifier, context, next) => { try { return next(specifier, context); } catch (error) { if (!specifier.startsWith('.')) throw error; return next(`${specifier}.ts`, context); } } });
const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('reference points: its own model, a place under Navigation and a sketch', async () => {
  const [data, script, menu, page] = await Promise.all([
    read('src/data/aircraft-procedures-reference.ts'), read('src/scripts/procedure-hts.ts'), read('src/data/manual-menu.ts'), read('src/pages/manual/aircraft-procedures/[airframe]/[procedure].astro'),
  ]);
  assert.match(data, /model: 'reference-points'/);
  assert.ok(script.includes("'reference-points': {"));
  assert.ok(menu.includes("proc('reference-points'"));
  assert.ok(page.includes("config.model === 'reference-points'") && page.includes('<ReferenceSketch />'));
});

test('the study view shows all four symbols apart, where the steps’ highlights point', { skip }, async () => {
  const { studySymbols } = await import('../src/scripts/procedure-strike.ts');
  const { STUDY_SPOTS } = await import('../src/data/aircraft-procedures-reference.ts');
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
  const { studyFrame } = await import('../src/scripts/procedure-strike.ts');
  assert.equal(studyFrame(false).r['hud.steerpoint'], 4);
  assert.equal(studyFrame(true).r['hud.steerpoint'], 3);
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

test('every page the steps open exists, and the questions have an answer', { skip }, async () => {
  const { referenceProcedure } = await import('../src/data/aircraft-procedures-reference.ts');
  const { ded } = await import('../src/data/cockpit/f16c/ded.ts');
  const { hsdPages } = await import('../src/data/cockpit/f16c/mfd-hsd.ts');
  const dedPages = ded.placements.flatMap(p => p.display?.pages ?? []).map(p => p.id);
  for (const step of referenceProcedure.steps) {
    for (const id of step.type?.pages ?? []) assert.ok(dedPages.includes(id), id);
    if (step.ask) assert.ok(step.ask.options[step.ask.answer] && !step.confirm && !step.do, step.id);
  }
  const script = await read('src/scripts/procedure-hts.ts');
  for (const [id] of script.matchAll(/hsd-ref-[a-z]+/g)) assert.ok(hsdPages.some(p => p.id === id), id);
});
