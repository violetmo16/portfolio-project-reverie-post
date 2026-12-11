import { useEffect, useRef, useState } from 'react';
import { CURRENT_PICK, PAST_PICKS } from '../data/books';
import { HOME_FAQS } from '../data/faqs';
import { GenreCards, Milestones, PastPickCard, PlanCards } from '../components/blocks';
import { ClosingCTA } from '../components/layout';
import { Accordion, BookCover, Btn, Glass, Glow, PHONE_QUERY, useMediaQuery } from '../components/ui';
import { useMember } from '../state/demo';

const STEPS = [
  { title: 'Choose your plan', text: 'Just the book, or a little extra magic. Monthly billing, no annual commitment.', note: 'Every plan opens the same door.' },
  { title: 'Meet your book', text: 'We reveal each selection on the first of the month, before your next renewal.', note: 'The curtain rises on the first.' },
  { title: 'Keep it or skip it', text: 'Love the pick? Do nothing. Not for you? Skip online by the displayed deadline, with no fee or limit.', note: 'No hard feelings, ever.' },
  { title: 'Open a new world', text: 'Your box ships from Montréal during the published dispatch window. Tracking follows when it leaves us.', note: 'Your next world, at your door.' },
];

const QUOTES = [
  { name: 'Emily T', place: 'Montréal, Quebec', text: 'Finally, a selection that feels like my reading list. I skipped a month without having to email anyone.' },
  { name: 'Charlotte S', place: 'Toronto, Ontario', text: 'Seeing the shipping cost before checkout made it much easier to decide.' },
  { name: 'Éloïse D', place: 'Quebec City, Quebec', text: 'I came for the epic fantasy and stayed for the books I would never have picked up on my own.' },
  { name: 'Chloé F', place: 'Ottawa, Ontario', text: 'Being able to choose just the book means I can build my library without collecting extras I won’t use.' },
  { name: 'Marcus L', place: 'Vancouver, British Columbia', text: 'The reveal on the first of the month has become a small ritual in our house.' },
  { name: 'Priya R', place: 'Calgary, Alberta', text: 'The editions are beautiful. They look like they belong on a shelf, not in a box.' },
  { name: 'Julien B', place: 'Sherbrooke, Quebec', text: 'I like knowing exactly when my box leaves Montréal. No guessing, no chasing.' },
  { name: 'Hannah K', place: 'Halifax, Nova Scotia', text: 'Every pick so far has felt like stepping into a different world. I keep recommending it.' },
];
const QUOTE_ROWS = [QUOTES.slice(0, 4), QUOTES.slice(4)];

function Stars() {
  return (
    <span className="quote-card__stars" role="img" aria-label="Rated 5 out of 5">
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9z" fill="currentColor" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>
      ))}
    </span>
  );
}

