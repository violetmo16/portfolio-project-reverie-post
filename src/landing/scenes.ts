/**
 * Scroll landing scenes. Every layer is a registered 1440×1024 canvas (never cropped).
 * depth: 0 = farthest (moves least) … 1 = nearest framing (moves most). Layers the art
 * notes say must stay in contact (a figure and the ground she sits on) share a depth.
 */
export interface Layer { file: string; depth: number; fx?: 'stars' | 'fire' }
export interface Scene {
  id: string;
  title: string;
  text: string;
  /** Horizontal focal point (0–1) used when the screen is narrower than the art. */
  focus: number;
  /** Card placement on wide screens. */
  card: 'left' | 'left-high';
  /** On phones cards sit at the top, over sky and canopy, unless the subject is up there. */
  cardMobile?: 'bottom';
  layers: Layer[];
}

/** Bump when the art is re-exported, so browsers don't keep an old cached copy (also in landing/index.html). */
const V = 2;
const L = (scene: number, n: string, depth: number, fx?: Layer['fx']): Layer => ({ file: `/landing/s${scene}/${n}.webp?v=${V}`, depth, fx });

export const SCENES: Scene[] = [
  {
    id: 'worlds',
    title: 'Other worlds await.',
    text: 'A new fantasy or sci-fi world, delivered every month. Open a book, follow your curiosity, and see where the story takes you.',
    focus: 0.8,
    card: 'left',
    // Mesh-free rebuild: 02 mountains and lake, 03 castle, bridges and route on one plane,
    // 04 ledge + 05 reader share a depth so she stays seated.
    layers: [L(1, '01', 0), L(1, '02', 0.15), L(1, '03', 0.3), L(1, '04', 0.55), L(1, '05', 0.55), L(1, '06', 1)],
  },
  {
    id: 'travellers',
    title: 'Fellow travellers, always.',
    text: 'Every good journey deserves good company. We’re readers, daydreamers, and enthusiastic believers in staying up for one more chapter.',
    focus: 0.56,
    card: 'left-high',
    layers: [L(2, '01', 0), L(2, '02', 0.18), L(2, '03', 0.36), L(2, '04', 0.36), L(2, '05', 0.72), L(2, '06', 1)],
  },
  {
    id: 'stay',
    title: 'Some worlds stay with you.',
    text: 'Ancient magic. Unfamiliar futures. Characters who feel like old friends. We choose stories worth carrying long after the final page.',
    focus: 0.32,
    card: 'left-high', // over the waterfalls, clear of the boat below
    // Lake reflections are painted into the water layer, so the boat stays with it.
    layers: [L(3, '01', 0), L(3, '02', 0.06), L(3, '03', 0.2), L(3, '04', 0.06), L(3, '05', 0.72), L(3, '06', 1)],
  },
  {
    id: 'yours',
    title: 'Make the adventure yours.',
    text: 'Just the book, or a few treasures to bring its world closer. Find a box that fits your reading life.',
    focus: 0.55,
    card: 'left-high',
    layers: [L(4, '01', 0), L(4, '02', 0.32), L(4, '03', 0.32), L(4, '04', 0.32), L(4, '05', 0.32, 'fire'), L(4, '06', 0.72), L(4, '07', 1)],
  },
  {
    id: 'next',
    title: 'Your next chapter starts here.',
    text: 'Ready for another world? Leave your details and we’ll send you the next steps. Or wander a little further before you decide.',
    focus: 0.74,
    card: 'left',
    cardMobile: 'bottom', // the heroine reaches for the stars at the top
    // The star trail ends in the heroine's hand, so they move together.
    layers: [L(5, '01', 0), L(5, '02', 0.1), L(5, '03', 0.34), L(5, '04', 0.34), L(5, '05', 0.34, 'stars'), L(5, '06', 0.72), L(5, '07', 1)],
  },
];

/** Scroll budget, in screen heights: how long each scene holds still-ish, and how long a hand-over takes. */
export const HOLD = 0.9;
export const TRANSITION = 1.4;
export const SEGMENT = HOLD + TRANSITION;
/** Total scroll the stage stays pinned for. */
export const PINNED = (SCENES.length - 1) * SEGMENT + HOLD;
