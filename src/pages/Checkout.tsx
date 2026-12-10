import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { CheckoutFaqs, Money, PlanSummary } from '../components/checkout';
import { PageHero, SupportCTA } from '../components/layout';
import { Btn, Field, Glass, Glow, Spinner } from '../components/ui';
import { cad, formatPostal, provinceByCode, PROVINCES, quote } from '../data/pricing';
import { useDemo, useMember, type PayMethod } from '../state/demo';

const DEMO_CARD = '4242 4242 4242 4242';
const fmtCard = (v: string) => v.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ');
const fmtExp = (v: string) => {
  const s = v.replace(/\D/g, '').slice(0, 4);
  return s.length > 2 ? `${s.slice(0, 2)} / ${s.slice(2)}` : s;
};

interface Card { name: string; number: string; exp: string; cvc: string; }
type CardErr = Partial<Record<keyof Card | 'billing', string>>;

function validateCard(c: Card): CardErr {
  const e: CardErr = {};
  if (!c.name.trim()) e.name = 'Enter the name on the card.';
  if (c.number.replace(/\s/g, '') !== DEMO_CARD.replace(/\s/g, '')) e.number = `This demo only accepts the sample card ${DEMO_CARD}.`;
  const m = c.exp.match(/^(\d{2}) \/ (\d{2})$/);
  if (!m) e.exp = 'Use MM / YY.';
  else {
    const mm = +m[1], yy = +m[2];
    if (mm < 1 || mm > 12) e.exp = 'Month should be 01–12.';
    else if (yy < 26 || (yy === 26 && mm < 12)) e.exp = 'This card has expired.';
  }
  if (!/^\d{3,4}$/.test(c.cvc)) e.cvc = '3 or 4 digits.';
  return e;
}

