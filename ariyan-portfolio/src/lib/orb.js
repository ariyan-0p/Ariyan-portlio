import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// A black symbiote (think Venom) that floats over the site from the second section on. It is one sphere
// pushed around by noise in the vertex shader: slow oily goo plus tendrils that reach out and pull back.
// Each section asks for a different mood and place on screen and the goo eases between them. The wet-black
// look is a hand-made studio environment (sharp softboxes + a faint orange-red under-light) reflected off a
// near-black surface, so there is no texture to load.

const NOISE = /* glsl */ `
vec4 permute(vec4 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + 2.0 * C.xxx;
  vec3 x3 = x0 - 1.0 + 3.0 * C.xxx;
  i = mod(i, 289.0);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 1.0 / 7.0;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}`;

const VERT = /* glsl */ `
uniform float uTime;
uniform float uAmp;
uniform float uFreq;
uniform float uTwist;
uniform float uSpike;
varying vec3 vN;
varying vec3 vV;
${NOISE}
// x: the slow oily body, y: the tendrils (only the peaks of a low-frequency noise, so a few long strands)
vec2 field(vec3 n) {
  float a = snoise(n * uFreq + vec3(0.0, uTime * 0.22, uTime * 0.13));
  float b = snoise(n * uFreq * 2.1 - vec3(uTime * 0.18)) * 0.18;
  float tn = snoise(n * 1.7 + vec3(uTime * 0.09, -uTime * 0.06, uTime * 0.04));
  float reach = 0.65 + 0.35 * sin(uTime * 0.9 + tn * 4.0);
  float t = pow(max(tn - 0.18, 0.0) / 0.82, 2.6) * uSpike * 1.9 * reach;
  return vec2((a + b) * uAmp, t);
}
vec3 twist(vec3 p) {
  float a = p.y * uTwist;
  float c = cos(a);
  float s = sin(a);
  return vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z);
}
vec3 shape(vec3 n) {
  vec2 f = field(n);
  vec3 p = n * (1.0 + f.x + f.y);
  // the strands sway and curl instead of sticking straight out
  vec3 sway = vec3(sin(uTime * 1.3 + n.y * 5.0), sin(uTime * 1.1 + n.z * 5.0 + 1.7), sin(uTime * 1.2 + n.x * 5.0 + 3.1));
  p += sway * f.y * f.y * 0.35;
  return twist(p);
}
void main() {
  vec3 n = normalize(position);
  vec3 t = normalize(cross(n, abs(n.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
  vec3 b = cross(n, t);
  vec3 P = shape(n);
  vec3 Pt = shape(normalize(n + t * 0.012));
  vec3 Pb = shape(normalize(n + b * 0.012));
  vec3 N = normalize(cross(Pt - P, Pb - P));
  if (dot(N, P) < 0.0) N = -N;
  vec4 mv = modelViewMatrix * vec4(P, 1.0);
  vN = normalize(normalMatrix * N);
  vV = mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */ `
