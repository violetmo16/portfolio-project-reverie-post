import { useEffect, useRef, useState, type RefObject } from 'react';
import { HOLD, PINNED, SCENES, SEGMENT, TRANSITION } from './scenes';
import { createStageRenderer, easeInOut, sceneState } from './stageRenderer';

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => { const x = clamp((v - a) / (b - a)); return x * x * (3 - 2 * x); };

const LAST = SCENES.length - 1;

/** How long the page must be still before an unfinished hand-over completes itself. */
const SETTLE_DELAY = 180;
/** Longer after a swipe: the last of a phone's momentum moves the page less than once per SETTLE_DELAY. */
const SETTLE_DELAY_TOUCH = 350;
/** Spring rates (per second) for the visuals: following the scroll, and gliding to a resting point. */
const FOLLOW = 13;
const FOLLOW_WHEEL = 7; // wheels and trackpads cover a hand-over in a flick: trail behind, so it can be seen
const GLIDE = 1.6;
const GLIDE_TOUCH = 2.05;
/** How far inside a scene's hold to stop (stage heights). The same at both ends, so that forward and
 *  backward moves cover the same distance at the same speed; the card is fully shown between them. */
const REST = 0.12;
/** The bottom of the last scene darkens from this far before the form starts to rise. */
const END_FADE = 0.2;
/** Where the form comes to rest: a little past the end of its slide-in, like a scene. */
const FORM_IN = PINNED + TRANSITION; // slide-in complete: it takes as long as a hand-over between scenes
const FORM_REST = FORM_IN + 0.2;
/** After a swipe, the glide takes over once momentum drops below this (stage heights per second). */
const TAKEOVER_SPEED = 0.9;
/** The same for a wheel or trackpad, which must also have slowed well below its own top speed. */
const TAKEOVER_SPEED_WHEEL = 0.5;

/**
 * The route for a progress-dot move from x0 to x1: maps progress 0–1 to a scroll position. Little
 * happens while a scene holds, so those stretches pass quicker and the hand-overs get the time.
 */
function route(x0: number, x1: number) {
  const N = 400;
  const cost = [0];
  for (let n = 1; n <= N; n++) {
    const x = x0 + (x1 - x0) * (n - 0.5) / N;
    const t = x - Math.min(LAST, Math.max(0, Math.floor(x / SEGMENT))) * SEGMENT;
    const hold = smooth(0, 0.25, t) * (1 - smooth(HOLD - 0.25, HOLD, t));
    cost[n] = cost[n - 1] + (1 - 0.7 * hold) * Math.abs(x1 - x0) / N;
  }
  const length = cost[N];
  let n = 1; // progress only ever increases
  const at = (p: number) => {
    if (p >= 1 || !length) return x1;
    while (n < N && cost[n] < p * length) n++;
    return x0 + (x1 - x0) * (n - 1 + (p * length - cost[n - 1]) / (cost[n] - cost[n - 1])) / N;
  };
  return { length, at };
}

/**
 * Where to come to rest if scrolling stops at x (in stage heights), or null if x is already a good
 * place to stop. Always carries on in the direction of travel, so it never undoes a scroll.
 */
function restingPoint(x: number, dir: 1 | -1): number | null {
  if (x <= 0) return null;
  if (x > PINNED) { // the last scene is sliding away to reveal the form
    if (x >= FORM_IN - (dir > 0 ? 0.02 : 0.1)) return null; // the form is in place, give or take a nudge
    return dir > 0 ? FORM_REST : PINNED - END_FADE; // back to just before the end fade
  }
  const i = Math.min(LAST, Math.floor(x / SEGMENT));
  const t = x - i * SEGMENT;
  if (i > 0 && t < 0.04) return i * SEGMENT + REST; // the card is still arriving
  if (i === LAST || t <= HOLD - 0.05) return null; // the card has barely begun to leave
  return dir > 0 ? (i + 1) * SEGMENT + REST : i * SEGMENT + HOLD - REST;
}

