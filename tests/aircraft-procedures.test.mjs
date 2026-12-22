import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');

test('public preview procedures are visible and review-only procedures remain gated', async () => {
  const source = await read('src/data/aircraft-procedures.ts');
  assert.match(source, /visibleProcedures = procedures\.filter\(p => p\.status === 'public-preview' \|\| reviewTrainers\)/);
  assert.match(source, /status: 'public-preview',/);
  assert.match(source, /simVersion: 'DCS build not yet verified'/);
});
test('engine start guide contains actions, expected indications and source mapping', async () => {
  const data = await read('src/data/aircraft-procedures.ts');
  for (const id of ['battery','flcs-test','jfs','sec','throttle','generator','idle-jfs','idle-fuel-flow','idle-hyd'])
    assert.match(data, new RegExp("id:'" + id + "'"));
  assert.match(data, /at least 20%/);
  assert.match(data, /evidence:'p\. 135/);
});
test('procedure runs on the shared cockpit panels', async () => {
  const page = await read('src/pages/manual/aircraft-procedures/[airframe]/[procedure].astro');
  const script = await read('src/scripts/procedure-engine-start.ts');
  const data = await read('src/data/aircraft-procedures.ts');
  assert.match(page, /guide\.steps/);
  assert.match(page, /<CockpitPanel [^>]*scope=\{scope\}/);
  assert.doesNotMatch(page, /StartupPanels|EngineInstrument|\.webp/);
  assert.match(script, /prefers-reduced-motion/);
  for (const ev of ['cockpit:change', 'cockpit:indicate', 'cockpit:set']) assert.match(script, new RegExp(ev));
  // Every step names its panels; actions name a shared control and position.
  assert.equal((data.match(/\bpanels:\[/g) ?? []).length, (data.match(/\{id:'/g) ?? []).length);
  for (const target of ["elec.main-pwr',to:'batt'", "test.flcs-pwr-test',to:'test'", "eng-jet-start.jfs',to:'start-2'", "sidewall-controls.throttle',to:'idle'", "left-eyebrow.master-caution',to:'in'"])
    assert.ok(data.includes(target), target);
});

test('cockpit panels report moves and take lamps from the host page', async () => {
  const panel = await read('src/components/cockpit/CockpitPanel.astro');
  assert.match(panel, /new CustomEvent\('cockpit:change'/);
  assert.match(panel, /addEventListener\('cockpit:indicate'/);
  assert.match(panel, /addEventListener\('cockpit:set'/);
  assert.match(panel, /\.lit\[data-colour="amber"\]/);
});

test('TACAN navigation procedure is sourced to the official guide and runs its own script', async () => {
  const data = await read('src/data/aircraft-procedures.ts');
  const script = await read('src/scripts/procedure-tacan.ts');
  const page = await read('src/pages/manual/aircraft-procedures/[airframe]/[procedure].astro');
  for (const id of ['lookup', 'mids', 'tils', 'chan-enter', 'ident', 'ehsi-mode-2', 'course', 'cross-check'])
    assert.match(data, new RegExp("id:'" + id + "'"));
  for (const target of ["avionics-power.mids',to:'on'", "icp.dcs-lr',to:'seq'", "icp.entr',to:'in'", "ehsi.mode',to:'in'"]) assert.ok(data.includes(target), target);
  assert.doesNotMatch(data, /chuck/i);
  assert.match(data, /slug:'incirlik'/);
  assert.match(script, /prefers-reduced-motion/);
  for (const ev of ['cockpit:change', 'cockpit:indicate', 'cockpit:set']) assert.match(script, new RegExp(ev));
  assert.match(page, /tacan-navigation/);
});

test('steerpoint entry procedure is sourced to the official guide and runs its own script', async () => {
  const data = await read('src/data/aircraft-procedures.ts');
  const script = await read('src/scripts/procedure-steerpoint.ts');
  const page = await read('src/pages/manual/aircraft-procedures/[airframe]/[procedure].astro');
  for (const id of ['current', 'stpt-open', 'select', 'lat', 'lon', 'elev', 'rtn', 'hud', 'course', 'verify'])
    assert.match(data, new RegExp("id:'" + id + "'"));
  for (const target of ["icp.key-4',to:'in'", "icp.dcs-ud',to:'down'", "icp.dcs-lr',to:'rtn'", "ehsi.crs',to:190"]) assert.ok(data.includes(target), target);
  assert.doesNotMatch(data, /chuck/i);
  assert.match(script, /prefers-reduced-motion/);
  for (const ev of ['cockpit:change', 'cockpit:indicate', 'cockpit:set']) assert.match(script, new RegExp(ev));
  assert.match(page, /steerpoint-entry/);
});

test('steerpoint entry types the digits the steps give, on DED pages that exist', async () => {
  if (!(process.features?.typescript || process.execArgv.includes('--experimental-strip-types'))) return;
  const data = await read('src/data/aircraft-procedures.ts');
  const { f16cCockpit, builtPanels } = await import('../src/data/cockpit/f16c/index.ts');
  const panels = builtPanels(f16cCockpit);
  const pages = new Set(panels.find(({ spec }) => spec.id === 'ded').spec.indicators[0].pages.map(x => x.id));
  for (const id of ['cni-5', 'stpt-4', 'stpt-5-edit', 'stpt-5-empty', 'stpt-lat-0', 'stpt-lat-8', 'stpt-lat-done', 'stpt-lon-0', 'stpt-lon-9', 'stpt-lon-done', 'stpt-elev-0', 'stpt-elev-3', 'stpt-elev-done'])
    assert.ok(pages.has(id), id);
  for (const [field, digits] of [['lat', '23635822'], ['lon', '603635014'], ['elev', '892']])
    assert.ok(data.includes(`type:typing('${field}','${digits}')`), field);
  const keys = new Set(panels.find(({ spec }) => spec.id === 'icp').spec.controls.map(c => c.id));
  for (let d = 0; d <= 9; d++) assert.ok(keys.has(`key-${d}`));
  assert.ok(keys.has('entr') && keys.has('dcs-ud') && keys.has('dcs-lr'));
});

test('before-taxi procedure is sourced to the official guide, its moves exist and its DED pages exist', async () => {
  const data = await read('src/data/aircraft-procedures.ts');
  const script = await read('src/scripts/procedure-before-taxi.ts');
  const page = await read('src/pages/manual/aircraft-procedures/[airframe]/[procedure].astro');
  assert.doesNotMatch(data, /chuck/i);
  assert.match(script, /prefers-reduced-motion/);
  for (const ev of ['cockpit:change', 'cockpit:indicate', 'cockpit:set']) assert.match(script, new RegExp(ev));
  assert.match(page, /before-taxi/);
  if (!(process.features?.typescript || process.execArgv.includes('--experimental-strip-types'))) return;
  const { f16cCockpit, builtPanels } = await import('../src/data/cockpit/f16c/index.ts');
  const panels = builtPanels(f16cCockpit);
  const ded = new Set(panels.find(({ spec }) => spec.id === 'ded').spec.indicators[0].pages.map(x => x.id));
  for (const id of ['ins-0', 'ins-1', 'ins-2', 'ins-3', 'ins-4', 'ins-4-off', 'ins-nav']) assert.ok(ded.has(id), id);
  assert.ok(script.includes("'ins-nav'") && script.includes("'hud.align'"));
  // Every control a step moves exists on its panel with that position.
  const block = data.slice(data.indexOf('const beforeTaxi'));
  for (const m of block.matchAll(/(?:do:|\{)\{?control:'([\w-]+)\.([\w-]+)',to:'([\w-]+)'/g)) {
    const spec = panels.find(({ spec }) => spec.id === m[1])?.spec;
    assert.ok(spec, m[1]);
    const c = spec.controls.find(x => x.id === m[2]);
    assert.ok(c && c.positions.some(p => p.id === m[3]), m[0]);
  }
});

test('HTS familiarization uses HAD and SEAD pages that exist and HOTAS controls that are built', async () => {
  if (!(process.features?.typescript || process.execArgv.includes('--experimental-strip-types'))) return;
  const data = await read('src/data/aircraft-procedures.ts');
  const script = await read('src/scripts/procedure-hts.ts');
  const { f16cCockpit, builtPanels } = await import('../src/data/cockpit/f16c/index.ts');
  const panels = builtPanels(f16cCockpit);
  const pagesOf = id => new Set(panels.find(({ spec }) => spec.id === id).spec.indicators.find(i => i.id === 'display').pages.map(x => x.id));
  const mfd = pagesOf('right-mfd');
  for (const m of script.matchAll(/'(had[a-z0-9-]*|menu-blank)'/g)) assert.ok(mfd.has(m[1]), m[1]);
  assert.ok(pagesOf('ded').has('sead'));
  for (const [panel, control] of [['snsr-pwr', 'left-hdpt'], ['stick', 'dms-ud'], ['stick', 'tms-ud'], ['stick', 'tms-lr'], ['stick', 'expand-fov'], ['throttle', 'cursor-ud'], ['throttle', 'cursor-lr'], ['right-mfd', 'osb-4']]) {
    assert.ok(panels.find(({ spec }) => spec.id === panel).spec.controls.some(c => c.id === control), `${panel}.${control}`);
    assert.ok(data.includes(`${panel}.${control}`) || script.includes(`${panel}.${control}`), `${panel}.${control} used`);
  }
  // The cursor is slewed by hand: the RDR CURSOR pad works as a joystick.
  assert.ok(panels.find(({ spec }) => spec.id === 'throttle').spec.pads.find(p => p.id === 'cursor').analog);
  assert.doesNotMatch(data, /chuck/i);
});

test('HTS targeting uses pages that exist and controls that are built, and the basic HTS procedure leads to it', async () => {
  if (!(process.features?.typescript || process.execArgv.includes('--experimental-strip-types'))) return;
  const data = await read('src/data/aircraft-procedures.ts');
  const script = await read('src/scripts/procedure-hts.ts');
  const { f16cCockpit, builtPanels } = await import('../src/data/cockpit/f16c/index.ts');
  const panels = builtPanels(f16cCockpit);
  const spec = id => panels.find(({ spec }) => spec.id === id).spec;
  const pagesOf = id => new Set(spec(id).indicators.find(i => i.id === 'display').pages.map(x => x.id));
  const mfd = pagesOf('right-mfd'), ded = pagesOf('ded');
  for (const m of script.matchAll(/(mfd|left|ded): '([\w-]+)'/g)) assert.ok((m[1] === 'ded' ? ded : mfd).has(m[2]), m[2]);
  // The HUD mark cue's slew names pages of the HUD's cues, not an MFD's.
  const hudCues = new Set(spec('hud').placements.find(p => p.component === 'hud').hud.cues.pages.map(x => x.id));
  for (const m of script.matchAll(/(?:on|free|done): '([\w-]+)'|'(hadx-t[\w-]*)'/g)) assert.ok(mfd.has(m[1] ?? m[2]) || hudCues.has(m[1] ?? m[2]) || pagesOf('hmcs-view').has(m[1] ?? m[2]), m[1] ?? m[2]);
  assert.match(data.slice(data.indexOf('const hts:'), data.indexOf('const hts2')), /next: 'hts-targeting'/);
  const block = data.slice(data.indexOf('const hts2'));
  for (const m of block.matchAll(/control:'([\w-]+)\.([\w-]+)',to:'([\w-]+)'/g)) {
    assert.ok(spec(m[1]).controls.find(c => c.id === m[2])?.positions.some(p => p.id === m[3]), m[0]);
  }
  for (const m of block.matchAll(/'icp\.([\w-]+)'/g)) assert.ok(spec('icp').controls.some(c => c.id === m[1]), m[1]);
  for (const m of block.matchAll(/pages:\[([^\]]*)\]/g)) for (const p of m[1].match(/[\w-]+/g)) assert.ok(ded.has(p), p);
  assert.doesNotMatch(block, /chuck/i);
});

test('procedure text speaks in its own voice, never about "the guide"', async () => {
  for (const file of ['', '-attack-plan', '-cluster', '-hsd-route', '-jdam', '-jettison', '-jsow', '-recovery', '-refuel', '-rockets', '-self-protection', '-unguided']) {
    const text = await readFile(new URL(`../src/data/aircraft-procedures${file}.ts`, import.meta.url), 'utf8');
    for (const field of ['applicability', 'intro', 'action', 'expect', 'caution', 'complete', 'confirm', 'title']) {
      for (const m of text.matchAll(new RegExp(`${field === 'applicability' ? '(?:applicability:|const APPLIES =)' : `${field}:`} ?'((?:[^'\\\\]|\\\\.)*)'`, 'g'))) assert.doesNotMatch(m[1], /\b(the|official|DCS|sim) guide\b|\bguide[’']s\b|\bguide (says|does not|gives|shows|lists)\b/i, `${file} ${field}: ${m[1].slice(0, 80)}`);
    }
  }
});

test('link markup only appears in fields the page renders as rich text', async () => {
  const text = await readFile(new URL('../src/data/aircraft-procedures.ts', import.meta.url), 'utf8');
  for (const field of ['title', 'control', 'confirm', 'section', 'description']) {
    for (const m of text.matchAll(new RegExp(`\\b${field}: ?'((?:[^'\\\\]|\\\\.)*)'`, 'g'))) assert.doesNotMatch(m[1], /\]\((term|record):/, `${field}: ${m[1].slice(0, 80)}`);
  }
  const page = await readFile(new URL('../src/pages/manual/aircraft-procedures/[airframe]/[procedure].astro', import.meta.url), 'utf8');
  for (const field of ['intro', 'complete', 'action', 'expect', 'caution']) assert.match(page, new RegExp(`rich\\((guide|s)\\.${field}\\)`), field);
});

test('GBU-12 laser follows the TGP procedure: pull and hold, hold to the hit, then let go', async () => {
  const data = await read('src/data/aircraft-procedures.ts');
  const gbu12 = data.slice(data.indexOf("id: 'procedure.dcs-f16c.gbu-12-tgp'"));
  const order = ['lase', 'impact', 'lase-stop', 'bda'].map(id => gbu12.indexOf(`{id:'${id}'`));
  assert.ok(order.every((at, i) => at > 0 && (i === 0 || at > order[i - 1])), 'lase, impact, lase-stop, bda in order');
  assert.match(gbu12, /id:'lase-stop'[^\n]*do:\{control:'stick\.trigger',to:'first',on:'release'\}/);
  const script = await read('src/scripts/procedure-hts.ts');
  const scenario = script.slice(script.indexOf("'gbu12-tgp':"), script.indexOf("'maverick-handoff':"));
  assert.match(scenario, /step: 'turn'[\s\S]*?gbImpactPage\(s, false\)/);
  assert.match(scenario, /step: 'impact'[^\n]*advance: true[\s\S]*?held\('stick\.trigger', 'first'\)[\s\S]*?gbImpactPage\(s, lasing\)/);
  assert.doesNotMatch(gbu12, /id:'impact'[^\n]*confirm:/);
  assert.match(scenario, /step: 'impact'[\s\S]*?hold: \{ control: 'stick\.trigger', to: 'first' \}, holdPrompt:/);
  assert.match(script, /playBtn\.addEventListener\('click', \(\) => \{\n?\r?\n?\s*if \(player\.hidden \|\| holdOf\(\)\) return;/);
  if (!(process.features?.typescript || process.execArgv.includes('--experimental-strip-types'))) return;
  const { gbImpactPage } = await import('../src/data/cockpit/f16c/mfd-tgp.ts');
  assert.equal(gbImpactPage(38, false).paths.some(path => path.blink), false);
  assert.equal(gbImpactPage(38).paths.some(path => path.blink), true);
});

test('unguided bomb procedures: four models run the shared panels and are listed in the menu', async () => {
  const data = await read('src/data/aircraft-procedures-unguided.ts');
  const script = await read('src/scripts/procedure-hts.ts');
  const menu = await read('src/data/manual-menu.ts');
  const page = await read('src/pages/manual/aircraft-procedures/[airframe]/[procedure].astro');
  assert.match(page, /config\.model\.startsWith\('unguided-'\)/);
  for (const slug of ['ccip', 'ccrp', 'popup', 'toss']) {
    const model = `unguided-${slug}`;
    assert.match(data, new RegExp(`model: '${model}'`));
    assert.match(data, new RegExp(`slug: '${model}'`));
    assert.ok(script.includes(`'${model}': {`), model);
    assert.ok(menu.includes(`proc('${model}')`), model);
  }
  for (const id of ['track', 'pd-release', 'to-pup', 'align']) {
    assert.ok(data.includes(`id: '${id}'`), id);
    assert.ok(script.includes(`step: '${id}'`) || script.includes(`'${id}',`), id);
  }
});

test('air refuelling procedure: sourced steps, its own model and a place under Fuel management', async () => {
  const data = await read('src/data/aircraft-procedures-refuel.ts');
  const script = await read('src/scripts/procedure-refuel.ts');
  const menu = await read('src/data/manual-menu.ts');
  const page = await read('src/pages/manual/aircraft-procedures/[airframe]/[procedure].astro');
  assert.match(data, /model: 'air-refuelling'/);
  assert.match(page, /config\.model === 'air-refuelling'/);
  assert.match(menu, /group\('f16c-fuel'.*proc\('air-refuelling'/);
  assert.doesNotMatch(menu, /phase-enroute|'Fuel system'/);
  assert.equal((data.match(/\bpanels:/g) ?? []).length, (data.match(/\{id:'/g) ?? []).length);
  for (const target of ["fuel.air-refuel',to:'open'", "stick.msl-step',to:'in'", "fuel.air-refuel',to:'close'"]) assert.ok(data.includes(target), target);
  for (const id of ['contact', 'transfer']) assert.ok(script.includes(`'${id}'`), id);
  assert.ok(data.includes("cmds.mode',to:'stby'"), 'CMDS to standby on the drawn panel');
  assert.ok(script.includes("import('./tanker-3d')"), 'tanker view loaded only by this procedure');
});

test('TGP field of view: OSB 3 takes two presses between WIDE and NARO, passing an XR setting', async () => {
  const data = await read('src/data/aircraft-procedures.ts');
  const script = await read('src/scripts/procedure-hts.ts');
  const steps = [...data.matchAll(/\{id:'([\w-]+)'[^\n]*control:'Right MFD, OSB 3[^\n]*do:\{control:'right-mfd\.osb-3',to:'in'(,times:2)?\}/g)];
  assert.deepEqual(steps.map(m => [m[1], !!m[2]]), [['narrow', true], ['bda', true], ['narrow', true]]);
  for (const state of [/'narrow-1': \{ mfd: 'gb-wxr' \}/, /'bda-1': \{ mfd: 'gb-nxr' \}/, /'narrow-1': \{ mfd: 'tg-wxr' \}/]) assert.match(script, state);
});

test('TGP XR indicator is the N-XR / W-XR word, flashing only while XR processes', async () => {
  if (!(process.features?.typescript || process.execArgv.includes('--experimental-strip-types'))) return;
  const { tgpPages } = await import('../src/data/cockpit/f16c/mfd-tgp.ts');
  const indicator = id => { const page = tgpPages.find(p => p.id === id); return [page.words.find(w => w.t.endsWith('-XR')), page.flash]; };
  for (const [id, blink] of [['tg-xr-proc', true], ['tg-wxr', true], ['gb-nxr', true], ['tg-xr-done', false], ['gx-pod-xr', false]]) {
    const [word, flash] = indicator(id);
    assert.equal(!!word.blink, blink, id);
    assert.equal(flash, undefined, id);
  }
  assert.ok(tgpPages.find(p => p.id === 'tg-xr-done').words.some(w => w.t === 'IR POINT'));
});
