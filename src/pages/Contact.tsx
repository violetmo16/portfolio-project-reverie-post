import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PageHero } from '../components/layout';
import { Btn, Field, Glass, Glow, Spinner } from '../components/ui';
import { placeOf, useMember } from '../state/demo';
import { useUi } from '../state/ui';

const TOPICS = [
  { id: 'order', label: 'My order or delivery' },
  { id: 'damaged', label: 'A damaged or missing item' },
  { id: 'billing', label: 'Billing or payment' },
  { id: 'subscription', label: 'Skipping, changing or cancelling' },
  { id: 'other', label: 'Something else' },
];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type Form = { topic: string; name: string; email: string; order: string; message: string };
type Errors = Partial<Record<keyof Form, string>>;

function validate(f: Form): Errors {
  const e: Errors = {};
  if (!f.topic) e.topic = 'Choose what your message is about.';
  if (!f.name.trim()) e.name = 'Enter your name.';
  if (!EMAIL_RE.test(f.email.trim())) e.email = 'Enter an email address like you@example.com.';
  if (f.message.trim().length < 10) e.message = 'Tell us a little more, at least 10 characters.';
  return e;
}

export default function Contact() {
  const member = useMember();
  const [params] = useSearchParams();
  const initialTopic = TOPICS.some((t) => t.id === params.get('topic')) ? params.get('topic')! : '';
  const [f, setF] = useState<Form>({
    topic: initialTopic,
    name: member ? `${member.details.first} ${member.details.last}`.trim() : '',
    email: member?.details.email ?? '',
    order: params.get('order') ?? '',
    message: '',
  });
  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const { toast } = useUi();
  const sentRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (sent) sentRef.current?.focus(); }, [sent]);

  // Same helper as "Use sample details" on Subscribe: lets portfolio visitors skip the typing.
  const fillSample = () => {
    const sample: Form = {
      topic: 'order',
      name: member ? `${member.details.first} ${member.details.last}`.trim() : 'Elanor Vale',
      email: member ? member.details.email || 'you@example.com' : 'elanor@example.com',
      order: f.order || member?.order || 'RP-DEMO-1205',
      message: `Hi! My December box shows as preparing. Could you let me know when it’s expected to ship to ${member ? placeOf(member.details) : 'Toronto'}? Thank you!`,
    };
    setF(sample);
    setErrors(touched ? validate(sample) : {});
    toast('Sample message added.');
  };

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const next = { ...f, [k]: e.target.value };
    setF(next);
    if (touched) setErrors(validate(next));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    const errs = validate(f);
    setErrors(errs);
    if (Object.keys(errs).length) {
      const first = Object.keys(errs)[0];
      formRef.current?.querySelector<HTMLElement>(`#c-${first}`)?.focus();
      return;
    }
    setSending(true);
    window.setTimeout(() => { setSending(false); setSent(true); }, 1100);
  };

  const field = (k: 'name' | 'email' | 'order', props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <input id={`c-${k}`} className="input" value={f[k]} onChange={set(k)} aria-invalid={!!errors[k]} aria-describedby={errors[k] ? `c-${k}-err` : undefined} {...props} />
  );

  return (
    <main className="page">
      <PageHero
        img="/assets/contact-header.webp"
        position="center 40%"
        title="Send us a note"
        text="Questions about a box, a charge or your plan? We’ll help you find your way."
      />

      <section className="section">
        <Glow color="cyan" style={{ left: -180, top: 200, width: 500, height: 460 }} />
        <div className="container checkout-grid">
          <Glass lights="pink-cyan" pad="l" className="stack gap-24 glass--lights-out">
            {sent ? (
              <div className="stack gap-20" role="status">
                <h2 className="h2" tabIndex={-1} ref={sentRef} style={{ outline: 'none' }}>Your message has been sent</h2>
                <p className="body muted">Thanks, {f.name.split(' ')[0]}. We’ll respond to <strong style={{ color: 'var(--rp-lavender-50)' }}>{f.email}</strong> within one business day.</p>
                <p className="small muted">Just a reminder: this is a demo, so nothing was actually sent.</p>
                <div className="row gap-16">
                  {member ? <Btn to="/account">Back to My Subscription</Btn> : <Btn to="/">Back to home</Btn>}
                  <Btn variant="secondary" onClick={() => { setSent(false); setTouched(false); setF({ ...f, topic: '', order: '', message: '' }); }}>Send another message</Btn>
                </div>
              </div>
            ) : (
              <form ref={formRef} className="stack gap-24" onSubmit={submit} noValidate>
                <div className="stack gap-8">
                  <h2 className="h2">How can we help?</h2>
                  <p className="small muted">Most questions are answered in the <Link className="link" to="/faq">FAQ</Link> and our <Link className="link" to="/policies">policies</Link>.</p>
                </div>
                <div className="sample-fill">
                  <span>Exploring the demo? Skip the typing.</span>
                  <button type="button" className="btn btn--tertiary btn--sm" onClick={fillSample}>Use sample message</button>
                </div>
                <div className="form-grid">
                  <Field className="full" label="What is it about?" htmlFor="c-topic" error={errors.topic}>
                    <select id="c-topic" className="input" value={f.topic} onChange={set('topic')} aria-invalid={!!errors.topic}>
                      <option value="">Choose a topic</option>
                      {TOPICS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
                    </select>
                  </Field>
                  <Field label="Name" htmlFor="c-name" error={errors.name}>{field('name', { autoComplete: 'name', placeholder: 'Your name' })}</Field>
                  <Field label="Email address" htmlFor="c-email" error={errors.email}>{field('email', { type: 'email', autoComplete: 'email', placeholder: 'you@example.com' })}</Field>
                  <Field className="full" label="Order number (optional)" htmlFor="c-order" hint="You’ll find it in My Subscription, under Orders.">{field('order', { placeholder: 'For example RP-DEMO-1205' })}</Field>
                  <Field className="full" label="Message" htmlFor="c-message" error={errors.message}>
                    <textarea id="c-message" className="input input--area" rows={5} value={f.message} onChange={set('message')} placeholder="Tell us what happened" aria-invalid={!!errors.message} aria-describedby={errors.message ? 'c-message-err' : undefined} />
                  </Field>
                </div>
                <div className="banner banner--info"><span className="small">Demo form: messages aren’t sent anywhere. Please don’t include real personal details.</span></div>
                <div><Btn type="submit" disabled={sending}>{sending ? <><Spinner /> Sending…</> : 'Send message'}</Btn></div>
              </form>
            )}
          </Glass>

          <div className="stack gap-24">
            <Glass className="stack gap-12">
              <h2 className="h3">Email us</h2>
              <p className="body">hello@reveriepost.example</p>
              <p className="small muted">Not a real address. It’s here for the demo only, so nothing sent to it will reach anyone.</p>
            </Glass>
            <Glass className="stack gap-12">
              <h2 className="h3">When we reply</h2>
              <p className="small muted">Within one business day, Monday to Friday, 9 am to 5 pm ET (example hours).</p>
            </Glass>
            <Glass className="stack gap-12">
              <h2 className="h3">Quick answers</h2>
              <ul className="link-list">
                <li><Link className="link" to="/policies#damaged-refunds">Damaged items &amp; refunds</Link></li>
                <li><Link className="link" to="/policies#shipping">Shipping &amp; delivery</Link></li>
                <li><Link className="link" to="/policies#skip-cancel">Skipping &amp; cancelling</Link></li>
                <li><Link className="link" to="/faq">All FAQs</Link></li>
              </ul>
            </Glass>
          </div>
        </div>
      </section>
    </main>
  );
}
