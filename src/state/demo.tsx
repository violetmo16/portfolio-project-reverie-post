import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { PlanId } from '../data/plans';
import { provinceByCode, quote } from '../data/pricing';

export interface Details {
  first: string;
  last: string;
  email: string;
  phone: string;
  street: string;
  unit: string;
  city: string;
  province: string;
  postal: string;
}

export type PayMethod = 'card' | 'paypal' | 'apple';

export interface Member {
  details: Details;
  plan: PlanId; // plan for the next unpaid box onward
  paidPlan: PlanId; // plan of the paid December box
  paidProvince?: string; // province the December box was priced for at checkout (shipping + tax)
  status: 'active' | 'cancelled';
  skips: Record<string, boolean>;
  payment: { method: PayMethod; last4: string };
  order: string;
  joined: string;
}

export interface DemoState {
  signedIn: boolean;
  member: Member | null;
  draft: { plan: PlanId; province: string; postal: string; details: Details | null; estimated?: boolean }; // estimated: the reader ran the shipping estimator
}

export const ELANOR: Details = {
  first: 'Elanor', last: 'Vale', email: 'elanor@example.com', phone: '',
  street: '123 Example Street', unit: '', city: 'Toronto', province: 'ON', postal: 'M5V 2T6',
};

const elanorMember = (): Member => ({
  details: ELANOR, plan: 'book', paidPlan: 'book', paidProvince: ELANOR.province, status: 'active', skips: {},
  payment: { method: 'card', last4: '4242' }, order: 'RP-DEMO-1205', joined: 'December 6, 2026',
});

const initial: DemoState = {
  signedIn: false,
  member: null,
  draft: { plan: 'book', province: 'ON', postal: 'M5V 2T6', details: null },
};

const KEY = 'reverie-demo-v1';

/** Elanor is fictional, so her details can be kept in full. */
export const isElanor = (d: Details | null | undefined) => !!d && d.email.trim().toLowerCase() === ELANOR.email;

/* Privacy: a visitor may type their own details. Only their first name (plus the province, needed for
   prices) is written to storage, and only to sessionStorage, which the browser clears when the tab closes.
   Everything else lives in memory and is gone after a refresh. */
const redact = (d: Details): Details =>
  isElanor(d) ? d : { ...d, last: '', email: '', phone: '', street: '', unit: '', city: '', postal: '' };

const toStorage = (s: DemoState): DemoState => ({
  ...s,
  member: s.member ? { ...s.member, details: redact(s.member.details) } : null,
  draft: { ...s.draft, postal: s.draft.details && !isElanor(s.draft.details) ? '' : s.draft.postal, details: s.draft.details ? redact(s.draft.details) : null },
});

const load = (): DemoState => {
  try {
    localStorage.removeItem(KEY); // earlier versions kept the demo in localStorage; clear anything left there
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return initial;
    const saved: DemoState = { ...initial, ...JSON.parse(raw) };
    if (saved.member && !saved.member.paidProvince) saved.member = { ...saved.member, paidProvince: saved.member.details.province };
    return saved;
  } catch {
    return initial;
  }
};

/** City for delivery wording; falls back to the province when the city wasn't kept. */
export const placeOf = (d: Details) => d.city || provinceByCode(d.province)?.name || 'your';

/** Shows a detail, or a short note when it wasn't kept after a refresh. */
export const kept = (v: string, what = 'Not kept after refresh (demo privacy)') => v || what;

function useDemoStore() {
  const [state, setState] = useState<DemoState>(load);
  useEffect(() => {
    try { sessionStorage.setItem(KEY, JSON.stringify(toStorage(state))); } catch { /* private mode */ }
  }, [state]);

  const patchMember = useCallback((fn: (m: Member) => Member) =>
    setState((s) => (s.member ? { ...s, member: fn(s.member) } : s)), []);

  const actions = useMemo(() => ({
    selectPlan: (plan: PlanId) => setState((s) => ({ ...s, draft: { ...s.draft, plan } })),
    setEstimate: (province: string, postal: string) => setState((s) => ({ ...s, draft: { ...s.draft, province, postal, estimated: true } })),
    saveDetails: (details: Details) =>
      setState((s) => ({ ...s, draft: { ...s.draft, details, province: details.province, postal: details.postal } })),
    completeCheckout: (method: PayMethod, last4: string) =>
      setState((s) => ({
        ...s,
        signedIn: true,
        member: {
          details: s.draft.details ?? ELANOR,
          plan: s.draft.plan, paidPlan: s.draft.plan, paidProvince: (s.draft.details ?? ELANOR).province, status: 'active', skips: {},
          payment: { method, last4 }, order: 'RP-DEMO-1209', joined: 'December 9, 2026',
        },
      })),
    /** 'elanor' loads the fictional demo member; 'own' signs back in to the member created in this browser session. */
    signIn: (who: 'elanor' | 'own' = 'elanor') => setState((s) => ({
      ...s, signedIn: true,
      member: who === 'own' && s.member ? s.member : isElanor(s.member?.details) ? s.member : elanorMember(),
    })),
    signOut: () => setState((s) => ({ ...s, signedIn: false })),
    skip: (key: string) => patchMember((m) => ({ ...m, skips: { ...m.skips, [key]: true } })),
    undoSkip: (key: string) => patchMember((m) => ({ ...m, skips: { ...m.skips, [key]: false } })),
    changePlan: (plan: PlanId) => patchMember((m) => ({ ...m, plan })),
    cancel: () => patchMember((m) => ({ ...m, status: 'cancelled' })),
    resume: () => patchMember((m) => ({ ...m, status: 'active' })),
    updateDetails: (d: Partial<Details>) => patchMember((m) => ({ ...m, details: { ...m.details, ...d } })),
    updatePayment: (last4: string) => patchMember((m) => ({ ...m, payment: { method: 'card', last4 } })),
    reset: () => setState(initial),
  }), [patchMember]);

  return { state, ...actions };
}

type Store = ReturnType<typeof useDemoStore>;
const DemoCtx = createContext<Store | null>(null);

export function DemoProvider({ children }: { children: ReactNode }) {
  const store = useDemoStore();
  return <DemoCtx.Provider value={store}>{children}</DemoCtx.Provider>;
}

export function useDemo() {
  const ctx = useContext(DemoCtx);
  if (!ctx) throw new Error('useDemo outside provider');
  return ctx;
}

/** What the December box actually cost at checkout. Later address changes only affect boxes not yet paid. */
export function paidQuote(m: Member) {
  return quote(m.paidPlan, m.paidProvince ?? m.details.province);
}

/** Signed in with a subscription record (active or cancelled). */
export function useMember() {
  const { state } = useDemo();
  return state.signedIn ? state.member : null;
}
