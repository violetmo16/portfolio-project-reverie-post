import { PageHero, SupportCTA } from '../components/layout';
import { Accordion, Btn, Glow, useHashScroll } from '../components/ui';
import { FAQ_PAGE } from '../data/faqs';

export default function Faq() {
  useHashScroll();
  return (
    <main className="page">
      <PageHero
        img="/assets/faq-header.webp"
        position="center 45%"
        title="Questions & answers"
        text="Everything about your books, billing, skips and deliveries, in one place."
      />

      <section className="section">
        <Glow color="violet" style={{ left: -200, top: 120, width: 520, height: 470 }} />
        <div className="container faq-layout">
          <aside className="page-nav">
            <h2 className="h2">Find your answer</h2>
            <nav aria-label="FAQ topics">
              <ul>
                {FAQ_PAGE.map((g) => <li key={g.id}><a className="link" href={`#${g.id}`}>{g.group}</a></li>)}
              </ul>
            </nav>
            <p className="small muted">Can’t find it? <Btn variant="tertiary" small to="/contact">Contact support</Btn></p>
          </aside>
          <div>
            {FAQ_PAGE.map((g) => (
              <div className="faq-group anchor" id={g.id} key={g.id}>
                <h2 className="eyebrow">{g.group}</h2>
                <Accordion items={g.items} />
              </div>
            ))}
          </div>
        </div>
      </section>

      <SupportCTA title="Still have questions?" text="Our policies cover the details, and support is a message away." />
    </main>
  );
}
