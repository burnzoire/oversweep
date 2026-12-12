import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Lints the built guided-procedure pages for mistakes reviews keep finding by eye:
//  1. a {{phrase|k}} button whose hint k does not exist (the ring lands nowhere or on the wrong thing);
//  2. a hint skipped between used ones (a sign the indices are shifted by one); trailing unused hints are only listed as notes;
//  3. a ramped step that has no Continue button to hold back.
// Run after `npm run build`.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const base = path.join(root, "dist/manual/aircraft-procedures");

async function pages(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...await pages(p));
    else if (e.name === "index.html") out.push(p);
  }
  return out;
}

/** The JSON value that starts at `html[at]` (an opening [ or {), by bracket matching outside strings. */
function jsonAt(html, at) {
  let depth = 0, str = false;
  for (let i = at; i < html.length; i++) {
    const c = html[i];
    if (str) { if (c === "\\") i++; else if (c === '"') str = false; continue; }
    if (c === '"') str = true;
    else if (c === "[" || c === "{") depth++;
    else if (c === "]" || c === "}") { if (--depth === 0) return JSON.parse(html.slice(at, i + 1)); }
  }
  return null;
}

const problems = [], notes = [];
let checked = 0;
for (const file of await pages(base)) {
  const html = await readFile(file, "utf8");
  const at = html.indexOf('"steps":[');
  if (at < 0 || !html.includes('class="procedure-step"')) continue;
  const steps = jsonAt(html, at + '"steps":'.length);
  const blocks = html.split('<li class="procedure-step"').slice(1);
  const name = path.relative(base, path.dirname(file));
  if (!steps || steps.length !== blocks.length) { problems.push(`${name}: could not match ${steps?.length} configured steps to ${blocks.length} step blocks`); continue; }
  checked++;
  steps.forEach((s, i) => {
    const used = new Set([...blocks[i].matchAll(/data-hint="(\d+)"/g)].map(m => +m[1]));
    const n = (s.hints ?? []).length;
    for (const k of used) if (k >= n) problems.push(`${name} step ${i + 1} (${s.id}): a phrase points at hint ${k} but the step lists ${n}`);
    const top = Math.max(-1, ...used);
    (s.hints ?? []).forEach((_, k) => {
      if (used.has(k) || !used.size) return;
      (k < top ? problems : notes).push(`${name} step ${i + 1} (${s.id}): hint ${k} is never used${k < top ? " but a later one is (indices shifted?)" : ""}`);
    });
    if (s.ramp && !s.confirm) problems.push(`${name} step ${i + 1} (${s.id}): a ramp needs a Continue button to hold back`);
  });
}

if (problems.length) { console.error(`Procedure lint failed (${problems.length}):\n- ${problems.join("\n- ")}`); process.exit(1); }
if (notes.length) console.log(`Notes (${notes.length} unused trailing hints, not failures):\n- ${notes.join("\n- ")}`);
console.log(`Procedure lint passed: ${checked} procedure pages.`);
