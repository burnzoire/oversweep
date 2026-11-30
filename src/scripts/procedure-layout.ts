/**
 * Anchored panel layout for procedures.
 *
 * Two columns: a main slot on the left and a supporting column on the right.
 * A panel that carries over from the previous step keeps its slot, so familiar
 * panels do not jump around; the step's active panel takes the main slot when
 * it is free (moving over from the supporting column if need be), and every
 * other new panel joins the supporting column, which shares its
 * height between however many panels it holds. A main panel that has no
 * supporting panels for its whole run (the consecutive steps it holds the main
 * slot) spans both columns, so large panels get the full width without changing
 * size mid-run. A wide, shallow main panel (sidewall, FUEL) spans the top
 * instead, at its own height, with the supporting panels side by side below.
 * Worked out once for the whole procedure, so stepping back gives
 * the same layout as stepping forward.
 */
export interface Slots { main?: string; side: string[]; wide?: boolean }

export function anchoredSlots(steps: { panels: string[] }[]): Slots[] {
  const out: Slots[] = [];
  let prev: Slots = { side: [] };
  for (const s of steps) {
    const panels = [...new Set(s.panels)];
    const main = prev.main && panels.includes(prev.main) ? prev.main : panels[0];
    const side = prev.side.filter(p => panels.includes(p) && p !== main);
    for (const p of panels) if (p !== main && !side.includes(p)) side.push(p);
    prev = { main, side };
    out.push(prev);
  }
  for (let i = 0; i < out.length;) {
    let j = i;
    while (j < out.length && out[j].main && out[j].main === out[i].main) j++;
    if (j === i) { i++; continue; }
    const wide = out.slice(i, j).every(s => !s.side.length);
    for (let k = i; k < j; k++) out[k].wide = wide;
    i = j;
  }
  return out;
}

/** Width-to-height ratio from which a main panel counts as wide and shallow. */
const SHALLOW = 1.6;

/**
 * Place a step's panels in one row (main panel first, then the supporting panels in their kept order). Each panel's
 * share of the row follows its shape (--r), so the row's panels share a height; --sum sets how wide the row may grow.
 */
export function applySlots(layout: HTMLElement, panels: HTMLElement[], slots: Slots) {
  const order = [slots.main, ...slots.side].filter((id): id is string => !!id);
  let sum = 0;
  for (const p of panels) {
    const k = order.indexOf(p.dataset.procPanel!);
    p.style.order = k >= 0 ? String(k) : '';
    const ratio = Number(getComputedStyle(p.querySelector('.cockpit-panel') ?? p).getPropertyValue('--ratio')) || 1;
    p.style.setProperty('--r', String(ratio));
    if (k >= 0) sum += ratio;
  }
  layout.style.setProperty('--sum', String(sum || 1));
  layout.style.setProperty('--n', String(order.length || 1));
}

/** Lay out a step's panels and tell the cockpit locator which panels the step shows. */
export function showStep(root: HTMLElement, panels: HTMLElement[], ids: string[], slots: Slots | undefined, finished: boolean) {
  const layout = root.querySelector<HTMLElement>('.cockpit-layout');
  if (layout && slots && !finished) applySlots(layout, panels, slots);
  root.dispatchEvent(new CustomEvent('procedure:step', { detail: { panels: finished ? [] : ids } }));
}
