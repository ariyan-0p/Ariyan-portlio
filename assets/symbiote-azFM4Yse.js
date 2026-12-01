import{W as $,b as j,j as O,V as X,c as I,e as V,f as D,S as L,C as Y,P as U,I as Z,M as Q}from"./three.module-DedyzJIW.js";import{N as H,G as J}from"./glsl-C_cvawaf.js";function K(n,c=1e-4){c=Math.max(c,Number.EPSILON);const f={},r=n.getIndex(),M=n.getAttribute("position"),z=r?r.count:M.count;let p=0;const g=Object.keys(n.attributes),A={},v={},h=[],b=["getX","getY","getZ","getW"],E=["setX","setY","setZ","setW"];for(let l=0,m=g.length;l<m;l++){const s=g[l],i=n.attributes[s];A[s]=new i.constructor(new i.array.constructor(i.count*i.itemSize),i.itemSize,i.normalized);const d=n.morphAttributes[s];d&&(v[s]||(v[s]=[]),d.forEach((u,t)=>{const o=new u.array.constructor(u.count*u.itemSize);v[s][t]=new u.constructor(o,u.itemSize,u.normalized)}))}const e=c*.5,q=Math.log10(1/c),F=Math.pow(10,q),N=e*F;for(let l=0;l<z;l++){const m=r?r.getX(l):l;let s="";for(let i=0,d=g.length;i<d;i++){const u=g[i],t=n.getAttribute(u),o=t.itemSize;for(let a=0;a<o;a++)s+=`${Math.trunc(t[b[a]](m)*F+N)},`}if(s in f)h.push(f[s]);else{for(let i=0,d=g.length;i<d;i++){const u=g[i],t=n.getAttribute(u),o=n.morphAttributes[u],a=t.itemSize,P=A[u],B=v[u];for(let S=0;S<a;S++){const C=b[S],x=E[S];if(P[x](p,t[C](m)),o)for(let y=0,R=o.length;y<R;y++)B[y][x](p,o[y][C](m))}}f[s]=p,h.push(p),p++}}const T=n.clone();for(const l in n.attributes){const m=A[l];if(T.setAttribute(l,new m.constructor(m.array.slice(0,p*m.itemSize),m.itemSize,m.normalized)),l in v)for(let s=0;s<v[l].length;s++){const i=v[l][s];T.morphAttributes[l][s]=new i.constructor(i.array.slice(0,p*i.itemSize),i.itemSize,i.normalized)}}return T.setIndex(h),T}const ee=`
uniform float uTime;
uniform float uAmp;
uniform float uSpike;
uniform float uPain;
uniform float uBurst;
varying vec3 vN;
varying vec3 vV;
${H}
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
}`,te=`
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
}`;function oe(n){const c=new j({vertexShader:ee,fragmentShader:te,transparent:!0,uniforms:{uTime:{value:0},uAmp:{value:.22},uSpike:{value:.55},uPain:{value:0},uBurst:{value:0},uAlpha:{value:1},uRim:{value:new O("#ff4d1f")}}}),f=K(new Z(1,n?30:48).deleteAttribute("normal").deleteAttribute("uv"));return{mesh:new V(f,c),mat:c}}const ne="void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",ie=`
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
${H}
${J}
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
}`,ae=(n,c,f)=>Math.min(f,Math.max(c,n)),k=(n,c,f)=>{const r=ae((f-n)/(c-n),0,1);return r*r*(3-2*r)};function le(n,{mobile:c=!1,onPhase:f}={}){let r;try{r=new $({canvas:n,alpha:!0,antialias:!0,powerPreference:"high-performance"})}catch{return null}const M=Math.min(window.devicePixelRatio||1,c?1.25:1.5);r.setPixelRatio(M),r.setClearColor(0,0),r.autoClear=!1;const z=new j({vertexShader:ne,fragmentShader:ie,transparent:!0,depthTest:!1,depthWrite:!1,uniforms:{uRes:{value:new I(1,1)},uTime:{value:0},uFlood:{value:0},uRecede:{value:0},uRing:{value:0},uFade:{value:0},uBump:{value:1},uHole:{value:new I},uPoke:{value:new X(0,0,9)},uRim:{value:new O("#ff4d1f")}}}),p=new V(new D(2,2),z);p.frustumCulled=!1;const g=new L;g.add(p);const A=new Y,v=new L,h=new U(30,1,.1,50);h.position.z=7;const{mesh:b,mat:E}=oe(c);v.add(b);const e={w:1,h:1,H:1,hole:new I,R:.16,pT:0,p:0,time:0,pain:0,hover:!1,poke:9,phase:-1,visible:!0,dead:!1,raf:0,last:0,released:0,relT:0},q=()=>{const t=n.clientWidth||1,o=n.clientHeight||1;e.w=t,e.h=o,r.setSize(t,o,!1),h.aspect=t/o,h.updateProjectionMatrix(),e.H=2*h.position.z*Math.tan(Q.degToRad(h.fov/2));const a=t/o;a>1?e.hole.set(a*.5*.42,-.02):e.hole.set(0,-.12),e.R=a>1?.15:.13;const P=z.uniforms;P.uRes.value.set(t*M,o*M),P.uBump.value=.08*o*M,P.uHole.value.copy(e.hole)};q();const F=new ResizeObserver(q);F.observe(n);const N=t=>{const o=n.getBoundingClientRect();return new I(((t.clientX-o.left)/o.width-.5)*(o.width/o.height),.5-(t.clientY-o.top)/o.height)},T=t=>e.p>.86&&e.relT===0&&t.distanceTo(e.hole)<e.R*1.7,l=t=>{t.pointerType==="mouse"&&(e.hover=T(N(t)))},m=()=>{e.hover=!1},s=t=>{const o=N(t);T(o)&&(e.pain=1,e.poke=0,z.uniforms.uPoke.value.set(o.x,o.y,0),navigator.vibrate&&navigator.vibrate([30,40,60]))};n.addEventListener("pointermove",l,{passive:!0}),n.addEventListener("pointerleave",m),n.addEventListener("pointerdown",s);const i=new IntersectionObserver(([t])=>{e.visible=t.isIntersecting,e.visible&&!e.dead&&!e.raf&&(e.last=0,e.raf=requestAnimationFrame(u))});i.observe(n);let d=null;function u(t){if(e.raf=0,e.dead||!e.visible)return;const o=Math.min((t-(e.last||t))/1e3,.05);e.last=t,e.time+=o,e.p+=(e.pT-e.p)*(1-Math.exp(-o*6));const a=e.p,P=.06*k(0,.05,a)+.94*k(.05,.36,a),B=k(.46,.54,a)*(1-k(.78,.88,a)),S=k(.52,.8,a),C=k(.8,.87,a),x=k(.78,.9,a),y=a<.2?0:a<.46?1:a<.8?2:3;y!==e.phase&&(e.phase=y,f&&f(y)),e.hover&&(e.pain=Math.max(e.pain,.75)),e.pain*=Math.exp(-o*2.2),e.poke+=o;const R=z.uniforms;if(R.uTime.value=e.time,R.uFlood.value=P,R.uRecede.value=S,R.uRing.value=B,R.uFade.value=C,R.uPoke.value.z=e.poke,d){const w=B*7+e.pain*3;d.style.transform=w>.05?`translate3d(${(Math.random()-.5)*w}px, ${(Math.random()-.5)*w}px, 0)`:""}if(r.clear(),(C<1||e.poke<2||B>0)&&r.render(g,A),e.released+=(e.relT-e.released)*(1-Math.exp(-o*14)),x*(1-e.released)>.001){const w=E.uniforms;w.uTime.value=e.time,w.uPain.value=e.pain,w.uAlpha.value=x*(1-e.released),w.uSpike.value=.55+(1-x)*1.2,w.uAmp.value=.22+(1-x)*.35;const _=e.R*e.H*(.35+.65*x)*(1-e.pain*.12);b.scale.setScalar(_);const G=(Math.random()-.5)*e.pain*.06,W=(Math.random()-.5)*e.pain*.06;b.position.set(e.hole.x*e.H+G,e.hole.y*e.H+W,0),b.rotation.y+=o*(.35+e.pain*2.5),b.rotation.x=Math.sin(e.time*.3)*.35,r.render(v,h)}e.raf=requestAnimationFrame(u)}return e.raf=requestAnimationFrame(u),{setProgress(t){e.pT=t},setShakeTarget(t){d=t},setReleased(t){e.relT=t?1:0,t&&(e.released=1)},cage(){const t=n.getBoundingClientRect(),o=t.width/t.height;return{x:t.left+(e.hole.x/o+.5)*t.width,y:t.top+(.5-e.hole.y)*t.height,r:e.R*t.height}},destroy(){e.dead=!0,cancelAnimationFrame(e.raf),i.disconnect(),F.disconnect(),n.removeEventListener("pointermove",l),n.removeEventListener("pointerleave",m),n.removeEventListener("pointerdown",s),p.geometry.dispose(),z.dispose(),b.geometry.dispose(),E.dispose(),r.dispose()}}}export{le as createSymbiote,oe as makeBlob};
