/**
 * F-16C air-to-air refuelling on the shared cockpit panels.
 *
 * The panels move their own controls and report each move as `cockpit:change`;
 * this script owns the procedure. It lights the AR status indicator from the
 * door, the boom and the disconnect, runs the fuel quantity indicator up while
 * the boom is latched (on the shared player, so it can be paused, replayed and
 * dragged through), puts the FCR into standby override and steps the TACAN
 * mode on the DED, and sends them back with `cockpit:indicate`. Steps flown
 * against the tanker also show it in 3D, with its director lights.
 */
import { showStep, type Slots } from './procedure-layout';
import { scrubKeys } from './procedure-player';
import type { TankerScene, TankerState } from './tanker-3d';

interface StepDo { control: string; to: string }
interface Step { id: string; panels: string[]; do?: StepDo; also?: StepDo[]; confirm?: string }
interface Config { slots?: Slots[]; aircraft: string; initial: Record<string, string>; labels: Record<string, string>; names: Record<string, string>; orders: Record<string, string[]>; steps: Step[] }
/** `taken`: the fraction of the offload aboard; `seen`: the transfer has played through; `disc`: ms the DISC light still has to run. */
interface State { ded: string; ovrd: boolean; contact: boolean; disc: number; taken: number; seen: boolean }

// Illustrative fuel, lb: [before, after] for each fuselage pointer and for each internal wing tank (3,200 to 6,200 in all).
const AL = [1350, 2450], FR = [1550, 2750], WING = [150, 500];
// The transfer is compressed.
const TRANSFER_S = 14, DISC_MS = 3000, TICK = 100;
/** The tanker as each flying step sees it; director light cells run 0 (red, D or F) to 4 (red, U or A), 2 centred. */
const TANKER: Record<string, TankerState> = {
  intent: { view: 'rendezvous' },
  precontact: { view: 'precontact' },
  approach: { view: 'approach', vertical: 3, longitudinal: 1 },
  contact: { view: 'contact', vertical: 2, longitudinal: 2 },
  transfer: { view: 'contact', vertical: 2, longitudinal: 2, hold: true },
  disconnect: { view: 'disconnect' },
  separate: { view: 'back' },
};
const SEEN: Record<TankerState['view'], string> = {
  rendezvous: 'KC-135 tanker ahead and above, seen from behind and below during the rendezvous.',
  precontact: 'KC-135 directly ahead and above, its boom lowered, from the pre-contact position.',
  approach: 'Moving in under the KC-135, the boom coming down overhead.',
  contact: 'In contact under the KC-135, the boom just above the canopy.',
  disconnect: 'Still under the KC-135 just after the disconnect, the boom retracting and rising clear.',
  back: 'Backed away to the pre-contact position behind the KC-135, the boom raised clear.',
};
const CELL = { vertical: ['red down arrow', 'green down arrow', 'centre bar', 'green up arrow', 'red up arrow'], longitudinal: ['red forward dash', 'green forward dash', 'centre dash', 'green aft dash', 'red aft dash'] };
/** The director lights as the guide draws them (p. 163): a D-to-U column of arrows and an F-to-A row of dashes, lit cells in colour. */
function directorKey(v?: number, l?: number) {
  const fill = (i: number, on?: number) => i === on ? (i === 0 || i === 4 ? '#ff2a1f' : '#1fd14a') : '#5b5f66';
  const vert = [0, 1, 2, 3, 4].map(i => {
    const y = 22 + i * 15;
    return i === 2 ? `<rect x="8" y="${y - 2.5}" width="14" height="5" fill="${fill(i, v)}"/>`
      : `<path d="${i < 2 ? `M8 ${y - 5}H22L15 ${y + 5}Z` : `M8 ${y + 5}H22L15 ${y - 5}Z`}" fill="${fill(i, v)}"/>`;
  }).join('');
  const long = [0, 1, 2, 3, 4].map(i => `<rect x="${52 + i * 18}" y="17.5" width="12" height="5" fill="${fill(i, l)}"/>`).join('');
  const t = (x: number, y: number, s: string) => `<text x="${x}" y="${y}" font-size="10" font-weight="700" fill="#e8e8e8" text-anchor="middle" font-family="system-ui,sans-serif">${s}</text>`;
  return `<svg viewBox="0 0 150 112"><rect width="150" height="112" rx="4" fill="rgb(20 22 26 / .82)"/><rect x="2" y="2" width="26" height="108" rx="2" fill="#3a3d42"/>${t(15, 12, 'D')}${vert}${t(15, 106, 'U')}<rect x="34" y="8" width="114" height="24" rx="2" fill="#3a3d42"/>${t(42, 24, 'F')}${long}${t(142, 24, 'A')}</svg>`;
}
const initialState = (): State => ({ ded: 'cni-aa', ovrd: false, contact: false, disc: 0, taken: 0, seen: false });

