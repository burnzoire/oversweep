// Playback and display geometry for the authored simulator scene.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MOMENTS, SCENE_MOTIONS, relativeBearing, sampleScene, sceneFrame, sceneView } from '../src/data/cockpit/f16c/aim120-scene.ts';
import { aimCue, boreAwayCue, hud } from '../src/data/cockpit/f16c/hud.ts';
import { aimFcr, local, scope } from '../src/data/cockpit/f16c/mfd-fcr.ts';
import { renderPanel } from '../src/data/cockpit/render.ts';

const seconds = (motion, index = -1) => motion.keyframes.at(index).seconds;
const at = (motion, fraction, start) => sampleScene(
  motion, seconds(motion, 0) + fraction * (seconds(motion) - seconds(motion, 0)), start,
);

test('turn eases in and out while both displays follow the same intermediate poses', () => {
  const { turn } = SCENE_MOTIONS;
  const start = at(turn, 0), early = at(turn, 0.25), mid = at(turn, 0.5), end = at(turn, 1);
  assert.equal(start.aircraft.bank, 0);
  assert.equal(end.aircraft.bank, 0);
  assert.ok(early.aircraft.bank < at(turn, 0.125).aircraft.bank && at(turn, 0.125).aircraft.bank < 0);
  assert.equal(early.aircraft.bank, mid.aircraft.bank);
  assert.equal(mid.aircraft.bank, at(turn, 0.75).aircraft.bank);
  assert.ok(mid.aircraft.bank < at(turn, 0.875).aircraft.bank && at(turn, 0.875).aircraft.bank < 0);
  assert.ok(start.aircraft.heading - early.aircraft.heading < early.aircraft.heading - mid.aircraft.heading);

  const poses = Array.from({ length: 11 }, (_, i) => at(turn, i / 10));
  const radarX = poses.map(frame => aimFcr(frame).cursor.at[0]);
  assert.ok(radarX.every((value, i) => !i || value > radarX[i - 1]));
  assert.ok(Math.abs(radarX.at(-1)) < Math.abs(radarX[0]));
  assert.equal(new Set(poses.map(frame => aimCue(frame).art)).size, poses.length);
  assert.ok(aimCue(mid).bankHeading);
  const relative = frame => relativeBearing(frame.aircraft.bearing, frame.aircraft.heading);
  assert.equal(relative(end), 0);
  assert.equal(relative(MOMENTS.turned), -7);
  assert.deepEqual(aimFcr(end).cursor.at, local(scope(0, end.aircraft.range, end.scale)));
  assert.equal(relative(at(SCENE_MOTIONS.close, 0, end)), 0);
  assert.equal(relative(at(SCENE_MOTIONS.close, 1)), 0);
  assert.equal(relative(sceneFrame('launched')), 0);
});

test('level-flight scenes hold their nose-up pitch through both turns', () => {
  const { turn, crank } = SCENE_MOTIONS;
  for (const motion of [turn, crank]) {
    const pitch = at(motion, 0).aircraft.pitch;
    assert.ok(pitch > 0);
    assert.equal(at(motion, 0.5).aircraft.pitch, pitch);
    assert.equal(at(motion, 1).aircraft.pitch, pitch);
  }
});

test('the heading tape shares the attitude ladder pivot in the scene pages', () => {
  const svg = renderPanel(hud);
  const heading = svg.match(/data-page="mrm-bugged"[^>]*><g data-indicator="fpm-azimuth">[^]*?<g data-indicator="heading">/);
  assert.ok(heading);
  assert.match(heading[0], /data-shift="fpm-azimuth"[^>]*>.*data-shift="fpm-elevation"[^>]*>.*data-needle="roll"/s);
  assert.match(heading[0], /data-needle="roll"[^>]*>.*data-shift="fpm-azimuth" data-k="-1"[^>]*>.*data-shift="fpm-elevation" data-k="-1"/s);
  for (const id of ['mrm-away-1', 'mrm-away-2', 'mrm-away-3']) {
    assert.match(svg, new RegExp(`data-page="${id}"`));
  }
});

