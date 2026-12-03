/**
 * Keyboard steps for the procedure player's drag bar. The bar's own step is fine-grained for smooth dragging, which would
 * make the arrow keys crawl, so arrows move a second and Page Up/Down five; the move is sent on as an `input` event.
 */
export function scrubKeys(scrub: HTMLInputElement) {
  scrub.addEventListener('keydown', e => {
    const min = +scrub.min, max = +scrub.max, at = +scrub.value;
    const by: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 };
    const to = e.key === 'Home' ? min : e.key === 'End' ? max : e.key in by ? at + by[e.key] * Math.max(1, +scrub.step || 1) : undefined;
    if (to === undefined) return;
    e.preventDefault();
    scrub.value = String(Math.max(min, Math.min(max, to)));
    scrub.dispatchEvent(new Event('input', { bubbles: true }));
  });
}
