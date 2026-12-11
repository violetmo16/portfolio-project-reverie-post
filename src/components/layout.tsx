import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useDemo, useMember } from '../state/demo';
import { useUi } from '../state/ui';
import { Btn, Glass, PAGE_LEAVE_MS, PHONE_QUERY } from './ui';

/** Sign out by heading home first: the signed-in page fades out as it was (no flash of its
 *  signed-out view) and the homepage arrives already signed out. The extra 60 ms lets the
 *  page swap's own timer, which starts a beat later, run first. */
function useSignOutHome() {
  const { signOut } = useDemo();
  const { toast } = useUi();
  const navigate = useNavigate();
  return () => {
    navigate('/');
    window.setTimeout(() => { signOut(); toast('You’re signed out. See you next chapter.'); }, PAGE_LEAVE_MS + 60);
  };
}

function AccountMenu() {
  const signOutHome = useSignOutHome();
  const member = useMember()!;
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); btnRef.current?.focus(); } };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [open]);
  const first = member.details.first || 'Reader';
  return (
    <div className="account-menu" ref={ref}>
      <button ref={btnRef} type="button" className="account-menu__btn" aria-expanded={open} aria-controls="account-menu-list" onClick={() => setOpen(!open)}>
        {/* Elanor (the demo member) gets her portrait; anyone else gets the shared member icon */}
        <img className="avatar avatar--photo" src={first === 'Elanor' ? '/assets/avatar-elanor.webp' : '/assets/avatar-member.webp'} alt="" />
        {first}’s account
        <svg width="12" height="8" viewBox="0 0 12 8" aria-hidden="true"><path d="m1 1 5 5 5-5" stroke="currentColor" strokeWidth="2" fill="none" /></svg>
      </button>
      {open && (
        <div className="account-menu__list" id="account-menu-list">
          <div className="account-menu__meta">{member.details.email || 'Demo account for this browser session'}</div>
          <Link to="/account" onClick={() => setOpen(false)}>My Subscription</Link>
          <Link to="/account#details" onClick={() => setOpen(false)}>Account details</Link>
          <button type="button" onClick={() => { setOpen(false); signOutHome(); }}>Sign out</button>
        </div>
      )}
    </div>
  );
}