export function startRefuelModel(root: HTMLElement, cfg: Config) {
  const all = <T extends Element>(sel: string) => [...root.querySelectorAll<T>(sel)];
  const one = <T extends Element>(sel: string) => root.querySelector<T>(sel)!;
  const stepEls = all<HTMLElement>('[data-step]');
  const previous = one<HTMLButtonElement>('[data-prev]');
  const confirm = one<HTMLButtonElement>('[data-confirm]');
  const restart = one<HTMLButtonElement>('[data-restart]');
  const progress = one<HTMLElement>('[data-progress]');
  const feedback = one<HTMLElement>('[data-feedback]');
  const visual = one<HTMLElement>('[data-visual]');
  const complete = one<HTMLElement>('[data-complete]');
  const panels = all<HTMLElement>('[data-proc-panel]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const outside = root.querySelector<HTMLElement>('[data-proc-panel="tanker"]');
  const view = outside?.querySelector<HTMLElement>('[data-outside-view]');
  const key = outside?.querySelector<HTMLElement>('[data-director]');
  let tanker: Promise<TankerScene | undefined> | undefined;

  try { sessionStorage.removeItem(`oversweep:cockpit:${cfg.aircraft}`); } catch { /* storage unavailable */ }
  let pos: Record<string, string> = { ...cfg.initial };
  let st = initialState();
  let step = 0;
  let finished = false;
  let made = new Set<string>();
  const history: { pos: Record<string, string>; st: State }[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;

  const setPositions = (p: Record<string, string>) => dispatchEvent(new CustomEvent('cockpit:set', { detail: { positions: p } }));
  const say = (t: string, retry = false) => { feedback.textContent = t; feedback.classList.toggle('retry', retry); };
  const name = (control: string) => cfg.names[control] ?? control;
  const instruction = (w: StepDo) => (cfg.orders[w.control] ?? []).join() === 'out,in'
    ? `press ${name(w.control)}`
    : `set the ${(cfg.labels[`${w.control}.${w.to}`] ?? `${name(w.control)} to ${w.to}`)}`;
  const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
  const moves = (s: Step) => [...(s.do ? [s.do] : []), ...(s.also ?? [])];
  const pending = (s: Step) => moves(s).filter(w => !made.has(w.control));

  function indicate() {
    const open = pos['fuel.air-refuel'] === 'open';
    const lamp = !open ? undefined : st.disc > 0 ? 'disc' : st.contact ? 'ar-nws' : 'rdy';
    const between = ([a, b]: number[]) => a + (b - a) * st.taken;
    const al = between(AL), fr = between(FR), wing = between(WING);
    const cmdsOn = pos['cmds.mode'] !== 'off', ch = pos['cmds.ch'] === 'on', fl = pos['cmds.fl'] === 'on';
    const counts = !cmdsOn ? 'off' : ch && fl ? 'ch-fl' : ch ? 'ch' : fl ? 'fl' : 'off';
    const sel = pos['fuel-qty-sel.fuel-qty-sel'];
    const [left, right] = sel === 'test' ? [2000, 2000] : sel === 'rsvr' ? [480, 480] : sel === 'int-wing' ? [wing, wing] : sel === 'ext-wing' || sel === 'ext-ctr' ? [0, 0] : [al, fr];
    dispatchEvent(new CustomEvent('cockpit:indicate', { detail: {
      lit: lamp ? [`ar-nws-indicator.${lamp}`] : [],
      readings: { 'fuel-qty.al': left, 'fuel-qty.fr': right, 'fuel-qty.total': sel === 'test' ? 6000 : Math.round((al + fr + 2 * wing) / 10) * 10 },
      pages: { 'left-mfd.display': st.ovrd ? 'fcr-stby' : 'fcr-not-soi', 'ded.display': st.ded, 'cmds.status-go': cmdsOn ? 'lit' : 'off', 'cmds.quantity': counts },
    } }));
    holdConfirm();
  }

  /** Keep Confirm disabled while the step's indication is still on its way: the fuel coming aboard, or DISC running before RDY. */
  function holdConfirm() {
    if (finished) return;
    const id = cfg.steps[step].id;
    let wait: boolean, text: string;
    if (id === 'transfer') {
      wait = !st.seen;
      text = wait ? 'Fuel is flowing (compressed to 14 seconds here). Watch TOTAL. Pause it or drag through it below.' : 'The offload is aboard. Replay it or drag through it below, then confirm.';
    } else if (id === 'disconnect' && made.has('stick.msl-step')) {
      wait = st.disc > 0;
      text = wait ? 'DISC is lit. The system recycles in 3 seconds.' : 'RDY is lit again. Confirm.';
    } else return;
    if (confirm.disabled === wait) return;
    confirm.disabled = wait;
    say(text);
  }

  setInterval(() => {
    if (st.disc <= 0) return;
    st.disc = Math.max(0, st.disc - TICK);
    indicate();
  }, TICK);

  const player = one<HTMLElement>('[data-player]');
  const playBtn = one<HTMLButtonElement>('[data-play]');
  const scrub = one<HTMLInputElement>('[data-scrub]');
  const clock = one<HTMLElement>('[data-clock]');
  let t = 0, frame = 0, lastFrame = 0;
  // Spoken time: refreshed on each seek but only put on the bar when not playing, so it is not re-announced every frame.
  let said = '';
  const mmss = (v: number) => `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}`;
  function seek(v: number) {
    t = Math.max(0, Math.min(TRANSFER_S, v));
    st.taken = t / TRANSFER_S;
    if (t >= TRANSFER_S) st.seen = true;
    scrub.value = String(t);
    clock.textContent = `${mmss(t)} / ${mmss(TRANSFER_S)} of playback`;
    said = `${mmss(t)} of playback`;
    if (playBtn.dataset.state !== 'pause') scrub.setAttribute('aria-valuetext', said);
    void tanker?.then(scene => scene?.at(t));
    indicate();
  }
  function setPlaying(on: boolean) {
    cancelAnimationFrame(frame);
    const end = t >= TRANSFER_S;
    playBtn.dataset.state = on ? 'pause' : end ? 'replay' : 'play';
    playBtn.setAttribute('aria-label', on ? 'Pause' : end ? 'Replay' : 'Play');
    if (!on) scrub.setAttribute('aria-valuetext', said);
    if (!on) return;
    lastFrame = performance.now();
    const tick = (now: number) => {
      seek(t + (now - lastFrame) / 1000); lastFrame = now;
      if (t >= TRANSFER_S) { setPlaying(false); return; }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }
  function stopPlayer() { cancelAnimationFrame(frame); player.hidden = true; }
  function playTransfer() {
    scrub.min = '0'; scrub.max = String(TRANSFER_S); scrub.step = '0.01';
    player.hidden = false;
    seek(reduced.matches ? TRANSFER_S : 0);
    setPlaying(!reduced.matches);
  }
  playBtn.addEventListener('click', () => {
    if (player.hidden) return;
    if (playBtn.dataset.state === 'pause') { setPlaying(false); return; }
    if (t >= TRANSFER_S) seek(0);
    setPlaying(true);
  });
  scrubKeys(scrub);
  scrub.addEventListener('input', () => {
    if (player.hidden) return;
    cancelAnimationFrame(frame); seek(+scrub.value); setPlaying(false);
  });

  function render() {
    const s = cfg.steps[step];
    stepEls.forEach((el, i) => { el.hidden = finished || i !== step; });
    complete.hidden = !finished;
    visual.hidden = finished;
    root.classList.toggle('procedure-finished', finished);
    progress.hidden = finished;
    progress.textContent = `Step ${step + 1} of ${cfg.steps.length}`;
    previous.disabled = step === 0 && !finished;
    one<HTMLElement>('[data-controls]').hidden = false;
    confirm.hidden = finished || !s.confirm || moves(s).length > 0;
    restart.hidden = !finished;
    confirm.textContent = s.confirm ?? 'Confirm';
    confirm.disabled = false;
    const shown = new Set(s.panels);
    for (const p of panels) {
      p.hidden = !shown.has(p.dataset.procPanel!);
      p.classList.toggle('acting', p.dataset.procPanel === s.panels[0]);
      p.style.order = String(s.panels.indexOf(p.dataset.procPanel!));
    }
    const seen = finished ? undefined : TANKER[s.id];
    const slots = cfg.slots?.[step];
    if (outside) outside.hidden = !seen;
    showStep(root, panels, s.panels, seen && slots ? { main: 'tanker', side: [slots.main, ...slots.side].filter((id): id is string => !!id) } : slots, finished);
    if (seen) showTanker(seen);
    if (finished) say('');
    else if (moves(s).length === 1) say(`${cap(instruction(moves(s)[0]))}.`);
    else if (moves(s).length) say(`Make these moves, in any order: ${moves(s).map(instruction).join('; ')}.`);
    else say(s.panels.length ? 'Check the indications, then confirm.' : 'Make the call, then confirm.');
    showPad();
    if (s.id === 'transfer' && !finished) playTransfer();
    else { stopPlayer(); indicate(); }
  }
  function showTanker(v: TankerState) {
    if (!view || !key) return;
    const lights = v.vertical === undefined || v.hold ? '' : ` Director lights: ${CELL.vertical[v.vertical]} and ${CELL.longitudinal[v.longitudinal ?? 2]} lit.`;
    view.setAttribute('aria-label', SEEN[v.view] + lights);
    key.hidden = v.vertical === undefined;
    key.innerHTML = directorKey(v.vertical, v.longitudinal);
    tanker ??= import('./tanker-3d').then(m => m.mountTanker(view, (vertical, longitudinal) => { key.innerHTML = directorKey(vertical, longitudinal); })).catch(() => { view.classList.add('no-3d'); return undefined; });
    void tanker.then(scene => scene?.set(v));
  }
  /** Open the switch card the step's next move needs, with the wanted position marked. */
  function showPad() {
    const w = finished ? undefined : pending(cfg.steps[step])[0];
    dispatchEvent(new CustomEvent('cockpit:pad', { detail: { control: w?.control, to: w?.to } }));
  }

  function go(to: number) {
    clearTimeout(timer);
    if (to >= cfg.steps.length) { finished = true; render(); complete.focus(); return; }
    history[to] = { pos: { ...pos }, st: { ...st } };
    step = to; made = new Set();
    if (cfg.steps[step].id === 'contact') st.contact = true;
    render();
  }
  function next() {
    const at = step;
    timer = setTimeout(() => {
      if (step !== at || finished) return;
      const moveFocus = root.contains(document.activeElement) && !visual.contains(document.activeElement);
      go(step + 1);
      if (moveFocus) stepEls[step]?.querySelector('h2')?.focus({ preventScroll: true });
    }, matchMedia('(max-width: 48rem)').matches ? 1400 : 800);
  }

  function acted(w: StepDo) {
    made.add(w.control);
    if (w.control === 'left-mfd.osb-4') st.ovrd = !st.ovrd;
    if (w.control === 'icp.key-1') st.ded = 'tils-aatr-1y';
    if (w.control === 'icp.dcs-lr') st.ded = 'tils-rec-1y';
    if (w.control === 'stick.msl-step') { st.contact = false; st.disc = DISC_MS; }
    indicate();
    const s = cfg.steps[step], left = pending(s);
    if (left.length) { say(`Done. Still to do: ${left.map(instruction).join('; ')}.`); showPad(); return; }
    if (!s.confirm) { say('Done.'); next(); return; }
    confirm.textContent = s.confirm;
    confirm.hidden = false;
    if (!confirm.disabled) say('Done. Check the indications, then continue.');
  }

  addEventListener('cockpit:change', e => {
    const d = (e as CustomEvent<{ aircraft: string; panel: string; control: string; position: string; phase: 'press' | 'release' }>).detail;
    if (d.aircraft !== cfg.aircraft || finished) return;
    const key = `${d.panel}.${d.control}`;
    const before = pos[key];
    pos[key] = d.position;
    if (d.phase === 'release') { indicate(); return; }
    const s = cfg.steps[step];
    const target = pending(s).find(w => w.control === key);
    if (target?.to === d.position) { acted(target); return; }
    // A rotary on its way to its position (FUEL QTY SEL passes RSVR).
    const order = cfg.orders[key] ?? [];
    const gap = (p: string) => Math.abs(order.indexOf(p) - order.indexOf(target?.to ?? ''));
    if (target && gap(d.position) < gap(before)) { say(`Keep going: ${instruction(target)}.`); indicate(); return; }
    pos[key] = before;
    setPositions({ [key]: before });
    say(target ? `Try again: ${instruction(target)}.` : 'Not needed for this step.', true);
    indicate();
  });

  confirm.addEventListener('click', () => {
    if (confirm.disabled || confirm.hidden) return;
    if (cfg.steps[step].id === 'transfer') st.taken = 1;
    go(step + 1);
  });
  previous.addEventListener('click', () => {
    clearTimeout(timer);
    const to = finished ? cfg.steps.length - 1 : Math.max(0, step - 1);
    finished = false;
    const h = history[to];
    if (h) { pos = { ...h.pos }; st = { ...h.st }; setPositions(pos); }
    step = to; made = new Set();
    if (cfg.steps[step].id === 'contact') st.contact = true;
    render();
  });
  restart.addEventListener('click', () => {
    clearTimeout(timer);
    pos = { ...cfg.initial }; st = initialState(); history.length = 0; finished = false;
    setPositions(pos);
    go(0);
    stepEls[0]?.querySelector('h2')?.focus();
  });

  setPositions(pos);
  go(0);
}
