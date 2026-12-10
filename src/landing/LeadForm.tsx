import { forwardRef, useEffect, useRef, useState } from 'react';
import { Field, Glass, Spinner } from '../components/ui';
import { mainSite } from './mainSite';

interface Lead { first: string; last: string; email: string; phone: string }
type Errors = Partial<Record<keyof Lead, string>>;

const EMPTY: Lead = { first: '', last: '', email: '', phone: '' };
const SAMPLE: Lead = { first: 'Elanor', last: 'Vale', email: 'elanor@example.com', phone: '' };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Same rules and messages as the Subscribe page's contact block.
function validate(d: Lead): Errors {
  const e: Errors = {};
  if (!d.first.trim()) e.first = 'Enter your first name.';
  if (!d.last.trim()) e.last = 'Enter your last name.';
  if (!EMAIL_RE.test(d.email.trim())) e.email = 'Enter an email address like you@example.com.';
  if (d.phone && d.phone.replace(/\D/g, '').length < 10) e.phone = 'Enter a 10-digit phone number, or leave it blank.';
  return e;
}

const LeadForm = forwardRef<HTMLElement>(function LeadForm(_, ref) {
  const [d, setD] = useState<Lead>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const doneRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => { if (sent) doneRef.current?.focus(); }, [sent]);

  const set = (k: keyof Lead) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = { ...d, [k]: e.target.value };
    setD(next);
    if (touched) setErrors(validate(next));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    const errs = validate(d);
    setErrors(errs);
    const firstBad = Object.keys(errs)[0];
    if (firstBad) { document.getElementById(`l-${firstBad}`)?.focus(); return; }
    setSending(true);
    window.setTimeout(() => { setSending(false); setSent(true); }, 900);
  };

  const input = (k: keyof Lead, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <input id={`l-${k}`} className="input" value={d[k]} onChange={set(k)} aria-invalid={!!errors[k]} {...props} />
  );
  const errCount = Object.keys(errors).length;

  return (
    <section className="lp-form" id="next-steps" ref={ref} aria-labelledby="lp-form-title">
      <img className="lp-form__bg" src="/form-bg.webp" alt="" loading="lazy" decoding="async" />
      <Glass lights="pink-cyan" pad="none" className="lp-form__card glass--lights-out">
        {sent ? (
          <div className="stack gap-20" role="status">
            <h2 id="lp-form-title" className="h2" tabIndex={-1} ref={doneRef} style={{ outline: 'none' }}>You’re on your way, {d.first.trim()}.</h2>
            <p className="body">You’ll receive more information by email shortly: how The Reverie Post works, this month’s pick and the plans to choose from, sent to <strong>{d.email.trim()}</strong>.</p>
            <p className="small muted">Just a reminder: this is a demo, so no email will actually be sent.</p>
            <div className="lp-ctas">
              <a className="btn btn--primary" href={mainSite('/plans')}>See the plans</a>
              <a className="btn btn--secondary" href={mainSite()}>Explore The Reverie Post</a>
            </div>
          </div>
        ) : (
          <form className="stack gap-24" onSubmit={submit} noValidate>
            <div className="stack gap-12">
              <h2 id="lp-form-title" className="h2">Get your next steps</h2>
              <p className="small muted">This isn’t a subscription yet: no payment and no commitment. Leave your details and we’ll email you everything you need to choose your first box.</p>
            </div>
            <div className="sample-fill">
              <span>Exploring the demo? Skip the typing.</span>
              <button type="button" className="btn btn--tertiary btn--sm" onClick={() => { setD(SAMPLE); setErrors({}); }}>Use sample details</button>
            </div>
            {errCount > 0 && (
              <div className="banner banner--warn" role="alert">
                <span className="small">Please check the {errCount === 1 ? 'highlighted field' : `${errCount} highlighted fields`}.</span>
              </div>
            )}
            <div className="form-grid">
              <Field label="First name" htmlFor="l-first" error={errors.first}>{input('first', { autoComplete: 'given-name', placeholder: 'First name' })}</Field>
              <Field label="Last name" htmlFor="l-last" error={errors.last}>{input('last', { autoComplete: 'family-name', placeholder: 'Last name' })}</Field>
              <Field className="full" label="Email address" htmlFor="l-email" error={errors.email}>{input('email', { type: 'email', autoComplete: 'email', placeholder: 'you@example.com' })}</Field>
              <Field className="full" label="Phone number (optional)" htmlFor="l-phone" error={errors.phone} hint="Only if you’d like a text when your next steps are ready.">{input('phone', { type: 'tel', autoComplete: 'tel', placeholder: 'Phone number' })}</Field>
            </div>
            <button type="submit" className="btn btn--primary btn--block" disabled={sending}>
              {sending ? <><Spinner /> Sending…</> : 'Begin my next chapter'}
            </button>
            <p className="small muted lp-form__alt">Or wander a little further: <a className="link" href={mainSite()}>explore The Reverie Post</a>.</p>
          </form>
        )}
      </Glass>
    </section>
  );
});

export default LeadForm;
