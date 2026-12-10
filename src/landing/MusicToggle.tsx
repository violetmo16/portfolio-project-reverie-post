import { useEffect, useRef, useState } from 'react';

/** Optional background music for the landing page only. Off by default, never autoplays,
 *  and the file is not downloaded until a visitor turns it on. */
const SRC = '/landing/music/the-wandering-knight.mp3';
const VOLUME = 0.35;
const FADE_MS = 900;

export default function MusicToggle() {
  const audio = useRef<HTMLAudioElement | null>(null);
  const fade = useRef(0);
  const [on, setOn] = useState(false);
  const [failed, setFailed] = useState(false);

  const fadeTo = (a: HTMLAudioElement, to: number, done?: () => void) => {
    cancelAnimationFrame(fade.current);
    const from = a.volume, start = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / FADE_MS);
      a.volume = from + (to - from) * p;
      if (p < 1) fade.current = requestAnimationFrame(step); else done?.();
    };
    fade.current = requestAnimationFrame(step);
  };

  const toggle = () => {
    if (!audio.current) {
      const a = new Audio(SRC);
      a.loop = true;
      a.volume = 0;
      audio.current = a;
    }
    const a = audio.current;
    if (on) {
      setOn(false);
      fadeTo(a, 0, () => a.pause());
      return;
    }
    setOn(true);
    setFailed(false);
    a.play().then(() => fadeTo(a, VOLUME)).catch(() => { setOn(false); setFailed(true); });
  };

  // Pause while the tab is hidden; resume if the visitor had it on. Stop on leaving the page.
  useEffect(() => {
    const onVis = () => {
      const a = audio.current;
      if (!a || !on) return;
      if (document.hidden) a.pause(); else a.play().catch(() => {});
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [on]);
  useEffect(() => () => { cancelAnimationFrame(fade.current); audio.current?.pause(); }, []);

  return (
    <button type="button" className={`lp-music${on ? ' is-on' : ''}`} aria-pressed={on} onClick={toggle}
      title={failed ? 'The music couldn’t be played' : undefined}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" fillOpacity="0.15" />
        {on ? (
          <>
            <path className="lp-music__wave" d="M15.5 9a4 4 0 0 1 0 6" />
            <path className="lp-music__wave lp-music__wave--2" d="M18 6.5a7.5 7.5 0 0 1 0 11" />
          </>
        ) : (
          <path d="m16 9.5 5 5m0-5-5 5" />
        )}
      </svg>
      <span>{on ? 'Music on' : 'Music off'}</span>
    </button>
  );
}
