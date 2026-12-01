import * as THREE from 'three';
import { NOISE, GOO } from './glsl';

// Fly-through gallery. Every project is a plane in a long corridor; scroll moves the camera
// down it. Far planes are dithered posters in the project's accent colour and resolve to the
// real screenshot as you approach. Scroll velocity bends the planes and splits the colour
// channels; hovering bulges the plane under the cursor.

const GAP = 15; // distance between planes
const DIST = 7.8; // camera rest distance in front of a plane
const W = 6.4;
const H = W * 0.625;

const VERT = /* glsl */ `
uniform float uVel;
uniform float uTime;
uniform float uHover;
uniform vec2 uMouse;
varying vec2 vUv;
varying float vDepth;
void main() {
  vUv = uv;
  vec3 p = position;
  float bend = sin(uv.x * 3.14159);
  p.z += bend * uVel * -1.1;
  p.y += sin(uv.x * 6.0 + uTime * 2.0) * uVel * 0.14;
  float d = distance(uv, uMouse);
  p.z += uHover * smoothstep(0.5, 0.0, d) * 0.55;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uTex;
uniform float uVel;
uniform float uHover;
uniform float uOpacity;
uniform vec2 uMouse;
uniform vec3 uAccent;
uniform vec3 uInk;
uniform vec3 uBone;
varying vec2 vUv;
varying float vDepth;

float bayer2(vec2 a){ a = floor(a); return fract(a.x / 2. + a.y * a.y * .75); }
float bayer4(vec2 a){ return bayer2(.5 * a) * .25 + bayer2(a); }
float bayer8(vec2 a){ return bayer4(.5 * a) * .25 + bayer2(a); }

void main() {
  vec2 uv = vUv;
  vec2 dir = uv - uMouse;
  float d = length(dir * vec2(1.6, 1.0));
  uv -= dir * uHover * smoothstep(0.38, 0.0, d) * 0.2;

  float s = uVel * 0.014;
  vec3 col = vec3(texture2D(uTex, uv + vec2(s, 0.)).r, texture2D(uTex, uv).g, texture2D(uTex, uv - vec2(s, 0.)).b);

  // far = dithered duotone poster, near = real colour
  float near = 1.0 - smoothstep(10.0, 26.0, vDepth);
  float lum = dot(col, vec3(.299, .587, .114));
  vec2 cell = floor(gl_FragCoord.xy / 3.0);
  float tone = lum + (bayer8(cell) - .5) * .7;
  vec3 dith = tone < .3 ? uInk : (tone < .6 ? uAccent : uBone);
  col = mix(dith, col, near);

  float fade = (1.0 - smoothstep(42.0, 64.0, vDepth)) * smoothstep(0.4, 2.4, vDepth);
  gl_FragColor = vec4(col, uOpacity * fade);
}`;

