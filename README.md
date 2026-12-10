# The Reverie Post

A coded, clickable prototype for a fictional Canadian book subscription, built as a portfolio case study. Each month, The Reverie Post delivers one curated fantasy or science fiction hardcover, with optional extras depending on the plan.

## Context

The project explores how a subscription can keep a sense of discovery while making practical decisions easy. Early research and persona work surfaced recurring worries with book boxes: surprise shipping costs, uncertain delivery dates, long commitments, unwanted merchandise and little information about edition quality. The design answers these with clear plan comparisons, a shipping and tax estimate before checkout, advance book reveals, and self-service controls to skip a month, change plan or cancel.

Everything is simulated. Book titles are real, but cover art is concept artwork, and prices, dates, the demo member (Elanor Vale) and payments are examples. No real payments, subscriptions or emails are processed.

## From Figma to code

The design was created in Figma first: wireframes, then a high-fidelity version with a branding page, a shared component library and seven desktop screens (Homepage, Our Plans, Our Books, Subscribe, Checkout, Confirmation and My Subscription), plus a login overlay and a five-scene parallax landing concept.

Those files were then translated into this React + TypeScript + Vite build. The visual system carries over directly: dark indigo with translucent glass surfaces, cyan, violet, pink and gold accents, Audiowide for headings and Source Sans 3 for body text, a 12-column grid, and gold for primary actions. Design tokens live in `src/styles/tokens.css`. The illustrations were exported from the design files and optimized to WebP for the web, and the homepage hero is a looping video.

## The two sections

### 1. Main website (`/`)

The full subscription journey, desktop-first (1280px and up) with a responsive layer for tablets and phones:

- **Discover:** Homepage, Our Books (current pick, next reveal, filterable archive) and Our Plans (plan comparison and shipping estimator).
- **Subscribe:** details, then checkout with a locked demo card, then confirmation.
- **Manage:** My Subscription, where members can skip or unskip a month, change plan, cancel, and follow their box.
- Supporting pages: FAQ, Policies, Contact and About, plus a login overlay.

### 2. Scroll landing page (`/landing/`)

A standalone, fully responsive page for ads and social links. Five layered illustrated scenes play as one continuous vertical camera move with parallax, followed by a short contact form for next steps (not a subscription). It shares the main site's tokens and components, has no animation library (`src/landing/useScrollScenes.ts`), falls back to simple cross-fades for reduced motion, and has optional background music that is off by default.

## Run it locally

```bash
npm install
npm run dev      # http://localhost:5173 (landing page at /landing/)
npm run build    # static site in dist/
```

**Demo shortcuts:** "Use sample details" on the forms, "Fill demo login" (elanor@example.com), and the sample card 4242 4242 4242 4242 at checkout. Demo state is kept in sessionStorage for the current tab only; **Reset demo** in the footer starts over.

The optimized assets in `public/` are everything the site needs. The raw source art (layered PNGs, video takes) isn't included in this repository, so `npm run assets` and `npm run assets:landing` only work with those local source folders.

## Credits

Music on the landing page: "The Wandering Knight" by kaazoom via [Pixabay](https://pixabay.com/music/modern-classical-the-wandering-knight-medieval-fantasy-music-501485/) (Pixabay Content License).
