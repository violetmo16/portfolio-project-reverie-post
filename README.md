# The Reverie Post — prototype

Coded, clickable prototype of the Reverie Post case study. Designed desktop-first (1280px+), with a responsive layer for tablets and phones in `src/styles/responsive.css` (breakpoints at 1100, 900 and 760px; desktop layouts are untouched).

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/
npm run assets   # re-export Assets/*.png to public/assets/*.webp
```

- Demo state (plan, skips, cancel, sign-in) is saved in sessionStorage for the current tab only. For visitors other than the fictional Maya, only the first name (and province, for prices) is stored; other details are kept in memory and cleared on refresh. Card fields are locked to the sample card. Use **Reset demo** in the footer to start over.
- Demo login: maya@example.com (the "Fill demo login" button fills it in). Checkout only accepts the sample card 4242 4242 4242 4242.
- Hero video: `public/video/hero-loop.{webm,mp4}` is built from `Assets/video-homepage-header.mp4`: source frames 92–101 (a sudden lurch in the figure's motion) are slowed 2× with motion interpolation, then frames 39–139 are looped with a 16-frame eased crossfade at a point where the pose matches; `public/assets/hero-poster.webp` is its first frame.
- FAQ, Policies, Contact and About link to a "coming next" placeholder (Stage 2).

## Scroll landing page (`/landing/`)

A standalone, responsive, scroll-driven page for ads and social links (`landing/index.html`, `src/landing/`, `src/styles/landing.css`). It shares the main site's tokens, glass hero panel and form styles. Five layered scenes play as one vertical camera move, then a short contact form (not a subscription; no payment).

```bash
npm run assets:landing   # re-export "Scroll landing/Assets" layers to public/landing/*.webp
```

- Scene data (copy, layer depths, focal points, card placement) lives in `src/landing/scenes.ts`; the scroll engine is `src/landing/useScrollScenes.ts` (no animation library).
- With reduced motion, scenes cross-fade without parallax.
- Optional background music (off by default, landing only): put the Pixabay MP3 of “The Wandering Knight” by kaazoom (filename containing `wandering-knight`) in `Scroll landing/Assets/` and run `npm run assets:landing`; it is copied to `public/landing/music/`. Pixabay Content License: commercial use, no attribution required (credited in the footer anyway); don't offer the raw file as a download.