precision highp float;
uniform vec3 uRim;
uniform float uAlpha;
uniform float uGlow;
varying vec3 vN;
varying vec3 vV;
// the studio the wet black surface reflects (view space, so the lights stay put while it turns)
vec3 env(vec3 r) {
  float y = r.y;
  vec3 c = vec3(0.004, 0.004, 0.006) + vec3(0.05, 0.055, 0.07) * smoothstep(-0.2, 0.9, y);
  c += vec3(1.0) * exp(-pow((y - 0.55) * 12.0, 2.0)) * 1.9;                                          // sharp top softbox
  c += vec3(0.7, 0.8, 1.0) * exp(-pow((r.x + 0.7) * 9.0, 2.0)) * smoothstep(-0.2, 0.6, y) * 1.1;      // cold strip light
  c += uRim * exp(-pow(length(r.xy - vec2(0.7, -0.45)) * 2.6, 2.0)) * 0.6;                             // faint red under-light
  return c;
}
void main() {
  vec3 n = normalize(vN);
  vec3 v = normalize(vV);
  vec3 col = env(reflect(v, n));
  float fr = pow(1.0 - max(dot(n, -v), 0.0), 3.0);
  col += vec3(0.32, 0.38, 0.5) * fr * 0.55 * uGlow;      // cold sheen on the edges, so it reads on dark sections too
  col = col / (1.0 + col * 0.5);
  gl_FragColor = vec4(col, uAlpha);
}`;

// Where and what the blob is in each section. x/y: fraction of the half screen, s: radius as a fraction of
// the smaller half side.
export const ORB_STATES = {
  top: { x: 0.74, y: -0.52, s: 0.24, amp: 0.2, freq: 1.1, twist: 0, spike: 0.5, glow: 1 },
  work: { x: 0.8, y: -0.62, s: 0.2, amp: 0.2, freq: 1.2, twist: 0.3, spike: 0.45, glow: 1.2 },
  capabilities: { x: 0.8, y: -0.62, s: 0.22, amp: 0.12, freq: 1.0, twist: 0.1, spike: 0.8, glow: 1 },
  process: { x: 0.74, y: 0.5, s: 0.25, amp: 0.25, freq: 0.9, twist: 1.2, spike: 0.35, glow: 1 },
  log: { x: -0.2, y: 0.22, s: 0.17, amp: 0.3, freq: 1.3, twist: 0, spike: 0.5, glow: 1.2 },
  contact: { x: 0.62, y: 0.58, s: 0.28, amp: 0.2, freq: 1.0, twist: 0.4, spike: 0.6, glow: 0.8 },
};
// phones: the columns stack, so a few places move to emptier corners
const PHONE = {
  log: { ...ORB_STATES.log, x: 0.68, y: -0.72, s: 0.24 },
  contact: { ...ORB_STATES.contact, x: 0.74, y: 0.56, s: 0.17 },
};
const KEYS = ['x', 'y', 's', 'amp', 'freq', 'twist', 'spike', 'glow'];

export function createOrb(canvas, { mobile = false, still = false } = {}) {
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

  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    uniforms: {
      uTime: { value: 0 }, uAmp: { value: 0.2 }, uFreq: { value: 1.2 }, uTwist: { value: 0 }, uSpike: { value: 0 },
      uGlow: { value: 1 }, uAlpha: { value: 0 }, uRim: { value: new THREE.Color('#ff4d1f') },
    },
  });
  // shared vertices: each point is shaded once instead of once per triangle that touches it
  const geo = mergeVertices(new THREE.IcosahedronGeometry(1, mobile ? 28 : 48).deleteAttribute('normal').deleteAttribute('uv'));
  const blob = new THREE.Mesh(geo, mat);
  scene.add(blob);

  const states = mobile ? { ...ORB_STATES, ...PHONE } : ORB_STATES;
  const maxS = Math.max(...Object.values(states).map((st) => st.s));

  // The canvas is only a box around the blob (not the whole screen) and follows it: the camera still
  // frames the full screen, setViewOffset just renders the part of it under the box. Far fewer pixels.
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
    const rPx = ((maxS * Math.min(W, H) * 0.5) / H) * vh * 2.9; // room for ripples, tendrils and the scroll wobble
    box = Math.ceil(rPx * 2 + 16);
    renderer.setSize(box, box, true);
  };
  resize();
  window.addEventListener('resize', resize);

  const cur = { ...states.top };
  let target = states.top;
  let alpha = 0;
  let alphaTo = 0;
  let vel = 0;
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  const onMove = (e) => { mouse.tx = e.clientX / window.innerWidth - 0.5; mouse.ty = e.clientY / window.innerHeight - 0.5; };
  if (!mobile) window.addEventListener('pointermove', onMove, { passive: true });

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
    alpha += (alphaTo - alpha) * (1 - Math.exp(-dt * 3));
    vel *= Math.exp(-dt * 4);
    mouse.x += (mouse.tx - mouse.x) * k;
    mouse.y += (mouse.ty - mouse.y) * k;

    if (alpha < 0.004) {
      // fully faded out: draw one empty frame, then stay idle
      if (!drawnHidden) { mat.uniforms.uAlpha.value = 0; renderer.render(scene, camera); drawnHidden = true; }
      return;
    }
    drawnHidden = false;
    time += dt * (still ? 0.15 : 1);
    spin += dt * (still ? 0.05 : 0.32 + Math.min(Math.abs(vel) * 0.025, 1.6));

    const r = cur.s * Math.min(W, H) * 0.5;
    blob.scale.setScalar(r);
    blob.position.set(cur.x * W * 0.5 + mouse.x * 0.25, cur.y * H * 0.5 - mouse.y * 0.2, 0);
    const cx = (blob.position.x / W + 0.5) * vw;
    const cy = (0.5 - blob.position.y / H) * vh;
    const x0 = Math.round(cx - box / 2);
    const y0 = Math.round(cy - box / 2);
    camera.setViewOffset(vw, vh, x0, y0, box, box);
    canvas.style.transform = `translate3d(${x0}px, ${y0}px, 0)`;
    blob.rotation.set(Math.sin(time * 0.3) * 0.35 + mouse.y * 0.5, spin + mouse.x * 0.6, Math.sin(time * 0.21) * 0.15);

    const u = mat.uniforms;
    u.uTime.value = time;
    u.uAmp.value = cur.amp + Math.min(Math.abs(vel) * 0.006, 0.22);   // scrolling fast makes it ripple
    u.uFreq.value = cur.freq;
    u.uTwist.value = cur.twist;
    u.uSpike.value = cur.spike;
    u.uGlow.value = cur.glow;
    u.uAlpha.value = alpha;
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(frame);

  return {
    go(name) { if (states[name]) target = states[name]; },
    show(on) {
      // arriving: it grows out of a speck with its tendrils whipping, then settles into the section's shape
      if (on && alphaTo === 0 && alpha < 0.05) { cur.s = 0.01; cur.amp = 0.6; cur.spike = 1.2; }
      alphaTo = on ? 1 : 0;
    },
    kick(v) { vel = v; },
    destroy() {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      blob.geometry.dispose();
      mat.dispose();
      renderer.dispose();
    },
  };
}
