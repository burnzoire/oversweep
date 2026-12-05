import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = async path => (await readFile(new URL(`../${path}`, import.meta.url), 'utf8')).replace(/\r\n/g, '\n');

test('both cluster procedures have a scenario, a model dispatch and a menu entry', async () => {
  const data = await read('src/data/aircraft-procedures-cluster.ts'), script = await read('src/scripts/procedure-hts.ts');
  const menu = await read('src/data/manual-menu.ts'), page = await read('src/pages/manual/aircraft-procedures/[airframe]/[procedure].astro');
  for (const model of ['cbu87-ccip', 'cbu105']) {
    assert.ok(data.includes(`slug: '${model}'`) && data.includes(`model: '${model}'`), model);
    assert.ok(menu.includes(`proc('${model}')`), model);
    assert.ok(page.includes(`config.model === '${model}'`), model);
  }
  assert.match(script, /'cbu87-ccip': \{/);
  assert.match(script, /\n  cbu105: \{/);
});

test('the CBU-105 release is a one-second hold that moves on by itself', async () => {
  const data = await read('src/data/aircraft-procedures-cluster.ts'), script = await read('src/scripts/procedure-hts.ts');
  const wcmd = data.slice(data.indexOf('const cbu105'));
  const release = wcmd.slice(wcmd.indexOf("{ id: 'release'"), wcmd.indexOf("{ id: 'away'"));
  assert.match(release, /hold: 1000, early: /);
  assert.doesNotMatch(release, /confirm:/);
  assert.match(script, /release: flown\(wcmdPre\.frame\(wcmdPre\.tRel\)/);
});

test('every cluster SMS page the scenarios name exists', async () => {
  const script = await read('src/scripts/procedure-hts.ts'), wcmd = await read('src/data/cockpit/f16c/mfd-sms-wcmd.ts');
  const named = new Set(script.match(/sms-wc-[a-z-]+/g));
  assert.ok(named.size >= 7);
  for (const id of named) assert.ok(wcmd.includes(`'${id}':`), id);
  if (!(process.features?.typescript || process.execArgv.includes('--experimental-strip-types'))) return;
  const { smsBombPages } = await import('../src/data/cockpit/f16c/mfd-sms-bomb.ts');
  const ids = new Set(smsBombPages.map(p => p.id));
  for (const id of new Set(script.match(/sms-cb87-[a-z-]+/g))) assert.ok(ids.has(id), id);
});

test('the CBU-105 HUD cue page is listed on the HUD panel, or it is never drawn', async () => {
  const hud = await read('src/data/cockpit/f16c/hud.ts');
  assert.match(hud, /JDAM_CUES = \[[^\]]*'wcmd-run'/);
});

test('every flown HUD hint names a box some cue draws, so its ring can follow the symbol', { skip: !process.features?.typescript }, async () => {
  const { CCRP_CUES, CCIP_CUES, popCue, jdamCue } = await import('../src/data/cockpit/f16c/hud.ts');
  const jdam = jdamCue({ id: 'x', sl: 0, nm: 4, brg: 90, releaseCue: true });
  const pop = popCue({ id: 'x', rp: [0, 1], pup: [0, 2], oa: [0, 3], td: [0, 4], sl: 0 });
  const drawn = new Set([...CCRP_CUES, ...CCIP_CUES, pop, jdam].flatMap(p => (p.marks ?? []).map(([name]) => name)));
  for (const file of ['', '-cluster', '-jdam', '-unguided']) {
    const data = await read(`src/data/aircraft-procedures${file}.ts`);
    for (const [, name] of data.matchAll(/'hud\.(cue-[a-z]+)'/g)) assert.ok(drawn.has(name.slice(4)) || drawn.has(name), `${file}: ${name}`);
  }
});

test('the CCIP cue boxes the time delay cue or the pipper, whichever it draws', { skip: !process.features?.typescript }, async () => {
  const { ccipCue } = await import('../src/data/cockpit/f16c/hud.ts');
  const names = o => ccipCue({ id: 'x', pip: 100, ...o }).marks.map(([name]) => name);
  assert.ok(names({ tdc: true }).includes('tdc') && !names({ tdc: true }).includes('pipper'));
  assert.ok(names({}).includes('pipper') && !names({}).includes('tdc'));
});

test('pressing CNTL rings the CNTL label, not a setting on the page it opens', async () => {
  for (const file of ['jdam', 'cluster']) {
    const data = await read(`src/data/aircraft-procedures-${file}.ts`);
    for (const step of data.split("{ id: 'cntl', ").slice(1)) assert.match(step.slice(0, step.indexOf('do: {')), /\{\{CNTL\|0\}\}[\s\S]*hints: \[CNTL, /, file);
  }
});
