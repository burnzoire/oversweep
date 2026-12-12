// Walks every guided procedure in the built site, as a reader would, and screenshots each step.
// Usage (after `npm run build`): node scripts/walk_procedures.mjs <screenshot-dir> [slug-filter]
// It fails (exit 1) when a page throws or logs an error, when a step cannot be completed by making its
// configured moves and pressing Continue, or when a step's text says something changes on the panels
// ("the needles come together", "the light comes on") but no needle, counter, page, lamp or symbol changed
// between the end of the step before and this step being done. Steps that need a gesture (cursor slew,
// head look, knob turn) are listed, not failed. The text check is a heuristic: read each hit's
// screenshot before calling it a bug.
import { createServer } from 'node:http';
import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { extname, join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const [out = 'procedure-walk', filter = ''] = process.argv.slice(2);
await mkdir(out, { recursive: true });

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' };
const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  try { const body = await readFile(join(root, p)); res.writeHead(200, { 'content-type': types[extname(p)] ?? 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
}).listen(0);
const base = `http://localhost:${server.address().port}`;

async function pages(dir) {
  const found = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) found.push(...await pages(p));
    else if (e.name === 'index.html' && (await readFile(p, 'utf8')).includes('class="procedure-step"')) found.push(p);
  }
  return found;
}
/** The JSON value after the first `key` in `html`, by bracket matching outside strings. */
function jsonAt(html, key) {
  const k = html.indexOf(key);
  if (k < 0) return null;
  const at = k + key.length;
  let depth = 0, str = false;
  for (let i = at; i < html.length; i++) {
    const c = html[i];
    if (str) { if (c === '\\') i++; else if (c === '"') str = false; continue; }
    if (c === '"') str = true;
    else if (c === '[' || c === '{') depth++;
    else if (c === ']' || c === '}') { if (--depth === 0) { try { return JSON.parse(html.slice(at, i + 1)); } catch { return null; } } }
  }
  return null;
}
const procs = (await pages(join(root, 'manual/aircraft-procedures')))
  .map(f => '/' + relative(root, dirname(f)) + '/').filter(u => u.includes(filter));

// Words that say something on the panels changes during the step.
const CHANGE = /\b(moves|rises|climbs|comes on|goes out|lights up|flashes|appears|disappears|come together|swings|spins up|winds down)\b/;

const browser = await chromium.launch();
const failures = [], skipped = [], report = [];