// Behind the planes: a running fight. White web strands spread from the top-left corner, black symbiote
// goo reaches in from the bottom-right; every few seconds a strand is fired at the goo and it recoils,
// and where the goo gets through, the web tears.
const FIGHT_FRAG = /* glsl */ `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uBump;
uniform vec3 uRim;
uniform float uGoo;   // 0 until the escaped specimen bursts in here
${NOISE}
${GOO}
float seg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float asp = uRes.x / uRes.y;
  vec2 p = (uv - 0.5) * vec2(asp, 1.0);
  float t = uTime;
  float px = 1.0 / uRes.y;

  // the rhythm of the fight: they push each other back and forth, and a strand is fired every 4.5s
  float cyc = fract(t / 4.5);
  float hit = cyc > 0.16 ? exp(-(cyc - 0.16) * 6.0) : 0.0;
  float push = 0.5 + 0.5 * sin(t * 0.37);

  // ── web ──
  vec2 A = vec2(-asp * 0.5 - 0.04, 0.56);
  vec2 q = p - A;
  float r = length(q);
  float ang = atan(q.y, q.x);
  float a = ang / 0.11;
  float sag = 0.014 * sin(fract(a) * 3.14159);
  float dSpoke = abs(fract(a) - 0.5) * 0.11 * r;
  float dThread = abs(fract((r + sag) / 0.075) - 0.5) * 0.075;
  float web = max(1.0 - smoothstep(px * 0.5, px * 1.4, dSpoke), (1.0 - smoothstep(px * 0.4, px * 1.2, dThread)) * 0.75);
  float webR = 0.7 + 0.45 * (1.0 - push) + hit * 0.12;
  web *= smoothstep(webR, webR - 0.18, r) * smoothstep(0.02, 0.1, r);

  // ── goo ──
  vec2 B = vec2(asp * 0.5 + 0.04, -0.56);
  float gooR = mix(-0.7, 0.5 + 0.4 * push - hit * 0.22, uGoo);
  vec4 g = vec4(0.0);
  if (length(p - B) < gooR + 0.62) {   // the goo can't reach further than this: skip the noise elsewhere
    vec2 w = p + vec2(snoise(vec3(p * 1.4, t * 0.12)), snoise(vec3(p * 1.4 + 5.2, t * 0.12))) * 0.06;
    float d = length(w - B);
    float ga = atan(w.y - B.y, w.x - B.x);
    float n1 = fbm(vec3(w * 1.8, t * 0.15));
    float fing = 1.0 - abs(snoise(vec3(ga * 2.6, d * 1.2 - t * 0.2, t * 0.21)));
    float c = gooR - d + n1 * 0.14 + pow(fing, 5.0) * 0.32 * smoothstep(0.1, 0.6, d);
    float h = smoothstep(0.0, 0.18, c) * (0.75 + n1 * 0.3);
    g = shadeGoo(c, h, uRim, uBump);
  }

  web *= 1.0 - g.a;   // torn where the goo is

  // the fired strand: shoots out from the web's centre to the goo's edge, then fades
  vec2 T = B + normalize(A - B) * (gooR + 0.05);
  float shot = cyc < 0.16 ? cyc / 0.16 : 1.0;
  float sl = (1.0 - smoothstep(px * 0.6, px * 2.2, seg(p, A, mix(A, T, shot)))) * (1.0 - smoothstep(0.16, 0.5, cyc));
  // the impact flash where it lands
  float fl = exp(-pow(length(p - T) / 0.05, 2.0)) * hit;

  vec3 col = g.rgb * g.a * 0.9;
  float al = g.a * 0.9;
  float wl = clamp(web * 0.32 + sl * 0.9, 0.0, 1.0);
  col = col * (1.0 - wl) + vec3(0.93, 0.91, 0.86) * wl;
  al = max(al, wl);
  col += uRim * fl * 0.8;
  al = max(al, fl * 0.8);
  gl_FragColor = vec4(col / max(al, 1e-4), al);
}`;

