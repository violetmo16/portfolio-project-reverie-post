import { useState } from 'react';
import { Link } from 'react-router-dom';
import { NEXT_PICK } from '../data/books';
import { PLANS, planById, type PlanId } from '../data/plans';
import { cad, formatPostal, money, POSTAL_RE, postalMatchesProvince, provinceByCode, PROVINCES, quote } from '../data/pricing';
import { kept, paidQuote, placeOf, useDemo, type Member } from '../state/demo';
import { useUi } from '../state/ui';
import { BookCover, Btn, Drawer, Field, Modal } from './ui';

const JAN = '2027-01';

/* ---------------- Skip ---------------- */
export function SkipModal({ open, onClose, member }: { open: boolean; onClose: () => void; member: Member }) {
  const { skip, undoSkip } = useDemo();
  const { toast } = useUi();
  const [done, setDone] = useState(false);
  const q = quote(member.plan, member.details.province);
  const close = () => { onClose(); setTimeout(() => setDone(false), 200); };

  return (
    <Modal open={open} onClose={close} title={done ? 'January is skipped' : 'Skip your January box?'}>
      <div className="review-box">
        <BookCover img={NEXT_PICK.cover} author={NEXT_PICK.coverAuthor} title={NEXT_PICK.coverTitle} size="m" />
        <div className="stack gap-8" style={{ alignSelf: 'center' }}>
          <span className="h3">{NEXT_PICK.title}</span>
          <span className="small muted">By {NEXT_PICK.author}</span>
          <span className={`pill ${done ? 'pill--violet' : 'pill--gold'}`} style={{ alignSelf: 'flex-start', marginTop: 8 }}>{done ? 'Skipped - no charge' : `${planById(member.plan).name} - ${cad(q.total)}`}</span>
        </div>
      </div>
      {done ? (
        <ul className="fact-list">
          <li><span><strong>You won’t be charged on January 1.</strong> {cad(q.total)} stays in your pocket.</span></li>
          <li><span><strong>Your December box is unaffected.</strong> The Wolves of War is still on its way.</span></li>
          <li><span><strong>Next charge: February 1, 2027.</strong> February’s pick is revealed January 1, and you can skip that too.</span></li>
          <li><span><strong>Changed your mind?</strong> Undo before December 30, 11:59 pm ET, subject to availability.</span></li>
        </ul>
      ) : (
        <ul className="fact-list">
          <li><span><strong>No charge for January.</strong> You won’t pay {cad(q.total)} on January 1, 2027.</span></li>
          <li><span><strong>Your subscription stays active.</strong> Your plan and February box don’t change.</span></li>
          <li><span><strong>Your December box is already paid</strong> and will still arrive as planned.</span></li>
          <li><span><strong>Deadline: December 30, 2026, 11:59 pm ET.</strong> You can undo the skip until then.</span></li>
        </ul>
      )}
      <div className="modal-actions">
        {done ? (
          <>
            <Btn onClick={close}>Done</Btn>
            <Btn variant="secondary" onClick={() => { undoSkip(JAN); toast('Skip undone. January’s box is back on.'); close(); }}>Undo skip</Btn>
          </>
        ) : (
          <>
            <Btn onClick={() => { skip(JAN); setDone(true); }}>Skip January</Btn>
            <Btn variant="secondary" onClick={close}>Keep this book</Btn>
          </>
        )}
      </div>
    </Modal>
  );
}

