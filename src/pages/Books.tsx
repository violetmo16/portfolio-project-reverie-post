import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { GenreCards, PastPickCard } from '../components/blocks';
import { ClosingCTA, PageHero } from '../components/layout';
import { Accordion, BookCover, Btn, Field, Glass, Glow } from '../components/ui';
import { CURRENT_PICK, PAST_PICKS } from '../data/books';
import { BOOKS_NOTES } from '../data/faqs';
import { useMember } from '../state/demo';

// The teaser files carry more transparent margin than January's cover, so they are drawn larger
// (scale) and nudged down (drop, % of the image's own height) to match its visible size and baseline.
const UPCOMING: { img: string; month: string; title: string; lines: string[]; meta: string; meta2?: string; locked: boolean; art?: { scale: number; drop: string } }[] = [
  { img: '/assets/upcoming-pick-the-iron-garden-sutra.webp', month: 'January 2027 - Revealed', title: 'The Iron Garden Sutra', lines: ['A. D. Sui', 'Sci-fi mystery - Philosophical horror'], meta: 'Skip by Dec 30, 11:59 pm ET', meta2: 'Renews Jan 1 - Ships Jan 14–20', locked: false },
  { img: '/assets/upcoming-pick-february-teaser.webp', month: 'February 2027', title: 'Another world awaits', lines: ['Revealed January 1'], meta: 'Skip by January 30 - Renews February 1', locked: true, art: { scale: 1.32, drop: '16%' } },
  { img: '/assets/upcoming-pick-march-teaser.webp', month: 'March 2027', title: 'A story still under wraps', lines: ['Revealed February 1'], meta: 'Skip by February 27 - Renews March 1', locked: true, art: { scale: 1.25, drop: '5.5%' } },
];