const hex = (h) => new THREE.Color(h);
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function createGallery(canvas, items, { onActive, onHover, onOpen, mobile }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, alpha: false, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.75);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x0c0c0b, 1);

  const scene = new THREE.Scene();
  renderer.autoClear = false;
  // the fight in the background: a full-screen pass drawn before the planes
  const fightMat = new THREE.ShaderMaterial({
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: FIGHT_FRAG,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: { uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uBump: { value: 1 }, uRim: { value: hex('#ff4d1f') }, uGoo: { value: 0 } },
  });
  const fightQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), fightMat);
  fightQuad.frustumCulled = false;
  const fightScene = new THREE.Scene();
  fightScene.add(fightQuad);
  const fightCam = new THREE.Camera();
  // the escaped specimen bursts in here and its goo joins the fight (see Companion)
  let gooT = window.__symbiote ? 1 : 0;
  const onGoo = (e) => { gooT = e.detail ? 1 : gooT; };
  window.addEventListener('symbiote:goo', onGoo);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 160);
  const N = items.length;

  // ── planes ──
  const loader = new THREE.TextureLoader();
  const planes = items.map((it, i) => {
    const tex = loader.load(it.shot, () => { tex.userData.ready = true; });
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTex: { value: tex }, uVel: { value: 0 }, uTime: { value: 0 }, uHover: { value: 0 }, uOpacity: { value: 1 },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) }, uAccent: { value: hex(it.accent) },
        uInk: { value: hex('#0c0c0b') }, uBone: { value: hex('#ece8e0') },
      },
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(W, H, 28, 18), mat);
    const frame = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.PlaneGeometry(W + 0.3, H + 0.3)),
      new THREE.LineBasicMaterial({ color: 0xece8e0, transparent: true, opacity: 0.5 }),
    );
    const group = new THREE.Group();
    group.add(mesh, frame);
    group.position.set((i % 2 ? 1 : -1) * 3.5 + Math.sin(i * 1.7) * 0.7, Math.cos(i * 1.3) * 1.1, -i * GAP);
    group.rotation.set(Math.cos(i * 0.9) * 0.05, Math.sin(i * 2.1) * 0.24, Math.sin(i * 1.4) * 0.05);
    group.userData.bx = group.position.x;
    group.userData.ry = group.rotation.y;
    scene.add(group);
    return { group, mesh, mat, frame, hover: 0, hoverT: 0, mouse: new THREE.Vector2(0.5, 0.5) };
  });

  // ── dust ──
  const COUNT = mobile ? 500 : 1100;
  const pos = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 36;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 20;
    pos[i * 3 + 2] = 14 - Math.random() * (N * GAP + 30);
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xff4d1f, size: 1.8, transparent: true, opacity: 0.8, depthWrite: false, sizeAttenuation: false }));
  scene.add(dust);

  // ── state ──
  const st = {
    progress: 0, z: DIST, x: 0, y: 0, vel: 0, active: -1, dead: false, raf: 0, visible: true, last: 0,
    mx: 0, my: 0, mxs: 0, mys: 0, hovered: -1, w: 1, h: 1, dist: DIST, xf: 0.55, init: false,
    gov: { sum: 0, n: 0, level: 0 },
  };
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    st.w = w; st.h = h;
    renderer.setSize(w, h, false);
    const pr = renderer.getPixelRatio();
    fightMat.uniforms.uRes.value.set(w * pr, h * pr);
    fightMat.uniforms.uBump.value = 0.08 * h * pr;
    camera.aspect = w / h;
    // keep the plane comfortably framed on tall (mobile) viewports
    camera.fov = w / h < 1 ? 70 : 50;
    camera.updateProjectionMatrix();
    // portrait screens: pull back so a whole plane fits, and stop sliding it off-centre
    const asp = w / h;
    st.dist = asp < 1 ? Math.min(15, W / 0.86 / (2 * Math.tan(THREE.MathUtils.degToRad(35)) * asp)) : DIST;
    st.xf = asp < 1 ? 1 : 0.55;
    const xs = asp < 1 ? 0.28 : 1;
    planes.forEach((p) => { p.group.position.x = p.group.userData.bx * xs; p.group.rotation.y = p.group.userData.ry * (asp < 1 ? 0.45 : 1); });
    if (!st.init) { st.z = st.dist; st.init = true; }
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  const pick = (clientX, clientY) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(planes.map((p) => p.mesh), false);
    const hit = hits.find((h) => planes.findIndex((p) => p.mesh === h.object) >= 0 && h.distance < 24);
    return hit ? { i: planes.findIndex((p) => p.mesh === hit.object), uv: hit.uv } : null;
  };

  const onMove = (e) => {
    const r = canvas.getBoundingClientRect();
    st.mx = ((e.clientX - r.left) / r.width) * 2 - 1;
    st.my = ((e.clientY - r.top) / r.height) * 2 - 1;
    const h = pick(e.clientX, e.clientY);
    const idx = h ? h.i : -1;
    if (idx !== st.hovered) {
      st.hovered = idx;
      onHover && onHover(idx);
    }
    planes.forEach((p, i) => { p.hoverT = i === idx ? 1 : 0; });
    if (h) planes[h.i].mouse.copy(h.uv);
  };
  const onLeave = () => {
    st.hovered = -1;
    planes.forEach((p) => { p.hoverT = 0; });
    onHover && onHover(-1);
  };
  const onClick = (e) => {
    const h = pick(e.clientX, e.clientY);
    if (h) onOpen && onOpen(h.i);
    else if (mobile && st.active >= 0) onOpen && onOpen(st.active);
  };
  if (!mobile) {
    canvas.addEventListener('pointermove', onMove, { passive: true });
    canvas.addEventListener('pointerleave', onLeave);
  }
  canvas.addEventListener('click', onClick);

  const io = new IntersectionObserver(([e]) => {
    st.visible = e.isIntersecting;
    if (st.visible && !st.dead && !st.raf) { st.last = 0; st.raf = requestAnimationFrame(frame); }
  });
  io.observe(canvas);

  const t0 = performance.now();
  function frame(now) {
    st.raf = 0;
    if (st.dead || !st.visible) return;
    const dt = Math.min((now - (st.last || now)) / 1000, 0.1);
    st.last = now;
    const k = (r) => 1 - Math.exp(-r * dt);
    const t = (now - t0) / 1000;
    if (dt > 0) {
      const g = st.gov;
      g.sum += dt; g.n += 1;
      if (g.n >= 45) {
        const avg = g.sum / g.n;
        g.sum = 0; g.n = 0;
        if (avg > 0.03 && g.level < 2) {
          g.level += 1;
          if (g.level === 1) { renderer.setPixelRatio(1); resize(); }
          else dustGeo.setDrawRange(0, Math.floor(COUNT * 0.4));
        }
      }
    }

    // progress → fractional index with a dwell on every plane
    const f = clamp(st.progress, 0, 1) * (N - 1);
    const base = Math.min(Math.floor(f), N - 2);
    const frac = N === 1 ? 0 : f - base;
    const e = ease(clamp(frac, 0, 1));
    const g = N === 1 ? 0 : base + e;
    const a = planes[base].group.position;
    const b = planes[Math.min(base + 1, N - 1)].group.position;
    const tz = -g * GAP + st.dist;
    const tx = (a.x + (b.x - a.x) * e) * st.xf;
    const ty = (a.y + (b.y - a.y) * e) * 0.7;

    const prevZ = st.z;
    st.z += (tz - st.z) * k(5.5);
    st.x += (tx - st.x) * k(4);
    st.y += (ty - st.y) * k(4);
    const instVel = (prevZ - st.z) / Math.max(dt, 0.001); // units / s, + when flying forward
    const vmax = mobile ? 0.4 : 1.3;
    st.vel += (clamp(instVel * 0.045, -vmax, vmax) - st.vel) * k(8);

    st.mxs += (st.mx - st.mxs) * k(3);
    st.mys += (st.my - st.mys) * k(3);
    camera.position.set(st.x + st.mxs * 0.7, st.y - st.mys * 0.45, st.z);
    camera.rotation.set(-st.mys * 0.05, -st.mxs * 0.09, -st.mxs * 0.015 + st.vel * 0.02);

    const idx = Math.round(g);
    if (idx !== st.active) { st.active = idx; onActive && onActive(idx); }

    planes.forEach((p, i) => {
      p.hover += (p.hoverT - p.hover) * k(8);
      const u = p.mat.uniforms;
      u.uVel.value = st.vel;
      u.uTime.value = t;
      u.uHover.value = p.hover;
      u.uMouse.value.lerp(p.mouse, k(14));
      const depth = camera.position.z - p.group.position.z;
      p.frame.material.opacity = clamp(1 - Math.abs(depth - st.dist) / 34, 0, 0.6) * (depth < 1.5 ? 0 : 1);
      // gentle float
      p.group.position.y = Math.cos(i * 1.3) * 1.1 + Math.sin(t * 0.6 + i) * 0.08;
    });

    dust.material.size = 1.7 + Math.min(1, Math.abs(st.vel)) * 1.2;
    renderer.clear();
    fightMat.uniforms.uTime.value = t;
    fightMat.uniforms.uGoo.value += (gooT - fightMat.uniforms.uGoo.value) * k(1.4);
    renderer.render(fightScene, fightCam);
    renderer.render(scene, camera);
    st.raf = requestAnimationFrame(frame);
  }
  st.raf = requestAnimationFrame(frame);

  return {
    setProgress(p) { st.progress = p; },
    destroy() {
      st.dead = true;
      cancelAnimationFrame(st.raf);
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('click', onClick);
      planes.forEach((p) => {
        p.mesh.geometry.dispose(); p.mat.uniforms.uTex.value.dispose(); p.mat.dispose();
        p.frame.geometry.dispose(); p.frame.material.dispose();
      });
      dustGeo.dispose(); dust.material.dispose();
      fightQuad.geometry.dispose(); fightMat.dispose();
      window.removeEventListener('symbiote:goo', onGoo);
      renderer.dispose();
    },
  };
}
