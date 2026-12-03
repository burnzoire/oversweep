import test from 'node:test';
import assert from 'node:assert/strict';

const [major] = process.versions.node.split('.').map(Number);
const skip = major < 22;
const load = () => import('../src/data/cockpit/f16c/approach-motion.ts');
const during = (flight, from, to, check) => { for (let t = from; t <= to; t += 0.2) check(flight.at(t), t.toFixed(1)); };

test('every recovery touches down and rolls out inside the guide\u2019s limits', { skip }, async () => {
  const { STRAIGHT_IN, ILS, PATTERN, FIELD, EXIT } = await load();
  for (const f of [STRAIGHT_IN, ILS, PATTERN]) {
    const { T } = f;
    assert.ok(f.at(T.touch).u > 0 && f.at(T.touch).u < 2500, 'touches down in the first part of the runway');
    during(f, T.flare, T.lower, (p, t) => assert.ok(p.pitch <= 13 && p.aoa <= 13, `13\u00b0 or less at ${t} s`));
    assert.ok(Math.abs(f.at(T.lower).kt - FIELD.lower) < 1, 'nose lowered at 100 kt');
    assert.ok(f.at(T.nws).kt <= FIELD.nws, 'steering below 30 kt');
    assert.ok(f.at(T.end).v < -100 && f.at(T.end).u > EXIT[0][0], 'off the runway to the left');
  }
});

test('the straight-in and the ILS intercept the course, then take the glide path from below', { skip }, async () => {
  const { STRAIGHT_IN, ILS, approachEhsi } = await load();
  for (const [f, source, level] of [[STRAIGHT_IN, 'tacan', 1500], [ILS, 'ils', 2000]]) {
    const { T } = f;
    assert.equal(Math.round(f.at(0).hdg), -30);
    assert.ok(approachEhsi(f.at(0), source)['ehsi.deviation'] < -1, 'the course lies to the left');
    assert.ok(T.turn < T.course && T.course < T.glide);
    during(f, T.course + 8, T.glide, (p, t) => {
      assert.ok(Math.abs(p.v) < 30 && Math.abs(p.hdg) < 1, `on course at ${t} s`);
      assert.ok(Math.abs(p.agl - level) < 5, `level at ${t} s`);
    });
    assert.ok(Math.abs(f.at(T.glide).kt - 145) < 1, 'on speed before the descent');
  }
  assert.ok(Math.abs(ILS.at(ILS.T.dh + 4).gamma + 3) < 0.2, '3\u00b0 glideslope at decision height');
});

test('the overhead flies the guide\u2019s numbers', { skip }, async () => {
  const { PATTERN: f } = await load();
  const { T } = f;
  const start = f.at(T.breakStart);
  assert.deepEqual([Math.round(start.kt), Math.round(start.agl)], [300, 1500]);
  assert.ok(f.at(T.breakStart + 3).roll > 62 && f.at(T.breakStart + 3).roll < 75, 'about 70\u00b0 in the break');
  const downwind = f.at(T.breakEnd);
  assert.ok(downwind.kt >= 200 && downwind.kt <= 221 && Math.abs(downwind.hdg - 180) < 1);
  during(f, T.base + 6, T.rollout - 6, (p, t) => {
    assert.ok(p.roll >= 28 && p.roll <= 45, `bank at ${t} s`);
    assert.ok(p.gamma < -2.5 && p.gamma > -6, `marker about 5\u00b0 low at ${t} s`);
    assert.ok(p.aoa > 10 && p.aoa <= 13, `angle of attack at ${t} s`);
  });
  const out = f.at(T.rollout);
  assert.ok(Math.abs(out.agl - 300) < 40 && Math.abs(out.u + 6871) < 20 && Math.abs(out.v) < 20, 'rolled out about 1 NM out and 300 ft up');
});

test('the AoA indexer lights follow the guide\u2019s bands', { skip }, async () => {
  const { indexerLight } = await load();
  assert.deepEqual([11, 11.1, 13.9, 14].map(indexerLight), ['low', 'optimal', 'optimal', 'high']);
});
