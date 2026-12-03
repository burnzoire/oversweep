import test from 'node:test';
import assert from 'node:assert/strict';

const [major] = process.versions.node.split('.').map(Number);
const skip = major < 22;
const load = () => import('../src/data/cockpit/f16c/landing-motion.ts');

test('the landing playback stays inside the guide’s limits', { skip }, async () => {
  const { LANDING, T, EXIT, landingAt, indexerLight } = await load();
  assert.equal(indexerLight(landingAt(0).aoa), 'optimal');
  assert.ok(Math.abs(landingAt(0).gamma + 2.5) < 1e-6, '2.5° glide path');
  assert.ok(Math.abs(landingAt(0).agl - 300) < 2, 'rolled out 300 ft up');
  assert.ok(landingAt(T.touch).u > 0 && landingAt(T.touch).u < 800, 'touches down just past the threshold');
  for (let t = T.flare; t <= T.lower; t += 0.1) assert.ok(landingAt(t).pitch <= 13 && landingAt(t).aoa <= 13, `13° or less at ${t.toFixed(1)} s`);
  assert.ok(Math.abs(landingAt(T.lower).kt - LANDING.lower) < 1, 'nose lowered at 100 kt');
  assert.ok(landingAt(T.nws).kt <= LANDING.nws, 'steering below 30 kt');
  assert.ok(landingAt(T.end).v < -80 && landingAt(T.end).u > EXIT[0][0], 'off the runway to the left');
});

test('the AoA indexer lights follow the guide’s bands', { skip }, async () => {
  const { indexerLight } = await load();
  assert.deepEqual([11, 11.1, 13.9, 14].map(indexerLight), ['low', 'optimal', 'optimal', 'high']);
});
