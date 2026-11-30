/**
 * Cockpit locator behaviour (see CockpitLocator.astro).
 *
 * Listens for `procedure:step` ({ panels }) from the procedure script: the step's
 * first panel is selected and its region shown. Choosing another panel in the
 * legend locates it without advancing the procedure; `procedure:locate`
 * ({ panel }) does the same from elsewhere (hint links). Browsing a region in the
 * selector clears the highlight there; choosing a panel or changing step brings
 * it back. Panels in the procedure layout get `data-view` (the selected panel,
 * the only one shown on phones) and `data-inspect` (selected but not active).
 */
interface Region { id: string; title: string; image: string; width: number; height: number; overview: [number, number][] }
interface PanelInfo { title: string; area: string; region?: string; outline?: string }
interface Data { regions: Region[]; panels: Record<string, PanelInfo> }

export function startLocator(root: HTMLElement) {
  const host = root.querySelector<HTMLElement>('[data-locator]');
  const dataEl = host?.querySelector('[data-locator-data]');
  if (!host || !dataEl) return;
  const data: Data = JSON.parse(dataEl.textContent!);
  const regions = new Map(data.regions.map(r => [r.id, r]));
  const views = [...host.querySelectorAll<HTMLElement>('[data-locator-view]')];
  const dialog = host.querySelector<HTMLDialogElement>('[data-map-dialog]')!;
  const panels = () => [...root.querySelectorAll<HTMLElement>('[data-proc-panel]')];

  let step: string[] = [];
  let selected = '';
  let browsing = '';
  let lastRegion = data.regions[0].id;
  let opener: HTMLElement | null = null;

  const base = (id: string) => id.split(':')[0];

  function legend() {
    for (const view of views) {
      const box = view.querySelector<HTMLElement>('[data-legend]')!;
      box.replaceChildren(...step.map((id, i) => {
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
  }

  function update() {
    const info = data.panels[selected];
    const regionId = browsing || info?.region || lastRegion;
    lastRegion = regionId;
    const r = regions.get(regionId)!;
    const here = !!info?.region && info.region === regionId;
    let note = '';
    if (!step.length) note = 'No cockpit panel on this step.';
    else if (info && !info.region) note = `${info.title} is not on the map yet.`;
    for (const view of views) {
      const select = view.querySelector<HTMLSelectElement>('[data-region]')!;
      select.value = regionId;
      const img = view.querySelector<HTMLImageElement>('[data-region-image]')!;
      if (img.getAttribute('src') !== r.image) img.src = r.image;
      img.alt = here ? `${r.title} with the ${info!.title} highlighted` : `${r.title} panel locations`;
      img.parentElement!.style.aspectRatio = `${r.width}/${r.height}`;
      const svg = view.querySelector<SVGSVGElement>('[data-region-svg]')!;
      svg.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`);
      svg.querySelector('[data-outline]')!.setAttribute('points', here ? info!.outline! : '');
      view.querySelector('[data-overview]')?.setAttribute('points', r.overview.map(p => p.join(',')).join(' '));
      view.querySelector('[data-locator-note]')!.textContent = note;
      const current = view.querySelector('[data-locator-current]');
      if (current) {
        current.replaceChildren();
        if (info) {
          const name = document.createElement('strong'), area = document.createElement('small');
          name.textContent = info.title;
          area.textContent = info.region ? info.area : `${info.area} · not on the map yet`;
          current.append(name, area);
        } else if (!step.length) current.textContent = 'No cockpit panel on this step.';
      }
      for (const b of view.querySelectorAll<HTMLButtonElement>('[data-legend] button')) b.setAttribute('aria-pressed', String(b.dataset.panel === selected));
    }
    for (const p of panels()) {
      const id = base(p.dataset.procPanel!);
      p.toggleAttribute('data-view', id === selected);
      p.toggleAttribute('data-inspect', id === selected && id !== step[0]);
      p.querySelector('[data-locate]')?.setAttribute('aria-pressed', String(id === selected));
    }
  }

  function select(id: string) {
    selected = id; browsing = '';
    update();
  }

  for (const view of views) {
    view.querySelector<HTMLSelectElement>('[data-region]')!.addEventListener('change', e => {
      browsing = (e.target as HTMLSelectElement).value;
      update();
    });
  }

  host.querySelector<HTMLButtonElement>('[data-map-open]')!.addEventListener('click', e => {
    opener = e.currentTarget as HTMLElement;
    dialog.showModal();
  });
  // Escape and the Close button both close the dialog; focus goes back to the button that opened it.
  dialog.addEventListener('close', () => { opener?.focus(); opener = null; });
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });

  root.addEventListener('procedure:step', e => {
    step = [...new Set((e as CustomEvent<{ panels: string[] }>).detail.panels.map(base))];
    selected = step[0] ?? '';
    browsing = '';
    legend();
    update();
  });
  // Panel headings in the layout locate their panel.
  root.addEventListener('click', e => {
    const b = (e.target as Element).closest<HTMLElement>('[data-locate]');
    if (b) select(base(b.dataset.locate!));
  });
  root.addEventListener('procedure:locate', e => {
    const id = base((e as CustomEvent<{ panel: string }>).detail.panel);
    if (step.includes(id) && id !== selected) select(id);
  });
}
