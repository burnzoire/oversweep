import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
const data = JSON.parse(readFileSync(new URL('../../src/data/map-airfields/bms-korea.json', import.meta.url), 'utf8'));
test('Korea retains uncertain records without publishing unsupported pins', () => {
  assert.equal(data.map, 'bms-korea');
  assert.equal(data.airfields.length, 69);
  assert.equal(new Set(data.airfields.map(a => a.sourceId)).size, 69);
  assert.equal(new Set(data.airfields.map(a => a.name)).size, 69);
  assert.match(data.source.url, new RegExp(data.source.commit));
  const positioned = data.airfields.filter(a => Number.isFinite(a.lat) && Number.isFinite(a.lon));
  assert.equal(positioned.length, 46);
  assert.deepEqual(data.airfields.filter(a => a.lat === undefined && a.lon === undefined).map(a => a.sourceId).sort(), [...data.source.coordinateExclusions].sort());
  for (const a of positioned) {
    assert.ok(a.lat > 30 && a.lat < 44 && a.lon > 120 && a.lon < 136, a.name);
    assert.ok(a.runways.length, a.name);
  }
  for (const a of data.airfields) for (const runway of a.runways) for (const end of runway.ends) assert.equal(end.heading, undefined);
});
