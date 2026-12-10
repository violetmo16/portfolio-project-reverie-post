import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { CheckoutFaqs, Money, PlanSummary } from '../components/checkout';
import { PageHero, SupportCTA } from '../components/layout';
import { Btn, Field, Glass, Glow } from '../components/ui';
import { cad, formatPostal, POSTAL_RE, postalMatchesProvince, PROVINCES, quote } from '../data/pricing';
import { ELANOR, useDemo, useMember, type Details } from '../state/demo';
import { useUi } from '../state/ui';

type Errors = Partial<Record<keyof Details | 'password', string>>;

const EMPTY: Details = { first: '', last: '', email: '', phone: '', street: '', unit: '', city: '', province: '', postal: '' };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validate(d: Details, password: string): Errors {
  const e: Errors = {};
  if (!d.first.trim()) e.first = 'Enter your first name.';
  if (!d.last.trim()) e.last = 'Enter your last name.';
  if (!EMAIL_RE.test(d.email.trim())) e.email = 'Enter an email address like you@example.com.';
  if (password.length < 8) e.password = 'Use at least 8 characters.';
  else if (!/\d/.test(password) || !/[a-z]/i.test(password)) e.password = 'Mix letters and at least one number.';
  if (d.phone && d.phone.replace(/\D/g, '').length < 10) e.phone = 'Enter a 10-digit phone number, or leave it blank.';
  if (!d.street.trim()) e.street = 'Enter your street address.';
  if (!d.city.trim()) e.city = 'Enter your city.';
  if (!d.province) e.province = 'Choose a province or territory.';
  if (!POSTAL_RE.test(d.postal.trim())) e.postal = 'Enter a Canadian postal code, like M5V 2T6.';
  else if (d.province && !postalMatchesProvince(d.postal, d.province)) e.postal = 'This postal code doesn’t match the selected province.';
  return e;
}

