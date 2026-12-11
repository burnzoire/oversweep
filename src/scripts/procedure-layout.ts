/**
 * Anchored panel layout for procedures.
 *
 * Panels sit in one row in a fixed left-to-right order for the whole procedure
 * (the cockpit's own order: left console, left auxiliary, instrument panel,
 * right auxiliary, right console), so a panel never jumps sideways when another
 * appears. Every panel in the row shares one height: the standard height when
 * the row fits, else the height at which it just fits.
 */
export interface Slots { main?: string; side: string[] }

/** `rank` orders panels left to right (lower first); panels it does not list go last, in step order. */
export function anchoredSlots(steps: { panels: string[] }[], rank: Record<string, number> = {}): Slots[] {
  return steps.map(s => {
    const panels = [...new Set(s.panels)]
      .map((id, i) => ({ id, i }))
      .sort((a, b) => (rank[a.id] ?? 1e6) - (rank[b.id] ?? 1e6) || a.i - b.i)
      .map(p => p.id);
    return { main: panels[0], side: panels.slice(1) };
  });
}

/** The tallest a row of panels grows, in rem, and the least it shrinks to before it overflows. */
const MAX_H = 36, MIN_H = 16, MAX_W = 44;

/** Place a step's panels in one row, in order, at one shared height. Each panel's width follows its shape (--r). */
export function applySlots(layout: HTMLElement, panels: HTMLElement[], slots: Slots) {
  const order = [slots.main, ...slots.side].filter((id): id is string => !!id);
  const shown: { el: HTMLElement; r: number }[] = [];
  for (const p of panels) {
    const k = order.indexOf(p.dataset.procPanel!);
    p.style.order = k >= 0 ? String(k) : '';
    const r = Number(getComputedStyle(p.querySelector('.cockpit-panel') ?? p).getPropertyValue('--ratio')) || 1;
    p.style.setProperty('--r', String(r));
    if (k >= 0) shown[k] = { el: p, r };
  }
  const all = shown.filter(Boolean);
  // The helmet view is the picture the step is about, so it has a row to itself above the controls.
  const view = all.find(p => p.el.dataset.procPanel === 'helmet');
  if (view) {
    view.el.style.order = '-1';
    view.el.style.width = '100%';
  }
  const row = all.filter(p => p !== view);
  layout.dataset.count = String(row.length);
  if (!row.length) return;
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  const cs = getComputedStyle(row[0].el);
  const chrome = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth);
  const gap = parseFloat(getComputedStyle(layout).columnGap) || 20;
  const sum = row.reduce((t, p) => t + p.r, 0);
  const cap = Math.min(MAX_H * rem, Math.max(MIN_H * rem, window.innerHeight - 19 * rem));
  const fit = (layout.clientWidth - row.length * chrome - (row.length - 1) * gap) / sum;
  const widest = Math.max(...row.map(p => p.r));
  const h = Math.max(MIN_H * rem * 0.6, Math.min(cap, fit, (MAX_W * rem - chrome) / widest));
  for (const p of row) p.el.style.width = `${Math.floor(p.r * h + chrome)}px`;
}

/** Lay out a step's panels and tell the cockpit locator which panels the step shows. */
let resizeTimer = 0;
export function showStep(root: HTMLElement, panels: HTMLElement[], ids: string[], slots: Slots | undefined, finished: boolean) {
  const layout = root.querySelector<HTMLElement>('.cockpit-layout');
  if (layout && slots && !finished) {
    applySlots(layout, panels, slots);
    window.onresize = () => { clearTimeout(resizeTimer); resizeTimer = window.setTimeout(() => applySlots(layout, panels, slots), 80); };
  }
  root.dispatchEvent(new CustomEvent('procedure:step', { detail: { panels: finished ? [] : ids.filter(id => id !== 'helmet') } }));
}
