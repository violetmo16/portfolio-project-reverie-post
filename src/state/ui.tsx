import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';

interface Toast { id: number; text: string; }
interface UiCtx {
  loginOpen: boolean;
  loginRedirect: string | null;
  openLogin: (redirect?: string) => void;
  closeLogin: () => void;
  toast: (text: string) => void;
}

const Ctx = createContext<UiCtx | null>(null);

export function UiProvider({ children }: { children: ReactNode }) {
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginRedirect, setRedirect] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  const toast = useCallback((text: string) => {
    const id = nextId.current++;
    setToasts((t) => [...t, { id, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  const value: UiCtx = {
    loginOpen,
    loginRedirect,
    openLogin: (redirect) => { setRedirect(redirect ?? null); setLoginOpen(true); },
    closeLogin: () => setLoginOpen(false),
    toast,
  };

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            {t.text}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export function useUi() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useUi outside provider');
  return c;
}
