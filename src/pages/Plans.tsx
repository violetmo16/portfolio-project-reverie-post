import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ComparisonTable, PlanCards } from '../components/blocks';
import { ClosingCTA, PageHero } from '../components/layout';
import { Accordion, Btn, Field, Glass, Glow } from '../components/ui';
import { PLANS_FAQS } from '../data/faqs';
import { cad, formatPostal, money, POSTAL_RE, postalMatchesProvince, PROVINCES, quote } from '../data/pricing';
import { useDemo, useMember } from '../state/demo';
import { useUi } from '../state/ui';

function Estimator() {
  const { state, setEstimate } = useDemo();
  const member = useMember();
  const { openLogin } = useUi();
  const navigate = useNavigate();
  // Members start from their current delivery address (it can change after they subscribe);
  // visitors start from the sign-up draft, which their estimate also fills in.
  const homeProv = member ? member.details.province : state.draft.province;
  const homePostal = member ? member.details.postal : state.draft.postal;
  const [shown, setShown] = useState({ province: homeProv, postal: homePostal });
  const [prov, setProv] = useState(homeProv);
  const [postal, setPostal] = useState(homePostal);
  const [error, setError] = useState<string>();
  const [updated, setUpdated] = useState(false);
  // Follow a member's address change (or a sign-in) made while this page is open.
  useEffect(() => {
    setShown({ province: homeProv, postal: homePostal });
    setProv(homeProv);
    setPostal(homePostal);
  }, [homeProv, homePostal]);
  // Members see their own plan (the one their next box uses); visitors see the plan they selected.
  const q = quote(member ? member.plan : state.draft.plan, shown.province);
  // The result only reflects the last estimate, so flag it when the form no longer matches.
  const stale = !!error || prov !== shown.province || formatPostal(postal) !== shown.postal;

  const estimate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!POSTAL_RE.test(postal.trim())) { setError('Enter a Canadian postal code, like M5V 2T6.'); return; }
    if (!postalMatchesProvince(postal, prov)) { setError('That postal code doesn’t look like it’s in the selected province.'); return; }
    setError(undefined);
    setShown({ province: prov, postal: formatPostal(postal) });
    if (!member) setEstimate(prov, formatPostal(postal));
    setUpdated(true);
    setTimeout(() => setUpdated(false), 1200);
    // On phones the result sits below the form, out of view: bring the new total on screen.
    requestAnimationFrame(() => {
      const result = document.getElementById('estimate-result');
      if (!result || result.getBoundingClientRect().bottom <= window.innerHeight) return;
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      result.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
    });
  };

  return (
    <div className="grid-2" style={{ alignItems: 'stretch' }}>
      <Glass as="form" pad="none" className="stack gap-20" style={{ padding: 32 }} onSubmit={estimate}>
        <h3 className="h3">Where is your next chapter headed?</h3>
        <div className="form-grid">
          <Field label="Province or territory" htmlFor="est-prov">
            <select id="est-prov" className="input" value={prov} onChange={(e) => setProv(e.target.value)}>
              {PROVINCES.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
            </select>
          </Field>
          <Field label="Postal code" htmlFor="est-postal" error={error}>
            <input id="est-postal" className="input" value={postal} autoComplete="postal-code" aria-invalid={!!error} aria-describedby={error ? 'est-postal-err' : undefined}
              onChange={(e) => setPostal(formatPostal(e.target.value))} placeholder="M5V 2T6" />
          </Field>
        </div>
        <div><Btn type="submit">Estimate shipping</Btn></div>
        <p className="small muted">We ship from Montréal to Canadian addresses. Remote destinations may have different costs and delivery times. International shipping is not available in this concept.</p>
        <img src="/assets/our-plans-shipping-carriage.webp" alt="" style={{ marginTop: 'auto', width: '100%', maxHeight: 190, objectFit: 'contain' }} />
      </Glass>

      <Glass id="estimate-result" pad="none" className={`stack gap-16 estimate${updated ? ' pulse' : ''}${stale ? ' is-stale' : ''}`} style={{ padding: 32 }}>
        <h3 className="h3" aria-live="polite">{q.plan.name} - {q.prov.city} example</h3>
        {stale && <p className="estimate__note" role="status">This estimate is for {q.prov.name}. Press “Estimate shipping” to update it.</p>}
        <div className="lines">
          <div className="line"><span>Plan</span><strong>{money(q.subtotal)}</strong></div>
          <div className="line"><span>Tracked shipping</span><strong>{money(q.shipping)}</strong></div>
          <div className="line"><span>Estimated {q.prov.taxLabel}</span><strong>{money(q.tax)}</strong></div>
        </div>
        <p className="price c-gold">{cad(q.total)} / month</p>
        <p className="small muted">Includes shipping and example tax. Illustrative estimate only.</p>
        <p className="small muted">Ships December 14–18. Estimated arrival {q.prov.arrival}.<br />Holiday delays are possible; later signups receive updated dates before checkout.</p>
        <div className="row gap-16" style={{ marginTop: 'auto' }}>
          {member ? (
            <Btn to="/account">{member.status === 'cancelled' ? 'Resume from My Subscription' : 'Go to My Subscription'}</Btn>
          ) : (
            <>
              <Btn onClick={() => navigate('/subscribe')}>Continue to subscribe</Btn>
              <Btn variant="secondary" onClick={() => openLogin()}>Already a member? Sign in</Btn>
            </>
          )}
        </div>
      </Glass>
    </div>
  );
}

