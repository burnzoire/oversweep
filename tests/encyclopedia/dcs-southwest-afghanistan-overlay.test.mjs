import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
const read = (slug) => JSON.parse(readFileSync(new URL(`../../src/data/map-airfields/${slug}.json`, import.meta.url), 'utf8'));
test('Southwest Afghanistan overlay is a sourced subset of the versioned parent terrain', () => {
  const region = read('dcs-southwest-afghanistan'), parent = read('dcs-afghanistan');
  assert.equal(region.map, 'dcs-southwest-afghanistan');
  assert.equal(region.source.commit, parent.source.commit);
  assert.equal(region.source.dcsVersion, parent.source.dcsVersion);
  assert.equal(region.source.parentMap, parent.map);
  assert.equal(region.airfields.length, 12);
  assert.equal(new Set(region.airfields.map(a => a.name)).size, 12);
  for (const field of region.airfields) {
    assert.deepEqual(field, parent.airfields.find(a => a.name === field.name));
    assert.ok(Number.isFinite(field.lat) && Number.isFinite(field.lon));
  }
  const page = readFileSync(new URL('../../content/encyclopedia/locations/dcs-southwest-afghanistan.md', import.meta.url), 'utf8');
  assert.match(page, /^interactiveMap: true$/m);
});