test('close and support sample between every authored range, including when scrubbing backwards', () => {
  for (const motion of [SCENE_MOTIONS.close, SCENE_MOTIONS.support]) {
    for (let i = 1; i < motion.keyframes.length; i++) {
      const a = motion.keyframes[i - 1], b = motion.keyframes[i];
      const time = (a.seconds + b.seconds) / 2;
      const result = sampleScene(motion, time);
      assert.ok(result.aircraft.range < a.frame.aircraft.range && result.aircraft.range > b.frame.aircraft.range);
      assert.equal(result.aircraft.range, sceneView(result).nm);
      assert.deepEqual(sampleScene(motion, b.seconds).aircraft, b.frame.aircraft);
      assert.deepEqual(sampleScene(motion, time), result);
      const closure = Math.round(result.aircraft.closure);
      assert.ok(aimCue(result).texts.some(text => text.t === `${closure}>`));
      assert.ok(aimFcr(result).words.some(word => word.t === `+${closure}K`));
    }
  }
});

test('smoke grows smoothly and the next step starts at exactly the previous endpoint', () => {
  const { away, crank, support } = SCENE_MOTIONS;
  const launchEnd = at(away, 1);
  assert.equal(at(away, 0).trail, 0);
  assert.notEqual(aimCue(at(away, 0.3)).scene, aimCue(at(away, 0.4)).scene);
  assert.ok(at(away, 0.25).trail < launchEnd.trail * 0.25);
  assert.strictEqual(at(crank, 0, launchEnd), launchEnd);
  assert.ok(at(crank, 0.01, launchEnd).trailOpacity > 0.99);

  const mid = at(crank, 0.5, launchEnd), end = at(crank, 1, launchEnd);
  const turn = relativeBearing(end.aircraft.heading, launchEnd.aircraft.heading);
  assert.ok(turn > 0 && turn < 180);
  assert.equal(relativeBearing(mid.aircraft.heading, launchEnd.aircraft.heading), turn / 2);
  assert.ok(mid.aircraft.bank > 0 && mid.trailOpacity < launchEnd.trailOpacity);
  const trailStart = aimCue(launchEnd).scene;
  const trailMid = aimCue(mid).scene;
  assert.equal(aimCue(at(crank, 0, launchEnd)).scene, trailStart);
  const path = svg => svg.match(/<path d="([^"]+)"/)[1];
  const x = svg => Number(svg.match(/translate\(([^ ]+) 0\)/)[1]);
  assert.equal(path(trailMid), path(trailStart));
  assert.ok(x(trailMid) < x(aimCue(at(crank, 0.25, launchEnd)).scene));
  assert.ok(x(aimCue(at(crank, 0.25, launchEnd)).scene) < x(trailStart));
  assert.equal(end.aircraft.bank, 0);
  assert.equal(end.trailOpacity, 0);
  assert.strictEqual(at(support, 0, end), end);
});

test('the BORE playback layers the shared growing trail over its selected HUD view', () => {
  const { away } = SCENE_MOTIONS;
  const start = boreAwayCue(at(away, 0).trail);
  const mid = boreAwayCue(at(away, 0.5).trail);
  const end = boreAwayCue(at(away, 1).trail);
  assert.equal(start.id, 'mrm-bore-away');
  assert.equal(start.art, end.art);
  assert.ok(mid.scene.startsWith(start.scene));
  assert.ok(end.scene.startsWith(start.scene));
  assert.notEqual(mid.scene, start.scene);
  assert.notEqual(mid.scene, end.scene);
  assert.ok(renderPanel(hud).includes(end.scene));
});

test('sampled heading stays within 0-360 through the crank', () => {
  const { crank } = SCENE_MOTIONS;
  for (let i = 0; i <= 20; i++) {
    const h = at(crank, i / 20).aircraft.heading;
    assert.ok(h >= 0 && h < 360, `heading ${h}`);
  }
});