export default function Books() {
  const member = useMember();
  const { hash } = useLocation();
  const [genre, setGenre] = useState('all');
  const [date, setDate] = useState('all');

  useEffect(() => {
    if (!hash) return;
    const el = document.querySelector(hash);
    if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }, [hash]);

  const filtered = useMemo(
    () => PAST_PICKS.filter((b) => (genre === 'all' || b.genre === genre) && (date === 'all' || b.monthKey === date)),
    [genre, date],
  );

  return (
    <main className="page">
      <PageHero
        img="/assets/our-books-header.webp"
        title={<>Stories beyond<br />the familiar</>}
        text="Explore our monthly fantasy and sci-fi selections. Discover this month’s story, glimpse what’s next and revisit the worlds behind us."
        meta="New worlds every month - Fantasy & sci-fi - Mostly recent releases"
      />

      <section className="section" id="december">
        <Glow color="cyan" style={{ left: 1100, top: 500, width: 500, height: 480 }} />
        <div className="container">
          <div className="section-intro"><h2 className="h2">This month’s pick - December 2026</h2></div>
          <Glass lights="pink-cyan" pad="l" className="feature glass--lights-out">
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
              <p className="small muted">Example dispatch: December 14–18. Later signups receive updated dates before checkout.</p>
              <div>{member ? <Btn to="/account">See your December box</Btn> : <Btn to="/plans">Subscribe for December</Btn>}</div>
            </div>
          </Glass>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-intro"><h2 className="h2">A closer look at this edition</h2></div>
          <Accordion items={BOOKS_NOTES} />
        </div>
      </section>

      <section className="section" id="upcoming" style={{ scrollMarginTop: 24 }}>
        <Glow color="violet" style={{ left: -150, top: 200, width: 560, height: 500 }} />
        <div className="container">
          <div className="section-intro">
            <h2 className="h2">Next on the horizon</h2>
            <p className="body">January takes us aboard a lost spaceship, where a death monk and a team of researchers encounter a mystery among the overgrowth.</p>
          </div>
          <div className="grid-3">
            {UPCOMING.map((u) => (
              <article key={u.month} className={`upcoming-card${u.locked ? ' upcoming-card--locked' : ''}`}>
                <div className="upcoming-card__art" style={u.art && { ['--art-scale' as string]: u.art.scale, ['--art-drop' as string]: u.art.drop }}><img src={u.img} alt="" loading="lazy" /></div>
                <div className="glass">
                  <p className="small c-cyan">{u.month}</p>
                  <h3 className="h3">{u.title}</h3>
                  {u.lines.map((l) => <p key={l} className="small muted">{l}</p>)}
                  <p className="small muted" style={{ marginTop: 8 }}>{u.meta}</p>
                  {u.meta2 && <p className="small muted">{u.meta2}</p>}
                  {!u.locked && member && member.status === 'active' && (
                    <div style={{ marginTop: 12 }}><Btn variant="tertiary" small to="/account#next">Manage January</Btn></div>
                  )}
                  {u.locked && <span className="pill pill--violet" style={{ marginTop: 12, alignSelf: 'flex-start' }}>Awaiting reveal</span>}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="archive" style={{ scrollMarginTop: 24 }}>
        <Glow color="pink" style={{ left: 1100, top: 300, width: 520, height: 480 }} />
        <div className="container">
          <div className="section-intro">
            <h2 className="h2">The worlds behind us</h2>
            <p className="body">Three recent selections, three very different adventures. Explore the stories that have travelled with us.</p>
          </div>
          <div className="row filters-bar">
            <div className="row gap-16 filters">
              <Field label="Genre" htmlFor="f-genre" className="filter">
                <select id="f-genre" className="input" value={genre} onChange={(e) => setGenre(e.target.value)}>
                  <option value="all">All genres</option>
                  {([['epic', 'Epic & political fantasy'], ['sf', 'Science fiction'], ['science-fantasy', 'Science fantasy'], ['mystery', 'Fantasy mysteries & more']] as const).map(([id, name]) => {
                    const n = PAST_PICKS.filter((b) => b.genre === id).length;
                    return <option key={id} value={id} disabled={!n}>{n ? name : `${name} (no picks yet)`}</option>;
                  })}
                </select>
              </Field>
              <Field label="Month / year" htmlFor="f-date" className="filter">
                <select id="f-date" className="input" value={date} onChange={(e) => setDate(e.target.value)}>
                  <option value="all">All dates</option>
                  <option value="2026-11">November 2026</option>
                  <option value="2026-10">October 2026</option>
                  <option value="2026-09">September 2026</option>
                </select>
              </Field>
              {(genre !== 'all' || date !== 'all') && (
                <button type="button" className="link" style={{ marginBottom: 16 }} onClick={() => { setGenre('all'); setDate('all'); }}>Clear filters</button>
              )}
            </div>
            <p className="small muted" aria-live="polite">{filtered.length} {filtered.length === 1 ? 'book' : 'books'}</p>
          </div>
          {filtered.length ? (
            <div className="grid-3">{filtered.map((b) => <PastPickCard key={b.id} b={b} />)}</div>
          ) : (
            <Glass className="stack gap-12" style={{ alignItems: 'center', textAlign: 'center', padding: 48 }}>
              <h3 className="h3">No worlds match those filters yet</h3>
              <p className="body muted">Our archive is still young. Try another genre or month.</p>
              <Btn variant="tertiary" onClick={() => { setGenre('all'); setDate('all'); }}>Show all past picks</Btn>
            </Glass>
          )}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-intro">
            <h2 className="h2">Find your kind of impossible</h2>
            <p className="body">We choose imaginative worlds, compelling characters and fresh perspectives. Mostly recent releases, with room for a discovery you may have missed. Romantic subplots are welcome; romance-led stories aren’t our editorial focus.</p>
          </div>
          <GenreCards />
        </div>
      </section>

      <ClosingCTA title="Found a world you’d like to visit?" text="Choose the experience that suits your reading life. Every plan includes the same monthly book.">
        {member ? <Btn to="/account">Go to My Subscription</Btn> : <Btn to="/subscribe">Subscribe now</Btn>}
        <Btn variant="secondary" to="/plans">See plans</Btn>
      </ClosingCTA>
    </main>
  );
}