/**
 * Drives the pinned stage from the scroll position. The visuals follow the scroll position on a
 * critically damped spring, so motion stays soft while the page itself scrolls natively. If
 * scrolling stops part-way through a hand-over, the visuals glide on to the next resting point (see
 * restingPoint), so the page never rests between scenes. The stage is pinned, so the real scroll
 * position can jump there unseen; only the spring moves the picture. The scenes are painted into one canvas (see stageRenderer.ts); the story
 * cards, hint and end fade are DOM elements driven with transform and opacity.
 */
export function useScrollScenes(track: RefObject<HTMLElement>, stage: RefObject<HTMLElement>, form: RefObject<HTMLElement>) {
  const [active, setActive] = useState(0); // 0–4 scenes, 5 = form
  const activeRef = useRef(0);
  const loadedRef = useRef(1);
  const movePageRef = useRef<(path: (p: number) => number, duration: number) => void>(() => {});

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
    let target = 0, current = -1, velocity = 0, rate = FOLLOW, last = 0, raf = 0;

    const measure = () => {
      vh = stageEl.clientHeight;
      top = trackEl.getBoundingClientRect().top + window.scrollY;
      renderer.resize(stageEl.clientWidth, vh);
    };

    /** Paints the scenes and places the cards. Returns true while a glow is animating. */
    const render = (s: number) => {
      const rm = reduce.matches;
      // The form's slide-in: the stage moves up and out with it.
      const p = clamp((s / vh - PINNED) / TRANSITION);
      const rise = p > 0.9999 ? vh : easeInOut(p) * vh;
      // The form overlaps the stage by 3px, so no sliver of the scene shows at the join between pixels.
      const formOffset = rise > 0 ? Math.max(0, vh - rise - 3) - Math.max(0, PINNED * vh - (window.scrollY - top)) : vh;
      stageEl.style.transform = rise > 0 ? `translate3d(0, ${(-rise).toFixed(2)}px, 0)` : '';
      formEl.style.transform = formOffset === 0 ? 'none' : `translate3d(0, ${formOffset.toFixed(2)}px, 0)`;
      if (rise === vh) return false; // the form covers the stage
      const x = Math.min(s / vh, PINNED);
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
        card.style.transform = `translate3d(0, ${ty.toFixed(2)}px, 0)`;
        card.inert = op < 0.15;
      }
      if (hint) hint.style.opacity = String(1 - clamp(x / 0.2));
      // Darken the bottom of the last scene as it hands over to the form.
      if (endFade) endFade.style.opacity = smooth(PINNED - END_FADE, PINNED + 0.1, s / vh).toFixed(3);
      return animating;
    };

    const updateState = () => {
      const s = window.scrollY - top;
      const x = s / vh;
      let a = 0;
      for (let i = 0; i <= LAST; i++) if (x - i * SEGMENT >= -TRANSITION / 2) a = i;
      if (x > PINNED + TRANSITION / 2) a = SCENES.length;
      if (a !== activeRef.current) { activeRef.current = a; setActive(a); }
      // Load art two scenes ahead of the one on screen.
      const want = Math.min(SCENES.length, Math.max(loadedRef.current, a + 2));
      if (want !== loadedRef.current) { loadedRef.current = want; renderer.load(want); }
    };

    /** Move `current` toward `target` for dt seconds; speed never jumps and it never overshoots. */
    const advance = (dt: number) => {
      if (current < 0 || reduce.matches) { current = target; velocity = 0; return; }
      const follow = swiped || settleRaf ? FOLLOW : FOLLOW_WHEEL; // progress-dot moves are paced already
      rate = glide !== null ? (swiped ? GLIDE_TOUCH : GLIDE) : rate + (follow - rate) * (1 - Math.exp(-dt / 0.25));
      const d = current - target;
      // Arriving fast with little distance left would overshoot: brake just hard enough.
      const w = d * velocity < 0 ? Math.max(rate, Math.min(60, -velocity / d)) : rate;
      const c = velocity + w * d, e = Math.exp(-w * dt);
      current = target + (d + c * dt) * e;
      velocity = (velocity - w * c * dt) * e;
      // The last few pixels of a spring take seconds; on a phone that slow creep shimmers. Walk them instead.
      const left = target - current, pace = 0.06 * vh;
      if (glide !== null && swiped && Math.abs(left) < 0.08 * vh && Math.abs(velocity) < pace) {
        velocity = Math.sign(left) * pace;
        current = Math.abs(left) <= pace * dt ? target : current + velocity * dt;
      }
      if (Math.abs(target - current) < 0.3 && Math.abs(velocity) < 8) { current = target; velocity = 0; }
    };

    const tick = (now: number) => {
      const dt = Math.min(64, now - (last || now));
      last = now;
      takeOver();
      advance(dt / 1000);
      if (current === target && synced) glide = null;
      // Get the next scene's art ready once this one has come to rest, not while it is arriving.
      renderer.prepare(Math.max(0, Math.floor((current / vh - (current === target ? 0 : 0.2)) / SEGMENT)) + 2);
      const animating = render(current);
      // Keep going while easing toward the scroll position, or while a glow on screen animates.
      raf = current === target && !animating ? 0 : requestAnimationFrame(tick);
      if (!raf) last = 0;
    };

    // Finishing an unfinished hand-over. Any input from the visitor takes over straight away.
    let lastY = window.scrollY, dir: 1 | -1 = 1, touching = false, timer = 0, settleRaf = 0;
    // Where the visuals are gliding to (px), and whether the real scroll position is there yet.
    let glide: number | null = null, synced = true;
    let swiped = false, wheeled = false, releasedAt = 0, speed = 0, topSpeed = 0, lastScrollAt = 0;
    let jumpedAt = -1e9, jumpedFrom = 0;
    const jumpTo = (y: number) => {
      synced = true; jumpedAt = performance.now(); jumpedFrom = window.scrollY;
      window.scrollTo({ top: top + y, behavior: 'instant' });
    };
    const aim = () => {
      const y = clamp(window.scrollY - top, 0, FORM_REST * vh);
      if (glide !== null && !synced) { target = dir > 0 ? Math.max(glide, y) : Math.min(glide, y); return; }
      if (glide !== null && Math.abs(y - glide) > 1.5) glide = null; // the visitor scrolled on
      target = y;
    };
    /** Whether a swipe or trackpad flick is dying down. */
    const fading = (now: number) => {
      const moving = now - lastScrollAt < 50;
      if (swiped) return !touching && now - releasedAt >= 60 && (!moving || speed <= TAKEOVER_SPEED * vh);
      return wheeled && moving && topSpeed > vh && speed < Math.min(TAKEOVER_SPEED_WHEEL * vh, topSpeed * 0.35);
    };
    /** Start the glide while momentum is still fading, so the picture never stops and restarts. */
    const takeOver = () => {
      if (glide !== null || settleRaf || reduce.matches || !fading(performance.now())) return;
      const x = (window.scrollY - top) / vh;
      const rest = restingPoint(x, dir);
      if (rest === null) return;
      glide = rest * vh; synced = false; aim(); queueSettle();
    };
    const cancelSettle = () => { cancelAnimationFrame(settleRaf); settleRaf = 0; };
    /** Scroll the page itself along a path (progress 0–1 to a scroll position) over a set time (ms). */
    const movePage = (path: (p: number) => number, duration: number) => {
      cancelSettle();
      if (reduce.matches) { window.scrollTo({ top: path(1), behavior: 'instant' }); return; }
      const start = performance.now();
      const step = (now: number) => {
        const p = clamp((now - start) / duration);
        window.scrollTo({ top: path(smooth(0, 1, p)), behavior: 'instant' });
        settleRaf = p < 1 ? requestAnimationFrame(step) : 0;
      };
      settleRaf = requestAnimationFrame(step);
    };
    movePageRef.current = movePage;
    const settle = () => {
      if (touching || settleRaf) return;
      const x = (window.scrollY - top) / vh;
      // Focusing a form field can scroll the form a little; bring it back for someone who is typing.
      const typing = x > PINNED + TRANSITION / 2 && formEl.contains(document.activeElement);
      const rest = restingPoint(x, typing ? 1 : dir);
      if (rest !== null) { glide = rest * vh; jumpTo(glide); }
      else if (!synced) { synced = true; aim(); } // momentum carried the page past the resting point
    };
    const queueSettle = () => { window.clearTimeout(timer); timer = window.setTimeout(settle, swiped ? SETTLE_DELAY_TOUCH : SETTLE_DELAY); };
    const onInput = () => { cancelSettle(); queueSettle(); };
    const onTouch = (e: TouchEvent) => { 
      touching = e.touches.length > 0;
      swiped = true; wheeled = false;
      if (!touching) releasedAt = performance.now();
      else if (glide !== null && !synced) jumpTo(glide); // a new swipe starts from what's on screen
      onInput();
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onWheel = () => { swiped = false; wheeled = true; };
    const onClick = () => { swiped = false; wheeled = false; }; // a tapped dot or button scrolls by itself

    const onScroll = () => {
      const y = window.scrollY;
      const now = performance.now();
      // Leftover momentum can put the page back where it was just before a jump: jump again.
      if (swiped && !touching && glide !== null && synced && now - jumpedAt < 500
        && Math.abs(y - top - glide) > 2 && Math.abs(y - jumpedFrom) < 0.1 * vh) {
        window.scrollTo({ top: top + glide, behavior: 'instant' });
        return;
      }
      if (y !== lastY) dir = y > lastY ? 1 : -1;
      speed = speed * 0.6 + 0.4 * Math.abs(y - lastY) / Math.max(0.004, (now - lastScrollAt) / 1000);
      topSpeed = now - lastScrollAt > SETTLE_DELAY ? speed : Math.max(topSpeed, speed); // per gesture
      lastScrollAt = now;
      lastY = y;
      if (!settleRaf) queueSettle();
      aim();
      updateState();
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const relayout = () => { cancelSettle(); measure(); glide = null; synced = true; current = -1; onScroll(); };
    // Phones fire resize when the address bar slides away. The stage keeps its size (svh), so carry on.
    let stageW = stageEl.clientWidth;
    const onResize = () => {
      if (stageEl.clientWidth === stageW && stageEl.clientHeight === vh) return;
      stageW = stageEl.clientWidth;
      relayout();
    };

    renderer.onLoad = () => { if (!raf) raf = requestAnimationFrame(tick); }; // repaint as art arrives
    measure();
    renderer.load(loadedRef.current);
    onScroll();
    // Dev only: render a scroll position synchronously (lets screenshots skip the easing).
    if (import.meta.env.DEV) (window as unknown as { __lp: (x: number) => void }).__lp = (x) => {
      window.scrollTo(0, top + x * vh); target = current = clamp(x * vh, 0, FORM_REST * vh); velocity = 0; updateState(); render(current);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    const inputs = ['wheel', 'pointerdown', 'keydown'] as const;
    const touches = ['touchstart', 'touchend', 'touchcancel'] as const;
    inputs.forEach((n) => window.addEventListener(n, onInput, { passive: true }));
    touches.forEach((n) => window.addEventListener(n, onTouch, { passive: true }));
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('click', onClick);
    reduce.addEventListener('change', relayout);
    narrow.addEventListener('change', relayout);
    return () => {
      cancelAnimationFrame(raf);
      cancelSettle();
      window.clearTimeout(timer);
      inputs.forEach((n) => window.removeEventListener(n, onInput));
      touches.forEach((n) => window.removeEventListener(n, onTouch));
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('click', onClick);
      reduce.removeEventListener('change', relayout);
      narrow.removeEventListener('change', relayout);
    };
  }, [track, stage, form]);

  /** Travel to a scene, or to the form. Returns how long it takes (ms). */
  const goTo = (i: number) => {
    const trackEl = track.current, stageEl = stage.current;
    if (!trackEl || !stageEl) return 0;
    const vh = stageEl.clientHeight;
    const top = trackEl.getBoundingClientRect().top + window.scrollY;
    const from = (window.scrollY - top) / vh;
    // Stop as soon as the scene is fully there: the near end of its hold, whichever way we come.
    const first = i * SEGMENT + REST, last = i * SEGMENT + HOLD - REST;
    const to = i >= SCENES.length ? FORM_REST : i === 0 ? 0 : clamp(from, first, last);
    const { length, at } = route(from, to);
    // About 1.4 s to a neighbouring scene, and longer for each scene passed on the way.
    const duration = clamp(360 + 590 * length, 1240, 2600);
    movePageRef.current((p) => top + at(p) * vh, duration);
    return duration;
  };

  return { active, goTo };
}
