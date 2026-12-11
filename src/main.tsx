import { StrictMode, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { LoginOverlay } from './components/LoginOverlay';
import { SiteFooter, SiteHeader } from './components/layout';
import { PAGE_LEAVE_MS } from './components/ui';
import About from './pages/About';
import Account from './pages/Account';
import Books from './pages/Books';
import Checkout from './pages/Checkout';
import Confirmation from './pages/Confirmation';
import Contact from './pages/Contact';
import Faq from './pages/Faq';
import Policies from './pages/Policies';
import Home from './pages/Home';
import NotFound from './pages/NotFound';
import Plans from './pages/Plans';
import Subscribe from './pages/Subscribe';
import { DemoProvider } from './state/demo';
import { UiProvider } from './state/ui';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/responsive.css';

const TITLES: Record<string, string> = {
  '/': 'The Reverie Post',
  '/books': 'Our Books · The Reverie Post',
  '/plans': 'Our Plans · The Reverie Post',
  '/subscribe': 'Subscribe · The Reverie Post',
  '/checkout': 'Checkout · The Reverie Post',
  '/confirmation': 'Welcome aboard · The Reverie Post',
  '/account': 'My Subscription · The Reverie Post',
  '/faq': 'FAQ · The Reverie Post',
  '/policies': 'Policies · The Reverie Post',
  '/contact': 'Contact · The Reverie Post',
  '/about': 'About us · The Reverie Post',
};

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const LEAVE_MS = PAGE_LEAVE_MS;

function PageTitle({ pathname }: { pathname: string }) {
  useEffect(() => { document.title = TITLES[pathname] ?? 'Page not found · The Reverie Post'; }, [pathname]);
  return null;
}

/* Sections below the fold ease up as they scroll into view. */
function useSectionReveal(pathname: string) {
  useEffect(() => {
    if (reduceMotion() || !('IntersectionObserver' in window)) return;
    const sections = Array.from(document.querySelectorAll<HTMLElement>('.page-shell main > section')).slice(1);
    const below = sections.filter((el) => el.getBoundingClientRect().top > window.innerHeight * 0.9);
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('sr--in'); io.unobserve(e.target); }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    below.forEach((el) => { el.classList.add('sr'); io.observe(el); });
    return () => { io.disconnect(); below.forEach((el) => el.classList.remove('sr', 'sr--in')); };
  }, [pathname]);
}

function focusMain() {
  const target = document.querySelector<HTMLElement>('.page-shell main h1') ?? document.querySelector<HTMLElement>('.page-shell main');
  if (!target) return;
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
}

function App() {
  const location = useLocation();
  // The page on screen lags the URL briefly, so the old page can fade out before the new one eases in.
  const [shown, setShown] = useState(location);
  const [phase, setPhase] = useState<'idle' | 'leaving' | 'entering'>('idle');
  const shownPath = useRef(location.pathname);

  useEffect(() => {
    if (location.pathname === shownPath.current) { setShown(location); return; } // same page, e.g. a #section link
    const swap = () => {
      shownPath.current = location.pathname;
      setShown(location);
      if (!location.hash) window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };
    if (reduceMotion()) { swap(); return; }
    setPhase('leaving');
    const t = window.setTimeout(() => { swap(); setPhase('entering'); }, LEAVE_MS);
    return () => window.clearTimeout(t);
  }, [location]);

  useSectionReveal(shown.pathname);

  // Tell screen-reader and keyboard users a new page has loaded by moving focus to its heading.
  const firstPage = useRef(true);
  useEffect(() => {
    if (firstPage.current) { firstPage.current = false; return; }
    if (!shown.hash) focusMain();
  }, [shown.pathname]);

  return (
    <>
      <PageTitle pathname={shown.pathname} />
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); focusMain(); }}>Skip to content</a>
      <SiteHeader />
      <div className={`page-shell${phase === 'leaving' ? ' is-leaving' : phase === 'entering' ? ' is-entering' : ''}`}>
        <Routes location={shown}>
          <Route path="/" element={<Home />} />
          <Route path="/books" element={<Books />} />
          <Route path="/plans" element={<Plans />} />
          <Route path="/subscribe" element={<Subscribe />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/confirmation" element={<Confirmation />} />
          <Route path="/account" element={<Account />} />
          <Route path="/faq" element={<Faq />} />
          <Route path="/policies" element={<Policies />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        <SiteFooter />
      </div>
      <LoginOverlay />
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <DemoProvider>
        <UiProvider>
          <App />
        </UiProvider>
      </DemoProvider>
    </BrowserRouter>
  </StrictMode>,
);
