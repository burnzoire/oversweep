/**
 * Cockpit locator behaviour (see CockpitLocator.astro).
 *
 * Listens for `procedure:step` ({ panels }) from the procedure script: the step's
 * first panel is selected and its region shown. Choosing another panel in the
 * list (or its heading in the layout) locates it without advancing the
 * procedure; `procedure:locate` ({ panel }) does the same from elsewhere (hint
 * links). Panels in the procedure layout get `data-view` (the selected panel,
 * the only one shown on phones) and `data-inspect` (selected but not active).
 */
interface Region { id: string; title: string; image: string; width: number; height: number }
interface PanelInfo { title: string; area: string; region?: string; outline?: string }
interface Data { regions: Region[]; panels: Record<string, PanelInfo>; eitherOf?: { ids: string[]; title: string }[] }

export function startLocator(root: HTMLElement) {
  const host = root.querySelector<HTMLElement>('[data-locator]');
  const dataEl = host?.querySelector('[data-locator-data]');
  if (!host || !dataEl) return;
  const data: Data = JSON.parse(dataEl.textContent!);
  const regions = new Map(data.regions.map(r => [r.id, r]));
  const legendBox = host.querySelector<HTMLElement>('[data-legend]')!;
  const img = host.querySelector<HTMLImageElement>('[data-region-image]')!;
  const svg = host.querySelector<SVGSVGElement>('[data-region-svg]')!;
  const outlines = svg.querySelector('[data-outlines]')!;
  const note = host.querySelector<HTMLElement>('[data-locator-note]')!;
  const heading = host.querySelector<HTMLElement>('[data-locator-region]')!;
  const panels = () => [...root.querySelectorAll<HTMLElement>('[data-proc-panel]')];

  /** Panels that are one of two interchangeable displays (the MFDs): shown as either, unless the step names a side. */
  const either = new Map(data.eitherOf?.flatMap(e => e.ids.map(id => [id, e] as const)));
  let step: string[] = [];
  let generic = new Set<string>();
  let selected = '';
  let lastRegion = data.regions[0].id;
  const base = (id: string) => id.split(':')[0];

  const nameOf = (id: string) => generic.has(id) ? either.get(id)!.title : data.panels[id]?.title ?? id;
  const panelName = host.querySelector<HTMLElement>('[data-locator-panel]')!;

  /** Small previous / next arrows step through the step's panels (hidden when the step has a single panel). */
  function legend() {
    const arrow = (label: string, text: string, dir: number) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.setAttribute('aria-label', label);
      b.addEventListener('click', () => select(step[(step.indexOf(selected) + dir + step.length) % step.length]));
      return b;
    };
    legendBox.replaceChildren(arrow('Previous location', '\u2039', -1), arrow('Next location', '\u203a', 1));
    legendBox.hidden = step.length < 2;
  }

  function update() {
    const info = data.panels[selected];
    // A panel not on the map yet leaves the last region showing, without a highlight.
    const r = regions.get(info?.region ?? lastRegion)!;
    lastRegion = r.id;
    const here = !!info?.region;
    // Show the map only once its image has loaded, so it never visibly swaps in.
    const show = () => img.classList.add('ready');
    if (img.getAttribute('src') !== r.image) { img.classList.remove('ready'); img.onload = show; img.src = r.image; }
    else if (img.complete && img.naturalWidth) show(); else img.onload = show;
    img.alt = here ? `${r.title} with the ${info!.title} highlighted` : `${r.title} panel locations`;
    svg.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`);
    const shapes = !here ? [] : generic.has(selected) ? either.get(selected)!.ids.map(i => data.panels[i]?.outline).filter(Boolean) as string[] : [info!.outline!];
    outlines.replaceChildren(...shapes.map(points => { const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon'); poly.setAttribute('points', points); return poly; }));
    heading.textContent = r.title;
    note.textContent = !step.length ? 'No cockpit panel on this step.' : here ? '' : `${info?.title ?? 'This panel'} is not on the map yet.`;
    panelName.textContent = selected ? nameOf(selected) : '';
    for (const p of panels()) {
      const id = base(p.dataset.procPanel!);
      p.toggleAttribute('data-view', id === selected);
      p.toggleAttribute('data-inspect', id === selected && id !== step[0]);
      p.querySelector('[data-locate]')?.setAttribute('aria-pressed', String(id === selected));
      const title = p.querySelector<HTMLElement>('.proc-title');
      if (title) { title.dataset.title ??= title.textContent!; title.textContent = generic.has(id) ? either.get(id)!.title : title.dataset.title; }
    }
  }

  function select(id: string) { selected = id; update(); }

  // Panel headings in the layout locate their panel.
  root.addEventListener('click', e => {
    const b = (e.target as Element).closest<HTMLElement>('[data-locate]');
    if (b) select(base(b.dataset.locate!));
  });
  root.addEventListener('procedure:step', e => {
    step = [...new Set((e as CustomEvent<{ panels: string[] }>).detail.panels.map(base))];
    // An MFD step that names no side works on either display.
    generic = new Set((root.querySelector<HTMLElement>('[data-step]:not([hidden])')?.dataset.generic ?? '').split(' ').filter(id => either.has(id)));
    selected = step[0] ?? '';
    legend();
    update();
  });
  root.addEventListener('procedure:locate', e => {
    const id = base((e as CustomEvent<{ panel: string }>).detail.panel);
    if (step.includes(id) && id !== selected) select(id);
  });
}
