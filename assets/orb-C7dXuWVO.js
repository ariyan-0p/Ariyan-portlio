import{W as R,S as W,P as H,b as X,C as Y,I as $,f as D,M as Z}from"./three.module-DgLZ_2LH.js";function B(a,y=1e-4){y=Math.max(y,Number.EPSILON);const P={},v=a.getIndex(),q=a.getAttribute("position"),m=v?v.count:q.count;let u=0;const z=Object.keys(a.attributes),p={},l={},N=[],b=["getX","getY","getZ","getW"],d=["setX","setY","setZ","setW"];for(let s=0,i=z.length;s<i;s++){const t=z[s],e=a.attributes[t];p[t]=new e.constructor(new e.array.constructor(e.count*e.itemSize),e.itemSize,e.normalized);const o=a.morphAttributes[t];o&&(l[t]||(l[t]=[]),o.forEach((r,x)=>{const h=new r.array.constructor(r.count*r.itemSize);l[t][x]=new r.constructor(h,r.itemSize,r.normalized)}))}const T=y*.5,S=Math.log10(1/y),f=Math.pow(10,S),C=T*f;for(let s=0;s<m;s++){const i=v?v.getX(s):s;let t="";for(let e=0,o=z.length;e<o;e++){const r=z[e],x=a.getAttribute(r),h=x.itemSize;for(let w=0;w<h;w++)t+=`${Math.trunc(x[b[w]](i)*f+C)},`}if(t in P)N.push(P[t]);else{for(let e=0,o=z.length;e<o;e++){const r=z[e],x=a.getAttribute(r),h=a.morphAttributes[r],w=x.itemSize,F=p[r],E=l[r];for(let A=0;A<w;A++){const n=b[A],g=d[A];if(F[g](u,x[n](i)),h)for(let M=0,L=h.length;M<L;M++)E[M][g](u,h[M][n](i))}}P[t]=u,N.push(u),u++}}const c=a.clone();for(const s in a.attributes){const i=p[s];if(c.setAttribute(s,new i.constructor(i.array.slice(0,u*i.itemSize),i.itemSize,i.normalized)),s in l)for(let t=0;t<l[s].length;t++){const e=l[s][t];c.morphAttributes[s][t]=new e.constructor(e.array.slice(0,u*e.itemSize),e.itemSize,e.normalized)}}return c.setIndex(N),c}const K=`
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
}`,U=`
uniform float uTime;
uniform float uAmp;
uniform float uFreq;
uniform float uTwist;
uniform float uSpike;
varying vec3 vN;
varying vec3 vV;
${K}
float field(vec3 n) {
  float a = snoise(n * uFreq + vec3(0.0, uTime * 0.22, uTime * 0.13));
  float b = snoise(n * uFreq * 2.1 - vec3(uTime * 0.18)) * 0.18;
  float s = pow(abs(snoise(n * 3.4 + vec3(uTime * 0.09))), 3.0) * uSpike;
  return (a + b) * uAmp + s;
}
vec3 twist(vec3 p) {
  float a = p.y * uTwist;
  float c = cos(a);
  float s = sin(a);
  return vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z);
}
vec3 shape(vec3 n) { return twist(n * (1.0 + field(n))); }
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
}`,J=`
precision highp float;
uniform vec3 uLime;
uniform float uAlpha;
uniform float uGlow;
varying vec3 vN;
varying vec3 vV;
// the studio the chrome reflects (view space, so the lights stay put while the blob turns)
vec3 env(vec3 r) {
  float y = r.y;
  vec3 c = mix(vec3(0.015, 0.017, 0.02), vec3(0.3, 0.32, 0.36), smoothstep(-0.7, 0.7, y));
  c += vec3(1.0) * exp(-pow((y - 0.6) * 8.0, 2.0)) * 1.5;                                         // long top softbox
  c += vec3(0.85, 0.9, 1.0) * exp(-pow((r.x + 0.72) * 6.5, 2.0)) * smoothstep(-0.3, 0.5, y) * 0.9;  // left strip light
  c += uLime * exp(-pow(length(r.xy - vec2(0.72, -0.38)) * 2.3, 2.0)) * 1.9;                        // lime kicker, low right
  c += vec3(0.5, 0.55, 0.65) * exp(-pow((y + 0.12) * 13.0, 2.0)) * 0.4;                              // horizon line
  return c;
}
void main() {
  vec3 n = normalize(vN);
  vec3 v = normalize(vV);
  vec3 col = env(reflect(v, n));
  float fr = pow(1.0 - max(dot(n, -v), 0.0), 2.6);
  col += uLime * fr * 0.6 * uGlow;
  col *= 0.9 + 0.1 * cos(6.2831 * (fr * 0.8 + vec3(0.0, 0.33, 0.67)));   // a faint oil-slick sheen at the edges
  col = col / (1.0 + col * 0.55);
  gl_FragColor = vec4(pow(col, vec3(0.92)), uAlpha);
}`,I={top:{x:.72,y:-.44,s:.3,amp:.14,freq:.9,twist:0,spike:0,glow:1},work:{x:.8,y:-.62,s:.2,amp:.18,freq:1.1,twist:.5,spike:0,glow:1.2},capabilities:{x:.8,y:-.62,s:.22,amp:.05,freq:1,twist:.2,spike:.26,glow:1},process:{x:.74,y:.5,s:.26,amp:.12,freq:.8,twist:1.6,spike:0,glow:.8},log:{x:-.2,y:.22,s:.17,amp:.26,freq:1.2,twist:0,spike:0,glow:1.3},contact:{x:.62,y:.58,s:.3,amp:.16,freq:1,twist:.4,spike:.05,glow:.6}},Q={log:{...I.log,x:.68,y:-.72,s:.24},contact:{...I.contact,x:.6,y:.7,s:.3}},ee=["x","y","s","amp","freq","twist","spike","glow"];function oe(a,{mobile:y=!1,still:P=!1}={}){let v;try{v=new R({canvas:a,alpha:!0,antialias:!0,powerPreference:"high-performance"})}catch{return null}v.setPixelRatio(Math.min(window.devicePixelRatio||1,2)),v.setClearColor(0,0);const q=new W,m=new H(30,1,.1,50);m.position.z=7;const u=new X({vertexShader:U,fragmentShader:J,transparent:!0,uniforms:{uTime:{value:0},uAmp:{value:.2},uFreq:{value:1.2},uTwist:{value:0},uSpike:{value:0},uGlow:{value:1},uAlpha:{value:0},uLime:{value:new Y("#c6ff3d")}}}),z=B(new $(1,y?28:48).deleteAttribute("normal").deleteAttribute("uv")),p=new D(z,u);q.add(p);const l=y?{...I,...Q}:I,N=Math.max(...Object.values(l).map(n=>n.s));let b=1,d=1,T=1,S=1,f=1;const C=()=>{T=window.innerWidth||1,S=window.innerHeight||1,m.aspect=T/S,d=2*m.position.z*Math.tan(Z.degToRad(m.fov/2)),b=d*m.aspect;const n=N*Math.min(b,d)*.5/d*S*1.55;f=Math.ceil(n*2+16),v.setSize(f,f,!0)};C(),window.addEventListener("resize",C);const c={...l.top};let s=l.top,i=0,t=0,e=0;const o={x:0,y:0,tx:0,ty:0},r=n=>{o.tx=n.clientX/window.innerWidth-.5,o.ty=n.clientY/window.innerHeight-.5};y||window.addEventListener("pointermove",r,{passive:!0});let x=0,h=performance.now(),w=0,F=0,E=!1;const A=n=>{x=requestAnimationFrame(A);const g=Math.min(.05,(n-h)/1e3);h=n;const M=1-Math.exp(-g*2.6);if(ee.forEach(_=>{c[_]+=(s[_]-c[_])*M}),i+=(t-i)*(1-Math.exp(-g*3)),e*=Math.exp(-g*4),o.x+=(o.tx-o.x)*M,o.y+=(o.ty-o.y)*M,i<.004){E||(u.uniforms.uAlpha.value=0,v.render(q,m),E=!0);return}E=!1,w+=g*(P?.15:1),F+=g*(P?.05:.32+Math.min(Math.abs(e)*.025,1.6));const L=c.s*Math.min(b,d)*.5;p.scale.setScalar(L),p.position.set(c.x*b*.5+o.x*.25,c.y*d*.5-o.y*.2,0);const V=(p.position.x/b+.5)*T,G=(.5-p.position.y/d)*S,j=Math.round(V-f/2),O=Math.round(G-f/2);m.setViewOffset(T,S,j,O,f,f),a.style.transform=`translate3d(${j}px, ${O}px, 0)`,p.rotation.set(Math.sin(w*.3)*.35+o.y*.5,F+o.x*.6,Math.sin(w*.21)*.15);const k=u.uniforms;k.uTime.value=w,k.uAmp.value=c.amp+Math.min(Math.abs(e)*.006,.22),k.uFreq.value=c.freq,k.uTwist.value=c.twist,k.uSpike.value=c.spike,k.uGlow.value=c.glow,k.uAlpha.value=i,v.render(q,m)};return x=requestAnimationFrame(A),{go(n){l[n]&&(s=l[n])},show(n){t=n?1:0},kick(n){e=n},destroy(){cancelAnimationFrame(x),window.removeEventListener("resize",C),window.removeEventListener("pointermove",r),p.geometry.dispose(),u.dispose(),v.dispose()}}}export{I as ORB_STATES,oe as createOrb};