async function walk(url) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const slug = url.split('/').filter(Boolean).slice(-2).join('-');
  const fail = msg => failures.push(`${url}: ${msg}`);
  try {
    await page.goto(base + url);
    await page.waitForSelector('[data-step]');
    await page.evaluate(() => document.querySelector('dialog[data-scenario]')?.querySelector('button')?.click());
    const html = await (await fetch(base + url)).text();
    const cfg = { steps: jsonAt(html, '"steps":'), initial: jsonAt(html, '"initial":') ?? {}, aircraft: html.match(/"aircraft":"([^"]+)"/)?.[1] };
    if (!cfg?.steps) { fail('no procedure config found on the page'); return; }
    const aircraft = cfg.aircraft;
    const pos = { ...(cfg.initial ?? {}) };
    const send = (key, position, phase = 'press') => page.evaluate(([a, key, position, phase]) => {
      const [panel, ...rest] = key.split('.');
      dispatchEvent(new CustomEvent('cockpit:change', { detail: { aircraft: a, panel, control: rest.join('.'), position, phase } }));
    }, [aircraft, key, position, phase]);
    // What the panels show: needle and tape transforms, counters, pages, lit lamps, visible symbols.
    const snapshot = () => page.evaluate(() => [...document.querySelectorAll('[data-proc-panel]:not([hidden]) svg *')]
      .filter(el => !el.closest('[data-hint-ring], .hint-ring'))
      .map(el => [el.getAttribute('transform'), el.getAttribute('display'), el.getAttribute('class'), el.tagName === 'text' || el.tagName === 'tspan' ? el.textContent : ''].join('|')).join('\n'));
    const current = () => page.evaluate(() => {
      if (!document.querySelector('[data-complete]')?.hidden) return -1;
      return [...document.querySelectorAll('[data-step]')].findIndex(el => !el.hidden);
    });
    const confirmReady = () => page.evaluate(() => { const c = document.querySelector('[data-confirm]'); return !!c && !c.hidden && !c.disabled; });
    const waitFor = async (pred, ms) => { const end = Date.now() + ms; while (Date.now() < end) { if (await pred()) return true; await page.waitForTimeout(150); } return false; };

    let previous = await snapshot();
    for (let i = 0; i < cfg.steps.length; i++) {
      const s = cfg.steps[i];
      if (await current() !== i) { fail(`expected to be on step ${i + 1} (${s.id}) but am on ${await current() + 1}`); break; }
      await page.waitForTimeout(250);
      const moves = [...(s.do ? [s.do] : []), ...(s.also ?? [])];
      const keys = s.type?.keys ?? [];
      for (const k of keys) { const [c, to = 'in'] = k.split('='); await send(c, to); await page.waitForTimeout(120); if (to === 'in') await send(c, 'out', 'release'); }
      for (const m of moves) {
        for (const t of m.through ?? []) { await send(m.control, t); await page.waitForTimeout(120); }
        const times = m.times ?? 1;
        for (let n = 0; n < times; n++) {
          await send(m.control, m.to);
          if (m.hold) await page.waitForTimeout(m.hold + 150);
          if (m.on === 'release' || m.early || times > 1) { await page.waitForTimeout(150); await send(m.control, pos[m.control] ?? 'off', 'release'); }
          await page.waitForTimeout(150);
        }
        pos[m.control] = m.to;
      }
      // Done: the step moved on by itself, or Continue is offered (and, for a played step, enabled).
      const done = await waitFor(async () => (await current()) !== i || await confirmReady(), 20000 + 1000 * (s.ramp?.seconds ?? 0));
      await page.screenshot({ path: join(out, `${slug}-${String(i + 1).padStart(2, '0')}-${s.id}.png`), fullPage: false });
      if (!done) {
        // A cursor slew, head look or knob turn: a gesture this walker does not make. Listed, not failed.
        if (s.turn || (!moves.length && !keys.length)) { skipped.push(`${url}: step ${i + 1} (${s.id}) needs a gesture (cursor slew, look or knob turn); walk stopped there`); break; }
        fail(`step ${i + 1} (${s.id}) could not be completed: no advance and no Continue after its moves`); break;
      }
      const after = await snapshot();
      const text = await page.evaluate(n => document.querySelectorAll('[data-step]')[n]?.textContent ?? '', i);
      if (CHANGE.test(text) && previous === after && !moves.length && !keys.length)
        fail(`step ${i + 1} (${s.id}) says something changes ("${text.match(CHANGE)[0]}") but its panels look the same as at the end of the step before`);
      previous = after;
      if ((await current()) === i) { await page.click('[data-confirm]'); await page.waitForTimeout(150); }
    }
    if (errors.length) fail(`page errors: ${[...new Set(errors)].slice(0, 3).join(' / ')}`);
    report.push({ url, steps: cfg.steps.length, finished: (await current()) === -1 });
  } catch (e) { fail(`walker error: ${e.message.split('\n')[0]}`); }
  finally { await page.close(); }
}

const queue = [...procs];
await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await walk(queue.shift()); }));
await browser.close();
server.close();
await writeFile(join(out, 'walk-report.json'), JSON.stringify({ report, failures, skipped }, null, 2));
if (skipped.length) console.log(`Not walked to the end (${skipped.length}):\n- ${skipped.join('\n- ')}`);
if (failures.length) { console.error(`Procedure walk failed (${failures.length}):\n- ${failures.join('\n- ')}`); process.exit(1); }
console.log(`Procedure walk passed: ${report.length} procedures, screenshots in ${out}.`);