export default function Checkout() {
  const { state, completeCheckout } = useDemo();
  const member = useMember();
  const navigate = useNavigate();
  const [method, setMethod] = useState<PayMethod>('card');
  // Card fields are locked to the sample card: this demo never takes real card details.
  const [card] = useState<Card>({ name: 'Demo Cardholder', number: DEMO_CARD, exp: '12 / 29', cvc: '123' });
  const [errors, setErrors] = useState<CardErr>({});
  const [sameBilling, setSameBilling] = useState(true);
  const [billing, setBilling] = useState({ street: '', city: '', province: '', postal: '' });
  const [processing, setProcessing] = useState(false);

  if (member && !processing) return <Navigate to="/account" replace />;
  const d = state.draft.details;
  if (!d || !d.street || !d.email) return <Navigate to="/subscribe" replace />;

  const q = quote(state.draft.plan, d.province);
  const prov = provinceByCode(d.province)!;

  const pay = () => {
    if (method === 'card') {
      const errs = validateCard(card);
      if (!sameBilling && (!billing.street.trim() || !billing.city.trim() || !billing.province || !billing.postal.trim())) errs.billing = 'Complete the billing address, or use your shipping address.';
      setErrors(errs);
      const first = Object.keys(errs)[0];
      if (first) { document.getElementById(`c-${first}`)?.focus(); return; }
    }
    setProcessing(true);
    setTimeout(() => {
      completeCheckout(method, method === 'card' ? card.number.slice(-4) : method === 'paypal' ? 'PayPal' : 'Apple Pay');
      navigate('/confirmation');
      window.scrollTo(0, 0);
    }, 1600);
  };

  const cardInput = (k: keyof Card, props: React.InputHTMLAttributes<HTMLInputElement>, fmt?: (v: string) => string) => (
    <input id={`c-${k}`} className="input input--locked" value={fmt ? fmt(card[k]) : card[k]} readOnly aria-readonly="true" aria-invalid={!!errors[k]} aria-describedby={errors[k] ? `c-${k}-err` : undefined} {...props} />
  );

  const payLabel = method === 'card' ? `Subscribe & pay $${q.total.toFixed(2)}` : method === 'paypal' ? 'Continue with PayPal' : 'Pay with Apple Pay';

  return (
    <main className="page">
      <PageHero
        img="/assets/subscribe-checkout-header.webp"
        position="center 60%"
        title={<>Your next chapter<br />is almost here.</>}
        text="Your details are saved for this demo. Review your first box and choose a payment method to complete your subscription."
      />
      <section className="section">
        <Glow color="violet" style={{ left: -150, top: 500, width: 500, height: 480 }} />
        <Glow color="cyan" style={{ left: 1150, top: 300, width: 450, height: 450 }} />
        <div className="container checkout-grid">
          <Glass pad="none" className="form-card">
            <div className="stack gap-12">
              <h2 className="h2" style={{ fontSize: 30, lineHeight: '40px' }}>One last step to your next adventure</h2>
              <p className="small muted">Review your subscription and choose how you’d like to pay.</p>
            </div>

            <div className="stack gap-16">
              <span className="eyebrow">Express checkout</span>
              <div className="pay-options">
                <button type="button" className="pay-option" aria-pressed={method === 'paypal'} onClick={() => setMethod('paypal')}>PayPal</button>
                <button type="button" className="pay-option" aria-pressed={method === 'apple'} onClick={() => setMethod('apple')}>Apple Pay</button>
              </div>
            </div>

            <div className="stack gap-16">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <span className="eyebrow">Or pay with a card</span>
                {method !== 'card' && <button type="button" className="link" onClick={() => setMethod('card')}>Use a card instead</button>}
              </div>
              {method === 'card' ? (
                <>
                  <p className="next-charge next-charge--wrap">Please use the demo card below. It isn’t safe to enter real card details here.</p>
                  <div className="form-grid">
                    <Field className="full" label="Name on card" htmlFor="c-name" error={errors.name}>{cardInput('name', { placeholder: 'Full name', autoComplete: 'off' })}</Field>
                    <Field className="full" label="Card number" htmlFor="c-number" error={errors.number}>{cardInput('number', { placeholder: '1234 5678 9012 3456', inputMode: 'numeric', autoComplete: 'off' }, fmtCard)}</Field>
                    <Field label="Expiry date" htmlFor="c-exp" error={errors.exp}>{cardInput('exp', { placeholder: 'MM / YY', inputMode: 'numeric', autoComplete: 'off' }, fmtExp)}</Field>
                    <Field label="Security code" htmlFor="c-cvc" error={errors.cvc}>{cardInput('cvc', { placeholder: 'CVC', inputMode: 'numeric', autoComplete: 'off' }, (v) => v.replace(/\D/g, '').slice(0, 4))}</Field>
                  </div>
                </>
              ) : (
                <div className="banner banner--info">
                  <span className="small">
                    {method === 'paypal' ? 'PayPal selected. ' : 'Apple Pay selected. '}
                    In a live store you’d confirm in a {method === 'paypal' ? 'PayPal window' : 'Apple Pay sheet'}; here it’s simulated and nothing is charged.
                  </span>
                </div>
              )}
            </div>

            {method === 'card' && (
              <div className="stack gap-16">
                <span className="eyebrow">Billing address</span>
                <label className="radio-card">
                  <input type="radio" name="billing" checked={sameBilling} onChange={() => setSameBilling(true)} />
                  <span className="stack"><strong className="small">Same as your shipping address</strong><span className="small muted">{d.street}, {d.city}, {d.province} {d.postal}</span></span>
                </label>
                <label className="radio-card">
                  <input type="radio" name="billing" checked={!sameBilling} onChange={() => setSameBilling(false)} />
                  <strong className="small">Use a different billing address</strong>
                </label>
                {!sameBilling && (
                  <div className="form-grid" id="c-billing" tabIndex={-1}>
                    <Field className="full" label="Street address" htmlFor="b-street"><input id="b-street" className="input" aria-invalid={!!errors.billing && !billing.street.trim()} aria-describedby={errors.billing ? 'c-billing-err' : undefined} value={billing.street} onChange={(e) => setBilling({ ...billing, street: e.target.value })} /></Field>
                    <Field label="City" htmlFor="b-city"><input id="b-city" className="input" aria-invalid={!!errors.billing && !billing.city.trim()} aria-describedby={errors.billing ? 'c-billing-err' : undefined} value={billing.city} onChange={(e) => setBilling({ ...billing, city: e.target.value })} /></Field>
                    <Field label="Province or territory" htmlFor="b-prov">
                      <select id="b-prov" className="input" aria-invalid={!!errors.billing && !billing.province} aria-describedby={errors.billing ? 'c-billing-err' : undefined} value={billing.province} onChange={(e) => setBilling({ ...billing, province: e.target.value })}>
                        <option value="">Select province</option>
                        {PROVINCES.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
                      </select>
                    </Field>
                    <Field label="Postal code" htmlFor="b-postal"><input id="b-postal" className="input" aria-invalid={!!errors.billing && !billing.postal.trim()} aria-describedby={errors.billing ? 'c-billing-err' : undefined} value={billing.postal} onChange={(e) => setBilling({ ...billing, postal: formatPostal(e.target.value) })} /></Field>
                    {errors.billing && <span className="field-error full" id="c-billing-err">{errors.billing}</span>}
                  </div>
                )}
              </div>
            )}

            <div className="stack gap-12">
              <span className="eyebrow">Delivering to</span>
              <p className="small muted">
                {d.first} {d.last}<br />
                {d.street}{d.unit ? `, ${d.unit}` : ''}, {d.city}, {d.province} {d.postal}<br />
                Canada<br />
                {d.email}
              </p>
              <div><Link className="btn btn--tertiary btn--sm" to="/subscribe">Edit your details</Link></div>
            </div>
          </Glass>

          <aside className="checkout-aside">
            <PlanSummary plan={state.draft.plan} />
            <Glass className="stack gap-16">
              <h2 className="h3">Order summary</h2>
              <div className="lines">
                <div className="line"><span>Subscription</span><Money n={q.subtotal} /></div>
                <div className="line"><span>Shipping</span><Money n={q.shipping} /></div>
                <div className="line"><span>Estimated {q.prov.taxLabel}</span><Money n={q.tax} /></div>
              </div>
              <p className="small muted">{prov.city === d.city ? `${prov.city} example estimate` : `${d.city}, ${prov.code} estimate`} - {q.plan.name}<br />First box: December - The Wolves of War</p>
              <hr className="divider" />
              <p className="total">Total today: ${q.total.toFixed(2)} CAD</p>
              <p className="next-charge">Next charge Jan 1, 2027: {cad(q.total)} · skip by Dec 30</p>
              <p className="small muted">Expected dispatch: December 14–18<br />Estimated arrival: {prov.arrival}<br />Example dates for the demo.</p>
              <Btn block onClick={pay} disabled={processing}>
                {processing ? (<><Spinner /> Processing your demo payment…</>) : payLabel}
              </Btn>
              <p className="small muted">Renews monthly at ${q.plan.price} CAD plus shipping and tax. By subscribing, you agree to our <Link className="link" to="/policies#terms">Terms</Link> and <Link className="link" to="/policies#skip-cancel">subscription policies</Link>.</p>
              <p className="small muted">This is a concept website. No real payment will be collected. Please use sample information only.</p>
            </Glass>
          </aside>
        </div>
      </section>
      <CheckoutFaqs />
      <SupportCTA />
    </main>
  );
}