export default function Subscribe() {
  const { state, saveDetails } = useDemo();
  const member = useMember();
  const { openLogin, toast } = useUi();
  const navigate = useNavigate();
  // Carry the province and postal code over from the Our Plans estimate, so the total isn't lost.
  const fromEstimate = !state.draft.details && !!state.draft.estimated;
  const [d, setD] = useState<Details>(state.draft.details ?? (fromEstimate ? { ...EMPTY, province: state.draft.province, postal: state.draft.postal } : EMPTY));
  const [password, setPassword] = useState(state.draft.details ? 'demo-pass1' : '');
  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState(false);

  if (member) return <Navigate to="/account" replace />;

  const addressReady = !!d.province && POSTAL_RE.test(d.postal.trim()) && postalMatchesProvince(d.postal, d.province);
  const q = quote(state.draft.plan, d.province || 'ON');

  const set = (k: keyof Details) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const v = k === 'postal' ? formatPostal(e.target.value) : e.target.value;
    const next = { ...d, [k]: v };
    setD(next);
    if (touched) setErrors(validate(next, password));
  };

  const fillSample = () => {
    setD({ ...ELANOR });
    setPassword('demo-pass1');
    setErrors({});
    toast('Sample details added for Elanor Vale.');
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    const errs = validate(d, password);
    setErrors(errs);
    const firstBad = Object.keys(errs)[0];
    if (firstBad) {
      document.getElementById(`s-${firstBad}`)?.focus();
      return;
    }
    saveDetails({ ...d, postal: formatPostal(d.postal) });
    navigate('/checkout');
    window.scrollTo(0, 0);
  };

  const input = (k: keyof Details, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <input id={`s-${k}`} className="input" value={d[k]} onChange={set(k)} aria-invalid={!!errors[k]}
      aria-describedby={errors[k] ? `s-${k}-err` : undefined} {...props} />
  );

  const errCount = Object.keys(errors).length;

  return (
    <main className="page">
      <PageHero
        img="/assets/subscribe-checkout-header.webp"
        title={<>Your next adventure<br />begins here.</>}
        text="A new world to explore, every month. Join The Reverie Post for carefully chosen fantasy and science fiction, delivered to your door on your terms."
      />
      <section className="section">
        <Glow color="pink" style={{ left: -150, top: 600, width: 500, height: 480 }} />
        <Glow color="cyan" style={{ left: 1150, top: 200, width: 450, height: 450 }} />
        <div className="container checkout-grid">
          <Glass as="form" pad="none" className="form-card" onSubmit={submit}>
            <div className="stack gap-12">
              <h2 className="h2" style={{ fontSize: 30, lineHeight: '40px' }}>Tell us where to send your stories</h2>
              <p className="small muted">A few details so we know where to deliver your box and keep you updated.</p>
            </div>
            <div className="sample-fill">
              <span>Exploring the demo? Skip the typing.</span>
              <button type="button" className="btn btn--tertiary btn--sm" onClick={fillSample}>Use sample details</button>
            </div>
            {errCount > 0 && (
              <div className="banner banner--warn" role="alert">
                <span className="small">Please check the {errCount === 1 ? 'highlighted field' : `${errCount} highlighted fields`} before continuing.</span>
              </div>
            )}
            <fieldset>
              <legend className="eyebrow">Contact information</legend>
              <div className="form-grid">
                <Field label="First name" htmlFor="s-first" error={errors.first}>{input('first', { autoComplete: 'given-name', placeholder: 'First name' })}</Field>
                <Field label="Last name" htmlFor="s-last" error={errors.last}>{input('last', { autoComplete: 'family-name', placeholder: 'Last name' })}</Field>
                <Field className="full" label="Email address" htmlFor="s-email" error={errors.email}>{input('email', { type: 'email', autoComplete: 'email', placeholder: 'you@example.com' })}</Field>
                <Field className="full" label="Password" htmlFor="s-password" error={errors.password} hint="Use this password to sign in and manage your subscription. At least 8 characters with a number.">
                  <input id="s-password" className="input" type="password" autoComplete="new-password" placeholder="Create a password" value={password}
                    aria-invalid={!!errors.password} aria-describedby={errors.password ? 's-password-err' : undefined}
                    onChange={(e) => { setPassword(e.target.value); if (touched) setErrors(validate(d, e.target.value)); }} />
                </Field>
                <Field className="full" label="Phone number (optional)" htmlFor="s-phone" error={errors.phone} hint="Only used if the delivery carrier needs to reach you.">{input('phone', { type: 'tel', autoComplete: 'tel', placeholder: 'Phone number' })}</Field>
              </div>
            </fieldset>
            <fieldset>
              <legend className="eyebrow">Shipping address</legend>
              <div className="form-grid">
                <Field className="full" label="Street address" htmlFor="s-street" error={errors.street}>{input('street', { autoComplete: 'address-line1', placeholder: 'Street address' })}</Field>
                <Field className="full" label="Apartment or unit (optional)" htmlFor="s-unit">{input('unit', { autoComplete: 'address-line2', placeholder: 'Apartment or unit' })}</Field>
                <Field label="City" htmlFor="s-city" error={errors.city}>{input('city', { autoComplete: 'address-level2', placeholder: 'City' })}</Field>
                <Field label="Province or territory" htmlFor="s-province" error={errors.province}>
                  <select id="s-province" className="input" value={d.province} onChange={set('province')} aria-invalid={!!errors.province} autoComplete="address-level1">
                    <option value="">Select province</option>
                    {PROVINCES.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
                  </select>
                </Field>
                <Field label="Postal code" htmlFor="s-postal" error={errors.postal}>{input('postal', { autoComplete: 'postal-code', placeholder: 'A1A 1A1' })}</Field>
                <Field label="Country" htmlFor="s-country">
                  <input id="s-country" className="input" value="Canada" readOnly aria-readonly="true" />
                </Field>
              </div>
              {fromEstimate && d.province === state.draft.province && d.postal === state.draft.postal
                ? <p className="small muted">From your shipping estimate. Change it if the box is going elsewhere.</p>
                : null}
              <p className="small muted">We currently ship to Canadian addresses only.</p>
            </fieldset>
          </Glass>

          <aside className="checkout-aside">
            <PlanSummary plan={state.draft.plan} />
            <Glass className="stack gap-16">
              <h2 className="h3">Order summary</h2>
              <div className="lines">
                <div className="line"><span>Subscription</span><Money n={q.subtotal} /></div>
                <div className="line"><span>Shipping</span>{addressReady ? <Money n={q.shipping} /> : <span>Calculated after address</span>}</div>
                <div className="line"><span>Estimated {addressReady ? q.prov.taxLabel : 'tax'}</span>{addressReady ? <Money n={q.tax} /> : <span>Calculated after address</span>}</div>
              </div>
              {addressReady ? (
                <>
                  <hr className="divider" />
                  <p className="total" aria-live="polite">Estimated total: {cad(q.total)}</p>
                  <p className="small muted">Expected dispatch: December 14–18<br />Estimated arrival: {q.prov.arrival}</p>
                </>
              ) : (
                <>
                  <p className="label c-gold">Total calculated at checkout</p>
                  <p className="small muted">Enter your shipping address to see shipping, tax, your total and delivery dates.</p>
                </>
              )}
              <Btn block onClick={() => (document.querySelector('form.form-card') as HTMLFormElement)?.requestSubmit()}>Continue to checkout</Btn>
              <div className="row gap-16" style={{ justifyContent: 'center' }}>
                <span className="small">Already a member?</span>
                <Btn variant="secondary" small onClick={() => openLogin('/account')}>Sign in</Btn>
              </div>
              <p className="small muted">Monthly billing. No annual commitment.</p>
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
