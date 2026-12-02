import test from 'node:test';
import assert from 'node:assert/strict';
import { AOA, makePath } from '../src/data/cockpit/f16c/strike-flight.ts';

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
