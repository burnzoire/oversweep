// The two-target and TWS shots' relative motion and the pages drawn from it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DLZ } from '../src/data/cockpit/f16c/aim120-scene.ts';
import { DT_SHOT, TWS_SHOT, look, marksAt } from '../src/data/cockpit/f16c/aim120-multi-scene.ts';
import { hud } from '../src/data/cockpit/f16c/hud.ts';
import { shotPages } from '../src/data/cockpit/f16c/mfd-fcr-shots.ts';
import { renderPanel } from '../src/data/cockpit/render.ts';

for (const [name, shot, targets] of [['two-target', DT_SHOT, ['lead', 'wing']], ['TWS', TWS_SHOT, ['lead', 'wing', 'trail']]]) {
  test(`${name}: one missile at each target, each fired inside RPI`, () => {
    const { fired } = shot['all-active'];
    assert.deepEqual(fired.map(m => m.key), targets);
    for (const m of fired) assert.ok(m.nm <= DLZ.pi && m.nm > DLZ.tr, `${m.key} at ${m.nm} NM`);
  });

  test(`${name}: every target stays inside the radar's gimbals through the crank`, () => {
    for (const m of Object.values(shot)) {
      for (const key of targets) {
        const { az } = look(key, m.t, { x: m.jet[0], y: m.jet[1], hdg: m.hdg });
        assert.ok(Math.abs(az) <= 60, `${m.id}: ${key} at ${az}°`);
      }
    }
  });

  test(`${name}: missile tails flash once active, and every missile is active at the end`, () => {
    const first = marksAt(shot['first-active']);
    assert.equal(first[targets[0]].tail, 'flash');
    assert.equal(first[targets.at(-1)].tail, 'on');
    for (const mark of Object.values(marksAt(shot['all-active']))) assert.equal(mark.tail, 'flash');
  });
}

test('every shot moment has its FCR and HUD page', () => {
  const svg = renderPanel(hud);
  for (const [prefix, shot] of [['dtx', DT_SHOT], ['twx', TWS_SHOT]]) {
    for (const id of Object.keys(shot)) {
      assert.ok(shotPages.some(page => page.id === `${prefix}-${id}`), `FCR ${prefix}-${id}`);
      assert.match(svg, new RegExp(`data-page="mrm-${prefix}-${id}"`));
    }
  }
});
