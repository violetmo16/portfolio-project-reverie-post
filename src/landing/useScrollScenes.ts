import { useEffect, useRef, useState, type RefObject } from 'react';
import { HOLD, PINNED, SCENES, SEGMENT, TRANSITION } from './scenes';
import { createStageRenderer, sceneState } from './stageRenderer';

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => { const x = clamp((v - a) / (b - a)); return x * x * (3 - 2 * x); };

const LAST = SCENES.length - 1;

/** How long the page must be still before an unfinished hand-over completes itself. */
const SETTLE_DELAY = 180;

/**
 * Where to come to rest if scrolling stops at x (in stage heights), or null if x is already a good
 * place to stop. Always carries on in the direction of travel, so it never undoes a scroll.
 */
function restingPoint(x: number, dir: 1 | -1): number | null {
  if (x <= 0) return null;
  if (x > PINNED) { // the last scene is sliding away to reveal the form
    if (x >= PINNED + 0.9) return null; // the form is in place, give or take a nudge
    return dir > 0 ? PINNED + 1 : PINNED - HOLD * 0.55; // back to just before the end fade
  }
  const i = Math.min(LAST, Math.floor(x / SEGMENT));
  const t = x - i * SEGMENT;
  if (i > 0 && t < 0.04) return i * SEGMENT + 0.06; // the card finishes arriving at 0.06
  if (i === LAST || t <= HOLD - 0.05) return null; // the card has barely begun to leave
  return dir > 0 ? (i + 1) * SEGMENT + 0.06 : i * SEGMENT + HOLD - 0.12;
}

/**
 * Drives the pinned stage from the scroll position. The visuals follow a smoothed copy of the
 * scroll position (eased toward the real one every frame), so motion stays soft while the page
 * itself scrolls natively. If scrolling stops part-way through a hand-over, the page finishes the
 * move itself (see restingPoint), so it never rests between scenes. The scenes are painted into one canvas (see stageRenderer.ts); the story
 * cards, hint and end fade are DOM elements driven with transform and opacity.
 */
