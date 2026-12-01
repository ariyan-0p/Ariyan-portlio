import * as THREE from 'three';
import { makeBlob } from './symbiote';

// The escaped specimen. After section 2 it breaks out of its cage and follows you down the page, changing
// shape and place in each section. In the Projects fly-through it bursts (its goo joins the fight behind the
// planes); after that it pulls itself back together. Touch it anywhere and it hurts.
//
// The canvas is only a box around the blob (not the whole screen) and follows it: the camera still frames the
// full screen, setViewOffset just renders the part of it under the box. Far fewer pixels to draw.

// x/y: fraction of the half screen, s: radius as a fraction of the smaller half side
const STATES = {
  free: { x: 0.74, y: 0.5, s: 0.2, amp: 0.22, spike: 0.55 },
  work: { x: 0.74, y: 0.5, s: 0.2, amp: 0.22, spike: 0.55 },
  capabilities: { x: 0.8, y: -0.62, s: 0.22, amp: 0.12, spike: 0.8 },
  process: { x: 0.74, y: 0.5, s: 0.25, amp: 0.25, spike: 0.35 },
  log: { x: -0.2, y: 0.22, s: 0.17, amp: 0.3, spike: 0.5 },
  contact: { x: 0.62, y: 0.58, s: 0.28, amp: 0.2, spike: 0.6 },
};
// phones: the columns stack, so a few places move to emptier corners
const PHONE = {
  free: { x: 0.62, y: 0.62, s: 0.26, amp: 0.22, spike: 0.55 },
  work: { x: 0.62, y: 0.62, s: 0.26, amp: 0.22, spike: 0.55 },
  log: { ...STATES.log, x: 0.68, y: -0.72, s: 0.24 },
  contact: { ...STATES.contact, x: 0.74, y: 0.56, s: 0.17 },
};
const KEYS = ['x', 'y', 's', 'amp', 'spike'];

export function createCompanion(canvas, { mobile = false, still = false } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); // the canvas is small, so it can be sharp
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.z = 7;
  const { mesh: blob, mat } = makeBlob(mobile);
  scene.add(blob);

  const states = mobile ? { ...STATES, ...PHONE } : STATES;
  const maxS = Math.max(...Object.values(states).map((st) => st.s));

  let W = 1;
  let H = 1;
  let vw = 1;
  let vh = 1;
  let box = 1;
  const resize = () => {
    vw = window.innerWidth || 1;
    vh = window.innerHeight || 1;
    camera.aspect = vw / vh;
    H = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    W = H * camera.aspect;
    const rPx = ((maxS * Math.min(W, H) * 0.5) / H) * vh * 3.4; // room for tendrils, the burst and the wobble
    box = Math.ceil(rPx * 2 + 16);
    renderer.setSize(box, box, true);
  };
  resize();
  window.addEventListener('resize', resize);

  const cur = { ...states.free };
  let target = states.free;
  let alpha = 0;
  let alphaTo = 0;
  let burst = 0;
  let burstTo = 0;
  let vel = 0;
  let pain = 0;
  let hover = false;
  let centre = { x: -999, y: -999, r: 0 };
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };

  // touching it hurts: a hit test against where it is on screen (the canvas itself never takes the pointer)
  const hit = (e) => alpha > 0.5 && burst < 0.3 && Math.hypot(e.clientX - centre.x, e.clientY - centre.y) < centre.r * 1.25;
  const onMove = (e) => {
    if (e.pointerType !== 'mouse') return;
    mouse.tx = e.clientX / vw - 0.5;
    mouse.ty = e.clientY / vh - 0.5;
    hover = hit(e);
  };
  const onDown = (e) => {
    if (!hit(e)) return;
    pain = 1;
    if (navigator.vibrate) navigator.vibrate([30, 40, 60]);
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onDown, { passive: true });

  let raf = 0;
  let last = performance.now();
  let time = 0;
  let spin = 0;
  let drawnHidden = false;
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const k = 1 - Math.exp(-dt * 2.6);
    KEYS.forEach((key) => { cur[key] += (target[key] - cur[key]) * k; });
    alpha += (alphaTo - alpha) * (1 - Math.exp(-dt * (alphaTo ? 6 : 10)));
    // it blows apart fast and pulls itself back together slowly
    burst += (burstTo - burst) * (1 - Math.exp(-dt * (burstTo ? 3.2 : 1.6)));
    vel *= Math.exp(-dt * 4);
    if (hover) pain = Math.max(pain, 0.75);
    pain *= Math.exp(-dt * 2.2);
    mouse.x += (mouse.tx - mouse.x) * k;
    mouse.y += (mouse.ty - mouse.y) * k;

    const vis = alpha * (1 - Math.min(1, burst * 1.25));
    if (vis < 0.004) {
      // nothing to see: draw one empty frame, then stay idle
      if (!drawnHidden) { mat.uniforms.uAlpha.value = 0; renderer.render(scene, camera); drawnHidden = true; }
      centre = { x: -999, y: -999, r: 0 };
      return;
    }
    drawnHidden = false;
    time += dt * (still ? 0.15 : 1);
    spin += dt * (still ? 0.05 : 0.35 + Math.min(Math.abs(vel) * 0.025, 1.6) + pain * 2.5);

    const r = cur.s * Math.min(W, H) * 0.5 * (1 - pain * 0.12);
    blob.scale.setScalar(r);
    const jx = (Math.random() - 0.5) * pain * 0.06;
    const jy = (Math.random() - 0.5) * pain * 0.06;
    blob.position.set(cur.x * W * 0.5 + mouse.x * 0.25 + jx, cur.y * H * 0.5 - mouse.y * 0.2 + jy, 0);
    const cx = (blob.position.x / W + 0.5) * vw;
    const cy = (0.5 - blob.position.y / H) * vh;
    centre = { x: cx, y: cy, r: (r / H) * vh };
    const x0 = Math.round(cx - box / 2);
    const y0 = Math.round(cy - box / 2);
    camera.setViewOffset(vw, vh, x0, y0, box, box);
    canvas.style.transform = `translate3d(${x0}px, ${y0}px, 0)`;
    blob.rotation.set(Math.sin(time * 0.3) * 0.35 + mouse.y * 0.5, spin + mouse.x * 0.6, Math.sin(time * 0.21) * 0.15);

    const u = mat.uniforms;
    u.uTime.value = time;
    u.uAmp.value = cur.amp + Math.min(Math.abs(vel) * 0.006, 0.22);   // scrolling fast makes it ripple
    u.uSpike.value = cur.spike;
    u.uPain.value = pain;
    u.uBurst.value = burst;
    u.uAlpha.value = vis;
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(frame);

  const toState = (px) => {
    const rW = (px.r / vh) * H;
    return { x: (px.x / vw - 0.5) * 2, y: (0.5 - px.y / vh) * 2, s: rW / (Math.min(W, H) * 0.5) };
  };

  return {
    // break out of the cage: start exactly where (and as big as) the caged one is on screen
    appear(from) {
      if (alphaTo === 1) return;
      if (from) Object.assign(cur, toState(from));
      alpha = 1;
      alphaTo = 1;
      pain = 0.8;   // it comes out thrashing
    },
    hide() { alphaTo = 0; alpha = 0; },
    go(name) { if (states[name]) target = states[name]; },
    burst(on) { burstTo = on ? 1 : 0; },
    kick(v) { vel = v; },
    destroy() {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      blob.geometry.dispose();
      mat.dispose();
      renderer.dispose();
    },
  };
}
