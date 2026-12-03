/**
 * Fills the cockpit drawings' world slots (`data/cockpit/world.ts`) with pictures rendered in 3D, as they come into
 * view. Three.js is loaded only when a slot is first shown. A drawing that is replaced every frame of a playback
 * keeps the last picture until the next one is ready, so nothing blinks.
 */
import type { WorldSpec } from '../data/cockpit/world';

const SVG = 'http://www.w3.org/2000/svg';
const KEPT = 96;
/** Finished pictures by what they show and their size; the oldest go first. */
const pictures = new Map<string, string>();
/** For each drawing and kind of view: the last picture shown there, and whether one is being drawn. */
const channels = new Map<string, { last?: string; busy?: boolean }>();
const drawingIds = new WeakMap<Element, number>();
let drawings = 0;
let renderer: Promise<typeof import('./three/world-renderer')> | undefined;
let failed = false;
const broken = new Set<string>();

interface Wanted { slot: SVGGElement; spec: WorldSpec; box: [number, number, number, number]; width: number; key: string; channel: string }

function shown(slot: Element, svg: SVGSVGElement) {
  for (let el: Element | null = slot; el && el !== svg; el = el.parentElement) if (el.getAttribute('display') === 'none') return false;
  if (document.hidden || !svg.getClientRects().length) return false;
  // On screen, or near enough to be there with the next scroll.
  const { top, bottom } = svg.getBoundingClientRect();
  return bottom > -innerHeight / 2 && top < innerHeight * 1.5;
}

function wanted(slot: SVGGElement): Wanted | undefined {
  const svg = slot.ownerSVGElement;
  if (!svg || !shown(slot, svg)) return;
  const spec = JSON.parse(slot.dataset.world!) as WorldSpec;
  const box = slot.dataset.box!.split(' ').map(Number) as Wanted['box'];
  const m = slot.getScreenCTM();
  if (!m) return;
  // Sharp at the size it is seen, in steps so a resize does not redraw at every pixel.
  const px = box[2] * Math.hypot(m.a, m.b) * Math.min(devicePixelRatio, 2);
  const sharp = Math.max(256, Math.min(1536, Math.ceil(px / 256) * 256));
  const width = spec.k === 'depot' && spec.digital ? Math.round(sharp / spec.digital) : sharp;
  const id = drawingIds.get(svg) ?? (drawingIds.set(svg, ++drawings), drawings);
  const kind = spec.k === 'still' ? spec.id : spec.k;
  // A picture-in-picture is the same kind of view at another scale, and must not stand in for the main one.
  const root = svg.getScreenCTM()!, scale = (Math.hypot(m.a, m.b) / Math.hypot(root.a, root.b)).toFixed(2);
  // The bandit looks the same wherever it is on the glass.
  const place = spec.k === 'bandit' ? `${box[2]} ${box[3]}` : slot.dataset.box;
  return { slot, spec, box, width, key: `${slot.dataset.world}|${place}|${width}`, channel: `${id}/${kind}/${box[2]}/${scale}` };
}

function put(w: Wanted, url: string) {
  let image = w.slot.querySelector('image');
  if (!image) {
    image = document.createElementNS(SVG, 'image');
    const [x, y, width, height] = w.box;
    for (const [k, v] of Object.entries({ x, y, width, height, preserveAspectRatio: 'none' })) image.setAttribute(k, String(v));
    w.slot.append(image);
  }
  if (image.getAttribute('href') !== url) image.setAttribute('href', url);
}

function remember(key: string, url: string) {
  pictures.set(key, url);
  for (const [old, stale] of pictures) {
    if (pictures.size <= KEPT) break;
    if ([...channels.values()].some(c => c.last === stale)) continue;
    pictures.delete(old);
    URL.revokeObjectURL(stale);
  }
}

function unavailable(slot: SVGGElement) {
  if (slot.firstElementChild) return;
  const [x, y, width, height] = slot.dataset.box!.split(' ').map(Number);
  if (width < 40) return;
  const text = document.createElementNS(SVG, 'text');
  for (const [k, v] of Object.entries({ x: x + width / 2, y: y + height / 2, 'text-anchor': 'middle', 'font-size': 4, fill: 'currentColor', stroke: 'none' })) text.setAttribute(k, String(v));
  text.textContent = '3D view unavailable';
  slot.append(text);
}

const load = () => (renderer ??= import('./three/world-renderer').then(world => { world.start(scan); return world; }));

async function draw(w: Wanted) {
  const channel = channels.get(w.channel)!;
  channel.busy = true;
  let world: Awaited<ReturnType<typeof load>> | undefined;
  try {
    world = await load();
    const url = URL.createObjectURL(await world.picture(w.spec, w.box, w.width));
    const probe = new Image();
    probe.src = url;
    await probe.decode();
    // Another drawing may have finished the same picture meanwhile.
    const first = pictures.get(w.key);
    if (first) URL.revokeObjectURL(url);
    channel.last = first ?? url;
    if (!first) remember(w.key, url);
  } catch (error) {
    channel.busy = false;
    // Scanning again now would only fail again; a restored context scans for itself.
    if (world?.lost()) return;
    if (world) broken.add(w.key);
    else failed = true;
    console.warn('Outside view not drawn', error);
  }
  channel.busy = false;
  scan();
}

function scan() {
  for (const slot of document.querySelectorAll<SVGGElement>('g[data-world]')) {
    const w = wanted(slot);
    if (!w) continue;
    const ready = pictures.get(w.key);
    const channel = channels.get(w.channel) ?? (channels.set(w.channel, {}), channels.get(w.channel)!);
    if (ready) { channel.last = ready; put(w, ready); continue; }
    if (failed || broken.has(w.key)) { unavailable(slot); continue; }
    // Meanwhile the previous picture of this view stands in.
    if (channel.last) put(w, channel.last);
    if (!channel.busy) void draw(w);
  }
}

let watching = false;
export function watchWorlds() {
  if (watching) return;
  watching = true;
  let queued = false;
  const soon = () => {
    if (queued) return;
    queued = true;
    queueMicrotask(() => { queued = false; scan(); });
  };
  new MutationObserver(soon).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['display', 'hidden', 'class', 'style', 'open', 'data-ready'] });
  addEventListener('resize', soon);
  addEventListener('scroll', soon, { capture: true, passive: true });
  document.addEventListener('visibilitychange', soon);
  soon();
}
