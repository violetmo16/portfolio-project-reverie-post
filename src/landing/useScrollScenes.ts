import { useEffect, useRef, useState, type RefObject } from 'react';
import { HOLD, PINNED, SCENES, SEGMENT, TRANSITION } from './scenes';

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => { const x = clamp((v - a) / (b - a)); return x * x * (3 - 2 * x); };
// Sine in-out: peaks at ~1.6× the average speed (a cubic peaks at 3×), so the new scene glides in.
const easeInOut = (x: number) => (1 - Math.cos(Math.PI * x)) / 2;

const LAST = SCENES.length - 1;

/**
 * Drives the pinned stage from the scroll position. The visuals follow a smoothed copy of the
 * scroll position (eased toward the real one every frame), so motion stays soft while the page
 * itself scrolls natively. Only transform and opacity are written.
 */
export function useScrollScenes(track: RefObject<HTMLElement>, stage: RefObject<HTMLElement>, form: RefObject<HTMLElement>) {
  const [active, setActive] = useState(0); // 0–4 scenes, 5 = form
  const [loaded, setLoaded] = useState(1); // scenes whose images may load
  const activeRef = useRef(0);
  const loadedRef = useRef(1);

  useEffect(() => {
    const trackEl = track.current, stageEl = stage.current, formEl = form.current;
    if (!trackEl || !stageEl || !formEl) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const narrow = window.matchMedia('(max-width: 760px)');

    const scenes = [...stageEl.querySelectorAll<HTMLElement>('[data-scene]')].map((el) => ({
      el,
      layers: [...el.querySelectorAll<HTMLElement>('[data-depth]')].map((l) => ({ el: l, depth: Number(l.dataset.depth) })),
      shade: el.querySelector<HTMLElement>('[data-shade]'),
      card: stageEl.querySelector<HTMLElement>(`[data-card="${el.dataset.scene}"]`),
    }));
    const hint = stageEl.querySelector<HTMLElement>('[data-hint]');
    const endFade = stageEl.querySelector<HTMLElement>('[data-endfade]');

    const plane = stageEl.querySelector<HTMLElement>('.lp-plane');
    let vh = stageEl.clientHeight;
    let planeH = plane?.offsetHeight ?? vh;
    let top = trackEl.getBoundingClientRect().top + window.scrollY;
    let target = 0, current = -1, last = 0, raf = 0;

    const measure = () => {
      vh = stageEl.clientHeight;
      planeH = plane?.offsetHeight ?? vh;
      top = trackEl.getBoundingClientRect().top + window.scrollY;
    };

    const render = (s: number) => {
      const rm = reduce.matches;
      const m = narrow.matches ? 0.55 : 1; // gentler depth on phones
      const x = s / vh;
      for (let i = 0; i < scenes.length; i++) {
        const sc = scenes[i];
        const t = x - i * SEGMENT;
        const on = t > -TRANSITION && (i === LAST || t < HOLD + TRANSITION);
        sc.el.style.visibility = on ? 'visible' : 'hidden';
        if (sc.card) sc.card.style.visibility = on ? 'visible' : 'hidden';
        if (!on) continue;

        const eIn = i === 0 ? 1 : easeInOut(clamp((t + TRANSITION) / TRANSITION));
        const eOut = i === LAST ? 0 : easeInOut(clamp((t - HOLD) / TRANSITION));
        const drift = clamp(t / HOLD) - 0.5;

        if (rm) {
          // Reduced motion: no movement, scenes simply cross-fade.
          sc.el.style.opacity = String(eIn);
          sc.el.style.maskImage = sc.el.style.webkitMaskImage = '';
          for (const l of sc.layers) l.el.style.transform = '';
        } else {
          sc.el.style.opacity = '1';
          let edge = 0, bottom = Infinity;
          for (const [j, l] of sc.layers.entries()) {
            const d = l.depth * m;
            // Camera descends: the outgoing scene drifts up (near layers fastest) while the
            // next one rises from below, its far layers trailing slightly.
            const y = (1 - eIn) * vh * (1.1 + 0.14 * (1 - d)) - eOut * vh * (0.3 + 0.8 * d) - drift * vh * 0.05 * (0.2 + d);
            const scale = 1 + (1 - eIn) * 0.06 * d;
            l.el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
            if (j === 0) edge = y - (scale - 1) * planeH; // the opaque back painting
            bottom = Math.min(bottom, y);
          }
          // Feather the rising scene's leading edge so the two paintings melt into each other
          // instead of meeting at a straight line.
          let mask = '';
          if (eIn < 1) {
            const e = (vh - planeH) / 2 + edge;
            mask = `linear-gradient(to bottom, transparent ${(e - vh * 0.04).toFixed(0)}px, #000 ${(e + vh * 0.42).toFixed(0)}px)`;
          } else if (eOut > 0) {
            // The leaving scene's near layers rise faster than its sky, exposing their bottom
            // edges: fade the scene out above the highest of them.
            const b = (vh + planeH) / 2 + bottom;
            mask = `linear-gradient(to bottom, #000 ${(b - vh * 0.4).toFixed(0)}px, transparent ${b.toFixed(0)}px)`;
          }
          sc.el.style.maskImage = mask;
          sc.el.style.webkitMaskImage = mask;
        }
        if (sc.shade) sc.shade.style.opacity = String((eOut * 0.65).toFixed(3));

        if (sc.card) {
          const aIn = i === 0 ? 1 : smooth(-0.3, 0.06, t);
          const aOut = i === LAST ? 0 : smooth(HOLD - 0.12, HOLD + 0.28, t);
          const op = aIn * (1 - aOut);
          const ty = rm ? 0 : ((1 - aIn) * 28 - aOut * 40) * (narrow.matches ? 0.45 : 1); // short slide on phones, clear of the top bar
          sc.card.style.opacity = op.toFixed(3);
          sc.card.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0)`;
          sc.card.inert = op < 0.15;
        }
      }
      if (hint) hint.style.opacity = String(1 - clamp(x / 0.2));
      // Darken the bottom of the last scene as it hands over to the form.
      if (endFade) endFade.style.opacity = smooth(PINNED - HOLD * 0.55, PINNED, x).toFixed(3);
    };

    const updateState = () => {
      const s = window.scrollY - top;
      const x = s / vh;
      let a = 0;
      for (let i = 0; i <= LAST; i++) if (x - i * SEGMENT >= -TRANSITION / 2) a = i;
      if (formEl.getBoundingClientRect().top < window.innerHeight * 0.5) a = SCENES.length;
      if (a !== activeRef.current) { activeRef.current = a; setActive(a); }
      const want = Math.min(SCENES.length, Math.max(loadedRef.current, a + 2));
      if (want !== loadedRef.current) { loadedRef.current = want; setLoaded(want); }
    };

    const tick = (now: number) => {
      const dt = Math.min(64, now - (last || now));
      last = now;
      const k = reduce.matches ? 1 : 1 - Math.exp(-dt / 150);
      current = current < 0 ? target : current + (target - current) * k;
      if (Math.abs(target - current) < 0.4) current = target;
      render(current);
      raf = current === target ? 0 : requestAnimationFrame(tick);
      if (!raf) last = 0;
    };

    const onScroll = () => {
      target = clamp(window.scrollY - top, 0, PINNED * vh);
      updateState();
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onResize = () => { measure(); current = -1; onScroll(); };

    measure();
    onScroll();
    // Dev only: render a scroll position synchronously (lets screenshots skip the easing).
    if (import.meta.env.DEV) (window as unknown as { __lp: (x: number) => void }).__lp = (x) => {
      window.scrollTo(0, top + x * vh); target = current = clamp(x * vh, 0, PINNED * vh); updateState(); render(current);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    reduce.addEventListener('change', onResize);
    narrow.addEventListener('change', onResize);
    return () => {
      cancelAnimationFrame(raf);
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
    if (i >= SCENES.length) { form.current?.scrollIntoView({ behavior: 'smooth' }); return; }
    const top = trackEl.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (i * SEGMENT + (i === 0 ? 0 : HOLD * 0.4)) * stageEl.clientHeight, behavior: 'smooth' });
  };

  return { active, loaded, goTo };
}
