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
interface Data { regions: Region[]; panels: Record<string, PanelInfo> }

export function startLocator(root: HTMLElement) {
  const host = root.querySelector<HTMLElement>('[data-locator]');
  const dataEl = host?.querySelector('[data-locator-data]');
  if (!host || !dataEl) return;
  const data: Data = JSON.parse(dataEl.textContent!);
  const regions = new Map(data.regions.map(r => [r.id, r]));
  const legendBox = host.querySelector<HTMLElement>('[data-legend]')!;
  const img = host.querySelector<HTMLImageElement>('[data-region-image]')!;
  const svg = host.querySelector<SVGSVGElement>('[data-region-svg]')!;
  const outline = svg.querySelector('[data-outline]')!;
  const note = host.querySelector<HTMLElement>('[data-locator-note]')!;
  const heading = host.querySelector<HTMLElement>('[data-locator-region]')!;
  const panels = () => [...root.querySelectorAll<HTMLElement>('[data-proc-panel]')];

  let step: string[] = [];
  let selected = '';
  let lastRegion = data.regions[0].id;
  const base = (id: string) => id.split(':')[0];

  function legend() {
    legendBox.replaceChildren(...step.map((id, i) => {
      const info = data.panels[id];
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.panel = id;
      if (i === 0) { b.dataset.active = ''; b.setAttribute('aria-current', 'step'); }
      const name = document.createElement('strong'), area = document.createElement('small');
      name.textContent = info?.title ?? id;
      area.textContent = info?.area ?? '';
      b.append(name, area);
      b.addEventListener('click', () => select(id));
      return b;
    }));
  }

  function update() {
    const info = data.panels[selected];
    // A panel not on the map yet leaves the last region showing, without a highlight.
    const r = regions.get(info?.region ?? lastRegion)!;
    lastRegion = r.id;
    const here = !!info?.region;
    if (img.getAttribute('src') !== r.image) img.src = r.image;
    img.alt = here ? `${r.title} with the ${info!.title} highlighted` : `${r.title} panel locations`;
    svg.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`);
    outline.setAttribute('points', here ? info!.outline! : '');
    heading.textContent = r.title;
    note.textContent = !step.length ? 'No cockpit panel on this step.' : here ? '' : `${info?.title ?? 'This panel'} is not on the map yet.`;
    for (const b of legendBox.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.panel === selected));
    for (const p of panels()) {
      const id = base(p.dataset.procPanel!);
      p.toggleAttribute('data-view', id === selected);
      p.toggleAttribute('data-inspect', id === selected && id !== step[0]);
      p.querySelector('[data-locate]')?.setAttribute('aria-pressed', String(id === selected));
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
    selected = step[0] ?? '';
    legend();
    update();
  });
  root.addEventListener('procedure:locate', e => {
    const id = base((e as CustomEvent<{ panel: string }>).detail.panel);
    if (step.includes(id) && id !== selected) select(id);
  });
}