/* ---------------- Change plan ---------------- */
export function ChangePlanDrawer({ open, onClose, member, initial }: { open: boolean; onClose: () => void; member: Member; initial?: PlanId }) {
  const { changePlan, resume } = useDemo();
  const { toast } = useUi();
  const [choice, setChoice] = useState<PlanId>(initial ?? member.plan);
  // A cancelled member who picks a plan resumes with it, instead of hitting a dead end.
  const resuming = member.status === 'cancelled';
  const [lastInitial, setLastInitial] = useState(initial);
  if (initial !== lastInitial) { setLastInitial(initial); if (initial) setChoice(initial); }

  const janSkipped = !!member.skips[JAN];
  const cur = quote(member.plan, member.details.province);
  const next = quote(choice, member.details.province);
  const startBox = janSkipped ? 'February box (charged February 1, 2027)' : 'January box, The Iron Garden Sutra (charged January 1, 2027)';
  const diff = next.total - cur.total;
  const unchanged = choice === member.plan && !resuming;

  const confirm = () => {
    changePlan(choice);
    if (resuming) {
      resume();
      toast(`Welcome back. You’re subscribed to ${next.plan.name} from your ${janSkipped ? 'February' : 'January'} box.`);
    } else {
      toast(`Plan updated to ${next.plan.name}. New total ${cad(next.total)} from your ${janSkipped ? 'February' : 'January'} box.`);
    }
    onClose();
  };

  return (
    <Drawer open={open} onClose={onClose} title={resuming ? 'Pick up where you left off' : 'Choose your next box'}>
      <p className="body muted">{resuming
        ? 'Your subscription is cancelled. Choose a plan to restart it; nothing is charged until your next box renews.'
        : 'All plans include the same monthly book. Changes apply to your next unpaid box; paid orders stay unchanged.'}</p>
      <div className="stack gap-12" role="radiogroup" aria-label="Plans">
        {PLANS.map((p) => {
          const t = quote(p.id, member.details.province);
          return (
            <label key={p.id} className="plan-option">
              <input type="radio" name="plan" value={p.id} checked={choice === p.id} onChange={() => setChoice(p.id)} />
              <span className="stack gap-8">
                <span className="row gap-12"><strong className="label" style={{ fontSize: 18 }}>{p.name}</strong>{p.id === member.plan && <span className="pill pill--gold">{resuming ? 'Previous plan' : 'Current'}</span>}</span>
                <span className="small muted">{p.features.join(' · ')}</span>
              </span>
              <span className="stack" style={{ textAlign: 'right' }}>
                <strong>${p.price}/mo</strong>
                <span className="small muted">{cad(t.total)} total</span>
              </span>
            </label>
          );
        })}
      </div>

      <div className="compare-totals" aria-live="polite">
        <div className="stack gap-8">
          <span className="small muted">{resuming ? 'Before you cancelled' : 'Now'}</span>
          <strong>{cur.plan.name}</strong>
          <span className="small muted">{cad(cur.total)} / month</span>
        </div>
        <span className="arrow" aria-hidden="true">→</span>
        <div className="stack gap-8">
          <span className="small muted">{unchanged ? 'No change' : resuming ? 'When you resume' : 'From your next box'}</span>
          <strong className={unchanged ? '' : 'c-gold'}>{next.plan.name}</strong>
          <span className="small muted">{cad(next.total)} / month {!unchanged && diff !== 0 && <>({diff > 0 ? '+' : '−'}{money(Math.abs(diff))})</>}</span>
        </div>
      </div>

      <ul className="fact-list">
        <li><span><strong>Starts with your {startBox}.</strong></span></li>
        <li><span><strong>Your December box is paid</strong> and stays {planById(member.paidPlan).name}.</span></li>
        <li><span>Includes {next.prov.taxLabel} and {money(next.shipping)} tracked shipping to {placeOf(member.details)}.</span></li>
        <li><span>You can {resuming ? 'skip, change or cancel again' : 'change again'} before December 30, 11:59 pm ET.</span></li>
      </ul>
      <div className="modal-actions">
        <Btn onClick={confirm} disabled={unchanged}>{unchanged ? 'Choose a different plan' : resuming ? `Resume with ${next.plan.name} - ${cad(next.total)}` : `Confirm ${next.plan.name} - ${cad(next.total)}`}</Btn>
        <Btn variant="secondary" onClick={onClose}>{resuming ? 'Not now' : `Keep ${cur.plan.name}`}</Btn>
      </div>
    </Drawer>
  );
}

