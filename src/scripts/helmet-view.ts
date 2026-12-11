/**
 * The helmet view panel: the 3D cockpit with the visor's symbology fixed over it. The reader turns the head by
 * dragging the view or with the arrow keys; the procedure turns it for them with `set`.
 */
import { VIEW_H, VIEW_W, between, clampHead, headingSeen, helmetPage, type Dir, type HelmetScene, type HelmetState } from '../data/cockpit/f16c/helmet';
import { helmetDisplay } from '../data/cockpit/f16c/hmcs-view';
import { renderMfdPage } from '../data/cockpit/render';
import type { HelmetThree } from './helmet-3d';

const TURN_MS = 700, KEY_DEG = 3, FINE_DEG = 1;

export interface HelmetView { set(state: HelmetState): void }

/** `onBlind`: the 3D view cannot be drawn, so nothing can be found by looking. */
export function startHelmetView(el: HTMLElement, scene: HelmetScene, onLook: (head: Dir) => void, onBlind: () => void): HelmetView {
  const stage = el.querySelector<HTMLElement>('[data-helmet-stage]')!;
  const overlay = el.querySelector<SVGSVGElement>('[data-helmet-symbols]')!;
  const ahead = el.querySelector<HTMLButtonElement>('[data-helmet-ahead]')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  overlay.setAttribute('viewBox', `${-VIEW_W / 2} ${-VIEW_H / 2} ${VIEW_W} ${VIEW_H}`);
  const status = el.querySelector<HTMLElement>('[data-helmet-status]')!;
  let state: HelmetState | undefined, head: Dir = [0, 0], aim: Dir = [0, 0], three: HelmetThree | undefined, turning = 0, note: HTMLElement | undefined;
  let where = '';

  const draw = () => {
    if (!state) return;
    three?.draw(head);
    overlay.innerHTML = renderMfdPage(helmetDisplay, 'helmet', helmetPage(scene, { ...state, head }));
    const [az, el_] = head;
    where = `${Math.abs(Math.round(az))}° ${az < 0 ? 'left' : 'right'} of the nose, ${Math.abs(Math.round(el_))}° ${el_ < 0 ? 'down' : 'up'}`;
    const seen = `head ${where}, heading ${headingSeen(scene, head)}. ${between(head, scene.target) < 25 ? `The ${scene.world === 'air' ? 'bandit' : 'runway'} is in view.` : ''}`;
    stage.setAttribute('aria-label', `Helmet view, ${seen} Arrow keys turn the head.`);
    if (note) note.textContent = `The 3D view cannot be drawn here, so the looking is done for you: ${seen}`;
  };
  const stop = () => { cancelAnimationFrame(turning); turning = 0; };
  function turnTo(to: Dir) {
    stop();
    aim = to;
    const from = head, start = performance.now();
    if (reduced.matches || between(from, to) < 1 || !stage.offsetParent) { head = to; draw(); return; }
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / TURN_MS), e = k * k * (3 - 2 * k);
      head = [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e];
      draw();
      turning = k < 1 ? requestAnimationFrame(tick) : 0;
    };
    turning = requestAnimationFrame(tick);
  }
  /** The reader's own head movement. */
  const look = (to: Dir) => { stop(); head = aim = clampHead(to); draw(); onLook(head); };

  let grab: { id: number; x: number; y: number; head: Dir } | undefined;
  stage.addEventListener('pointerdown', e => {
    stop();
    grab = { id: e.pointerId, x: e.clientX, y: e.clientY, head };
    stage.setPointerCapture(e.pointerId);
    stage.focus({ preventScroll: true });
  });
  stage.addEventListener('pointermove', e => {
    if (grab?.id !== e.pointerId) return;
    // The picture follows the finger, so the head turns the other way.
    const perPx = 75 / stage.clientWidth;
    look([grab.head[0] - (e.clientX - grab.x) * perPx, grab.head[1] + (e.clientY - grab.y) * perPx]);
  });
  const release = (e: PointerEvent) => { if (grab?.id === e.pointerId) grab = undefined; };
  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', release);
  stage.addEventListener('keydown', e => {
    const by = e.shiftKey ? FINE_DEG : KEY_DEG;
    const moves: Record<string, Dir> = { ArrowLeft: [-by, 0], ArrowRight: [by, 0], ArrowUp: [0, by], ArrowDown: [0, -by] };
    const m = moves[e.key];
    if (!m || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    look([head[0] + m[0], head[1] + m[1]]);
    status.textContent = `Head ${where}`;
  });
  ahead.addEventListener('click', () => look([0, 0]));

  import('./helmet-3d').then(({ createHelmetThree }) => {
    three = createHelmetThree(scene);
    stage.prepend(three.canvas);
    new ResizeObserver(() => three!.resize()).observe(stage);
    three.resize();
    draw();
  }).catch(error => {
    stage.classList.add('no-3d');
    note = document.createElement('p');
    note.className = 'helmet-note';
    stage.append(note);
    draw();
    onBlind();
    console.warn('Helmet view not drawn', error);
  });

  return {
    set(next) {
      const first = !state;
      const moved = between(aim, next.head) > 0.01;
      state = next;
      if (first) { head = aim = next.head; draw(); }
      else if (moved) turnTo(next.head);
      else draw();
    },
  };
}
