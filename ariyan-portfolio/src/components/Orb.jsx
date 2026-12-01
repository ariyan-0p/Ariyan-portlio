import { useEffect, useRef } from 'react';
import { ScrollTrigger, getLenis, isTouch, reduceMotion } from '../lib/scroll';
import { SECTIONS } from '../data';

// The black symbiote that travels with you through the site. The hero belongs to the particle cloud,
// so it only crawls in once you scroll past the hero, then changes shape and place in each section.
export default function Orb({ ready }) {
  const canvas = useRef(null);
  const api = useRef(null);
  const section = useRef('top');
  const ready_ = useRef(false); // the preloader has finished
  const past = useRef(false);   // scrolled past the hero
  const sync = () => {
    if (api.current) api.current.show(ready_.current && past.current && !(isTouch() && section.current === 'work'));
  };

  useEffect(() => {
    if (/[?&]orb=0/.test(window.location.search)) return undefined; // debugging aid: run the page without it
    let dead = false;
    const touch = isTouch();
    const triggers = [];
    let offScroll = () => {};
    import('../lib/orb').then(({ createOrb }) => {
      if (dead || !canvas.current) return;
      const orb = createOrb(canvas.current, { mobile: touch, still: reduceMotion() });
      if (!orb) return;
      api.current = orb;
      sync();
      const apply = (id) => {
        section.current = id;
        orb.go(id);
        sync(); // phones: the fly-through gallery is already a full 3D scene, so the blob steps aside there
      };
      SECTIONS.forEach((s) => {
        triggers.push(ScrollTrigger.create({
          trigger: `#${s.id}`,
          start: 'top 55%',
          end: 'bottom 55%',
          onToggle: (self) => self.isActive && apply(s.id),
        }));
      });
      triggers.push(ScrollTrigger.create({
        trigger: '#top',
        start: 'bottom 70%',
        onEnter: () => { past.current = true; sync(); },
        onLeaveBack: () => { past.current = false; sync(); },
      }));
      past.current = triggers[triggers.length - 1].progress > 0 || window.scrollY > window.innerHeight * 0.4;
      sync();
      const lenis = getLenis();
      if (lenis) {
        const onScroll = (e) => orb.kick(e.velocity);
        lenis.on('scroll', onScroll);
        offScroll = () => lenis.off('scroll', onScroll);
      }
    });
    return () => {
      dead = true;
      triggers.forEach((t) => t.kill());
      offScroll();
      if (api.current) { api.current.destroy(); api.current = null; }
    };
  }, []);

  useEffect(() => {
    ready_.current = ready;
    sync();
  }, [ready]);

  return <canvas ref={canvas} className="orb" aria-hidden="true" />;
}
