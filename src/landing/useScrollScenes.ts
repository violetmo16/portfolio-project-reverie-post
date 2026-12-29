import { useEffect, useRef, useState, type RefObject } from 'react';
import { HOLD, PINNED, SCENES, SEGMENT, TRANSITION } from './scenes';
import { createStageRenderer, easeInOut, sceneState, SIDEWAYS } from './stageRenderer';

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => { const x = clamp((v - a) / (b - a)); return x * x * (3 - 2 * x); };

const LAST = SCENES.length - 1;

/** How long the page must be still before an unfinished hand-over completes itself (ms): the last of a
 *  phone's momentum moves the page only every now and then. */
const SETTLE_DELAY = 350;
/** Spring rates (per second) for the visuals following the scroll. */
const FOLLOW = 13;
const FOLLOW_WHEEL = 7; // wheels and trackpads cover a hand-over in a flick: trail behind, so it can be seen
/** After a swipe the glide is a timed move: seconds, plus seconds per stage height to cover, and the
 *  speed it still has at the end (stage heights per second). See `land`. */
const LAND_TIME = 0.7;
const LAND_TIME_PER_STAGE = 0.9;
const LAND_SPEED = 0.5;
/** The fastest the picture moves after a finger (stage heights per second), however hard the swipe. */
const MAX_PACE = 2.2;
/** How far inside a scene's hold to stop (stage heights). The same at both ends, so that forward and
 *  backward moves cover the same distance at the same speed; the card is fully shown between them. */
const REST = 0.12;
/** How long the picture may wait for art in all (s). On a very slow connection the story then goes on without. */
const PATIENCE = 4;
/** The bottom of the last scene darkens from this far before the form starts to rise. */
const END_FADE = 0.2;
/** Where the form comes to rest: a little past the end of its slide-in, like a scene. */
const FORM_IN = PINNED + TRANSITION; // slide-in complete: it takes as long as a hand-over between scenes
const FORM_REST = FORM_IN + 0.2;
/** After a swipe, the glide takes over once momentum drops below this (stage heights per second). */
const TAKEOVER_SPEED = 0.9;
/** How long a swipe's momentum carries the page on at that point (s), measured on an iPhone. */
const COAST = 0.35;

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
 * How far one swipe may go when the picture is at x (stage heights): to the next scene either way. A
 * swipe made while the picture is still on its way counts from the scene it left, or from the one it
 * is heading for (`way`) once it is more than halfway there.
 */
function swipeRange(x: number, way: number): [number, number] {
  const back = (i: number) => (i < 0 ? 0 : i === LAST ? PINNED - END_FADE : i * SEGMENT + HOLD - REST);
  if (x >= FORM_IN - 0.1) return [back(LAST), Infinity]; // the form, and the rest of the page
  const i = Math.min(LAST, Math.max(0, Math.floor(x / SEGMENT)));
  const p = (x - i * SEGMENT - HOLD) / TRANSITION; // how far the hand-over to the next scene is
  const next = p > 0.5 && way > 0 ? i + 2 : i + 1;
  const previous = p <= 0.02 || (p < 0.5 && way < 0) ? i - 1 : i;
  return [back(previous), next > LAST ? FORM_REST : next * SEGMENT + REST];
}

/**
 * Drives the pinned stage from the scroll position. The visuals follow the scroll position on a
 * critically damped spring, so motion stays soft while the page itself scrolls natively.
 *
 * With a wheel, trackpad or keys the page rests wherever the visitor stops, also between scenes, so
 * they can play with the parallax. On touch screens a hand-over left part-way would look stuck, so the
 * visuals glide on to the next resting point (see restingPoint) as a swipe's momentum fades; the stage
 * is pinned, so the real scroll position can jump there unseen.
 *
 * The scenes are painted into one canvas (see stageRenderer.ts); the story cards, hint and end fade
 * are DOM elements driven with transform and opacity.
 */
