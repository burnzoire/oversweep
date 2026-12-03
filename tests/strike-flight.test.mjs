import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { AOA, makePath, steeringError } from '../src/data/cockpit/f16c/strike-flight.ts';

// The site's own imports leave off the .ts the bundler adds.
registerHooks({ resolve: (specifier, context, next) => { try { return next(specifier, context); } catch (error) { if (!specifier.startsWith('.')) throw error; return next(`${specifier}.ts`, context); } } });
const { popup, toss } = await import('../src/scripts/procedure-strike.ts');

const start = { x: 0, y: 0, h: 2000, hdg: 0, gam: 0, roll: 0, v: 810 };
const climb = makePath({ start, gam: [[0, 0], [1, 25]], roll: [[0, 0]] });

test('a pull-up loads the jet: the flight path follows the nose and the angle of attack rises', () => {
  const early = climb(1), late = climb(6);
  assert.ok(early.gam < 25 - 5, 'the flight path is still behind the commanded angle one second in');
  assert.ok(early.aoa > AOA + 5 && early.n > 3, 'the nose leads the flight path under g');
  assert.ok(Math.abs(late.gam - 25) < 1 && late.aoa < AOA + 2, 'the climb settles at one g');
});

test('speed bleeds in a climb and altitude rises', () => {
  assert.ok(climb(8).v < climb(0).v - 50);
  assert.ok(climb(8).h > start.h + 1000);
});

test('level flight and a coordinated turn hold speed, height and one g or the turn load factor', () => {
  const level = makePath({ start, gam: [[0, 0]], roll: [[0, 0]] })(20);
  assert.ok(Math.abs(level.v - 810) < 1 && Math.abs(level.h - 2000) < 5 && Math.abs(level.n - 1) < 0.01);
  const turn = makePath({ start, gam: [[0, 0]], roll: [[0, 30]] })(30);
  assert.ok(Math.abs(turn.h - 2000) < 120 && Math.abs(turn.n - 1 / Math.cos(Math.PI / 6)) < 0.15 && turn.hdg > 20);
});

test('steering error is the heading to the target, whatever the bank or pitch', () => {
  const fl = { ...start, y: -9000, n: 1, aoa: 3, hdg: -3 };
  assert.ok(Math.abs(steeringError(fl) - 3) < 1e-9);
  assert.equal(steeringError({ ...fl, roll: 176, gam: 25 }), steeringError(fl));
  assert.ok(Math.abs(steeringError({ ...fl, hdg: 357 }) - 3) < 1e-9);
});

test('an unloaded roll barely turns the jet', () => {
  const roll = [[0, 0], [1.5, 90], [20, 90]];
  assert.ok(makePath({ start, roll, gam: [[0, 0]], gLimit: [[0, 0.2]] })(2).hdg < makePath({ start, roll, gam: [[0, 0]] })(2).hdg / 2);
});

test('the pop-up pull down closes the steering error onto the target without passing it', () => {
  const sl = t => popup.symbols(t, true).sl, rollIn = popup.t2 - 0.5;
  assert.ok(sl(rollIn) > 1 && sl(rollIn) < 4, 'the target is a little right of the heading at the roll-in');
  let last = sl(rollIn);
  for (let t = rollIn + 0.25; t <= popup.tD + 1.5; t += 0.25) {
    assert.ok(sl(t) <= last + 0.05 && sl(t) > -0.1, `the line closes steadily at ${t.toFixed(2)} s`);
    last = sl(t);
  }
  for (let t = popup.tD + 1.5; t <= popup.tRel; t += 0.5) assert.ok(Math.abs(sl(t)) < 0.1, `on the line at ${t.toFixed(2)} s`);
});

test('the toss run-in steers onto the line, holds it through the release and puts the bomb on the target', () => {
  const sl = t => { const r = toss.frame(t).r; return steeringError({ x: r['sg.x'], y: r['sg.y'], hdg: r['sg.hdg'] }); };
  assert.ok(sl(-10) > 0.4 && sl(-10) < 1, 'the line starts a little right');
  for (let t = -3; t <= toss.tRel; t += 0.5) assert.ok(Math.abs(sl(t)) < 0.05, `on the line at ${t} s`);
  const away = toss.away;
  let last;
  for (let s = 0; away(s).r['sg.bomb']; s += 0.01) last = away(s).r;
  assert.ok(Math.hypot(last['sg.bx'], last['sg.by']) < 20 && last['sg.bz'] < 20, 'the bomb reaches the target');
});

test('over the pull-up point the circle is drawn on the edge of the glass', () => {
  assert.equal(popup.symbols(0, true).edge, true);
  assert.ok(popup.symbols(0, true).pup);
  const art = t => toss.frame(t).artwork['hud.harm-cues'].length;
  assert.ok(art(0) > art(0.5), 'the toss draws it too');
});