/* ---------------- Cancel ---------------- */
const REASONS = ['Too many books right now', 'It costs more than I expected', 'The picks aren’t my kind of story', 'Just taking a break', 'Something else'];

export function CancelModal({ open, onClose, member, onSkipInstead, onSwitchInstead }: {
  open: boolean; onClose: () => void; member: Member; onSkipInstead: () => void; onSwitchInstead: () => void;
}) {
  const { cancel, resume } = useDemo();
  const { toast } = useUi();
  const [step, setStep] = useState<'review' | 'done'>('review');
  const [reason, setReason] = useState('');
  const janSkipped = !!member.skips[JAN];
  const q = quote(member.plan, member.details.province);
  const close = () => { onClose(); setTimeout(() => { setStep('review'); setReason(''); }, 200); };

  return (
    <Modal open={open} onClose={close}
      title={step === 'done' ? 'Your subscription is cancelled' : 'Cancel your subscription?'}>
      {step === 'review' ? (
        <>
          <ul className="fact-list">
            <li><span><strong>No more charges.</strong> {janSkipped ? 'January is already skipped, and nothing will renew after it.' : `You won’t be charged ${cad(q.total)} on January 1, 2027.`}</span></li>
            <li><span><strong>Your December box is paid</strong> and will still arrive ({provinceByCode(member.details.province)?.arrival}).</span></li>
            <li><span><strong>Cancel before December 30, 11:59 pm ET</strong> to avoid January’s charge. Paid boxes aren’t cancelled automatically.</span></li>
            {paidRecently(member) && (
              <li><span><strong>Paid in the last 48 hours?</strong> December’s box hasn’t shipped, so you can also ask us to cancel it for a refund. <Link className="link" to="/contact?topic=subscription">Contact us</Link></span></li>
            )}
          </ul>

          {(!janSkipped || member.plan !== 'book') && (
            <div className="stack gap-12">
              <span className="eyebrow" style={{ fontSize: 18 }}>Just need a pause or a lighter box?</span>
              <div className="grid-2" style={{ gap: 12 }}>
                {!janSkipped && (
                  <button type="button" className="radio-card" style={{ textAlign: 'left' }} onClick={() => { close(); onSkipInstead(); }}>
                    <span className="stack gap-8"><strong className="small">Skip January instead</strong><span className="small muted">Keep your membership and pay nothing on January 1.</span></span>
                  </button>
                )}
                {member.plan !== 'book' && (
                  <button type="button" className="radio-card" style={{ textAlign: 'left' }} onClick={() => { close(); onSwitchInstead(); }}>
                    <span className="stack gap-8"><strong className="small">Switch to Book Only</strong><span className="small muted">Just the hardcover, from {cad(quote('book', member.details.province).total)} a month.</span></span>
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="field">
            <label htmlFor="cancel-reason">Mind telling us why? (optional)</label>
            <select id="cancel-reason" className="input" value={reason} onChange={(e) => setReason(e.target.value)}>
              <option value="">Choose a reason</option>
              {REASONS.map((r) => <option key={r}>{r}</option>)}
            </select>
          </div>

          <div className="modal-actions">
            <Btn onClick={close}>Keep my subscription</Btn>
            <Btn variant="danger" onClick={() => { cancel(); setStep('done'); }}>Cancel subscription</Btn>
          </div>
        </>
      ) : (
        <>
          <ul className="fact-list">
            <li><span><strong>No further charges.</strong> Nothing renews on January 1, 2027.</span></li>
            <li><span><strong>The Wolves of War is still on its way.</strong> Track it any time from My Subscription.</span></li>
            <li><span><strong>Changed your mind?</strong> Resume before December 30, 11:59 pm ET to keep January’s box.</span></li>
          </ul>
          <p className="small muted">A confirmation would normally be emailed to {member.details.email || 'you'}. In this demo, no email is sent.</p>
          <div className="modal-actions">
            <Btn onClick={close}>Done</Btn>
            <Btn variant="secondary" onClick={() => { resume(); toast('Welcome back. Your subscription is active again.'); close(); }}>Resume subscription</Btn>
          </div>
        </>
      )}
    </Modal>
  );
}

/* The demo's "today" is December 9, 2026. Policy: an unshipped paid box can be cancelled within 48 hours of payment. */
const DEMO_TODAY = new Date('December 9, 2026');
const paidRecently = (m: Member) => {
  const paid = new Date(m.joined);
  return !Number.isNaN(paid.getTime()) && DEMO_TODAY.getTime() - paid.getTime() <= 2 * 24 * 60 * 60 * 1000;
};

/* ---------------- Order details ---------------- */
export function OrderDrawer({ open, onClose, member }: { open: boolean; onClose: () => void; member: Member }) {
  const q = paidQuote(member);
  const d = member.details;
  const moved = q.prov.code !== d.province;
  const stages = [
    { t: 'Paid', s: `Payment received ${member.joined}.`, state: 'done' },
    { t: 'Preparing', s: 'We’re getting your edition ready for its journey.', state: 'current' },
    { t: 'Dispatch', s: 'Expected to leave Montréal December 14–18.', state: 'next' },
    { t: 'Delivery', s: `Estimated ${placeOf(d)} arrival ${provinceByCode(d.province)?.arrival}.`, state: 'next' },
  ];
  return (
    <Drawer open={open} onClose={onClose} title="The Wolves of War">
      <div className="row gap-12"><span className="pill pill--gold">Paid</span><span className="pill pill--cyan">Preparing</span><span className="small muted">Order {member.order}</span></div>
      <ol className="fact-list" style={{ listStyle: 'none' }}>
        {stages.map((st, i) => (
          <li key={st.t}>
            <span><strong>{st.t}{st.state === 'current' ? ' - current stage' : ''}</strong><br />{st.s}</span>
          </li>
        ))}
      </ol>
      <div className="review-box" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
        <div className="lines">
          <div className="line"><span>{q.plan.name} - December 2026</span><strong>{money(q.subtotal)}</strong></div>
          <div className="line"><span>Tracked shipping</span><strong>{money(q.shipping)}</strong></div>
          <div className="line"><span>{q.prov.taxLabel}</span><strong>{money(q.tax)}</strong></div>
          <hr className="divider" />
          <div className="line"><span>Total paid</span><strong className="c-gold">{cad(q.total)}</strong></div>
        </div>
        {moved && <p className="small muted">Charged at checkout for delivery to {q.prov.name}. Changing your address doesn’t change what you paid; new shipping and tax apply from your next box.</p>}
      </div>
      <div className="grid-2">
        <div className="stack gap-8"><span className="label c-cyan">Shipping to</span><span className="small muted">{d.first} {d.last}<br />{d.street ? <>{d.street}{d.unit ? `, ${d.unit}` : ''}<br />{d.city}, {d.province} {d.postal}</> : <>{kept('')}<br />{placeOf(d)}</>}</span></div>
        <div className="stack gap-8"><span className="label c-cyan">Tracking</span><span className="small muted">Your tracking number appears here once the box leaves Montréal (December 14–18).</span></div>
      </div>
      <div className="modal-actions">
        <Btn variant="secondary" to={`/contact?topic=damaged&order=${member.order}`}>Report a problem</Btn>
        <Btn variant="tertiary" to="/policies#damaged-refunds">Damaged items &amp; refunds</Btn>
      </div>
    </Drawer>
  );
}

/* ---------------- Edit details ---------------- */
export function EditAddressModal({ open, onClose, member }: { open: boolean; onClose: () => void; member: Member }) {
  const { updateDetails } = useDemo();
  const { toast } = useUi();
  const [f, setF] = useState(member.details);
  const [err, setErr] = useState<Record<string, string>>({});
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!f.street.trim()) er.street = 'Enter your street address.';
    if (!f.city.trim()) er.city = 'Enter your city.';
    if (!POSTAL_RE.test(f.postal)) er.postal = 'Enter a Canadian postal code, like M5V 2T6.';
    else if (!postalMatchesProvince(f.postal, f.province)) er.postal = 'This postal code doesn’t match the province.';
    setErr(er);
    if (Object.keys(er).length) return;
    updateDetails({ street: f.street, unit: f.unit, city: f.city, province: f.province, postal: formatPostal(f.postal) });
    toast('Shipping address saved. Your December box will go to the new address.');
    onClose();
  };
  const newQ = quote(member.plan, f.province);
  const oldQ = quote(member.plan, member.details.province);
  return (
    <Modal open={open} onClose={onClose} title="Edit shipping address">
      <form className="stack gap-20" onSubmit={save}>
        <div className="form-grid">
          <Field className="full" label="Street address" htmlFor="e-street" error={err.street}><input id="e-street" className="input" value={f.street} onChange={(e) => setF({ ...f, street: e.target.value })} data-autofocus /></Field>
          <Field className="full" label="Apartment or unit (optional)" htmlFor="e-unit"><input id="e-unit" className="input" value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })} /></Field>
          <Field label="City" htmlFor="e-city" error={err.city}><input id="e-city" className="input" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} /></Field>
          <Field label="Province or territory" htmlFor="e-prov">
            <select id="e-prov" className="input" value={f.province} onChange={(e) => setF({ ...f, province: e.target.value })}>
              {PROVINCES.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
            </select>
          </Field>
          <Field label="Postal code" htmlFor="e-postal" error={err.postal}><input id="e-postal" className="input" value={f.postal} onChange={(e) => setF({ ...f, postal: formatPostal(e.target.value) })} /></Field>
        </div>
        {newQ.total !== oldQ.total && (
          <div className="banner banner--info"><span className="small">Your monthly total changes from {cad(oldQ.total)} to <strong>{cad(newQ.total)}</strong> starting with your next unpaid box, because shipping and tax differ in {newQ.prov.name}.</span></div>
        )}
        <p className="small muted">Your December box hasn’t shipped yet, so it will go to this address.</p>
        <div className="modal-actions"><Btn type="submit">Save address</Btn><Btn variant="secondary" onClick={onClose}>Cancel</Btn></div>
      </form>
    </Modal>
  );
}

