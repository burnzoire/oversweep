import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
const read = (slug) => JSON.parse(readFileSync(new URL(`../../src/data/map-airfields/${slug}.json`, import.meta.url), 'utf8'));
test('Iraq North overlay is a sourced subset of the versioned parent terrain', () => {
  const region = read('dcs-iraq-north'), parent = read('dcs-iraq');
  assert.equal(region.map, 'dcs-iraq-north');
  assert.equal(region.source.commit, parent.source.commit);
  assert.equal(region.source.dcsVersion, parent.source.dcsVersion);
  assert.equal(region.source.parentMap, parent.map);
  assert.equal(region.airfields.length, 19);
  assert.equal(new Set(region.airfields.map(a => a.name)).size, 19);
  for (const field of region.airfields) {
    assert.deepEqual(field, parent.airfields.find(a => a.name === field.name));
    assert.ok(Number.isFinite(field.lat) && Number.isFinite(field.lon));
  }
  const page = readFileSync(new URL('../../content/encyclopedia/locations/dcs-iraq-north.md', import.meta.url), 'utf8');
  assert.match(page, /^interactiveMap: true$/m);
});
