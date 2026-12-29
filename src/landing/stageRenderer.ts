import { HOLD, SCENES, SEGMENT, TRANSITION } from './scenes';

/**
 * Paints the scroll scenes into one <canvas>: every layer, the parallax, the feathered hand-over
 * between scenes, the shade and the campfire / star glows.
 *
 * Why one canvas: built from DOM layers (a dozen moving full-screen images, a soft mask over them,
 * "screen" blends and frosted cards on top), Chrome's GPU compositor on large Retina screens showed
 * missing and stale blocks mid-transition, while Safari, Firefox and Chrome without graphics
 * acceleration were fine. Here the browser only composites one picture per frame.
 *
 * Geometry matches the old CSS exactly: the art plane covers the stage with a little overscan
 * (110% of the stage height, or 106% of its width), keeps the 1440×1024 ratio and is anchored on
 * the scene's focal point; layers scale from their bottom centre.
 */

const ART_W = 1440;
const ART_H = 1024;
const ART_RATIO = ART_W / ART_H;
const SHADE = '8, 11, 45'; // --rp-indigo-950
const LAST = SCENES.length - 1;
/** Up to this height (px) the screen is a phone on its side (also in landing.css). */
export const SIDEWAYS = 500;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
// Sine in-out: peaks at ~1.6× the average speed (a cubic peaks at 3×), so the new scene glides in.
export const easeInOut = (x: number) => (1 - Math.cos(Math.PI * x)) / 2;

/** CSS-style keyframes: values at offsets 0–1, eased in-out between each pair. */
const keyframes = (at: number[], values: number[], p: number) => {
  for (let i = 1; i < at.length; i++) {
    if (p <= at[i]) return values[i - 1] + (values[i] - values[i - 1]) * easeInOut((p - at[i - 1]) / (at[i] - at[i - 1]));
  }
  return values[values.length - 1];
};

export interface SceneState { on: boolean; eIn: number; eOut: number; drift: number }

/** Where scene i is in its life, for a scroll position x measured in stage heights. */
export function sceneState(i: number, x: number): SceneState {
  const t = x - i * SEGMENT;
  return {
    on: t > -TRANSITION && (i === LAST || t < HOLD + TRANSITION),
    eIn: i === 0 ? 1 : easeInOut(clamp((t + TRANSITION) / TRANSITION)),
    eOut: i === LAST ? 0 : easeInOut(clamp((t - HOLD) / TRANSITION)),
    // One slow move across the scene's whole life, hand-overs included. If it started or stopped
    // where a hand-over ends, the scene would arrive, pause and then visibly shift again.
    drift: easeInOut(clamp((t + TRANSITION) / (HOLD + 2 * TRANSITION))) - 0.5,
  };
}

type Art = HTMLImageElement | ImageBitmap;
type Ctx = CanvasRenderingContext2D;

export interface Frame { x: number; reduce: boolean; narrow: boolean; now: number }

