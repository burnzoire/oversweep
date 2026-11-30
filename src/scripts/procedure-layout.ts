/**
 * Anchored panel layout for procedures.
 *
 * Two columns: a main slot on the left and a supporting column on the right.
 * A panel that carries over from the previous step keeps its slot, so familiar
 * panels do not jump around; a new active panel takes the main slot when it is
 * free, and every other new panel joins the supporting column, which shares its
 * height between however many panels it holds. Worked out once for the whole
 * procedure, so stepping back gives the same layout as stepping forward.
 */
export interface Slots { main?: string; side: string[] }

export function anchoredSlots(steps: { panels: string[] }[]): Slots[] {
  const out: Slots[] = [];
  let prev: Slots = { side: [] };
  for (const s of steps) {
    const panels = [...new Set(s.panels)];
    const main = prev.main && panels.includes(prev.main) ? prev.main : panels[0] && !prev.side.includes(panels[0]) ? panels[0] : undefined;
    const side = prev.side.filter(p => panels.includes(p) && p !== main);
    for (const p of panels) if (p !== main && !side.includes(p)) side.push(p);
    prev = { main, side };
    out.push(prev);
  }
  return out;
}

/** Place a step's panels in their slots (grid placement only; showing and hiding stays with the procedure). */
export function applySlots(layout: HTMLElement, panels: HTMLElement[], slots: Slots) {
  layout.style.setProperty('--side-rows', String(Math.max(1, slots.side.length)));
  layout.toggleAttribute('data-main-empty', !slots.main);
  for (const p of panels) {
    const id = p.dataset.procPanel!;
    const row = slots.side.indexOf(id);
    p.style.gridColumn = id === slots.main ? '1' : row >= 0 ? '2' : '';
    p.style.gridRow = id === slots.main ? '1 / -1' : row >= 0 ? String(row + 1) : '';
  }
}
