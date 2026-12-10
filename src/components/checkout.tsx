import { Link } from 'react-router-dom';
import { CHECKOUT_FAQS } from '../data/faqs';
import { planById, type PlanId } from '../data/plans';
import { cad } from '../data/pricing';
import { Accordion, Btn, Glass, Glow } from './ui';

export function PlanSummary({ plan }: { plan: PlanId }) {
  const p = planById(plan);
  return (
    <Glass lights="pink-cyan" soft className="stack gap-12">
      <span className="eyebrow">Your subscription</span>
      <h2 className="h2" style={{ fontSize: 30, lineHeight: '40px' }}>{p.name}</h2>
      <p className="price c-gold" style={{ fontSize: 24, lineHeight: '32px' }}>${p.price} CAD/month</p>
      <p className="small muted">{p.checkoutBlurb}</p>
      <ul className="plan-card__features">{p.checkoutFeatures.map((f) => <li key={f}>{f}</li>)}</ul>
      <div><Btn variant="secondary" small to="/plans">Change plan</Btn></div>
    </Glass>
  );
}

export function Money({ n }: { n: number }) {
  return <strong>{cad(n)}</strong>;
}

export function CheckoutFaqs() {
  return (
    <section className="section" id="faq">
      <Glow color="cyan" style={{ left: -150, top: 200, width: 520, height: 470 }} />
      <Glow color="violet" style={{ left: 1100, top: 600, width: 520, height: 470 }} />
      <div className="container faq-layout">
        <aside>
          <h2 className="h2">Before you set off</h2>
          <p className="body muted">Your journey, your rules. A little clarity before your first adventure.</p>
        </aside>
        <div>
          {CHECKOUT_FAQS.map((g) => (
            <div className="faq-group" key={g.group}>
              <span className="eyebrow">{g.group}</span>
              <Accordion items={g.items} />
              <div style={{ marginTop: 12 }}>
                <Link className="btn btn--tertiary btn--sm" to={g.link.to}>{g.link.label}</Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
