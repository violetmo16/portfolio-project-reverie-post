import { createPortal } from 'react-dom';
import { cloneElement, isValidElement, useEffect, useId, useRef, useState, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import type { Faq } from '../data/faqs';

type Variant = 'primary' | 'secondary' | 'tertiary' | 'danger';

interface BtnProps {
  variant?: Variant;
  to?: string;
  onClick?: () => void;
  children: ReactNode;
  block?: boolean;
  small?: boolean;
  type?: 'button' | 'submit';
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
}

export function Btn({ variant = 'primary', to, onClick, children, block, small, type = 'button', disabled, className = '', ariaLabel }: BtnProps) {
  const cls = `btn btn--${variant}${block ? ' btn--block' : ''}${small ? ' btn--sm' : ''} ${className}`;
  if (to) {
    return (
      <Link to={to} className={cls} onClick={onClick} aria-label={ariaLabel}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type} className={cls} onClick={onClick} disabled={disabled} aria-label={ariaLabel}>
      {children}
    </button>
  );
}

/** Below this width the site switches to phone layouts and portrait hero art (matches responsive.css). */
export const PHONE_QUERY = '(max-width: 760px)';
/** Length of the page cross-fade (see fadeOutOldPage). */
export const PAGE_FADE_MS = 300;

/**
 * Cross-fade between pages: lay a static copy of the current page over the screen, then fade it out
 * while the real new page renders underneath. Unlike View Transitions (which work from flat snapshots
 * that drop backdrop-filter), the new page's frosted glass is live from the first frame.
 * Call it just before swapping the page content.
 */
export function fadeOutOldPage() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const shell = document.querySelector<HTMLElement>('.page-shell');
  if (!shell) return;
  const copy = shell.cloneNode(true) as HTMLElement;
  // Videos can't be cloned mid-play: freeze each one as a still of its current frame.
  const live = shell.querySelectorAll('video');
  copy.querySelectorAll('video').forEach((v, i) => {
    const src = live[i];
    const still = document.createElement('canvas');
    still.width = src.videoWidth || 1; still.height = src.videoHeight || 1;
    try { still.getContext('2d')?.drawImage(src, 0, 0); } catch { /* not ready: leave blank */ }
    const cs = getComputedStyle(src);
    Object.assign(still.style, { position: cs.position, top: cs.top, left: cs.left, width: cs.width, height: cs.height, objectFit: cs.objectFit, objectPosition: cs.objectPosition, opacity: cs.opacity });
    v.replaceWith(still);
  });
  copy.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
  copy.style.cssText = `position:absolute;left:0;top:${shell.getBoundingClientRect().top}px;width:${shell.offsetWidth}px;margin:0;`;
  const ghost = document.createElement('div');
  ghost.className = 'page-ghost';
  ghost.setAttribute('aria-hidden', 'true');
  ghost.inert = true;
  ghost.appendChild(copy);
  document.body.appendChild(ghost);
  ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: PAGE_FADE_MS, easing: 'cubic-bezier(0.65, 0, 0.35, 1)' })
    .finished.finally(() => ghost.remove());
}

export function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatches(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return matches;
}

export function Glow({ color, style }: { color: 'pink' | 'cyan' | 'violet' | 'gold'; style: CSSProperties }) {
  return <div className={`glow glow--${color}`} style={style} aria-hidden="true" />;
}

interface GlassProps {
  children: ReactNode;
  lights?: 'pink-cyan' | 'gold-violet' | 'none';
  soft?: boolean;
  pad?: 'm' | 'l' | 'none';
  className?: string;
  style?: CSSProperties;
  as?: 'div' | 'section' | 'article' | 'aside' | 'form';
  onSubmit?: (e: React.FormEvent) => void;
  id?: string;
}

export function Glass({ children, lights = 'none', soft, pad = 'm', className = '', style, as = 'div', onSubmit, id }: GlassProps) {
  const Tag = as as 'div';
  const padCls = pad === 'l' ? ' glass--pad-l' : pad === 'm' ? ' glass--pad' : '';
  return (
    <Tag id={id} className={`glass${padCls}${soft ? ' glass--soft' : ''} ${className}`} style={style} {...(onSubmit ? { onSubmit } : {})}>
      {lights === 'pink-cyan' && (<><span className="inner-light inner-light--pink" /><span className="inner-light inner-light--cyan" /></>)}
      {lights === 'gold-violet' && (<><span className="inner-light inner-light--gold" /><span className="inner-light inner-light--violet" /></>)}
      {children}
    </Tag>
  );
}

/** Featured cover: solid artwork with editable title/author overlay (as in Figma). */
export function BookCover({ img, author, title, size = 'l' }: { img: string; author: string; title: string[]; size?: 'l' | 'm' }) {
  return (
    <div className={`cover cover--${size}`}>
      <img src={img} alt="" />
      <div className="cover__text" aria-hidden="true">
        <span className="cover__author">{author}</span>
        <span className="cover__title">{title.map((t) => <span key={t}>{t}</span>)}</span>
      </div>
    </div>
  );
}