export function useScrollScenes(track: RefObject<HTMLElement>, stage: RefObject<HTMLElement>, form: RefObject<HTMLElement>) {
  const [active, setActive] = useState(0); // 0–4 scenes, 5 = form
  const activeRef = useRef(0);
  const loadedRef = useRef(1);
  const travelRef = useRef<(to: (from: number) => number) => number>(() => 0);

  useEffect(() => {
    const trackEl = track.current, stageEl = stage.current, formEl = form.current;
    if (!trackEl || !stageEl || !formEl) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const narrow = window.matchMedia('(max-width: 760px)');

    const cards = SCENES.map((sc) => stageEl.querySelector<HTMLElement>(`[data-card="${sc.id}"]`));
    const hint = stageEl.querySelector<HTMLElement>('[data-hint]');
    const endFade = stageEl.querySelector<HTMLElement>('[data-endfade]');
    const renderer = createStageRenderer(stageEl.querySelector<HTMLCanvasElement>('[data-stage-art]')!);

    // One scroll unit (100svh): the track is this many of them long. It stays the same while a phone's
    // browser bars slide away. `full` is the stage's own height, which also covers the space they leave.
    const unit = () => Math.round(trackEl.offsetHeight / (FORM_IN + HOLD + 1));
    let vh = unit(), full = vh;
    let top = trackEl.getBoundingClientRect().top + window.scrollY;
    let target = 0, current = -1, velocity = 0, rate = FOLLOW, last = 0, raf = 0;

    const measure = () => {
      vh = unit();
      stageEl.style.height = '';
      full = stageEl.clientHeight;
      // A phone on its side: a browser's own figure (100lvh) can fall short, so go by the screen from the
      // start. Growing the canvas once the bars slide away would wipe it: a flash of black.
      const side = Math.min(window.screen.width, window.screen.height);
      if (full <= SIDEWAYS && side <= SIDEWAYS && side > full) { full = side; stageEl.style.height = `${full}px`; }
      top = trackEl.getBoundingClientRect().top + window.scrollY;
      renderer.resize(stageEl.clientWidth, vh, full);
    };

    /** Paints the scenes and places the cards. Returns true while a glow is animating. */
    const render = (s: number) => {
      const rm = reduce.matches;
      // The form's slide-in: the stage moves up and out with it.
      const p = clamp((s / vh - PINNED) / TRANSITION);
      const rise = p > 0.9999 ? full : easeInOut(p) * full;
      // The form overlaps the stage by 3px, so no sliver of the scene shows at the join between pixels.
      const formOffset = rise > 0 ? Math.max(0, full - rise - 3) - Math.max(0, PINNED * vh - (window.scrollY - top)) : full;
      stageEl.style.transform = rise > 0 ? `translate3d(0, ${(-rise).toFixed(2)}px, 0)` : '';
      formEl.style.transform = formOffset === 0 ? 'none' : `translate3d(0, ${formOffset.toFixed(2)}px, 0)`;
      if (rise === full) return false; // the form covers the stage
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
        const ty = rm ? 0 : ((1 - aIn) * 28 - aOut * 40) * (narrow.matches || vh <= 500 ? 0.45 : 1); // short slide on phones, clear of the top bar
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
      const s = swiped && glide !== null ? current : pagePos(); // after a swipe, go by the picture
      const x = s / vh;
      let a = 0;
      for (let i = 0; i <= LAST; i++) if (x - i * SEGMENT >= -TRANSITION / 2) a = i;
      if (x > PINNED + TRANSITION / 2) a = SCENES.length;
      if (a !== activeRef.current) { activeRef.current = a; setActive(a); }
      // Load art two scenes ahead of the one on screen.
      const want = Math.min(SCENES.length, Math.max(loadedRef.current, a + 2));
      if (want !== loadedRef.current) { loadedRef.current = want; renderer.load(want); }
    };

    /**
     * The glide after a swipe. A spring takes over a second to cover its last few pixels; by then the
     * scene has arrived and only its slow drift is left, so the layers visibly crept up against each
     * other. This sets out at the current speed and reaches the target at a set time, still moving: the
     * hand-over's own easing makes the landing soft.
     */
    let plan: { from: number; to: number; v0: number; v1: number; time: number; t: number } | null = null;
    const land = (dt: number) => {
      if (plan?.to !== target) {
        const d = target - current;
        let time = LAND_TIME + LAND_TIME_PER_STAGE * Math.abs(d) / vh;
        if (velocity * d > 0) time = Math.min(time, 2.4 * d / velocity); // arriving fast: don't overshoot
        const v1 = Math.sign(d) * Math.min(LAND_SPEED * vh, 1.5 * Math.abs(d) / time);
        plan = { from: current, to: target, v0: velocity, v1, time, t: 0 };
      }
      const { from, to, v0, v1, time } = plan!;
      plan!.t += dt;
      const q = plan!.t / time, d = to - from;
      if (!(q < 1)) { current = target; velocity = 0; return; }
      current = from + v0 * time * q * (1 - q) ** 2 + d * q * q * (3 - 2 * q) + v1 * time * q * q * (q - 1);
      velocity = v0 * (1 - q) * (1 - 3 * q) + 6 * d / time * q * (1 - q) + v1 * q * (3 * q - 2);
    };

    let waited = false; // the picture had to wait for art, and the page may have gone far ahead (see `gate`)
    /** Move `current` toward `target` for dt seconds; speed never jumps and it never overshoots. */
    const advance = (dt: number) => {
      if (current < 0 || reduce.matches) { current = target; velocity = 0; plan = null; return; }
      if (swiped && glide !== null && target === glide) { land(dt); return; }
      plan = null;
      const follow = swiped || settleRaf ? FOLLOW : FOLLOW_WHEEL; // progress-dot moves are paced already
      rate += (follow - rate) * (1 - Math.exp(-dt / 0.25));
      const d = current - target;
      // Arriving fast with little distance left would overshoot: brake just hard enough.
      const w = d * velocity < 0 ? Math.max(rate, Math.min(60, -velocity / d)) : rate;
      const c = velocity + w * d, e = Math.exp(-w * dt);
      const next = target + (d + c * dt) * e;
      velocity = (velocity - w * c * dt) * e;
      if (swiped || waited) { // no faster than MAX_PACE, now or when a glide takes over from here
        const max = MAX_PACE * vh;
        velocity = clamp(velocity, -max, max);
        current = clamp(next, current - max * dt, current + max * dt);
      } else current = next;
      if (Math.abs(target - current) < 0.3 && Math.abs(velocity) < 8) { current = target; velocity = 0; }
    };

    /**
     * How far the picture may go for now (px): not out of a scene before the next one's art is ready.
     * Right after loading, a quick first scroll used to fade the first scene into darkness.
     */
    let patience = PATIENCE;
    const gate = () => {
      const i = Math.floor(current / vh / SEGMENT), stop = (i * SEGMENT + HOLD - REST) * vh;
      const free = current < 0 || i >= LAST || renderer.ready(i + 1) || current > stop || patience <= 0;
      return free ? Infinity : stop;
    };

    const tick = (now: number) => {
      const dt = Math.min(64, now - (last || now));
      last = now;
      takeOver();
      const goal = target, stop = gate();
      if (goal > stop) target = stop;
      advance(dt / 1000);
      if (goal > stop) {
        if (current > stop) { current = stop; velocity = 0; } // arrived too fast to brake in time
        if (current === stop) { patience -= dt / 1000; waited = true; }
        target = goal;
      } else if (current === target) waited = false;
      if (current === target) glide = null;
      if (swiped) updateState();
      // Get the next scene's art ready once this one has come to rest, not while it is arriving.
      renderer.prepare(Math.max(0, Math.floor((current / vh - (current === target ? 0 : 0.2)) / SEGMENT)) + 2);
      const animating = render(current);
      // Keep going while easing toward the scroll position, or while a glow on screen animates.
      raf = current === target && !animating ? 0 : requestAnimationFrame(tick);
      if (!raf) last = 0;
    };

    // Finishing an unfinished hand-over on touch screens. Any input from the visitor takes over straight away.
    let lastY = window.scrollY, dir: 1 | -1 = 1, touching = false, timer = 0, settleRaf = 0;
    let glide: number | null = null; // where the visuals are gliding to after a swipe (px)
    let swiped = false, releasedAt = 0, speed = 0, lastScrollAt = 0;
    let touch = false, keyed = false; // the visitor's last input: a finger, a key press
    let range: [number, number] = [0, Infinity]; // how far this swipe may go (px)
    let seen = true; // whether the browser reported this swipe's touches (see `grabbed`)
    const newSwipe = (reported: boolean) => {
      const [a, b] = swipeRange(Math.max(0, current) / vh, target - current);
      range = [a * vh, b * vh];
      seen = reported;
    };
    /*
     * After a swipe the page jumps to the resting point once, early in the glide, while the whole picture
     * is moving: a jump under a scene that has landed shows on phones as a tiny hop. An iPhone's momentum
     * doesn't end there, it carries on from the new position. So the page may coast: the picture ignores
     * it, and wherever the page stops, `shift` makes up the difference, so it never has to be put back.
     */
    let coasting = false, jumpedAt = 0, jumpedFrom = 0, jumpedTo = 0, jumpAhead = 0, jumpShift = 0, slowest = Infinity;
    let trail: [number, number][] = []; // recent [time, position] while coasting
    /** Picture position minus page position (px). */
    let shift = 0, shiftRate = 0;
    /** The scroll position as far as the picture is concerned (px from the top of the track). */
    const place = () => Math.max(0, window.scrollY - top + shift);
    const pagePos = () => Math.min(place(), FORM_REST * vh); // the picture ends with the form in place
    /** The visitor scrolled by dy: use up `shift` on the way to the end of the page that would run out first. */
    const absorb = (y: number, dy: number) => {
      if (!shift || dy * shift >= 0) return;
      const rate = shift > 0 ? Math.max(shiftRate, shift / Math.max(1, y - dy)) : shiftRate; // gone by the very top
      const used = Math.min(Math.abs(shift), Math.abs(dy) * rate);
      shift -= Math.sign(shift) * used;
    };
    /** `ahead`: how much further momentum is expected to carry the page (px), so that it ends up at y. */
    const jumpTo = (y: number, ahead = 0) => {
      coasting = true; jumpShift = shift; shift = 0;
      jumpedAt = performance.now(); jumpedFrom = window.scrollY; jumpAhead = ahead; slowest = Infinity; trail = [];
      jumpedTo = Math.round(top + Math.min(y - ahead, (FORM_IN + 0.02) * vh)); // the form is pinned: leave room to coast
      window.scrollTo({ top: jumpedTo, behavior: 'instant' });
      if (!raf) raf = requestAnimationFrame(tick);
    };
    /** The page has stopped coasting, or the visitor takes over: carry on from the picture. */
    const stopCoasting = () => {
      if (!coasting) return;
      coasting = false;
      shift = target - (window.scrollY - top);
      shiftRate = Math.abs(shift) / (0.6 * vh);
    };
    /**
     * Whether the visitor is scrolling again. An iPhone reports no touch when a finger lands on a page
     * that is still moving, but momentum only ever slows down, so clearly speeding up or turning round is
     * a finger. Hard swipes arrive in uneven steps, so go by the speed over a few frames.
     */
    const grabbed = (y: number, now: number) => {
      if (now - jumpedAt < 120) return false; // the jump itself
      trail.push([now, y]);
      while (trail.length > 2 && now - trail[1][0] >= 130) trail.shift();
      const [t0, y0] = trail[0];
      if (now - t0 < 100) return false;
      const v = dir * (y - y0) / vh / ((now - t0) / 1000);
      slowest = Math.min(slowest, Math.max(0, v));
      return v < -0.2 || v > slowest * 1.6 + 0.4;
    };
    const aim = () => {
      if (!swiped) { glide = null; target = pagePos(); return; }
      const y = place();
      let to = clamp(y, range[0], range[1]);
      if (to !== y) glide = to; // as far as this swipe goes
      else if (glide !== null && Math.abs(y - glide) > 1.5) { // the visitor scrolled on
        if ((glide - current) * (y - glide) < 0) { // or back, before the picture got there: go from the picture
          shift += current - glide;
          to = clamp(y + current - glide, range[0], range[1]);
        }
        glide = null;
      }
      target = Math.min(glide ?? to, FORM_REST * vh); // the browser rounds y: a glide keeps the exact point
    };
    /** Where a swipe that left the page at y should end (px), or null if it can stay there. */
    const restFor = (y: number) => {
      if (y > range[1] + 1.5) return range[1];
      if (y < range[0] - 1.5) return range[0];
      const rest = restingPoint(y / vh, dir);
      return rest === null ? null : clamp(rest * vh, range[0], range[1]);
    };
    /**
     * Start the glide while a swipe's momentum is still fading, so the picture never stops and restarts.
     * A hard swipe would carry on past the next scene: glide there straight away.
     */
    const takeOver = () => {
      if (!swiped || touching || coasting || settleRaf || reduce.matches) return;
      const y = place();
      if (glide !== null && Math.abs(y - glide) <= 1.5) return;
      const now = performance.now();
      if (now - releasedAt < 60) return;
      const pace = now - lastScrollAt < 100 ? speed : 0;
      const end = y + dir * COAST * pace, limit = dir > 0 ? range[1] : range[0];
      const hard = pace > TAKEOVER_SPEED * vh && dir * (end - limit) > 0;
      if (pace > TAKEOVER_SPEED * vh && !(hard && seen)) return;
      const to = glide ?? (hard ? limit : restFor(y));
      if (to === null) return;
      glide = target = to;
      jumpTo(glide, dir * COAST * pace);
      queueSettle();
    };
    const cancelSettle = () => { cancelAnimationFrame(settleRaf); settleRaf = 0; };
    /** Scroll the page itself to another point (stage heights), slowly enough to see it. Returns how long it takes (ms). */
    const travel = (to: (from: number) => number) => {
      cancelSettle();
      const from = (window.scrollY - top + shift) / vh; // set out from what's on screen
      shift = 0;
      const { length, at } = route(from, to(from));
      const move = (p: number) => window.scrollTo({ top: top + at(p) * vh, behavior: 'instant' });
      if (reduce.matches) { move(1); return 0; }
      // About 1.4 s to a neighbouring scene, and longer for each scene passed on the way.
      const duration = clamp(360 + 590 * length, 1240, 2600);
      const start = performance.now();
      const step = (now: number) => {
        const p = clamp((now - start) / duration);
        move(smooth(0, 1, p));
        settleRaf = p < 1 ? requestAnimationFrame(step) : 0;
      };
      settleRaf = requestAnimationFrame(step);
      return duration;
    };
    travelRef.current = travel;
    const settle = () => {
      if (touching || settleRaf) return;
      if (coasting && Math.abs(target - (window.scrollY - top)) > 1.2 * vh) { jumpTo(target); queueSettle(); return; }
      stopCoasting();
      const x = pagePos() / vh;
      // Focusing a form field can scroll the form a little; bring it back for someone who is typing.
      const typing = keyed && x > PINNED + TRANSITION / 2 && formEl.contains(document.activeElement);
      if (!touch && !typing) return; // free to stop anywhere
      if (swiped && !typing) {
        const to = restFor(place());
        if (to !== null) { glide = target = to; jumpTo(to); queueSettle(); }
        return;
      }
      const rest = restingPoint(x, typing ? 1 : dir);
      if (rest !== null) travel(() => rest);
    };
    const queueSettle = () => { window.clearTimeout(timer); timer = window.setTimeout(settle, SETTLE_DELAY); };
    const onInput = () => { cancelSettle(); stopCoasting(); queueSettle(); };
    const onTouch = (e: TouchEvent) => {
      touching = e.touches.length > 0;
      swiped = touch = true; keyed = false;
      if (!touching) releasedAt = performance.now();
      onInput();
      if (e.type === 'touchstart' && e.touches.length === 1) newSwipe(true);
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onWheel = () => { swiped = touch = keyed = false; };
    const onKey = () => { keyed = true; };
    const onClick = () => { swiped = false; }; // a tapped dot or button scrolls by itself

    const onScroll = () => {
      const y = window.scrollY;
      const now = performance.now();
      if (coasting) {
        const since = now - jumpedAt, run = jumpAhead * (1 - Math.exp(-since / 1000 / COAST));
        const missed = Math.abs(y - jumpedFrom - run); // px from where the page would be without the jump
        if (since < 250 && Math.abs(jumpedTo - jumpedFrom) > 0.6 * vh && missed < Math.min(0.4 * vh, Math.abs(y - jumpedTo - run))) {
          // The jump didn't take: a finger (unreported, see `grabbed`) is dragging. Follow it for now.
          coasting = false; glide = null; shift = jumpShift; releasedAt = now + 140;
          newSwipe(false);
        } else if (grabbed(y, now)) {
          stopCoasting();
          newSwipe(false);
        } else {
          lastY = y; lastScrollAt = now;
          // A hard swipe can leave the page far off: put it right while the picture is still moving, and
          // before it runs on into the page below the pinned form.
          const ahead = dir * COAST * Math.min(slowest, 1) * vh;
          const off = slowest < 0.5 && Math.abs(target - current) > 0.3 * vh && Math.abs(y - top + ahead - target) > 0.3 * vh;
          if (since > 250 && (off || y - top > (FORM_IN + HOLD - 0.1) * vh)) jumpTo(target, ahead);
          queueSettle();
          return;
        }
      } else {
        // Scrolling that starts by itself is no swipe: a tap on the status bar goes to the top.
        if (swiped && !touching && now - lastScrollAt > 400 && now - releasedAt > 400) swiped = false;
        absorb(y - top, y - lastY);
      }
      if (y !== lastY) dir = y > lastY ? 1 : -1;
      speed = speed * 0.6 + 0.4 * Math.abs(y - lastY) / Math.max(0.004, (now - lastScrollAt) / 1000);
      lastScrollAt = now;
      lastY = y;
      if (!settleRaf) queueSettle();
      aim();
      updateState();
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const relayout = () => {
      cancelSettle();
      const was = vh, at = current < 0 ? target : current;
      const y = lastY - top; // not scrollY: browsers move the page themselves as a phone turns
      measure();
      if (vh !== was) {
        // Scenes are as tall as the window, but the page keeps its place in pixels: turning a phone on
        // its side landed two scenes further on. Go back to the same point of the story.
        const held = FORM_IN + HOLD; // below this the page scrolls on past the form, in pixels
        window.scrollTo({ top: top + (at >= FORM_REST * was - 1 && y > held * was ? y + held * (vh - was) : at * vh / was), behavior: 'instant' });
        lastY = window.scrollY;
      }
      glide = null; coasting = false; shift = 0; velocity = 0; current = -1;
      swiped = false; // a swipe's range is in pixels too
      onScroll();
      current = target;
      render(current); // straight away: resizing has wiped the canvas
    };
    // Phones fire resize when the address bar slides away. The stage keeps its size (svh, lvh), so carry on.
    let stageW = stageEl.clientWidth;
    const onResize = () => {
      if (stageEl.clientWidth === stageW && unit() === vh && stageEl.clientHeight === full) return;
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
    window.addEventListener('keydown', onKey);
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
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('click', onClick);
      reduce.removeEventListener('change', relayout);
      narrow.removeEventListener('change', relayout);
    };
  }, [track, stage, form]);

  /** Travel to a scene, or to the form. Returns how long it takes (ms). */
  const goTo = (i: number) => travelRef.current((from) => {
    if (i >= SCENES.length) return FORM_REST;
    if (i === 0) return 0;
    // Stop as soon as the scene is fully there: the near end of its hold, whichever way we come.
    return clamp(from, i * SEGMENT + REST, i * SEGMENT + HOLD - REST);
  });

  return { active, goTo };
}
