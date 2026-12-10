import { Navigate } from 'react-router-dom';
import { CHECKOUT_STEPS, PageHero, STEP_COLORS } from '../components/layout';
import { Btn, Glass, Glow } from '../components/ui';
import { cad, provinceByCode, quote } from '../data/pricing';
import { paidQuote, placeOf, useMember } from '../state/demo';

export default function Confirmation() {
  const member = useMember();
  if (!member) return <Navigate to="/" replace />;
  const q = paidQuote(member);
  const prov = provinceByCode(member.details.province)!;
  const name = member.details.first || 'friend';

  return (
    <main className="page">
      <PageHero
        img="/assets/confirmation-header.webp"
        title={<>Welcome aboard,<br />{name}.</>}
        text="Your subscription is confirmed. Your next adventure with The Reverie Post starts here."
        meta={`${q.plan.name} - Membership active - Demo confirmation`}
      />
      <section className="section">
        <Glow color="violet" style={{ left: -200, top: 0, width: 500, height: 480 }} />
        <Glow color="cyan" style={{ left: 1100, top: 300, width: 450, height: 450 }} />
        <div className="container">
          <Glass pad="l" className="closing reveal">
            {/* Completes the Details > Payment > Confirmed progress shown in the checkout header */}
            <ol className="steps steps--inline" aria-label="Checkout progress">
              {CHECKOUT_STEPS.map((s, i) => (
                <li key={s} className={`step--${STEP_COLORS[i]} done`} aria-current={i === 2 ? 'step' : undefined}><span className="num">{i + 1}</span><span className="steps__label">{s}</span><span className="sr-only"> (completed)</span></li>
              ))}
            </ol>
            <h2 className="h2">You’re one of our fellow travellers now.</h2>
            <p className="body-l muted">Your subscription is confirmed. There’s a new world waiting for you, and we’re glad you’re coming along.</p>
            <p className="body-l c-gold">Your first box: The Wolves of War<br />{q.plan.name} - ${q.total.toFixed(2)} CAD including example shipping and tax</p>
            <p className="next-charge">Next charge Jan 1, 2027: {cad(quote(member.plan, member.details.province).total)} · skip by Dec 30</p>
            <p className="body muted">Expected dispatch: December 14–18<br />Estimated {placeOf(member.details)} arrival: {prov.arrival}</p>
            <p className="body-l muted">Your reading journey lives in My Subscription. Follow your box, preview the next pick, and manage your plan whenever you need to.</p>
            <div className="row gap-16"><Btn to="/account">Go to My Subscription</Btn><Btn variant="secondary" to="/books">Explore our books</Btn></div>
            <p className="small muted">Demo confirmation. No payment was collected and no email was sent.</p>
          </Glass>
        </div>
      </section>
    </main>
  );
}