export function createStageRenderer(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  // One scene at a time, so its feathered edge can be cut before it's laid over the scene below.
  const buf = document.createElement('canvas');
  const bctx = buf.getContext('2d')!;
  // A layer with a glow: the glow's screen blend only mixes with its own layer, as it did in CSS.
  const fxBuf = document.createElement('canvas');
  const fctx = fxBuf.getContext('2d')!;

  const art: (Art | null)[][] = SCENES.map((s) => s.layers.map(() => null));
  const images: HTMLImageElement[][] = [];
  const decoded = SCENES.map(() => false);
  const missing = SCENES.map((s) => s.layers.length); // layers still to come
  // F: the stage's full height. H: how much of it shows while a phone's browser bars are on screen;
  // the scenes are composed for that, and F - H is only seen once the bars slide away. Elsewhere F = H.
  let W = 1, H = 1, F = 1, k = 1;
  let onLoad = () => {};

  const plane = () => {
    const h = Math.max(1.1 * F, (W / ART_RATIO) * 1.06);
    return { h, w: h * ART_RATIO };
  };

  /** Start downloading the art for scenes 0…n-1 (each scene once). */
  const load = (n: number) => {
    for (let i = images.length; i < Math.min(n, SCENES.length); i++) {
      images[i] = SCENES[i].layers.map((l) => { const img = new Image(); img.src = l.file; return img; });
    }
  };

  /** Get scenes 0…n-1 ready to paint. Decoding can drop frames on phones, so call it between hand-overs. */
  const prepare = (n: number) => {
    load(n);
    for (let i = 0; i < Math.min(n, SCENES.length); i++) {
      if (decoded[i]) continue;
      decoded[i] = true;
      images[i].forEach((img, j) => {
        img.decode()
          .then((): Art | Promise<Art> => ('createImageBitmap' in window ? createImageBitmap(img) : img))
          .then((a) => { art[i][j] = a; })
          .catch(() => { /* a missing layer just stays empty */ })
          .then(() => { missing[i]--; onLoad(); });
      });
    }
  };

  /** Size the canvases to the stage. The art is 1440 px wide, so pixels beyond ~1.25× its density
   *  add nothing but cost; on a big Retina screen this is far fewer pixels than the screen has. */
  const resize = (w: number, h: number, full: number) => {
    W = Math.max(1, w); H = Math.max(1, h); F = Math.max(H, full);
    const density = ART_W / plane().w; // art pixels per CSS pixel
    k = Math.min(window.devicePixelRatio || 1, Math.max(1, density * 1.25));
    for (const c of [canvas, buf, fxBuf]) {
      c.width = Math.round(W * k);
      c.height = Math.round(F * k);
    }
    // Not 'high': Chrome then resamples every layer with a costly filter on every frame, which cut a
    // laptop-size window to about 20 fps. At this near 1:1 scale 'medium' looks the same.
    for (const c of [ctx, bctx, fctx]) c.imageSmoothingQuality = 'medium';
  };

  /**
   * Draw a layer at (x, y), w × h in CSS pixels. The position goes into the transform, not into
   * drawImage: iPhones round drawImage's rectangle to whole canvas pixels, so as a scene slowed to a
   * stop each layer moved in little hops, at a different moment from its neighbours.
   */
  const drawLayer = (c: Ctx, a: Art, x: number, y: number, w: number, h: number) => {
    c.setTransform((k * w) / ART_W, 0, 0, (k * h) / ART_H, k * x, k * y);
    c.drawImage(a, 0, 0, ART_W, ART_H);
    c.setTransform(k, 0, 0, k, 0, 0);
  };

  /** now = null: reduced motion, a steady glow. */
  const glow = (c: Ctx, fx: 'fire' | 'stars', lx: number, ly: number, w: number, h: number, now: number | null) => {
    let cx, cy, rx, ry, alpha, stops: [number, string][];
    if (fx === 'fire') {
      // The campfire breathes (was .lp-fire: 16% × 20% of the layer, centred at 72.5% / 61%).
      const p = ((now ?? 0) / 2600) % 1;
      const at = [0, 0.3, 0.55, 0.8, 1];
      const s = now === null ? 1 : keyframes(at, [1, 1.06, 0.97, 1.03, 1], p);
      alpha = now === null ? 1 : keyframes(at, [0.75, 1, 0.6, 0.95, 0.75], p);
      cx = lx + 0.725 * w; cy = ly + 0.61 * h; rx = 0.08 * w * s; ry = 0.1 * h * s;
      stops = [[0, 'rgba(255, 170, 60, 0.55)'], [0.55, 'rgba(255, 120, 40, 0.18)'], [1, 'rgba(255, 120, 40, 0)']];
    } else {
      // The star trail twinkles (was .lp-stars: 40% × 14% of the layer from 40% / 14%).
      const p = ((now ?? 0) / 3400) % 1;
      alpha = now === null ? 1 : keyframes([0, 0.5, 1], [0.4, 1, 0.4], p);
      cx = lx + 0.6 * w; cy = ly + 0.21 * h; rx = 0.2 * w; ry = 0.07 * h;
      stops = [[0, 'rgba(255, 209, 102, 0.35)'], [1, 'rgba(255, 209, 102, 0)']];
    }
    c.save();
    c.globalCompositeOperation = 'screen';
    c.globalAlpha = alpha;
    c.translate(cx, cy);
    c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [o, col] of stops) g.addColorStop(o, col);
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  };

  /** Paint scene i into c (already scaled to CSS pixels) and cut its feathered edge if it has one. */
  const paintScene = (c: Ctx, i: number, st: SceneState, f: Frame) => {
    const sc = SCENES[i];
    const { h: P, w: Pw } = plane();
    const px = sc.focus * W - sc.focus * Pw;
    const py = Math.max((H - P) / 2, 1.05 * F - P);
    // On a phone on its side the art is far taller than the screen, so its top edge would already be in
    // view when a scene sets out: start it that much lower.
    const sideways = F <= SIDEWAYS;
    const lead = sideways ? Math.max(0, -py - 0.24 * F) : 0;
    const phone = f.narrow || sideways;
    const m = f.narrow ? 0.55 : 1; // gentler depth on phones
    const rm = f.reduce;

    let edge = 0, bottom = Infinity;
    sc.layers.forEach((l, j) => {
      const d = l.depth * m;
      // Camera descends: the outgoing scene drifts up (near layers fastest) while the
      // next one rises from below, its far layers trailing slightly.
      const y = rm ? 0 : (1 - st.eIn) * (F * (1.1 + 0.14 * (1 - d)) + lead) - st.eOut * F * (0.3 + 0.8 * d) - st.drift * H * 0.08 * (0.2 + d);
      const s = rm ? 1 : 1 + (1 - st.eIn) * 0.06 * d;
      if (j === 0) edge = y - (s - 1) * P; // the opaque back painting
      bottom = Math.min(bottom, y);

      const a = art[i][j];
      if (!a) return;
      const w = Pw * s, h = P * s;
      const lx = px + (Pw - w) / 2, ly = py + P + y - h; // scaled from the bottom centre
      if (l.fx) {
        fctx.setTransform(1, 0, 0, 1, 0, 0);
        fctx.clearRect(0, 0, fxBuf.width, fxBuf.height);
        drawLayer(fctx, a, lx, ly, w, h);
        glow(fctx, l.fx, lx, ly, w, h, rm ? null : f.now);
        c.drawImage(fxBuf, 0, 0, W, F);
      } else {
        drawLayer(c, a, lx, ly, w, h);
      }
    });

    if (st.eOut > 0) {
      c.fillStyle = `rgba(${SHADE}, ${(st.eOut * 0.65).toFixed(3)})`;
      c.fillRect(0, 0, W + 1, F + 1); // the canvas can be a fraction of a pixel larger than W × F
    }

    if (rm) return;
    // Feather the rising scene's leading edge so the two paintings melt into each other; fade the
    // leaving scene above its lowest exposed edge (its near layers rise faster than its sky).
    // The feather still reaches well into the screen when a hand-over starts or ends, so it eases in
    // over the first quarter of the movement and out over the last: switching it on or off in one
    // frame made the top (scrolling down) or bottom (scrolling up) flash darker.
    // Phones have less spare art beyond the screen, so there the layers' edges came into view while the
    // feather was still faint, as hard lines. There it is always at full strength instead, and grows
    // from nothing as the edge comes into view.
    let g: CanvasGradient | null = null;
    const grow = (d: number) => easeInOut(clamp(d / (F * 0.25))); // d = how far the edge has moved from its resting place
    if (st.eIn < 1 && phone) {
      const e = py + edge, n = grow(edge);
      g = c.createLinearGradient(0, e, 0, e + F * 0.42 * n + 1);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000');
    } else if (st.eOut > 0 && phone) {
      const b = py + P + bottom, n = grow(-bottom);
      g = c.createLinearGradient(0, b - F * 0.4 * n - 1, 0, b);
      g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
    } else if (st.eIn < 1) {
      const e = py + edge;
      const clear = 1 - easeInOut(clamp((st.eIn - 0.75) / 0.25)); // 1 = fully see-through above the edge
      g = c.createLinearGradient(0, e - H * 0.04, 0, e + H * 0.42);
      g.addColorStop(0, `rgba(0,0,0,${(1 - clear).toFixed(3)})`); g.addColorStop(1, '#000');
    } else if (st.eOut > 0) {
      const b = py + P + bottom;
      const clear = easeInOut(clamp(st.eOut / 0.25));
      g = c.createLinearGradient(0, b - H * 0.4, 0, b);
      g.addColorStop(0, '#000'); g.addColorStop(1, `rgba(0,0,0,${(1 - clear).toFixed(3)})`);
    }
    if (g) {
      c.globalCompositeOperation = 'destination-in';
      c.fillStyle = g;
      c.fillRect(0, 0, W + 1, F + 1);
      c.globalCompositeOperation = 'source-over';
    }
  };

  /** Paint one frame. Returns true while something on screen animates by itself (the glows). */
  const draw = (f: Frame) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let animating = false;
    for (let i = 0; i < SCENES.length; i++) {
      const st = sceneState(i, f.x);
      if (!st.on) continue;
      const cut = f.reduce ? st.eIn < 1 : st.eIn < 1 || st.eOut > 0;
      if (cut) {
        bctx.setTransform(1, 0, 0, 1, 0, 0);
        bctx.clearRect(0, 0, buf.width, buf.height);
        bctx.setTransform(k, 0, 0, k, 0, 0);
        paintScene(bctx, i, st, f);
        ctx.globalAlpha = f.reduce ? st.eIn : 1; // reduced motion: scenes simply cross-fade
        ctx.drawImage(buf, 0, 0);
        ctx.globalAlpha = 1;
      } else {
        ctx.setTransform(k, 0, 0, k, 0, 0);
        paintScene(ctx, i, st, f);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
      }
      if (!f.reduce && SCENES[i].layers.some((l) => l.fx)) animating = true;
    }
    return animating;
  };

  return {
    load,
    prepare,
    /** Whether scene i can be painted in full (or as far as it ever will be, if a file failed). */
    ready: (i: number) => missing[i] === 0,
    resize,
    draw,
    set onLoad(fn: () => void) { onLoad = fn; },
  };
}