export function Accordion({ items, compact }: { items: Faq[]; compact?: boolean }) {
  const [open, setOpen] = useState<number | null>(null);
  const base = useId();
  return (
    <div className={`accordion${compact ? ' accordion--compact' : ''}`}>
      {items.map((f, i) => {
        const isOpen = open === i;
        return (
          <div key={f.q} className={`acc-item${isOpen ? ' open' : ''}`}>
            <h3>
              <button
                type="button"
                className="acc-trigger"
                aria-expanded={isOpen}
                aria-controls={`${base}-${i}`}
                onClick={() => setOpen(isOpen ? null : i)}
              >
                <span>{f.q}</span>
                <span className="acc-hint" aria-hidden="true">{isOpen ? 'Hide details' : 'View details'}</span>
              </button>
            </h3>
            <div id={`${base}-${i}`} className="acc-panel" role="region" hidden={!isOpen}>
              <p>{f.a}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Scrolls to #section links once the page has rendered (used by the support pages). */
export function useHashScroll() {
  const { hash } = useLocation();
  useEffect(() => {
    if (!hash) return;
    const t = window.setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
    return () => window.clearTimeout(t);
  }, [hash]);
}

function useEscape(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);
}

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

function useFocusTrap(open: boolean, view: string) {
  const ref = useRef<HTMLDivElement>(null);
  const focusables = (el: HTMLElement) => Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((n) => !n.hasAttribute('disabled'));
  useEffect(() => {
    if (!open || !ref.current) return;
    const el = ref.current;
    const prevFocus = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const f = focusables(el);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    el.addEventListener('keydown', onKey);
    return () => {
      el.removeEventListener('keydown', onKey);
      if (prevFocus?.isConnected) { prevFocus.focus({ preventScroll: true }); return; }
      // The trigger was replaced while open (e.g. "Skip January" became "Undo skip"): use the page's marked fallback.
      window.setTimeout(() => {
        if (document.activeElement && document.activeElement !== document.body) return;
        document.querySelector<HTMLElement>('[data-focus-return] button, [data-focus-return] a')?.focus({ preventScroll: true });
      }, 0);
    };
  }, [open]);
  // Move focus into the panel on open, and again whenever it switches view (e.g. sign in -> reset password).
  useEffect(() => {
    if (!open || !ref.current) return;
    const el = ref.current;
    (el.querySelector<HTMLElement>('[data-autofocus]') ?? focusables(el)[0])?.focus();
  }, [open, view]);
  return ref;
}

interface DialogProps { open: boolean; onClose: () => void; title: string; children: ReactNode; eyebrow?: string; }

/* Every overlay (modals, the login, order details, change plan) uses this one centred panel,
   so they all open in the same place, at the same width, with the same animation. */
export function Modal({ open, onClose, title, children, eyebrow }: DialogProps) {
  useEscape(open, onClose);
  const ref = useFocusTrap(open, title);
  const id = useId();
  if (!open) return null;
  // Rendered at the end of <body> so no card, blur or animation on the page can shift its position.
  return createPortal(
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className="modal" role="dialog" aria-modal="true" aria-labelledby={id}>
        <div className="modal__head">
          <div className="stack gap-8">
            {eyebrow && <span className="label c-cyan">{eyebrow}</span>}
            <h2 id={id} className="modal__title">{title}</h2>
          </div>
          <button type="button" className="btn btn--tertiary btn--sm" onClick={onClose}>Close</button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

/** Kept as a name for the longer panels; renders the same centred overlay as Modal. */
export const Drawer = Modal;

export function Field({ label, hint, error, children, className = '', htmlFor }: { label: string; hint?: string; error?: string; children: ReactNode; className?: string; htmlFor: string }) {
  const msgId = error ? `${htmlFor}-err` : hint ? `${htmlFor}-hint` : undefined;
  // Links the error (or hint) to the control so screen readers announce it with the field.
  // Props set on the control itself take priority.
  let control = children;
  if (isValidElement(children)) {
    const el = children as ReactElement<Record<string, unknown>>;
    control = cloneElement(el, {
      'aria-describedby': el.props['aria-describedby'] ?? msgId,
      'aria-invalid': el.props['aria-invalid'] ?? (error ? true : undefined),
    });
  }
  return (
    <div className={`field ${className}`}>
      <label htmlFor={htmlFor}>{label}</label>
      {control}
      {error ? <span className="field-error" id={`${htmlFor}-err`}>{error}</span> : hint ? <span className="field-hint" id={`${htmlFor}-hint`}>{hint}</span> : null}
    </div>
  );
}

export function Spinner() {
  return <span className="spinner" aria-hidden="true" />;
}

export function Check({ on }: { on: boolean }) {
  return on ? (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
  ) : (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
  );
}