export function useScrollScenes(track: RefObject<HTMLElement>, stage: RefObject<HTMLElement>, form: RefObject<HTMLElement>) {
  const [active, setActive] = useState(0); // 0–4 scenes, 5 = form
  const activeRef = useRef(0);
  const loadedRef = useRef(1);

  useEffect(() => {
    const trackEl = track.current, stageEl = stage.current, formEl = form.current;
    if (!trackEl || !stageEl || !formEl) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const narrow = window.matchMedia('(max-width: 760px)');

    const cards = SCENES.map((sc) => stageEl.querySelector<HTMLElement>(`[data-card="${sc.id}"]`));
    const hint = stageEl.querySelector<HTMLElement>('[data-hint]');
    const endFade = stageEl.querySelector<HTMLElement>('[data-endfade]');
    const renderer = createStageRenderer(stageEl.querySelector<HTMLCanvasElement>('[data-stage-art]')!);

    let vh = stageEl.clientHeight;
    let top = trackEl.getBoundingClientRect().top + window.scrollY;
    let target = 0, current = -1, last = 0, raf = 0;

    const measure = () => {
      vh = stageEl.clientHeight;
      top = trackEl.getBoundingClientRect().top + window.scrollY;
      renderer.resize(stageEl.clientWidth, vh);
    };

    /** Paints the scenes and places the cards. Returns true while a glow is animating. */
    const render = (s: number) => {
      const rm = reduce.matches;
      const x = s / vh;
      const animating = renderer.draw({ x, reduce: rm, narrow: narrow.matches, now: performance.now() });
      for (let i = 0; i < SCENES.length; i++) {
        const card = cards[i];
        if (!card) continue;
        const { on } = sceneState(i, x);
        card.style.visibility = on ? 'visible' : 'hidden';
        if (!on) continue;
        const t = x - i * SEGMENT;
        const aIn = i === 0 ? 1 : smooth(-0.3, 0.06, t);
        const aOut = i === LAST ? 0 : smooth(HOLD - 0.12, HOLD + 0.28, t);
        const op = aIn * (1 - aOut);
        const ty = rm ? 0 : ((1 - aIn) * 28 - aOut * 40) * (narrow.matches ? 0.45 : 1); // short slide on phones, clear of the top bar
        card.style.opacity = op.toFixed(3);
        card.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0)`;
        card.inert = op < 0.15;
      }
      if (hint) hint.style.opacity = String(1 - clamp(x / 0.2));
      // Darken the bottom of the last scene as it hands over to the form.
      if (endFade) endFade.style.opacity = smooth(PINNED - HOLD * 0.55, PINNED, x).toFixed(3);
      return animating;
    };

    const updateState = () => {
      const s = window.scrollY - top;
      const x = s / vh;
      let a = 0;
      for (let i = 0; i <= LAST; i++) if (x - i * SEGMENT >= -TRANSITION / 2) a = i;
      if (formEl.getBoundingClientRect().top < window.innerHeight * 0.5) a = SCENES.length;
      if (a !== activeRef.current) { activeRef.current = a; setActive(a); }
      // Load art two scenes ahead of the one on screen.
      const want = Math.min(SCENES.length, Math.max(loadedRef.current, a + 2));
      if (want !== loadedRef.current) { loadedRef.current = want; renderer.load(want); }
    };

    const tick = (now: number) => {
      const dt = Math.min(64, now - (last || now));
      last = now;
      const k = reduce.matches ? 1 : 1 - Math.exp(-dt / 150);
      current = current < 0 ? target : current + (target - current) * k;
      if (Math.abs(target - current) < 0.4) current = target;
      const animating = render(current);
      // Keep going while easing toward the scroll position, or while a glow on screen animates.
      raf = current === target && !animating ? 0 : requestAnimationFrame(tick);
      if (!raf) last = 0;
    };

    // Finishing an unfinished hand-over. Any input from the visitor takes over straight away.
    let lastY = window.scrollY, dir: 1 | -1 = 1, touching = false, timer = 0, settleRaf = 0;
    const cancelSettle = () => { cancelAnimationFrame(settleRaf); settleRaf = 0; };
    const settle = () => {
      if (touching || settleRaf) return;
      const from = window.scrollY;
      const x = (from - top) / vh;
      const rest = restingPoint(x, dir);
      // Focusing a form field can scroll the form a little; leave someone who is typing alone.
      if (rest === null || (x > PINNED && formEl.contains(document.activeElement))) return;
      const to = top + rest * vh;
      if (reduce.matches) { window.scrollTo({ top: to, behavior: 'instant' }); return; }
      const duration = Math.min(1400, 450 + 700 * Math.abs(to - from) / vh);
      const start = performance.now();
      const step = (now: number) => {
        const p = clamp((now - start) / duration);
        window.scrollTo({ top: from + (to - from) * smooth(0, 1, p), behavior: 'instant' });
        settleRaf = p < 1 ? requestAnimationFrame(step) : 0;
      };
      settleRaf = requestAnimationFrame(step);
    };
    const queueSettle = () => { window.clearTimeout(timer); timer = window.setTimeout(settle, SETTLE_DELAY); };
    const onInput = () => { cancelSettle(); queueSettle(); };
    const onTouch = (e: TouchEvent) => { touching = e.touches.length > 0; onInput(); };

    const onScroll = () => {
      const y = window.scrollY;
      if (y !== lastY) dir = y > lastY ? 1 : -1;
      lastY = y;
      if (!settleRaf) queueSettle();
      target = clamp(window.scrollY - top, 0, PINNED * vh);
      updateState();
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onResize = () => { cancelSettle(); measure(); current = -1; onScroll(); };

    renderer.onLoad = () => { if (!raf) raf = requestAnimationFrame(tick); }; // repaint as art arrives
    measure();
    renderer.load(loadedRef.current);
    onScroll();
    // Dev only: render a scroll position synchronously (lets screenshots skip the easing).
    if (import.meta.env.DEV) (window as unknown as { __lp: (x: number) => void }).__lp = (x) => {
      window.scrollTo(0, top + x * vh); target = current = clamp(x * vh, 0, PINNED * vh); updateState(); render(current);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    const inputs = ['wheel', 'pointerdown', 'keydown'] as const;
    const touches = ['touchstart', 'touchend', 'touchcancel'] as const;
    inputs.forEach((n) => window.addEventListener(n, onInput, { passive: true }));
    touches.forEach((n) => window.addEventListener(n, onTouch, { passive: true }));
    reduce.addEventListener('change', onResize);
    narrow.addEventListener('change', onResize);
    return () => {
      cancelAnimationFrame(raf);
      cancelSettle();
      window.clearTimeout(timer);
      inputs.forEach((n) => window.removeEventListener(n, onInput));
      touches.forEach((n) => window.removeEventListener(n, onTouch));
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      reduce.removeEventListener('change', onResize);
      narrow.removeEventListener('change', onResize);
    };
  }, [track, stage, form]);

  /** Scroll to the middle of a scene's hold, or to the form. */
  const goTo = (i: number) => {
    const trackEl = track.current, stageEl = stage.current;
    if (!trackEl || !stageEl) return;
    if (i >= SCENES.length) { (form.current?.parentElement ?? form.current)?.scrollIntoView({ behavior: 'smooth' }); return; } // the form's hold wrapper: the sticky form's own box moves
    const top = trackEl.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (i * SEGMENT + (i === 0 ? 0 : HOLD * 0.4)) * stageEl.clientHeight, behavior: 'smooth' });
  };

  return { active, goTo };
}