/** Tablet/phone navigation: a Menu button that opens a glass sheet under the header. */
function MobileMenu() {
  const signOutHome = useSignOutHome();
  const member = useMember();
  const { openLogin } = useUi();
  const { pathname, hash } = useLocation();
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => { setOpen(false); }, [pathname, hash]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); btnRef.current?.focus(); } };
    document.addEventListener('keydown', esc);
    document.body.classList.add('menu-open');
    return () => { document.removeEventListener('keydown', esc); document.body.classList.remove('menu-open'); };
  }, [open]);

  const first = member?.details.first || 'Reader';
  return (
    <div className="mobile-menu">
      <button ref={btnRef} type="button" className="mobile-menu__btn" aria-expanded={open} aria-controls="mobile-menu-sheet" onClick={() => setOpen(!open)}>
        {open ? 'Close' : 'Menu'}
        <svg width="18" height="14" viewBox="0 0 18 14" aria-hidden="true">
          {open
            ? <path d="m3 1 12 12M15 1 3 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            : <path d="M1 1h16M1 7h16M1 13h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
        </svg>
      </button>
      {open && (
        <>
          <div className="mobile-menu__backdrop" onClick={() => setOpen(false)} />
          <div className="mobile-menu__sheet" id="mobile-menu-sheet">
            <nav aria-label="Main" className="mobile-menu__nav">
              <NavLink to="/" end>Home</NavLink>
              <NavLink to="/books">Our Books</NavLink>
              <NavLink to="/plans">Our Plans</NavLink>
              {member && <NavLink to="/account" end>My Subscription</NavLink>}
            </nav>
            <div className="mobile-menu__foot">
              {member ? (
                <>
                  <div className="mobile-menu__who">
                    <img className="avatar avatar--photo" src={first === 'Elanor' ? '/assets/avatar-elanor.webp' : '/assets/avatar-member.webp'} alt="" />
                    <span className="stack"><strong>{first}’s account</strong><span className="small muted">{member.details.email || 'Demo account for this browser session'}</span></span>
                  </div>
                  <Link className="link" to="/account#details">Account details</Link>
                  <button type="button" className="link" onClick={() => { setOpen(false); signOutHome(); }}>Sign out</button>
                </>
              ) : (
                <>
                  <Btn to="/subscribe" block onClick={() => setOpen(false)}>Subscribe now</Btn>
                  <button type="button" className="btn btn--secondary btn--block" onClick={() => { setOpen(false); openLogin(); }}>Sign in</button>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export const CHECKOUT_STEPS = ['Details', 'Payment', 'Confirmed'];
// Same colour order as the December box milestones on My Subscription.
export const STEP_COLORS = ['gold', 'cyan', 'violet'] as const;

export function SiteHeader() {
  const { pathname } = useLocation();
  const member = useMember();
  const { openLogin } = useUi();

  if (pathname === '/subscribe' || pathname === '/checkout') {
    const current = pathname === '/subscribe' ? 0 : 1;
    return (
      <header className="site-header">
        <div className="site-header__inner">
          <Link to="/" className="logo">The Reverie Post</Link>
          <ol className="steps" aria-label="Checkout progress">
            {CHECKOUT_STEPS.map((s, i) => (
              <li key={s} className={`step--${STEP_COLORS[i]} ${i < current ? 'done' : i === current ? 'current' : ''}`} aria-current={i === current ? 'step' : undefined}>
                <span className="num">{i + 1}</span><span className="steps__label">{s}</span>{i < current && <span className="sr-only"> (completed)</span>}
              </li>
            ))}
          </ol>
          <div className="header-actions">
            {current === 0
              ? <Link className="back-link" to="/plans"><span>← Back<span className="back-link__more"> to plans</span></span></Link>
              : <Link className="back-link" to="/subscribe"><span>← Back<span className="back-link__more"> to details</span></span></Link>}
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link to="/" className="logo">The Reverie Post</Link>
        <nav className="nav" aria-label="Main">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/books">Our Books</NavLink>
          <NavLink to="/plans">Our Plans</NavLink>
          {member && <NavLink to="/account">My Subscription</NavLink>}
        </nav>
        <div className="header-actions">
          {member ? (
            <AccountMenu />
          ) : (
            <>
              <button type="button" className="link" onClick={() => openLogin()}>Sign in</button>
              <Btn to="/subscribe">Subscribe now</Btn>
            </>
          )}
        </div>
        <MobileMenu />
      </div>
    </header>
  );
}

export function SiteFooter() {
  const { reset } = useDemo();
  const { toast } = useUi();
  const navigate = useNavigate();
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="stack gap-16">
          <span className="logo">The Reverie Post</span>
          <p className="small muted" style={{ maxWidth: 360 }}>Good stories. Good company. No unnecessary commitments.</p>
          <p className="small muted" style={{ marginTop: 16 }}>Ships from Montréal, Québec, Canada</p>
        </div>
        <div>
          <h3 className="footer-title">Explore</h3>
          <ul>
            <li><Link to="/about">About us</Link></li>
            <li><Link to="/books">Our Books</Link></li>
            <li><Link to="/plans">Our Plans</Link></li>
            <li><Link to="/faq">FAQ</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="footer-title">Your subscription</h3>
          <ul>
            <li><Link to="/policies#shipping">Shipping &amp; delivery</Link></li>
            <li><Link to="/policies#skip-cancel">Skip &amp; cancel policy</Link></li>
            <li><Link to="/policies#damaged-refunds">Damaged items &amp; refunds</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="footer-title">Here to help</h3>
          <ul>
            <li><Link to="/contact">Contact support</Link></li>
            <li><Link to="/policies#terms">Terms &amp; privacy</Link></li>
          </ul>
        </div>
      </div>
      <div className="footer-note">
        <span>Portfolio concept. Prices, dates, members and payments are simulated. No real payment is collected. - Example for December 2026</span>
        <button type="button" className="link" onClick={() => { reset(); navigate('/'); window.scrollTo(0, 0); toast('Demo reset. Every flow is back to the start.'); }}>
          Reset demo
        </button>
      </div>
    </footer>
  );
}

interface HeroProps { img: string; title: ReactNode; text: ReactNode; meta?: ReactNode; position?: string; }

// Pages with portrait art for phones (public/assets/mobile-<name>.webp)
const MOBILE_HEROES = new Set(['about-header', 'confirmation-header', 'contact-header', 'faq-header', 'my-subscription-header', 'our-books-header', 'our-plans-header', 'subscribe-checkout-header']);

export function PageHero({ img, title, text, meta, position }: HeroProps) {
  const name = img.match(/\/assets\/([\w-]+)\.webp$/)?.[1];
  const mobile = name && MOBILE_HEROES.has(name) ? `/assets/mobile-${name}.webp` : undefined;
  return (
    <section className={`page-hero${mobile ? ' page-hero--portrait' : ''}`}>
      <picture>
        {mobile && <source media={PHONE_QUERY} srcSet={mobile} />}
        <img className="page-hero__img" src={img} alt="" style={position ? { objectPosition: position } : undefined} />
      </picture>
      <div className="hero-panel reveal">
        <h1 className="h1">{title}</h1>
        <p className="body-l">{text}</p>
        {meta && <p className="small">{meta}</p>}
      </div>
    </section>
  );
}

export function ClosingCTA({ title, text, children }: { title: string; text: ReactNode; children: ReactNode }) {
  return (
    <section className="section">
      <Glass lights="pink-cyan" pad="l" className="container closing">
        <h2 className="h2">{title}</h2>
        <p className="body muted">{text}</p>
        <div className="row gap-16 btn-row" style={{ justifyContent: 'center' }}>{children}</div>
      </Glass>
    </section>
  );
}

export function SupportCTA({ title = 'Still have questions?', text = 'Need a hand choosing a plan or getting started? We’re here to help you find your next adventure.' }: { title?: string; text?: string }) {
  return (
    <ClosingCTA title={title} text={text}>
      <Btn to="/contact">Contact support</Btn>
      <Btn variant="secondary" to="/policies#shipping">Shipping &amp; returns</Btn>
      <Btn variant="secondary" to="/policies#skip-cancel">Skip &amp; cancellation policy</Btn>
    </ClosingCTA>
  );
}
