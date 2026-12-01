import { useEffect, useRef, useState } from 'react';
import { ScrollTrigger, isTouch, isIOS, pinStage, reduceMotion } from '../lib/scroll';

// Section 2: a symbiote gets into the site. Scroll and it floods the whole screen, sonic rings (its
// weakness: vibration) beat it back into one spot, and it stays trapped there. Touch it and it hurts.
const COPY = [
  { tag: 'incident 0x0B', h: 'Something got into the code.', s: 'Keep scrolling.' },
  { tag: 'symbiote.exe — spreading', h: 'It’s taking over.', s: 'It feeds on everything on screen.' },
  { tag: 'sonic pulse — 4.2 kHz', h: 'Its weakness: vibration.', s: 'Hit it with sound.' },
  { tag: 'specimen 01 — contained', h: 'Contained.', s: isTouch() ? 'Tap it. It hates vibrations.' : 'Touch it. It hates vibrations.' },
];

export default function Symbiote() {
  const wrap = useRef(null);
  const stage = useRef(null);
  const shake = useRef(null);
  const canvas = useRef(null);
  const [phase, setPhase] = useState(0);
  const [failed, setFailed] = useState(false);
  const [breach, setBreach] = useState(false);

  useEffect(() => {
    let dead = false;
    let api = null;
    let st = null;
    const escape = (out) => {
      api.setReleased(out);
      setBreach(out);
      // the companion may load after this fires, so the news is also left on window
      window.__symbiote = out ? api.cage() : null;
      window.dispatchEvent(new CustomEvent(out ? 'symbiote:escape' : 'symbiote:return', { detail: window.__symbiote }));
    };
    import('../lib/symbiote').then(({ createSymbiote }) => {
      if (dead || !canvas.current) return;
      api = createSymbiote(canvas.current, { mobile: isTouch(), onPhase: setPhase });
      if (!api) { setFailed(true); return; }
      if (!reduceMotion()) api.setShakeTarget(shake.current);
      st = ScrollTrigger.create({
        trigger: wrap.current,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => api.setProgress(self.progress),
        // scroll past it and it breaks out of the cage and follows you (see Companion)
        onLeave: () => escape(true),
        onEnterBack: () => escape(false),
      });
      api.setProgress(st.progress);
      if (window.scrollY > st.end) escape(true); // the page opened further down (reload, link)
    });
    return () => { dead = true; if (st) st.kill(); if (api) api.destroy(); };
  }, []);

  useEffect(() => (isIOS() ? pinStage(wrap.current, stage.current) : undefined), []);

  const c = COPY[failed ? 3 : phase];
  return (
    <section id="symbiote" ref={wrap} className={`sym is-p${failed ? 3 : phase}${breach ? ' is-breach' : ''}`} aria-label="Symbiote">
      <div ref={stage} className="sym__stage">
        <div ref={shake} className="sym__shake">
          <canvas ref={canvas} className="sym__canvas" aria-hidden="true" />
          <div className="sym__cage" aria-hidden="true"><i /><i /><b>{breach ? 'breach — it got out' : 'specimen 01'}</b></div>
          <div className="sym__copy" key={phase}>
            <span className="sym__tag"><span className="dot" />{c.tag}</span>
            <h2 className="sym__h">{c.h}</h2>
            <p className="sym__s">{c.s}</p>
          </div>
          <div className="sym__meter" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /><i /></div>
        </div>
      </div>
    </section>
  );
}
