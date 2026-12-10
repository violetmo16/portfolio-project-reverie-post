import { useRef } from 'react';
import { SCENES, PINNED } from './scenes';
import { useScrollScenes } from './useScrollScenes';
import LeadForm from './LeadForm';
import MusicToggle from './MusicToggle';
import { mainSite } from './mainSite';

export default function Landing() {
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLElement>(null);
  const { active, loaded, goTo } = useScrollScenes(track, stage, form);

  const toForm = () => {
    goTo(SCENES.length);
    window.setTimeout(() => document.getElementById('l-first')?.focus({ preventScroll: true }), 900);
  };

  return (
    <>
      <a className="lp-skip" href="#next-steps">Skip to the form</a>
      <main>
        <div className="lp-track" ref={track} style={{ ['--pinned' as string]: PINNED }}>
          <div className="lp-stage" ref={stage}>
            <a className="logo lp-logo" href={mainSite()}>The Reverie Post</a>

            {SCENES.map((s, i) => (
              <div key={s.id} className="lp-scene" data-scene={s.id} style={{ zIndex: i + 1, ['--focus' as string]: s.focus }} aria-hidden="true">
                <div className="lp-plane">
                  {s.layers.map((l, j) => (
                    <div key={l.file} className="lp-layer" data-depth={l.depth}>
                      {i < loaded && <img src={l.file} alt="" decoding="async" draggable={false} />}
                      {l.fx === 'fire' && <span className="lp-fire" />}
                      {l.fx === 'stars' && <span className="lp-stars" />}
                    </div>
                  ))}
                </div>
                <div className="lp-shade" data-shade />
              </div>
            ))}

            {SCENES.map((s, i) => (
              <section key={s.id} className={`hero-panel lp-card lp-card--${s.card}${s.cardMobile ? ` lp-card--m-${s.cardMobile}` : ''}`} data-card={s.id} aria-labelledby={`h-${s.id}`} style={{ zIndex: 20 }}>
                {i === 0
                  ? <h1 id={`h-${s.id}`} className="h1">{s.title}</h1>
                  : <h2 id={`h-${s.id}`} className="h1 lp-h">{s.title}</h2>}
                <p className="body-l">{s.text}</p>
                {i === SCENES.length - 1 && (
                  <div className="lp-ctas">
                    <button type="button" className="btn btn--primary" onClick={toForm}>Begin my next chapter</button>
                    <a className="btn btn--secondary" href={mainSite()}>Explore The Reverie Post</a>
                  </div>
                )}
              </section>
            ))}

            <div className="lp-endfade" data-endfade aria-hidden="true" />

            <div className="lp-hint" data-hint aria-hidden="true">
              <span className="lp-hint__mouse">
                <svg width="18" height="26" viewBox="0 0 18 26" fill="none"><rect x="1" y="1" width="16" height="24" rx="8" stroke="currentColor" strokeWidth="1.5" /><circle className="lp-hint__dot" cx="9" cy="8" r="2" fill="currentColor" /></svg>
                <span>Scroll to begin</span>
              </span>
              {/* Touch screens: a fingertip sliding up, and "Swipe" instead of "Scroll". */}
              <span className="lp-hint__touch">
                <svg width="18" height="26" viewBox="0 0 18 26" fill="none"><path d="M9 3v13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.45" /><path d="m5 7 4-4 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /><circle className="lp-hint__tip" cx="9" cy="20" r="4" stroke="currentColor" strokeWidth="1.5" /></svg>
                <span>Swipe up to begin</span>
              </span>
            </div>
          </div>
        </div>

        <MusicToggle />

        <nav className={`lp-dots${active === SCENES.length ? ' is-form' : ''}`} aria-label="Story progress">
          {[...SCENES.map((s) => s.title), 'Leave your details'].map((label, i) => (
            <button key={label} type="button" className={`lp-dot${active === i ? ' is-active' : ''}`} aria-label={label} aria-current={active === i ? 'step' : undefined} onClick={() => goTo(i)} />
          ))}
        </nav>

        <LeadForm ref={form} />
      </main>
      <footer className="lp-footer">
        <p>The Reverie Post is a portfolio prototype. No real subscriptions, payments or emails. Music: “The Wandering Knight” by kaazoom via <a href="https://pixabay.com/music/modern-classical-the-wandering-knight-medieval-fantasy-music-501485/" target="_blank" rel="noopener noreferrer">Pixabay</a>.</p>
        <a href={mainSite()}>Visit the full demo site</a>
      </footer>
    </>
  );
}
