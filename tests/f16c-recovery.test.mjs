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
  const entry = f.at(T.breakStart + 2);
  assert.ok(entry.roll > 67 && entry.roll < 72 && entry.maxG > 2.7 && entry.maxG < 3.2, 'about 70\u00b0 and 3 G in the break');
  assert.ok(f.at(T.lead).aoa > 11 && f.at(T.lead).agl > 1480, 'about 11\u00b0 on downwind before the nose is lowered');
  during(f, T.lead, T.rollout, (p, t) => assert.ok(p.gamma >= -5, `marker no more than 5\u00b0 low at ${t} s`));
  during(f, T.lead, T.flare, (p, t) => assert.ok(p.aoa > 11 && p.aoa <= 13, `11\u201313\u00b0 at ${t} s`));
  assert.ok(f.at(T.breakEnd + 2).kt >= 200, 'still 200 kt as the gear comes down');
  const downwind = f.at(T.breakEnd);
  assert.ok(downwind.kt >= 200 && downwind.kt <= 221 && Math.abs(downwind.hdg - 180) < 1);
  during(f, T.base + 6, T.rollout - 6, (p, t) => {
    assert.ok(p.roll >= 29 && p.roll <= 45, `bank at ${t} s`);
    assert.ok(p.gamma < -4, `marker about 5\u00b0 low at ${t} s`);
  });
  const out = f.at(T.rollout);
  assert.ok(Math.abs(out.agl - 300) < 40 && Math.abs(out.u + 6871) < 20 && Math.abs(out.v) < 20, 'rolled out about 1 NM out and 300 ft up');
});

test('the ILS steering circle holds level under the glideslope and commands down as the bar meets the marker', { skip }, async () => {
  const { ILS, ilsHud } = await load();
  const { T } = ILS;
  during(ILS, T.turn, T.glide, (p, t) => assert.equal(ilsHud(p, false, p.roll)['hud.ils-steer-y'], 0, `localizer only at ${t} s`));
  during(ILS, T.course + 8, T.glide - 15, (p, t) => assert.equal(ilsHud(p, true, p.roll)['hud.ils-steer-y'], 0, `level at ${t} s`));
  assert.ok(ilsHud(ILS.at(T.glide + 4), true, 0)['hud.ils-steer-y'] < -1, 'down as the descent starts');
  during(ILS, T.glide + 20, T.dh, (p, t) => assert.ok(Math.abs(ilsHud(p, true, p.roll)['hud.ils-steer-y']) < 0.5, `on the glideslope at ${t} s`));
});

test('the ILS steering circle stands off by the bank still to be put on', { skip }, async () => {
  const { ILS, ilsHud } = await load();
  const turning = ILS.at((ILS.T.turn + ILS.T.course) / 2);
  assert.equal(ilsHud(turning, false, turning.roll)['hud.ils-steer-x'], 0, 'centred when banked as wanted');
  assert.ok(ilsHud(ILS.at(ILS.T.turn - 1), false, turning.roll)['hud.ils-steer-x'] > 2, 'right of the marker before the roll in');
});

test('the straight-in flare carries the marker 300\u2013500 feet down the runway', { skip }, async () => {
  const { STRAIGHT_IN: f } = await load();
  const p = f.at(f.T.touch - 0.1);
  const marker = p.u + p.agl / Math.tan((-p.gamma * Math.PI) / 180);
  assert.ok(marker >= 300 && marker <= 500, `${Math.round(marker)} ft`);
});

test('the glide path is joined gently from level flight', { skip }, async () => {
  const { STRAIGHT_IN, ILS } = await load();
  for (const f of [STRAIGHT_IN, ILS]) {
    during(f, f.T.glide - 2, f.T.glide + 12, (p, t) => assert.ok(Math.abs(f.at(p.t + 1).gamma - p.gamma) < 0.5, `under half a degree a second at ${t} s`));
    const glide = f === ILS ? [1000, 3] : [0, 2.5], p = f.at(f.T.glide + 12);
    assert.ok(Math.abs(p.agl - (glide[0] - p.u) * Math.tan((glide[1] * Math.PI) / 180)) < 5, 'on the path');
  }
});

test('the country drawn round the field keeps clear of the runway and the approaches', { skip }, async () => {
  const { HIGHWAYS, TOWNS, along, height, townPoints } = await import('../src/data/cockpit/f16c/coast-country.ts');
  const onField = ([u, v]) => u > -4000 && u < 9500 && Math.abs(v) < 900;
  assert.ok(!HIGHWAYS.flatMap(road => along(road, 100)).some(onField), 'no road over the runway or approach lights');
  let s = 1;
  const rand = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
  assert.ok(!TOWNS.flatMap(t => townPoints(t, 2000, rand)).some(onField), 'no houses on the field');
  for (let n = -60000; n <= 90000; n += 3000) assert.equal(height(n, 14000), 0, 'flat along the coast');
  assert.ok(Math.max(...Array.from({ length: 40 }, (_, i) => height(i * 3000 - 60000, 70000))) > 3000, 'mountains inland');
});

test('the AoA indexer lights follow the guide\u2019s bands', { skip }, async () => {
  const { indexerLight } = await load();
  assert.deepEqual([11, 11.1, 13.9, 14].map(indexerLight), ['low', 'optimal', 'optimal', 'high']);
});

test('the reader works the speed brakes, gear, light and trim in the overhead', async () => {
  const { readFile } = await import('node:fs/promises');
  const text = await readFile(new URL('../src/data/aircraft-procedures-recovery.ts', import.meta.url), 'utf8');
  const overhead = text.slice(text.indexOf('const patternEntry'), text.indexOf('const icp ='));
  assert.deepEqual([...overhead.matchAll(/do:\{control:'([^']+)'/g)].map(m => m[1]),
    ['throttle.spd-brk', 'landing-gear.lg-handle', 'landing-gear.lights', 'stick.trim-ud']);
});