export function EditEmailModal({ open, onClose, member }: { open: boolean; onClose: () => void; member: Member }) {
  const { updateDetails } = useDemo();
  const { toast } = useUi();
  const [email, setEmail] = useState(member.details.email);
  const [err, setErr] = useState('');
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { setErr('Enter an email address like you@example.com.'); return; }
    updateDetails({ email });
    toast('Email updated. In a live store we’d send a verification link first.');
    onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title="Edit email address">
      <form className="stack gap-20" onSubmit={save} noValidate>
        <Field label="Email address" htmlFor="e-email" error={err} hint="Used to sign in and for reveal, shipping and billing emails.">
          <input id="e-email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} data-autofocus aria-invalid={!!err} />
        </Field>
        <div className="modal-actions"><Btn type="submit">Save email</Btn><Btn variant="secondary" onClick={onClose}>Cancel</Btn></div>
      </form>
    </Modal>
  );
}

export function EditPaymentModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { updatePayment } = useDemo();
  const { toast } = useUi();
  const save = () => { updatePayment('4444'); toast('Payment method updated to demo card ending 4444.'); onClose(); };
  return (
    <Modal open={open} onClose={onClose} title="Update payment method">
      <p className="body muted">This demo never accepts real card details. Switch to another sample card to see the change.</p>
      <div className="review-box"><div className="stack gap-8"><strong>Demo card ending 4444</strong><span className="small muted">Expires 08 / 30 · Sample only</span></div></div>
      <p className="small muted">The new card would be used from your next charge. Paid orders aren’t affected.</p>
      <div className="modal-actions"><Btn onClick={save}>Use this sample card</Btn><Btn variant="secondary" onClick={onClose}>Cancel</Btn></div>
      <p className="small muted">Need help? <Link className="link" to="/contact?topic=billing">Contact support</Link></p>
    </Modal>
  );
}
