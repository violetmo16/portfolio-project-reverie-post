import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { isElanor, ELANOR, useDemo } from '../state/demo';
import { useUi } from '../state/ui';
import { Btn, Field, Modal, Spinner } from './ui';

type View = 'signin' | 'forgot' | 'sent' | 'phone';

export function LoginOverlay() {
  const { loginOpen, closeLogin, loginRedirect } = useUi();
  const { signIn, state } = useDemo();
  // A member created in this browser session (not Elanor) can sign back in with their own details.
  const own = state.member && !isElanor(state.member.details) ? state.member : null;
  const { toast } = useUi();
  const navigate = useNavigate();
  const [view, setView] = useState<View>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const close = () => { closeLogin(); setTimeout(() => { setView('signin'); setError(''); setBusy(false); }, 200); };

  const finish = (via: string, who: 'elanor' | 'own' = 'elanor') => {
    setBusy(true);
    const name = who === 'own' && own ? own.details.first || 'you' : 'Elanor, the demo member';
    setTimeout(() => {
      signIn(who);
      close();
      // Stay on the page the visitor signed in from; pages for non-members (Subscribe, Checkout)
      // send members on to My Subscription themselves. Only an explicit redirect moves them.
      if (loginRedirect) { navigate(loginRedirect); window.scrollTo(0, 0); }
      toast(`Signed in${via} as ${name}.`);
    }, 700);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) { setError('Enter your email and password, or use the demo account below.'); return; }
    const typed = email.trim().toLowerCase();
    if (typed === ELANOR.email && password.length >= 4) { finish(''); return; }
    // Passwords are never stored. The member's email is kept in memory only, so after a refresh any email works for them.
    if (own && password.length >= 4 && (!own.details.email || typed === own.details.email.toLowerCase())) { finish('', 'own'); return; }
    setError(own
      ? 'That email doesn’t match the account you created. Use your sign-up email, or the demo account: elanor@example.com.'
      : 'That email and password don’t match our records. Try the demo account: elanor@example.com.');
  };

  const titles: Record<View, string> = { signin: 'Welcome back', forgot: 'Reset your password', sent: 'Check your inbox', phone: 'Sign in with phone' };

  return (
    <Modal open={loginOpen} onClose={close} title={titles[view]}>
      {view === 'signin' && (
        <form className="stack gap-20 login-form" onSubmit={submit} noValidate>
          <p className="body muted">Your next chapter is waiting. Sign in to manage your subscription.</p>
          <div className="sample-fill">
            <span>{own ? `Sign in as ${own.details.first || 'yourself'}, or as Elanor (elanor@example.com)` : 'Demo account: elanor@example.com'}</span>
            <button type="button" className="btn btn--tertiary btn--sm" onClick={() => { setEmail(ELANOR.email); setPassword('demo-pass1'); setError(''); }}>Fill demo login</button>
          </div>
          {error && <p className="field-error" role="alert" id="l-err">{error}</p>}
          <Field label="Email address" htmlFor="l-email">
            <input id="l-email" type="email" className="input" placeholder="you@example.com" autoComplete="username" aria-invalid={!!error} aria-describedby={error ? 'l-err' : undefined} value={email} onChange={(e) => setEmail(e.target.value)} data-autofocus />
          </Field>
          <Field label="Password" htmlFor="l-pass">
            <input id="l-pass" type="password" className="input" placeholder="Enter your password" autoComplete="current-password" aria-invalid={!!error} aria-describedby={error ? 'l-err' : undefined} value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <div><button type="button" className="btn btn--tertiary btn--sm" onClick={() => { setView('forgot'); setError(''); }}>Forgot password?</button></div>
          <Btn type="submit" block disabled={busy}>{busy ? <><Spinner /> Signing in…</> : 'Sign in'}</Btn>
          <span className="or">Or sign in with</span>
          <Btn variant="secondary" block onClick={() => finish(' with Google', own ? 'own' : 'elanor')}>Continue with Google</Btn>
          <Btn variant="secondary" block onClick={() => setView('phone')}>Continue with phone</Btn>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span className="small muted">New to The Reverie Post?</span>
            <Btn variant="tertiary" small onClick={() => { close(); navigate('/subscribe'); }}>Subscribe now</Btn>
          </div>
        </form>
      )}

      {view === 'forgot' && (
        <form className="stack gap-20" onSubmit={(e) => { e.preventDefault(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { setError('Enter the email you subscribed with.'); return; } setError(''); setView('sent'); }} noValidate>
          <p className="body muted">Enter the email you subscribed with and we’ll send a reset link.</p>
          <Field label="Email address" htmlFor="f-email" error={error}>
            <input id="f-email" type="email" className="input" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} data-autofocus aria-invalid={!!error} />
          </Field>
          <Btn type="submit" block>Send reset link</Btn>
          <Btn variant="secondary" block onClick={() => { setView('signin'); setError(''); }}>Back to sign in</Btn>
        </form>
      )}

      {view === 'sent' && (
        <div className="stack gap-20">
          <p className="body muted">If an account exists for <strong style={{ color: 'var(--rp-lavender-50)' }}>{email}</strong>, a reset link is on its way. It expires in 30 minutes.</p>
          <p className="small muted">Demo note: no email is actually sent.</p>
          <Btn block onClick={() => setView('signin')}>Back to sign in</Btn>
        </div>
      )}

      {view === 'phone' && (
        <form className="stack gap-20" onSubmit={(e) => { e.preventDefault(); if (phone.replace(/\D/g, '').length < 10) { setError('Enter a 10-digit phone number.'); return; } finish(' by phone', own ? 'own' : 'elanor'); }} noValidate>
          <p className="body muted">We’ll text you a one-time code. In this demo, the code step is simulated.</p>
          <Field label="Phone number" htmlFor="p-phone" error={error}>
            <input id="p-phone" type="tel" className="input" placeholder="416 555 0123" value={phone} onChange={(e) => setPhone(e.target.value)} data-autofocus aria-invalid={!!error} />
          </Field>
          <Btn type="submit" block disabled={busy}>{busy ? <><Spinner /> Verifying…</> : 'Send code and sign in'}</Btn>
          <Btn variant="secondary" block onClick={() => { setView('signin'); setError(''); }}>Back to sign in</Btn>
        </form>
      )}
    </Modal>
  );
}