export default function Plans() {
  const { state } = useDemo();
  const member = useMember();
  const { hash } = useLocation();
  const q = quote(state.draft.plan, state.draft.province);

  useEffect(() => {
    if (!hash) return;
    const el = document.querySelector(hash);
    if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }, [hash]);

  return (
    <main className="page">
      <PageHero
        img="/assets/our-plans-header.webp"
        title={<>Choose your kind<br />of adventure</>}
        text="One carefully chosen fantasy or sci-fi release every month. Choose just the book or add a little extra magic."
        meta="Monthly billing - No annual commitment - Prices in CAD"
      />

      <section className="section">
        <Glow color="violet" style={{ left: -150, top: 500, width: 460, height: 420 }} />
        <Glow color="cyan" style={{ left: 1020, top: 900, width: 600, height: 510 }} />
        <div className="container">
          <div className="section-intro">
            <h2 className="h2">Find your reading ritual</h2>
            <p className="body">The same monthly book in every plan. Shipping and applicable tax are shown before checkout.</p>
          </div>
          <PlanCards showSelected />
          <ComparisonTable />
          <p className="small muted" style={{ marginTop: 16 }}>Book-specific edition features vary and are disclosed with each selection. If audio licensing is unavailable, we would disclose it before renewal and offer a downgrade or skip.</p>
        </div>
      </section>

      <section className="section" id="estimate" style={{ scrollMarginTop: 24 }}>
        <Glow color="pink" style={{ left: 1100, top: 200, width: 450, height: 470 }} />
        <div className="container">
          <div className="section-intro">
            <h2 className="h2">Know your total before you subscribe</h2>
            <p className="small">Example pricing for a {q.prov.city} address. No payments are collected in this prototype.</p>
          </div>
          <Estimator />
        </div>
      </section>

      <section className="section" id="faq">
        <Glow color="violet" style={{ left: -200, top: 200, width: 520, height: 470 }} />
        <div className="container faq-layout">
          <aside>
            <h2 className="h2">Before you turn the page</h2>
            <p className="body muted">A little clarity before your next adventure.</p>
            <Btn variant="tertiary" to="/faq">All FAQs</Btn>
          </aside>
          <div>
            {PLANS_FAQS.map((g) => (
              <div className="faq-group" key={g.group}>
                <span className="eyebrow">{g.group}</span>
                <Accordion items={g.items} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {member?.status === 'cancelled' ? (
        <ClosingCTA title="Your subscription is cancelled." text="Resume any time from My Subscription, or choose a plan above to resume with it. Resume before December 30, 11:59 pm ET to keep January’s box.">
          <Btn to="/account">Resume from My Subscription</Btn>
        </ClosingCTA>
      ) : member ? (
        <ClosingCTA title="Your next chapter is already on its way." text="Manage your plan, skip a month or check on your box from My Subscription.">
          <Btn to="/account">Go to My Subscription</Btn>
        </ClosingCTA>
      ) : (
        <ClosingCTA title="Ready for your next chapter?" text={<>{q.plan.name} - {cad(q.total)} estimated total/month<br />Includes shipping and example tax - Monthly renewal</>}>
          {/* Subscribing starts from the total above (plan, province, postal code), so go back up to it. */}
          <Btn onClick={() => document.getElementById('estimate')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })}>Continue to subscribe</Btn>
        </ClosingCTA>
      )}
    </main>
  );
}
