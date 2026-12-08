import assert from 'node:assert/strict';
import test from 'node:test';
import { selfProtectionProcedures } from '../src/data/aircraft-procedures-self-protection.ts';
import { cockpits, builtPanels } from '../src/data/cockpit/f16c/index.ts';

const specs = new Map(builtPanels(cockpits[0]).map(b => [b.panel.id, b.spec]));
const split = ref => ref.split('.');

test('every self-protection indication names a lamp state or a page the panel can show', () => {
  for (const guide of selfProtectionProcedures) {
    for (const step of guide.steps) {
      for (const [ref, value] of Object.entries({ ...step.show, ...step.after })) {
        const [panel, id] = split(ref);
        const indicator = specs.get(panel)?.indicators.find(i => i.id === id);
        assert.ok(indicator, `${guide.slug} ${step.id}: ${ref}`);
        if (indicator.type === 'lamp') {
          assert.ok(['on', 'off', 'flash'].includes(value), `${guide.slug} ${step.id}: ${ref} ${value}`);
          assert.ok(indicator.colour, `${ref} has no colour, so lighting it shows nothing`);
        } else assert.ok(indicator.pages.some(p => p.id === value), `${guide.slug} ${step.id}: ${ref} ${value}`);
      }
    }
  }
});

test('every self-protection move is a real control position on a panel the step shows', () => {
  for (const guide of selfProtectionProcedures) {
    for (const step of guide.steps) {
      for (const move of [...(step.do ? [step.do] : []), ...(step.also ?? [])]) {
        const [panel, id] = split(move.control);
        const control = specs.get(panel)?.controls.find(c => c.id === id);
        assert.ok(control?.positions.some(p => p.id === move.to), `${guide.slug} ${step.id}: ${move.control} ${move.to}`);
        assert.ok(step.panels.some(p => p.split(':')[0] === panel), `${guide.slug} ${step.id}: ${panel} not shown`);
      }
    }
  }
});

test('every display a procedure changes is set on its first step, so Previous can restore it', () => {
  for (const guide of selfProtectionProcedures) {
    const first = guide.steps[0];
    for (const step of guide.steps) {
      for (const ref of Object.keys({ ...step.show, ...step.after })) {
        const [panel, id] = split(ref);
        if (specs.get(panel).indicators.find(i => i.id === id).type === 'lamp') continue;
        assert.ok(ref in { ...first.show, ...first.after }, `${guide.slug}: ${ref}`);
      }
    }
  }
});
