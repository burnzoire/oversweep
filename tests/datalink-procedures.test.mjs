import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { datalinkProcedures } from '../src/data/aircraft-procedures-datalink.ts';
import { cockpits, builtPanels } from '../src/data/cockpit/f16c/index.ts';

const specs = new Map(builtPanels(cockpits[0]).map(b => [b.panel.id, b.spec]));
const shows = (step, ref) => step.panels.some(p => p.split(':')[0] === ref.split('.')[0]);
const control = ref => { const [panel, id] = ref.split('.'); return specs.get(panel)?.controls.find(c => c.id === id); };
const typedPages = step => (step.type?.pages ?? []).map(page => ({ [step.type.display ?? 'ded.display']: page }));
const indications = step => [step.show, step.after, ...(step.play?.frames ?? []), ...typedPages(step)].filter(Boolean);

test('every datalink indication is a page its display can show', () => {
  for (const guide of datalinkProcedures) {
    for (const step of guide.steps) {
      for (const [ref, page] of indications(step).flatMap(Object.entries)) {
        const [panel, id] = ref.split('.');
        const indicator = specs.get(panel)?.indicators.find(i => i.id === id);
        assert.ok(/^-?\d+(\.\d+)?$/.test(page) ? indicator : indicator?.pages.some(p => p.id === page), `${guide.slug} ${step.id}: ${ref} ${page}`);
      }
    }
  }
});

test('every datalink move and typed key is a real position on a panel the step shows', () => {
  for (const guide of datalinkProcedures) {
    for (const step of guide.steps) {
      const moves = [...(step.do ? [step.do] : []), ...(step.also ?? []), ...(step.type?.keys ?? []).map(key => { const [ref, to = 'in'] = key.split('='); return { control: ref, to }; })];
      for (const move of moves) {
        assert.ok(control(move.control)?.positions.some(p => p.id === move.to), `${guide.slug} ${step.id}: ${move.control} ${move.to}`);
        assert.ok(shows(step, move.control), `${guide.slug} ${step.id}: ${move.control} not shown`);
      }
      if (step.type) assert.equal(step.type.keys.length, step.type.pages.length, `${guide.slug} ${step.id}`);
      assert.ok(moves.length || step.confirm, `${guide.slug} ${step.id} cannot be completed`);
    }
  }
});

test('every display a datalink procedure changes is set on its first step, so Previous can restore it', () => {
  for (const guide of datalinkProcedures) {
    const first = Object.keys(guide.steps[0].show);
    for (const ref of guide.steps.flatMap(indications).flatMap(Object.keys)) assert.ok(first.includes(ref), `${guide.slug}: ${ref}`);
  }
});

test('every ringed hint names a panel the step shows', () => {
  for (const guide of datalinkProcedures) {
    for (const step of guide.steps) {
      for (const target of (step.hints ?? []).flatMap(h => h.split(','))) assert.ok(shows(step, target), `${guide.slug} ${step.id}: ${target}`);
    }
  }
});

test('the procedure page hands the playback script every field the datalink steps use', async () => {
  const page = await readFile(new URL('../src/pages/manual/aircraft-procedures/[airframe]/[procedure].astro', import.meta.url), 'utf8');
  for (const field of new Set(datalinkProcedures.flatMap(g => g.steps.flatMap(Object.keys)))) {
    if (!['section', 'title', 'control', 'action', 'expect', 'caution', 'evidence'].includes(field)) assert.ok(page.includes(`${field}:s.${field}`), field);
  }
});
