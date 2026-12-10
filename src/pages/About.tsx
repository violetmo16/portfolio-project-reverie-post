import { ClosingCTA, PageHero } from '../components/layout';
import { Btn, Glass, Glow } from '../components/ui';

/* Kept deliberately simple: the company is fictional, so the page says so plainly. */
export default function About() {
  return (
    <main className="page">
      <PageHero
        img="/assets/about-header.webp"
        position="center 40%"
        title="About us"
        text="A monthly fantasy and science fiction box, imagined as a design concept."
      />

      <section className="section">
        <Glow color="violet" style={{ left: -180, top: 120, width: 520, height: 470 }} />
        <Glass lights="gold-violet" pad="l" className="container about-card glass--lights-out">
          <h2 className="h2">A concept, made with care</h2>
          <p className="body muted">The Reverie Post is a fictional Canadian book subscription, created as a portfolio case study. It imagines one curated fantasy or science fiction hardcover a month, with optional extras.</p>
          <p className="body muted">The design challenge was to keep a sense of discovery while making practical decisions easy: which book is coming, what a box will cost, when it should arrive, and how to skip a month or change a plan.</p>
          <p className="body muted">The book titles are real. The cover art, prices, dates, people and policies are invented for this demo.</p>
        </Glass>
      </section>

      <ClosingCTA title="Take the tour" text="Browse the books, compare the plans, or try the subscribe flow with sample details.">
        <Btn to="/books">Explore our books</Btn>
        <Btn variant="secondary" to="/plans">See plans</Btn>
      </ClosingCTA>
    </main>
  );
}
