import { useEffect, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { Milestones } from '../components/blocks';
import { PageHero, SupportCTA } from '../components/layout';
import { CancelModal, ChangePlanDrawer, EditAddressModal, EditEmailModal, EditPaymentModal, OrderDrawer, SkipModal } from '../components/member';
import { BookCover, Btn, Glass, Glow } from '../components/ui';
import { NEXT_PICK, SCHEDULE } from '../data/books';
import { planById, type PlanId } from '../data/plans';
import { cad, money, quote } from '../data/pricing';
import { kept, paidQuote, placeOf, useDemo, useMember } from '../state/demo';
import { useUi } from '../state/ui';

const JAN = '2027-01';
type Dialog = null | 'skip' | 'plan' | 'cancel' | 'order' | 'address' | 'email' | 'payment';

export default function Account() {
  const member = useMember();
  const { state, undoSkip, resume } = useDemo();
  const { openLogin, toast } = useUi();
  const { hash } = useLocation();
  const [params, setParams] = useSearchParams();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [initialPlan, setInitialPlan] = useState<PlanId | undefined>();

  // Deep link from plan cards: /account?change=deluxe
  useEffect(() => {
    const c = params.get('change') as PlanId | null;
    if (c && member) {
      setInitialPlan(c);
      setDialog('plan');
      params.delete('change');
      setParams(params, { replace: true });
    }
  }, [params, member, setParams]);

  useEffect(() => {
    if (!hash) return;
    const el = document.querySelector(hash);
    if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }, [hash]);

  // Skip, undo, cancel and resume swap the button that was just used for another one.
  // Put keyboard focus on the replacement instead of letting it fall back to the top of the page.
  const janStatusEarly = !member ? 'None' : member.status !== 'active' ? 'Cancelled' : member.skips[JAN] ? 'Skipped' : 'Keeping';
  const prevStatus = useRef(janStatusEarly);
  useEffect(() => {
    if (prevStatus.current === janStatusEarly) return;
    prevStatus.current = janStatusEarly;
    const t = window.setTimeout(() => {
      const a = document.activeElement;
      if (a && a !== document.body && a.isConnected) return;
      document.querySelector<HTMLElement>('#jan-actions button, #jan-actions a')?.focus({ preventScroll: false });
    }, 0);
    return () => window.clearTimeout(t);
  }, [janStatusEarly]);
  if (!member) {
    return (
      <main className="page">
        <section className="soon">
          <Glow color="violet" style={{ left: '20%', top: 120, width: 500, height: 480 }} />
          <Glass lights="pink-cyan" pad="l" className="closing" style={{ maxWidth: 760 }}>
            <h1 className="h2">Sign in to see your subscription</h1>
            <p className="body muted">Your next book, box tracking and plan settings live here. {state.member ? 'Sign back in to pick up where you left off.' : 'Use the demo account to explore as Maya, a Book Only member in Toronto.'}</p>
            <div className="row gap-16"><Btn onClick={() => openLogin('/account')}>Sign in</Btn><Btn variant="secondary" to="/plans">See plans</Btn></div>
          </Glass>
        </section>
      </main>
    );
  }

  const d = member.details;
  const active = member.status === 'active';
  const janSkipped = !!member.skips[JAN];
  const q = quote(member.plan, d.province);
  const plan = planById(member.plan);
  const planChanged = member.plan !== member.paidPlan;
  const open = (x: Dialog) => () => setDialog(x);
  const close = () => setDialog(null);

  const nextCharge = !active
    ? 'No upcoming charges. Subscription cancelled.'
    : janSkipped ? `Next charge: February 1, 2027 - ${cad(q.total)}` : `Next charge: January 1, 2027 - ${cad(q.total)}`;

  const janStatus = !active ? 'Cancelled' : janSkipped ? 'Skipped' : 'Keeping';
  const statusPill = (s: string) => {
    const cls = s === 'Keeping' ? 'pill--gold' : s === 'Skipped' ? 'pill--violet' : s === 'Cancelled' ? 'pill--danger' : 'pill--muted';
    return <span className={`pill ${cls}`}>{s}</span>;
  };

  return (
    <main className="page">
      <PageHero
        img="/assets/my-subscription-header.webp"
        title={`Welcome back, ${d.first || 'reader'}.`}
        text="Your reading journey, all in one place. Meet your next book, follow your December box and make the subscription yours."
        meta={`${active ? 'Active' : 'Cancelled'} - ${planById(member.plan).name}${member.plan !== member.paidPlan ? ' from January' : ''} - Member since ${member.joined} (demo account)`}
      />

      <section className="section" id="next">
        <Glow color="pink" style={{ left: -150, top: 100, width: 520, height: 480 }} />
        <Glow color="cyan" style={{ left: 1100, top: 700, width: 520, height: 480 }} />
        <div className="container stack gap-24">
          {!active && (
            <div className="banner banner--warn reveal" role="status">
              <div className="stack gap-8">
                <strong>Your subscription is cancelled.</strong>
                <span className="small muted">No further charges. Your paid December box is still on its way. Resume before December 30, 11:59 pm ET to keep January’s box.</span>
              </div>
              <Btn onClick={() => { resume(); toast('Welcome back. Your subscription is active again.'); }}>Resume subscription</Btn>
            </div>
          )}
          {active && janSkipped && (
            <div className="banner banner--success reveal" role="status">
              <div className="stack gap-8">
                <strong>January skipped. You won’t be charged on January 1.</strong>
                <span className="small muted">Your December box is unaffected. Your next charge is February 1, 2027. Undo before December 30, 11:59 pm ET.</span>
              </div>
              <Btn variant="secondary" onClick={() => { undoSkip(JAN); toast('Skip undone. January’s box is back on.'); }}>Undo skip</Btn>
            </div>
          )}

          <Glass lights="pink-cyan" pad="l" className="feature" style={{ gap: 48 }}>
            <div className={`feature__cover${janSkipped || !active ? ' dimmed' : ''}`} style={{ width: 300 }}>
              <BookCover img={NEXT_PICK.cover} author={NEXT_PICK.coverAuthor} title={NEXT_PICK.coverTitle} />
            </div>
            <div className="feature__details" style={{ gap: 14 }}>
              <div className="row gap-12"><p className="label c-cyan">YOUR JANUARY 2027 SELECTION</p>{statusPill(janStatus)}</div>
              <h2 className="h2" style={{ fontSize: 30, lineHeight: '40px' }}>{NEXT_PICK.title}</h2>
              <p className="body muted">By {NEXT_PICK.author}</p>
              <p className="small c-pink">{NEXT_PICK.genres}</p>
              <p className="body muted">{NEXT_PICK.blurb}</p>
              <p className="label">{nextCharge}</p>
              {active && !janSkipped && <p className="small c-cyan">Skip by December 30, 2026, 11:59 pm ET</p>}
              {active && !janSkipped && <p className="small muted">Dispatch: January 14–20 - Estimated {placeOf(d)} arrival: {q.prov.janArrival}</p>}
              <div className="row gap-16" style={{ marginTop: 6 }} id="jan-actions" data-focus-return>
                {active && !janSkipped && (
                  <>
                    <Btn variant="tertiary" onClick={open('skip')}>Skip January</Btn>
                    <Btn variant="secondary" small onClick={() => toast('You’re keeping The Iron Garden Sutra. Nothing else to do.')}>Keep this book</Btn>
                  </>
                )}
                {active && janSkipped && <Btn variant="secondary" small onClick={() => { undoSkip(JAN); toast('Skip undone. January’s box is back on.'); }}>Undo skip</Btn>}
                {!active && <Btn small onClick={() => { resume(); toast('Welcome back. Your subscription is active again.'); }}>Resume subscription</Btn>}
              </div>
              <p className="small muted">
                {!active ? 'This book won’t be sent unless you resume your subscription.'
                  : janSkipped ? 'Skipped. You won’t receive or pay for this box.'
                  : `Keeping this book. No action needed; it renews on January 1.`}
              </p>
            </div>
          </Glass>

          <Glass lights="gold-violet" soft pad="l" className="sub-card">
            <div className="stack gap-12" style={{ flex: 1 }}>
              <span className="h3" style={{ fontSize: 20 }}>Your subscription</span>
              <h2 className="h2">{plan.name}</h2>
              <p className="body muted">{plan.checkoutBlurb}</p>
              {planChanged && active && (
                <p className="small c-gold">Changing from {planById(member.paidPlan).name} - applies from your {janSkipped ? 'February' : 'January'} box. Your paid December box is unchanged.</p>
              )}
              <p className="small muted">Example total for {placeOf(d)}. Renews on the first of each month unless skipped or cancelled before the cutoff.</p>
              <div className="row gap-16" style={{ marginTop: 8 }}>
                {active ? (
                  <>
                    <Btn variant="secondary" onClick={() => { setInitialPlan(undefined); setDialog('plan'); }}>Change plan</Btn>
                    <Btn variant="tertiary" onClick={open('cancel')}>Cancel subscription</Btn>
                  </>
                ) : (
                  <Btn onClick={() => { resume(); toast('Welcome back. Your subscription is active again.'); }}>Resume subscription</Btn>
                )}
              </div>
            </div>
            <div className="stack gap-12" style={{ width: 380 }}>
              <p className="price c-gold">{cad(q.total)} / month</p>
              <div className="lines">
                <div className="line"><span>Plan</span><strong>{money(q.subtotal)}</strong></div>
                <div className="line"><span>Tracked shipping</span><strong>{money(q.shipping)}</strong></div>
                <div className="line"><span>Estimated tax</span><strong>{money(q.tax)}</strong></div>
                <div className="line"><span>Duties</span><strong>{money(0)}</strong></div>
              </div>
            </div>
          </Glass>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-intro">
            <h2 className="h2">Your December box</h2>
            <p className="body">The Wolves of War - Order {member.order} - Preparing your edition</p>
          </div>
          <Milestones
            current={1}
            steps={[
              { title: 'Paid', text: `Payment received ${member.joined}.`, note: 'Your December box is confirmed.' },
              { title: 'Preparing', text: 'We’re getting your edition ready for its journey.', note: 'Current stage' },
              { title: 'Dispatch', text: 'Expected to leave Montréal December 14–18.', note: 'Tracking appears once your box ships.' },
              { title: 'Delivery', text: `Estimated ${placeOf(d)} arrival ${q.prov.arrival}.`, note: 'Holiday delays are possible.' },
            ]}
          />
        </div>
      </section>

      <section className="section">
        <Glow color="violet" style={{ left: -100, top: 100, width: 520, height: 480 }} />
        <div className="container">
          <div className="section-intro"><h2 className="h2">What’s coming</h2></div>
          <Glass lights="pink-cyan" soft pad="none" className="schedule">
            <table>
              <caption className="sr-only">Upcoming selections, deadlines and status</caption>
              <thead><tr><th scope="col">Selection</th><th scope="col">Reveal</th><th scope="col">Skip deadline</th><th scope="col">Charge date</th><th scope="col">Status</th></tr></thead>
              <tbody>
                {SCHEDULE.map((r, i) => (
                  <tr key={r.key}>
                    <th scope="row">{r.month}{i === 0 && <span className="small muted" style={{ display: 'block', fontWeight: 400 }}>{NEXT_PICK.title}</span>}</th>
                    <td>{r.reveal}</td>
                    <td>{r.skipBy}</td>
                    <td>{(i === 0 && janSkipped) || !active ? <s>{r.charge}</s> : r.charge}</td>
                    <td>{i === 0 ? statusPill(janStatus) : statusPill(active ? 'Awaiting reveal' : 'Cancelled')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Glass>
          <p className="small muted" style={{ marginTop: 16 }}>All deadlines are 11:59 pm Eastern Time. Dates and charges shown are examples.</p>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 40 }}>
        <div className="container">
          <div className="section-intro"><h2 className="h2">Your orders</h2></div>
          <Glass className="row" style={{ justifyContent: 'space-between', padding: '24px 28px' }}>
            <div className="stack gap-8"><span className="h3">The Wolves of War</span><span className="small muted">December 2026 - {member.order}</span></div>
            <div className="row gap-32">
              <div className="stack" style={{ textAlign: 'right' }}><span className="price c-gold" style={{ fontSize: 24 }}>{cad(paidQuote(member).total)}</span><span className="small c-cyan">Paid - Preparing</span></div>
              <Btn variant="tertiary" onClick={open('order')}>View order</Btn>
            </div>
          </Glass>
        </div>
      </section>

      <section className="section" id="details" style={{ paddingTop: 40, scrollMarginTop: 24 }}>
        <div className="container">
          <div className="section-intro"><h2 className="h2">Your details</h2></div>
          <div className="grid-3">
            <Glass className="detail-card">
              <h3 className="h3">Shipping address</h3>
              <p className="small muted">{d.street ? <>{d.street}{d.unit ? `, ${d.unit}` : ''}<br />{d.city}, {d.province} - {d.postal}</> : <>{kept('')}<br />{placeOf(d)}</>}<br />Canada</p>
              <Btn variant="tertiary" small onClick={open('address')}>Edit address</Btn>
            </Glass>
            <Glass className="detail-card">
              <h3 className="h3">Payment method</h3>
              <p className="small muted">{/^\d{4}$/.test(member.payment.last4) ? `Demo card ending ${member.payment.last4}` : `${member.payment.last4} (demo)`}<br />No real payment details stored.</p>
              <Btn variant="tertiary" small onClick={open('payment')}>Update payment method</Btn>
            </Glass>
            <Glass className="detail-card">
              <h3 className="h3">Email address</h3>
              <p className="small muted">{kept(d.email)}<br />{d.email === 'maya@example.com' ? 'Fictional account' : d.email ? 'Kept only until you refresh' : 'Only your first name is saved'}</p>
              <Btn variant="tertiary" small onClick={open('email')}>Edit email</Btn>
            </Glass>
          </div>
        </div>
      </section>

      <SupportCTA title="Need a hand?" text="Questions about a box, a charge or your next adventure? We’re here to help." />

      <SkipModal open={dialog === 'skip'} onClose={close} member={member} />
      <ChangePlanDrawer open={dialog === 'plan'} onClose={close} member={member} initial={initialPlan} />
      <CancelModal open={dialog === 'cancel'} onClose={close} member={member}
        onSkipInstead={() => setTimeout(() => setDialog('skip'), 220)}
        onSwitchInstead={() => setTimeout(() => { setInitialPlan('book'); setDialog('plan'); }, 220)} />
      <OrderDrawer open={dialog === 'order'} onClose={close} member={member} />
      {dialog === 'address' && <EditAddressModal open onClose={close} member={member} />}
      {dialog === 'email' && <EditEmailModal open onClose={close} member={member} />}
      <EditPaymentModal open={dialog === 'payment'} onClose={close} />
    </main>
  );
}
