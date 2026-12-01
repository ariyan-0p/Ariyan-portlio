import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { NOISE, GOO } from './glsl';

// The symbiote scene (section 2). One canvas, two layers:
//  1. a full-screen sheet of wet black goo that floods in from the edges, gets hit by sonic rings
//     (its weakness: vibrations) and is driven back into a single point;
//  2. the contained specimen: a 3D blob of the same goo, trapped in that spot, that writhes in pain
//     when you touch or hover it.
// Everything is driven by setProgress(0..1) from the pinned scroll stage.

// ── the 3D specimen ────────────────────────────────────────────────
const BLOB_VERT = /* glsl */ `
uniform float uTime;
uniform float uAmp;
uniform float uSpike;
uniform float uPain;
uniform float uBurst;
varying vec3 vN;
varying vec3 vV;
${NOISE}
// x: the slow oily body, y: the tendrils (only the peaks of a low-frequency noise: a few long strands)
vec2 field(vec3 n) {
  float sp = 1.0 + uPain * 2.5;
  float a = snoise(n * 1.1 + vec3(0.0, uTime * 0.22 * sp, uTime * 0.13));
  float b = snoise(n * 2.3 - vec3(uTime * 0.18 * sp)) * 0.18;
  float j = snoise(n * 7.0 + vec3(uTime * 9.0)) * 0.08 * uPain;      // pain: a fast shiver all over
  float tn = snoise(n * 1.7 + vec3(uTime * 0.09, -uTime * 0.06, uTime * 0.04));
  float reach = 0.65 + 0.35 * sin(uTime * (0.9 + uPain * 6.0) + tn * 4.0);
  float t = pow(max(tn - 0.18, 0.0) / 0.82, 2.6) * uSpike * 1.9 * reach * (1.0 + uPain * 1.2);
  return vec2((a + b) * uAmp + j, t);
}
vec3 shape(vec3 n) {
  vec2 f = field(n);
  // burst: the body blows outward and every strand shoots out
  float bb = uBurst;
  vec3 p = n * (1.0 + f.x * (1.0 + 2.5 * bb) + f.y * (1.0 + 3.0 * bb) + bb * (0.5 + 0.5 * snoise(n * 3.0 + 4.0)));
  float sw = 1.0 + uPain * 5.0;   // in pain the strands thrash
  vec3 sway = vec3(sin(uTime * 1.3 * sw + n.y * 5.0), sin(uTime * 1.1 * sw + n.z * 5.0 + 1.7), sin(uTime * 1.2 * sw + n.x * 5.0 + 3.1));
  return p + sway * f.y * f.y * 0.35;
}
void main() {
  vec3 n = normalize(position);
  vec3 t = normalize(cross(n, abs(n.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
  vec3 b = cross(n, t);
  vec3 P = shape(n);
  vec3 N = normalize(cross(shape(normalize(n + t * 0.012)) - P, shape(normalize(n + b * 0.012)) - P));
  if (dot(N, P) < 0.0) N = -N;
  vec4 mv = modelViewMatrix * vec4(P, 1.0);
  vN = normalize(normalMatrix * N);
  vV = mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;

const BLOB_FRAG = /* glsl */ `
precision highp float;
uniform vec3 uRim;
uniform float uAlpha;
uniform float uPain;
varying vec3 vN;
varying vec3 vV;
vec3 env(vec3 r) {
  float y = r.y;
  vec3 c = vec3(0.004, 0.004, 0.006) + vec3(0.05, 0.055, 0.07) * smoothstep(-0.2, 0.9, y);
  c += vec3(1.0) * exp(-pow((y - 0.55) * 12.0, 2.0)) * 1.9;
  c += vec3(0.7, 0.8, 1.0) * exp(-pow((r.x + 0.7) * 9.0, 2.0)) * smoothstep(-0.2, 0.6, y) * 1.1;
  c += uRim * exp(-pow(length(r.xy - vec2(0.7, -0.45)) * 2.6, 2.0)) * 0.6;
  return c;
}
void main() {
  vec3 n = normalize(vN);
  vec3 v = normalize(vV);
  vec3 col = env(reflect(v, n));
  float fr = pow(1.0 - max(dot(n, -v), 0.0), 3.0);
  col += vec3(0.32, 0.38, 0.5) * fr * 0.55;
  col += uRim * uPain * (0.18 + fr * 1.1);   // it flushes red-hot when it hurts
  col = col / (1.0 + col * 0.5);
  gl_FragColor = vec4(col, uAlpha);
}`;

export function makeBlob(mobile) {
  const mat = new THREE.ShaderMaterial({
    vertexShader: BLOB_VERT,
    fragmentShader: BLOB_FRAG,
    transparent: true,
    uniforms: {
      uTime: { value: 0 }, uAmp: { value: 0.22 }, uSpike: { value: 0.55 }, uPain: { value: 0 }, uBurst: { value: 0 },
      uAlpha: { value: 1 }, uRim: { value: new THREE.Color('#ff4d1f') },
    },
  });
  // shared vertices: each point is shaded once instead of once per triangle that touches it
  const geo = mergeVertices(new THREE.IcosahedronGeometry(1, mobile ? 30 : 48).deleteAttribute('normal').deleteAttribute('uv'));
  return { mesh: new THREE.Mesh(geo, mat), mat };
}

// ── the full-screen flood ──────────────────────────────────────────
const QUAD_VERT = /* glsl */ `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const FLOOD_FRAG = /* glsl */ `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uFlood;
uniform float uRecede;
uniform float uRing;
uniform float uFade;
uniform float uBump;
uniform vec2 uHole;
uniform vec3 uPoke;
uniform vec3 uRim;
${NOISE}
${GOO}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float asp = uRes.x / uRes.y;
  vec2 p = (uv - 0.5) * vec2(asp, 1.0);
  float t = uTime;
  // warp the space a little so every front is organic, not a straight line
  vec2 q = p + vec2(snoise(vec3(p * 1.3, t * 0.1)), snoise(vec3(p * 1.3 + 7.1, t * 0.1))) * 0.07;
  float n1 = fbm(vec3(q * 1.7, t * 0.12));
  float n2 = snoise(vec3(q * 5.0, t * 0.35));
  // long reaching fingers: ridges of a stretched noise
  float fing = 1.0 - abs(snoise(vec3(q.x * 5.5, q.y * 1.6, t * 0.18)));

  // flood: it creeps in from every edge, fastest from the bottom
  float dEdge = min(min(q.x + asp * 0.5, asp * 0.5 - q.x), 0.5 - q.y);
  float dB = q.y + 0.5;
  float k = 0.14;
  float hh = clamp(0.5 + 0.5 * (dEdge * 1.1 - dB * 0.55) / k, 0.0, 1.0);
  float dw = mix(dEdge * 1.1, dB * 0.55, hh) - k * hh * (1.0 - hh);   // smooth min, no hard corners
  float c = uFlood * 0.8 - dw + n1 * 0.16 + pow(fing, 6.0) * 0.12 * (0.3 + uFlood) + n2 * 0.015 - 0.05;

  // the sonic rings make it shudder and drive it back into one spot
  float r = length(p - uHole);
  float wave = sin(r * 42.0 - t * 16.0);
  c += wave * 0.025 * uRing;
  float back = (1.0 - uRecede) * 1.5 + 0.05 - r + n1 * 0.09 * (1.0 - uRecede);
  c = min(c, back);

  float h = smoothstep(0.0, 0.2, c) * (0.7 + n1 * 0.35 + n2 * 0.06) + wave * 0.02 * uRing;
  vec4 g = shadeGoo(c, h, uRim, uBump);
  g.a *= 1.0 - uFade;

  // sonic rings on top, converging on the spot
  float ring = smoothstep(0.93, 1.0, sin(r * 20.0 + t * 13.0)) * uRing * smoothstep(1.6, 0.12, r);
  // a pulse where you touched it
  float pr = length(p - uPoke.xy);
  float pk = exp(-pow((pr - uPoke.z * 0.55) * 65.0, 2.0)) * exp(-uPoke.z * 2.4);
  float rl = clamp(ring * 0.8 + pk * 0.9, 0.0, 1.0);

  vec3 col = g.rgb * g.a * (1.0 - rl) + mix(uRim, vec3(1.0, 0.85, 0.75), 0.25) * rl;
  float a = max(g.a, rl);
  gl_FragColor = vec4(col / max(a, 1e-4), a);
}`;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const x = clamp((v - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

export function createSymbiote(canvas, { mobile = false, onPhase } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.5);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;

  // flood layer
  const flood = new THREE.ShaderMaterial({
    vertexShader: QUAD_VERT,
    fragmentShader: FLOOD_FRAG,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uFlood: { value: 0 }, uRecede: { value: 0 },
      uRing: { value: 0 }, uFade: { value: 0 }, uBump: { value: 1 }, uHole: { value: new THREE.Vector2() },
      uPoke: { value: new THREE.Vector3(0, 0, 9) }, uRim: { value: new THREE.Color('#ff4d1f') },
    },
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), flood);
  quad.frustumCulled = false;
  const flatScene = new THREE.Scene();
  flatScene.add(quad);
  const flatCam = new THREE.Camera();

  // specimen layer
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.z = 7;
  const { mesh: blob, mat: blobMat } = makeBlob(mobile);
  scene.add(blob);

  const S = {
    w: 1, h: 1, H: 1, hole: new THREE.Vector2(), R: 0.16,
    pT: 0, p: 0, time: 0, pain: 0, painT: 0, hover: false, poke: 9, phase: -1,
    visible: true, dead: false, raf: 0, last: 0, released: 0, relT: 0,
  };

  const resize = () => {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    S.w = w; S.h = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    S.H = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const asp = w / h;
    // where it ends up trapped: right of the copy on wide screens, centred lower on phones
    if (asp > 1) S.hole.set(asp * 0.5 * 0.42, -0.02);
    else S.hole.set(0, -0.12);
    S.R = asp > 1 ? 0.15 : 0.13;
    const u = flood.uniforms;
    u.uRes.value.set(w * dpr, h * dpr);
    u.uBump.value = 0.08 * h * dpr;
    u.uHole.value.copy(S.hole);
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  // touch it and it hurts
  const toP = (e) => {
    const r = canvas.getBoundingClientRect();
    return new THREE.Vector2(((e.clientX - r.left) / r.width - 0.5) * (r.width / r.height), 0.5 - (e.clientY - r.top) / r.height);
  };
  const onBlob = (pt) => S.p > 0.86 && S.relT === 0 && pt.distanceTo(S.hole) < S.R * 1.7;
  const onMove = (e) => { if (e.pointerType === 'mouse') S.hover = onBlob(toP(e)); };
  const onLeave = () => { S.hover = false; };
  const onDown = (e) => {
    const pt = toP(e);
    if (!onBlob(pt)) return;
    S.pain = 1;
    S.poke = 0;
    flood.uniforms.uPoke.value.set(pt.x, pt.y, 0);
    if (navigator.vibrate) navigator.vibrate([30, 40, 60]);
  };
  canvas.addEventListener('pointermove', onMove, { passive: true });
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('pointerdown', onDown);

  const io = new IntersectionObserver(([e]) => {
    S.visible = e.isIntersecting;
    if (S.visible && !S.dead && !S.raf) { S.last = 0; S.raf = requestAnimationFrame(frame); }
  });
  io.observe(canvas);

  let shakeEl = null;
  function frame(now) {
    S.raf = 0;
    if (S.dead || !S.visible) return;
    const dt = Math.min((now - (S.last || now)) / 1000, 0.05);
    S.last = now;
    S.time += dt;
    S.p += (S.pT - S.p) * (1 - Math.exp(-dt * 6));
    const p = S.p;

    // the story, by scroll position
    const fl = 0.06 * smooth(0, 0.05, p) + 0.94 * smooth(0.05, 0.36, p);
    const ring = smooth(0.46, 0.54, p) * (1 - smooth(0.78, 0.88, p));
    const recede = smooth(0.52, 0.8, p);
    const fade = smooth(0.8, 0.87, p);
    const blobIn = smooth(0.78, 0.9, p);
    const phase = p < 0.2 ? 0 : p < 0.46 ? 1 : p < 0.8 ? 2 : 3;
    if (phase !== S.phase) { S.phase = phase; if (onPhase) onPhase(phase); }

    if (S.hover) S.pain = Math.max(S.pain, 0.75);
    S.pain *= Math.exp(-dt * 2.2);
    S.poke += dt;

    const u = flood.uniforms;
    u.uTime.value = S.time;
    u.uFlood.value = fl;
    u.uRecede.value = recede;
    u.uRing.value = ring;
    u.uFade.value = fade;
    u.uPoke.value.z = S.poke;

    // the whole stage shudders while the rings hit, and a little when it is hurt
    if (shakeEl) {
      const amp = ring * 7 + S.pain * 3;
      shakeEl.style.transform = amp > 0.05 ? `translate3d(${(Math.random() - 0.5) * amp}px, ${(Math.random() - 0.5) * amp}px, 0)` : '';
    }

    renderer.clear();
    if (fade < 1 || S.poke < 2 || ring > 0) renderer.render(flatScene, flatCam);

    S.released += (S.relT - S.released) * (1 - Math.exp(-dt * 14));
    if (blobIn * (1 - S.released) > 0.001) {
      const bu = blobMat.uniforms;
      bu.uTime.value = S.time;
      bu.uPain.value = S.pain;
      bu.uAlpha.value = blobIn * (1 - S.released);
      // it bursts out of the last drop with its strands whipping, then settles
      bu.uSpike.value = 0.55 + (1 - blobIn) * 1.2;
      bu.uAmp.value = 0.22 + (1 - blobIn) * 0.35;
      const r = S.R * S.H * (0.35 + 0.65 * blobIn) * (1 - S.pain * 0.12);
      blob.scale.setScalar(r);
      const jx = (Math.random() - 0.5) * S.pain * 0.06;
      const jy = (Math.random() - 0.5) * S.pain * 0.06;
      blob.position.set(S.hole.x * S.H + jx, S.hole.y * S.H + jy, 0);
      blob.rotation.y += dt * (0.35 + S.pain * 2.5);
      blob.rotation.x = Math.sin(S.time * 0.3) * 0.35;
      renderer.render(scene, camera);
    }
    S.raf = requestAnimationFrame(frame);
  }
  S.raf = requestAnimationFrame(frame);

  return {
    setProgress(v) { S.pT = v; },
    setShakeTarget(el) { shakeEl = el; },
    // it escapes: hide the caged one (the companion takes over from the same spot)
    setReleased(on) { S.relT = on ? 1 : 0; if (on) S.released = 1; },
    // where the caged specimen is on screen, in px
    cage() {
      const r = canvas.getBoundingClientRect();
      const asp = r.width / r.height;
      return { x: r.left + (S.hole.x / asp + 0.5) * r.width, y: r.top + (0.5 - S.hole.y) * r.height, r: S.R * r.height };
    },
    destroy() {
      S.dead = true;
      cancelAnimationFrame(S.raf);
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('pointerdown', onDown);
      quad.geometry.dispose(); flood.dispose();
      blob.geometry.dispose(); blobMat.dispose();
      renderer.dispose();
    },
  };
}