function QuoteWall() {
  return (
    <div className="quote-wall">
      {QUOTE_ROWS.map((row, r) => (
        <div key={r} className={`quote-row${r === 1 ? ' quote-row--reverse' : ''}`}>
          <div className="quote-row__track">
            {[0, 1].map((copy) => (
              <ul key={copy} className="quote-row__set" aria-hidden={copy === 1 || undefined}>
                {row.map((q) => (
                  <li key={q.name} className="quote-card">
                    <Stars />
                    <blockquote>“{q.text}”</blockquote>
                    <footer>
                      <span className="quote-card__name">{q.name}</span>
                      <span className="quote-card__place">{q.place}</span>
                    </footer>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

const HERO_SOURCES = [
  { src: '/video/hero-loop.webm?v=17', type: 'video/webm' },
  { src: '/video/hero-loop.mp4?v=17', type: 'video/mp4' },
];

function HeroVideo() {
  const a = useRef<HTMLVideoElement>(null);
  const b = useRef<HTMLVideoElement>(null);
  const [front, setFront] = useState<0 | 1>(0);
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    const vids = [a.current, b.current];
    if (!vids[0] || !vids[1] || reduce) return;
    const [v0, v1] = vids as [HTMLVideoElement, HTMLVideoElement];
    let objectUrl = '';
    let cancelled = false;
    let active = 0;
    const play = (v: HTMLVideoElement) => { v.play().catch(() => {}); };

    // Two copies of the clip take turns: while one plays, the other waits, already showing
    // its first frame. When the playing one ends we swap instantly, so the loop never
    // depends on the browser's own rewind (which stutters in some browsers).
    const onEnded = (e: Event) => {
      const done = e.target as HTMLVideoElement;
      const next = done === v0 ? v1 : v0;
      active = next === v0 ? 0 : 1;
      play(next);
      setFront(active as 0 | 1);
      done.currentTime = 0;
    };
    // Resume if the browser pauses the playing copy (tab switch, power saving).
    const onPause = (e: Event) => {
      const v = e.target as HTMLVideoElement;
      if (v === vids[active] && !v.ended && !document.hidden) play(v);
    };
    const onVisible = () => { const v = vids[active]; if (!document.hidden && v) play(v); };

    const start = (src: string) => {
      for (const v of [v0, v1]) {
        v.muted = true; // React sets the property, not the attribute; autoplay needs it
        v.src = src;
        v.addEventListener('ended', onEnded);
        v.addEventListener('pause', onPause);
      }
      play(v0);
    };

    // Load the clip into memory once so neither copy ever has to re-request it.
    const source = HERO_SOURCES.find(s => v0.canPlayType(s.type)) ?? HERO_SOURCES[1];
    fetch(source.src)
      .then(r => r.blob())
      .then(blob => { if (!cancelled) { objectUrl = URL.createObjectURL(blob); start(objectUrl); } })
      .catch(() => { if (!cancelled) start(source.src); });
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      cancelled = true;
      for (const v of [v0, v1]) {
        v.removeEventListener('ended', onEnded);
        v.removeEventListener('pause', onPause);
        v.pause();
      }
      document.removeEventListener('visibilitychange', onVisible);
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [reduce]);

  const vidProps = { muted: true, playsInline: true, preload: 'auto', poster: '/assets/hero-poster.webp?v=17', 'aria-hidden': true } as const;
  return (
    <div className="home-hero__media">
      <video ref={a} {...vidProps} style={{ opacity: front === 0 ? 1 : 0 }} />
      <video ref={b} {...vidProps} style={{ opacity: front === 1 ? 1 : 0 }} />
    </div>
  );
}

export default function Home() {
  const member = useMember();
  // Phones get a still portrait scene instead of the landscape video (and skip downloading it).
  const phone = useMediaQuery(PHONE_QUERY);
  return (
    <main className="page">
      <section className={`home-hero${phone ? ' home-hero--still' : ''}`}>
        {phone
          ? <div className="home-hero__media"><img src="/assets/mobile-homepage-header.webp" alt="" /></div>
          : <HeroVideo />}
        <div className="home-hero__fade" />
        <img className="home-hero__overlay" src={phone ? '/assets/mobile-homepage-mountain-overlay.webp' : '/assets/homepage-mountain-overlay.webp'} alt="" />
        <div className="hero-panel">
          <h1 className="h1">Other worlds await</h1>
          <p className="body-l">A new fantasy or sci-fi world, delivered every month. Discover thoughtfully chosen new releases in special hardcover editions worth keeping.</p>
          <div className="row gap-16">
            {member ? <Btn to="/account">Go to My Subscription</Btn> : <Btn to="/subscribe">Subscribe now</Btn>}
            <Btn variant="secondary" to="/plans">See plans</Btn>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 40 }}>
        <Glow color="violet" style={{ left: 205, top: 300, width: 467, height: 447 }} />
        <Glow color="cyan" style={{ right: -60, top: 140, width: 388, height: 360 }} />
        <div className="container">
          <div className="section-intro">
            <h2 className="h2">Worlds worth getting lost in</h2>
            <p className="body">We choose stories for the worlds they build, the questions they ask and the characters who stay with you. Romance may be part of the journey, but it isn't the reason we pick a book.</p>
          </div>
          <GenreCards />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-intro"><h2 className="h2">This month’s pick</h2></div>
          <Glass lights="pink-cyan" pad="l" className="feature">
            <div className="feature__cover">
              <BookCover img={CURRENT_PICK.cover} author={CURRENT_PICK.coverAuthor} title={CURRENT_PICK.coverTitle} />
            </div>
            <div className="feature__details">
              <p className="label c-cyan">Our December pick: Available until December 30</p>
              <h3 className="h2">{CURRENT_PICK.title}</h3>
              <p className="body muted">By {CURRENT_PICK.author}</p>
              <p className="small c-pink">{CURRENT_PICK.genres}</p>
              <p className="body muted">{CURRENT_PICK.blurb}</p>
              <p className="small">{CURRENT_PICK.published}</p>
              <p className="small muted">Dispatch: December 14–18, 2026 (example)</p>
              <div><Btn to="/books">Discover this month's book</Btn></div>
            </div>
          </Glass>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 40 }}>
        <Glow color="gold" style={{ left: -127, top: 120, width: 529, height: 438 }} />
        <div className="container split">
          <div className="stack gap-16">
            <h2 className="h3" style={{ fontSize: 28, lineHeight: '38px' }}>A glimpse of the next chapter</h2>
            {/* Copy fix: Figma said "December's pick" with a different synopsis; January's reveal is The Iron Garden Sutra. */}
            <p className="body muted">January's pick: a lost spaceship overgrown with vegetation, a death monk and something inside that has survived.</p>
            <div><Btn variant="tertiary" to="/books#upcoming">See upcoming books</Btn></div>
          </div>
          <Glass className="stack gap-12">
            <p className="label c-cyan">Example schedule</p>
            <ul className="fact-list">
              <li><span><strong>Reveal:</strong> December 1</span></li>
              <li><span><strong>Skip by:</strong> December 30, 11:59 pm ET</span></li>
              <li><span><strong>Renews:</strong> January 1</span></li>
            </ul>
            <p className="small muted">Not your kind of adventure? Skip before the deadline and pay nothing for that box.</p>
            <div><Btn variant="tertiary" small to="/policies#skip-cancel">Read full skip policy</Btn></div>
          </Glass>
        </div>
      </section>

      <section className="section">
        <Glow color="pink" style={{ left: 1060, top: 410, width: 360, height: 280 }} />
        <Glow color="cyan" style={{ left: 360, top: 300, width: 430, height: 330 }} />
        <div className="container">
          <div className="section-intro"><h2 className="h2">Your next adventure, in four steps</h2></div>
          <Milestones steps={STEPS} />
        </div>
      </section>

      <section className="section" id="plans">
        <Glow color="cyan" style={{ left: 1000, top: 220, width: 560, height: 520 }} />
        <Glow color="violet" style={{ left: 450, top: 540, width: 560, height: 520 }} />
        <div className="container">
          <div className="section-intro">
            <h2 className="h2">Make the adventure yours</h2>
            <p className="body">Example prices - Same monthly title in every plan</p>
          </div>
          <PlanCards />
          <p className="small muted" style={{ marginTop: 20 }}>Shipping and applicable tax are additional. Monthly billing only; no annual commitment.</p>
          <div className="row gap-16" style={{ marginTop: 24 }}>
            <Btn variant="secondary" to="/plans#estimate">Compare plans &amp; delivery costs</Btn>
            <Btn variant="tertiary" to="/policies#skip-cancel">Skip &amp; cancel policy</Btn>
          </div>
        </div>
      </section>

      <section className="section">
        <Glow color="pink" style={{ left: -120, top: 300, width: 560, height: 520 }} />
        <div className="container">
          <div className="section-intro">
            <h2 className="h2">A few worlds we've visited</h2>
            <p className="body">From neon-lit futures to empires on the brink, explore a few of our past picks. Each month brings a different world, with unforgettable characters to meet along the way.</p>
          </div>
          <div className="grid-3">
            {PAST_PICKS.map((b) => <PastPickCard key={b.id} b={b} />)}
          </div>
          <div style={{ marginTop: 32 }}><Btn variant="tertiary" to="/books#archive">Explore past picks</Btn></div>
        </div>
      </section>

      <section className="section section--quotes">
        <Glow color="cyan" style={{ left: 1161, top: -150, width: 560, height: 520 }} />
        <Glow color="pink" style={{ left: '40%', bottom: -220, width: 900, height: 480, opacity: 0.38 }} />
        <div className="container">
          <div className="section-intro"><h2 className="h2">From the reading room</h2><p className="small muted">Illustrative reader quotes for this concept.</p></div>
        </div>
        <QuoteWall />
      </section>

      <section className="section">
        <Glow color="violet" style={{ left: -186, top: 100, width: 560, height: 520 }} />
        <div className="container">
          <Glass lights="pink-cyan" soft pad="none" className="about">
            <img src="/assets/homepage-fellow-travellers.webp" alt="Four travellers reading under a glowing tree" loading="lazy" />
            <div className="stack gap-20" style={{ padding: '48px 0' }}>
              <h2 className="h2">Fellow travellers, always</h2>
              <p className="body muted">The Reverie Post is an independent subscription concept imagined in Montréal for readers who collect worlds as much as books. Our small editorial team would seek out fresh voices, ambitious stories and editions made with care. We believe finding your next favourite book should feel exciting, not financially mysterious.</p>
              <div><Btn variant="tertiary" to="/contact">Get in touch</Btn></div>
            </div>
          </Glass>
        </div>
      </section>

      <section className="section" id="faq">
        <Glow color="pink" style={{ left: -9, top: 700, width: 729, height: 677 }} />
        <div className="container faq-layout">
          <aside>
            <h2 className="h2">A few things you might wonder</h2>
            <p className="small muted">Example policies and dates for this concept.</p>
            <Btn variant="tertiary" to="/faq">All FAQs</Btn>
          </aside>
          <Accordion items={HOME_FAQS} />
        </div>
      </section>

      <ClosingCTA title="There's always another world to discover." text="Choose a plan that fits your reading life. Stay for the stories, not because you have to.">
        {member ? <Btn to="/account">Go to My Subscription</Btn> : <Btn to="/subscribe">Subscribe now</Btn>}
        <Btn variant="secondary" to="/plans">See plans</Btn>
      </ClosingCTA>
    </main>
  );
}
