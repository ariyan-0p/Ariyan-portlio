import { useEffect, useRef } from 'react';
import { ScrollTrigger, getLenis, isTouch, reduceMotion } from '../lib/scroll';
import { SECTIONS } from '../data';

// The chrome blob that travels with you through the site. It appears once the hero has formed,
// then changes shape and place as each section comes in.
export default function Orb({ ready }) {
  const canvas = useRef(null);
  const api = useRef(null);
  const section = useRef('top');
  const visible = useRef(false); // true once the hero has formed
  const sync = () => { if (api.current) api.current.show(visible.current && !(isTouch() && section.current === 'work')); };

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

  // fade in after the name has formed in the hero
  useEffect(() => {
    if (!ready) return undefined;
    const id = setTimeout(() => {
      visible.current = true;
      sync();
    }, reduceMotion() ? 0 : 3200);
    return () => clearTimeout(id);
  }, [ready]);

  return <canvas ref={canvas} className="orb" aria-hidden="true" />;
}
