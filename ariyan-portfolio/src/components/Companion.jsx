import { useEffect, useRef } from 'react';
import { ScrollTrigger, getLenis, isTouch, reduceMotion } from '../lib/scroll';
import { SECTIONS } from '../data';

// The escaped specimen (see lib/companion). It breaks out of the section-2 cage when you scroll past it,
// follows you, bursts in the Projects fly-through (its goo joins the fight there) and reforms after.
export default function Companion() {
  const canvas = useRef(null);

  useEffect(() => {
    if (/[?&]sym=0/.test(window.location.search)) return undefined; // debugging aid: run the page without it
    let dead = false;
    let api = null;
    const triggers = [];
    const off = [];
    const on = (type, fn, target = window) => { target.addEventListener(type, fn); off.push(() => target.removeEventListener(type, fn)); };

    import('../lib/companion').then(({ createCompanion }) => {
      if (dead || !canvas.current) return;
      api = createCompanion(canvas.current, { mobile: isTouch(), still: reduceMotion() });
      if (!api) return;
      const goo = (v) => window.dispatchEvent(new CustomEvent('symbiote:goo', { detail: v }));

      let out = false;
      let section = 'top';
      const apply = () => {
        const inWork = out && section === 'work';
        api.go(section);
        api.burst(inWork);   // in the fly-through it blows apart into the fight behind the planes
        goo(inWork);
      };
      on('symbiote:escape', (e) => { out = true; api.appear(e.detail); api.go('free'); apply(); });
      on('symbiote:return', () => { out = false; api.hide(); goo(false); });
      if (window.__symbiote) { out = true; api.appear(window.__symbiote); }

      SECTIONS.forEach((s) => {
        if (s.id === 'top') return;
        triggers.push(ScrollTrigger.create({
          trigger: `#${s.id}`,
          // the burst waits for the fly-through itself, not the Work heading above it
          start: s.id === 'work' ? 'top -30%' : 'top 55%',
          end: 'bottom 55%',
          onToggle: (self) => {
            if (self.isActive) section = s.id;
            else if (s.id === 'work' && self.direction < 0) section = 'free';   // back up into the marquee
            if (out) apply();
          },
        }));
      });

      const lenis = getLenis();
      if (lenis) {
        const onScroll = (e) => api.kick(e.velocity);
        lenis.on('scroll', onScroll);
        off.push(() => lenis.off('scroll', onScroll));
      }
    });
    return () => {
      dead = true;
      triggers.forEach((t) => t.kill());
      off.forEach((f) => f());
      if (api) api.destroy();
    };
  }, []);

  return <canvas ref={canvas} className="comp" aria-hidden="true" />;
}
