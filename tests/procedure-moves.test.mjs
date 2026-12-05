// Every guided procedure only asks for control moves that its panels can make.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { f16cCockpit, builtPanels } from '../src/data/cockpit/f16c/index.ts';

const files = ['aircraft-procedures-aim120.ts', 'aircraft-procedures-aim9.ts', 'aircraft-procedures-gun.ts', 'aircraft-procedures-air-combat.ts'];
const panels = new Map(builtPanels(f16cCockpit).map(({ panel, spec }) => [panel.id, spec]));

for (const file of files) {
  test(`${file}: every step's move exists on its panel`, async () => {
    const source = await readFile(new URL(`../src/data/${file}`, import.meta.url), 'utf8');
    const moves = [...source.matchAll(/control:\s*(['`])([\w-]+|\$\{side\}-mfd)\.([\w-]+)\1,\s*to:\s*'([\w-]+)'/g)];
    assert.ok(moves.length > 3);
    for (const [text, , panel, control, to] of moves) {
      for (const id of panel === '${side}-mfd' ? ['left-mfd', 'right-mfd'] : [panel]) {
        const found = panels.get(id)?.controls.find(c => c.id === control);
        assert.ok(found?.positions.some(p => p.id === to), text);
      }
    }
  });

  test(`${file}: a held press waits for the hold, and passed positions exist`, async () => {
    const source = await readFile(new URL(`../src/data/${file}`, import.meta.url), 'utf8');
    for (const [text] of source.matchAll(/do: \{[^}]*\bhold:[^}]*\}/g)) assert.match(text, /early:/);
    for (const [text, panel, control, list] of source.matchAll(/control: '([\w-]+)\.([\w-]+)', to: '[\w-]+', through: \[([^\]]*)\]/g)) {
      const positions = panels.get(panel)?.controls.find(c => c.id === control)?.positions ?? [];
      for (const [, id] of list.matchAll(/'([\w-]+)'/g)) assert.ok(positions.some(p => p.id === id), text);
    }
  });
}
