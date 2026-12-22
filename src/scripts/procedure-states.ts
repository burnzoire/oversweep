/**
 * Data-driven F-16C procedures (self-protection, radios) on the shared cockpit panels.
 *
 * Each step's data says what the displays and lamps show as it opens (`show`) and
 * once its moves are made (`after`); this script plays those back.
 */
import { showStep, type Slots } from './procedure-layout';

interface StepDo { control: string; to: string; on?: 'press' | 'release'; /** ms the control must be held before the move counts. */ hold?: number; /** The move counts on release, and only if let go within this many ms. */ short?: number; early?: string }
interface Step { id: string; panels: string[]; do?: StepDo; also?: StepDo[]; confirm?: string; show?: Record<string, string>; after?: Record<string, string>; type?: { keys: string[]; pages: string[]; display?: string }; play?: { frames: Record<string, string>[]; seconds: number; done?: string }; passing?: Record<string, Record<string, string>>; held?: Record<string, string>; ramp?: { to: Record<string, number>; seconds: number; done?: string } }
interface Config { slots?: Slots[]; aircraft: string; initial: Record<string, string>; labels: Record<string, string>; names: Record<string, string>; orders: Record<string, string[]>; lamps: string[]; steps: Step[] }

export function startStatesModel(root: HTMLElement, cfg: Config) {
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
  const lamps = new Set(cfg.lamps);

  try { sessionStorage.removeItem(`oversweep:cockpit:${cfg.aircraft}`); } catch { /* storage unavailable */ }
  let pos: Record<string, string> = { ...cfg.initial };
  let shown: Record<string, string> = {};
  let step = 0;
  let finished = false;
  let made = new Set<string>();
  let typed = 0;
  let held: Record<string, string> = {};
  const history: { pos: Record<string, string>; shown: Record<string, string> }[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  let holding: StepDo | undefined, holdTimer: ReturnType<typeof setTimeout> | undefined;
  let tapped: { move: StepDo; at: number } | undefined;
  const dropHold = () => { clearTimeout(holdTimer); holding = undefined; tapped = undefined; };

  const setPositions = (p: Record<string, string>) => dispatchEvent(new CustomEvent('cockpit:set', { detail: { positions: p } }));
  const say = (t: string, retry = false) => { feedback.textContent = t; feedback.classList.toggle('retry', retry); };
  const name = (control: string) => cfg.names[control] ?? control;
  const instruction = (w: StepDo) => w.on === 'release' ? `hold ${name(w.control)}${(cfg.orders[w.control] ?? []).join() === 'out,in' ? '' : ` at ${cfg.labels[`${w.control}.${w.to}`]?.split(' to ').pop()}`}, then let go` : (cfg.orders[w.control] ?? []).join() === 'out,in' && w.to === 'in'
    ? `press ${w.hold ? 'and hold ' : ''}${name(w.control)}`
    : `set the ${cfg.labels[`${w.control}.${w.to}`] ?? `${name(w.control)} to ${w.to}`}`;
  const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
  const moves = (s: Step) => [...(s.do ? [s.do] : []), ...(s.also ?? [])];
  const pending = (s: Step) => moves(s).filter(w => !made.has(w.control));
  /** A typed key is `control` (a press) or `control=position`. */
  const keyMove = (key: string): StepDo => { const [control, to = 'in'] = key.split('='); return { control, to }; };
  const typing = (s: Step) => !!s.type && typed < s.type.keys.length;
  const keyPrompt = (s: Step) => `${cap(instruction(keyMove(s.type!.keys[typed])))} (${typed + 1} of ${s.type!.keys.length}).`;

  function indicate() {
    const entries = Object.entries({ ...shown, ...held });
    // A numeric value is a gauge or counter reading, not a page id.
    const number = ([, v]: [string, string]) => /^-?\d+(\.\d+)?$/.test(v);
    dispatchEvent(new CustomEvent('cockpit:indicate', { detail: {
      lit: entries.filter(([id, v]) => lamps.has(id) && v !== 'off').map(([id]) => id),
      flash: entries.filter(([id, v]) => lamps.has(id) && v === 'flash').map(([id]) => id),
      pages: Object.fromEntries(entries.filter(e => !lamps.has(e[0]) && !number(e))),
      readings: Object.fromEntries(entries.filter(e => !lamps.has(e[0]) && number(e)).map(([id, v]) => [id, +v])),
    } }));
  }

  /** Open the switch card the step's next move needs, with the wanted position marked. */
  function showPad() {
    const s = cfg.steps[step];
    const w = finished ? undefined : typing(s) ? keyMove(s.type!.keys[typed]) : pending(s)[0];
    dispatchEvent(new CustomEvent('cockpit:pad', { detail: { control: w?.control, to: w?.to } }));
  }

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
    confirm.hidden = finished || !s.confirm || moves(s).length > 0 || !!s.type;
    restart.hidden = !finished;
    confirm.textContent = s.confirm ?? 'Confirm';
    const visible = new Set(s.panels);
    for (const p of panels) {
      p.hidden = !visible.has(p.dataset.procPanel!);
      p.classList.toggle('acting', p.dataset.procPanel === s.panels[0]);
      p.style.order = String(s.panels.indexOf(p.dataset.procPanel!));
    }
    showStep(root, panels, s.panels, cfg.slots?.[step], finished);
    if (finished) say('');
    else if (s.type) say(keyPrompt(s));
    else if (moves(s).length === 1) say(`${cap(instruction(moves(s)[0]))}.`);
    else if (moves(s).length) say(`Make these moves, in any order: ${moves(s).map(instruction).join('; ')}.`);
    else say('Check the indications, then confirm.');
    showPad();
    indicate();
  }

  let frame = 0;
  /** Play the step's gauge readings from where they are to their targets; Continue waits until they arrive. */
  function ramp(s: Step) {
    cancelAnimationFrame(frame);
    if (!s.ramp) return;
    const to = s.ramp.to, from = Object.fromEntries(Object.keys(to).map(id => [id, +(shown[id] ?? to[id])]));
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const at = step, t0 = performance.now(), ms = s.ramp.seconds * 1000;
    confirm.disabled = !still;
    const tick = (now: number) => {
      if (step !== at || finished) return;
      const k = still ? 1 : Math.min(1, (now - t0) / ms);
      for (const id of Object.keys(to)) shown[id] = String(Math.round(from[id] + (to[id] - from[id]) * k));
      indicate();
      if (k < 1) frame = requestAnimationFrame(tick);
      else {
        // With no move to make, the lamps that follow from the new readings change as they arrive.
        if (!moves(s).length) { Object.assign(shown, s.after); indicate(); }
        confirm.disabled = false; say(s.ramp!.done ?? 'The readings have settled. Continue.');
      }
    };
    frame = requestAnimationFrame(tick);
  }

  let playTimer: ReturnType<typeof setTimeout> | undefined;
  /** Show the step's frames one at a time, `seconds` apart; Continue waits for the last. */
  function play(s: Step) {
    clearTimeout(playTimer);
    if (!s.play) return;
    const { frames, seconds, done } = s.play;
    const at = step;
    let i = 0;
    confirm.disabled = true;
    say('Watch the display.');
    const tick = () => {
      if (step !== at || finished) return;
      Object.assign(shown, frames[i++]);
      indicate();
      if (i < frames.length) playTimer = setTimeout(tick, seconds * 1000);
      else { confirm.disabled = false; say(done ?? 'Check the indications, then continue.'); }
    };
    playTimer = setTimeout(tick, seconds * 1000);
  }

  function enter(to: number) {
    clearTimeout(playTimer);
    cancelAnimationFrame(frame);
    dropHold();
    confirm.disabled = false;
    step = to; made = new Set(); typed = 0; held = {};
    Object.assign(shown, cfg.steps[to].show);
    render();
    ramp(cfg.steps[to]);
    play(cfg.steps[to]);
  }
  function go(to: number) {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    dropHold();
    if (to >= cfg.steps.length) { finished = true; render(); complete.focus(); return; }
    history[to] = { pos: { ...pos }, shown: { ...shown } };
    enter(to);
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
    const s = cfg.steps[step], left = pending(s);
    if (left.length) { say(`Done. Still to do: ${left.map(instruction).join('; ')}.`); showPad(); indicate(); return; }
    finish(s);
  }

  function finish(s: Step) {
    cancelAnimationFrame(frame);
    confirm.disabled = false;
    Object.assign(shown, s.after);
    showPad();
    indicate();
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
    const s = cfg.steps[step];
    if (d.phase === 'release') {
      held = {};
      if (holding?.control === key) {
        say(holding.early ?? `Try again: ${instruction(holding)} a little longer.`, true);
        dropHold(); indicate(); return;
      }
      if (tapped?.move.control === key) {
        const { move, at } = tapped;
        tapped = undefined;
        if (performance.now() - at < move.short!) acted(move);
        else { say(move.early ?? `Try again: ${instruction(move)}, briefly.`, true); indicate(); }
        return;
      }
      // A release reports the position the control springs back to; the move names the one let go from.
      const released = pending(s).find(w => w.on === 'release' && w.control === key && before === w.to);
      if (released) acted(released);
      else indicate();
      return;
    }
    if (typing(s)) {
      const want = keyMove(s.type!.keys[typed]);
      if (want.control === key && want.to === d.position) {
        shown[s.type!.display ?? 'ded.display'] = s.type!.pages[typed++];
        if (!typing(s)) { finish(s); return; }
        say(keyPrompt(s));
        showPad();
      } else {
        pos[key] = before;
        setPositions({ [key]: before });
        say(`Try again: ${keyPrompt(s)}`, true);
      }
      indicate();
      return;
    }
    // A held display can be looked at again after the step is done.
    if (s.held && made.has(key) && s.do?.to === d.position) { held = s.held; indicate(); return; }
    const target = pending(s).find(w => w.control === key);
    if (target?.to === d.position) {
      // A move timed off a reading (throttle back at 85% RPM) waits for the reading to get there.
      if (s.ramp && confirm.disabled) { pos[key] = before; setPositions({ [key]: before }); say('Wait: the reading has not got there yet.', true); return; }
      Object.assign(shown, s.passing?.[d.position]);
      if (target.on === 'release') { held = s.held ?? {}; indicate(); }
      else if (target.hold) {
        holding = target;
        holdTimer = setTimeout(() => { holding = undefined; acted(target); }, target.hold);
        say('Keep holding…');
        indicate();
      } else if (target.short) tapped = { move: target, at: performance.now() };
      else acted(target);
      return;
    }
    // A rotary on its way to its position (CMDS MODE passes STBY).
    const order = cfg.orders[key] ?? [];
    const gap = (p: string) => Math.abs(order.indexOf(p) - order.indexOf(target?.to ?? ''));
    if (target && gap(d.position) < gap(before)) { Object.assign(shown, s.passing?.[d.position]); say(`Keep going: ${instruction(target)}.`); indicate(); return; }
    pos[key] = before;
    setPositions({ [key]: before });
    say(target ? `Try again: ${instruction(target)}.` : 'Not needed for this step.', true);
    indicate();
  });

  confirm.addEventListener('click', () => { if (!confirm.hidden) go(step + 1); });
  previous.addEventListener('click', () => {
    clearTimeout(timer);
    const to = finished ? cfg.steps.length - 1 : Math.max(0, step - 1);
    finished = false;
    const h = history[to];
    if (h) { pos = { ...h.pos }; shown = { ...h.shown }; setPositions(pos); }
    enter(to);
  });
  restart.addEventListener('click', () => {
    clearTimeout(timer);
    pos = { ...cfg.initial }; shown = {}; history.length = 0; finished = false;
    setPositions(pos);
    go(0);
    stepEls[0]?.querySelector('h2')?.focus();
  });

  setPositions(pos);
  go(0);
}
