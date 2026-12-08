import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { radioProcedures } from '../src/data/aircraft-procedures-radio.ts';
import { cockpits, builtPanels } from '../src/data/cockpit/f16c/index.ts';

const specs = new Map(builtPanels(cockpits[0]).map(b => [b.panel.id, b.spec]));
const shows = (step, ref) => step.panels.some(p => p.split(':')[0] === ref.split('.')[0]);
const control = ref => { const [panel, id] = ref.split('.'); return specs.get(panel)?.controls.find(c => c.id === id); };
const indications = step => [step.show, step.after, step.held, ...Object.values(step.passing ?? {}), ...(step.type?.pages ?? []).map(page => ({ 'ded.display': page }))].filter(Boolean);

test('every radio indication is a page its display can show', () => {
  for (const guide of radioProcedures) {
    for (const step of guide.steps) {
      for (const [ref, page] of indications(step).flatMap(Object.entries)) {
        const [panel, id] = ref.split('.');
        assert.ok(specs.get(panel)?.indicators.find(i => i.id === id)?.pages.some(p => p.id === page), `${guide.slug} ${step.id}: ${ref} ${page}`);
      }
    }
  }
});

test('every radio move and typed key is a real position on a panel the step shows', () => {
  for (const guide of radioProcedures) {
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

test('every display a radio procedure changes is set on its first step, so Previous can restore it', () => {
  for (const guide of radioProcedures) {
    const first = Object.keys(guide.steps[0].show);
    for (const ref of guide.steps.flatMap(indications).flatMap(Object.keys)) assert.ok(first.includes(ref), `${guide.slug}: ${ref}`);
  }
});

test('each frequency knob step shows a frequency at every click, ending on the digit asked for', () => {
  const guide = radioProcedures.find(p => p.slug === 'radio-backup');
  const at = { ...guide.initial };
  for (const step of guide.steps) {
    if (!step.do) continue;
    const ids = control(step.do.control).positions.map(p => p.id);
    const from = ids.indexOf(at[step.do.control] ?? control(step.do.control).initial), to = ids.indexOf(step.do.to);
    if (step.passing) {
      const clicks = ids.slice(Math.min(from, to), Math.max(from, to) + 1).filter(id => id !== ids[from]);
      assert.deepEqual(Object.keys(step.passing).sort(), clicks.sort(), step.id);
    }
    at[step.do.control] = step.do.on === 'release' ? at[step.do.control] : step.do.to;
  }
  const frequency = `${at['uhf.freq-1']}${at['uhf.freq-2']}${at['uhf.freq-3']}.${at['uhf.freq-4']}${at['uhf.freq-5']}`;
  assert.equal(frequency, '251.100');
});

test('the procedure page hands the playback script every field the radio steps use', async () => {
  const page = await readFile(new URL('../src/pages/manual/aircraft-procedures/[airframe]/[procedure].astro', import.meta.url), 'utf8');
  for (const field of new Set(radioProcedures.flatMap(g => g.steps.flatMap(Object.keys)))) {
    if (!['section', 'title', 'control', 'action', 'expect', 'caution', 'evidence'].includes(field)) assert.ok(page.includes(`${field}:s.${field}`), field);
  }
});
