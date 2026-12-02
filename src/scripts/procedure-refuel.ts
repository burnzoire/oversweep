/**
 * F-16C air-to-air refuelling on the shared cockpit panels.
 *
 * The panels move their own controls and report each move as `cockpit:change`;
 * this script owns the procedure. It lights the AR status indicator from the
 * door, the boom and the disconnect, runs the fuel quantity indicator up while
 * the boom is latched, puts the FCR into standby override and steps the TACAN
 * mode on the DED, and sends them back with `cockpit:indicate`.
 */
import { showStep, type Slots } from './procedure-layout';

interface StepDo { control: string; to: string }
interface Step { id: string; panels: string[]; do?: StepDo; also?: StepDo[]; confirm?: string }
interface Config { slots?: Slots[]; aircraft: string; initial: Record<string, string>; labels: Record<string, string>; names: Record<string, string>; orders: Record<string, string[]>; steps: Step[] }
/** `taken`: the fraction of the offload aboard; `disc`: ms the DISC light still has to run. */
interface State { ded: string; ovrd: boolean; contact: boolean; disc: number; taken: number }

// Illustrative fuel, lb: [before, after] for each fuselage pointer and for each internal wing tank (3,200 to 6,200 in all).
const AL = [1350, 2450], FR = [1550, 2750], WING = [150, 500];
// The transfer is compressed.
const TRANSFER_MS = 14000, DISC_MS = 3000, TICK = 100;
const initialState = (): State => ({ ded: 'cni-1y', ovrd: false, contact: false, disc: 0, taken: 0 });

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
    const sel = pos['fuel-qty-sel.fuel-qty-sel'];
    const [left, right] = sel === 'test' ? [2000, 2000] : sel === 'rsvr' ? [480, 480] : sel === 'int-wing' ? [wing, wing] : sel === 'ext-wing' || sel === 'ext-ctr' ? [0, 0] : [al, fr];
    dispatchEvent(new CustomEvent('cockpit:indicate', { detail: {
      lit: lamp ? [`ar-nws-indicator.${lamp}`] : [],
      readings: { 'fuel-qty.al': left, 'fuel-qty.fr': right, 'fuel-qty.total': sel === 'test' ? 6000 : Math.round((al + fr + 2 * wing) / 10) * 10 },
      pages: { 'left-mfd.display': st.ovrd ? 'fcr-stby' : 'fcr-not-soi', 'ded.display': st.ded },
    } }));
    waitForFuel();
  }

  /** The transfer step's confirm waits for the planned offload. */
  function waitForFuel() {
    if (finished || cfg.steps[step].id !== 'transfer') return;
    const wait = st.taken < 1;
    if (confirm.disabled === wait) return;
    confirm.disabled = wait;
    say(wait ? 'Fuel is flowing (compressed to about 14 seconds here). Watch TOTAL.' : 'TOTAL reads 6,200 lb. Confirm.');
  }

  const clock = setInterval(() => {
    const flowing = st.contact && st.taken < 1;
    if (!flowing && st.disc <= 0) return;
    if (flowing) st.taken = Math.min(1, st.taken + (reduced.matches ? 1 : TICK / TRANSFER_MS));
    st.disc = Math.max(0, st.disc - TICK);
    indicate();
  }, TICK);
  addEventListener('pagehide', () => clearInterval(clock));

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
    showStep(root, panels, s.panels, cfg.slots?.[step], finished);
    if (finished) say('');
    else if (moves(s).length === 1) say(`${cap(instruction(moves(s)[0]))}.`);
    else if (moves(s).length) say(`Make these moves, in any order: ${moves(s).map(instruction).join('; ')}.`);
    else say(s.panels.length ? 'Check the indications, then confirm.' : 'Make the call, then confirm.');
    showPad();
    indicate();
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
    say('Done. Check the indications, then continue.');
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

  confirm.addEventListener('click', () => { if (!confirm.disabled && !confirm.hidden) go(step + 1); });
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
