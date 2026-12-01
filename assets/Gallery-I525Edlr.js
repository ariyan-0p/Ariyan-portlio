import{r as R,i as xe,P as w,S as re,a as ye,p as we,j as n,g as be}from"./index-DbxwNlv-.js";import{W as Me,S as ie,b as le,c as N,e as ce,f as U,C as Re,P as Te,T as je,g as _e,L as Se,E as Ce,h as Ge,G as Ae,B as Be,a as Ee,d as ke,i as ze,j as Ne,M as Pe,R as De}from"./three.module-DedyzJIW.js";import{N as Fe,G as Le}from"./glsl-C_cvawaf.js";const W=15,Y=7.8,F=6.4,ue=F*.625,Ie=`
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
}`,Ve=`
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
}`,Oe=`
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uBump;
uniform vec3 uRim;
uniform float uGoo;   // 0 until the escaped specimen bursts in here
${Fe}
${Le}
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
}`,P=s=>new Ne(s),qe=s=>s<.5?4*s*s*s:1-Math.pow(-2*s+2,3)/2,D=(s,T,g)=>Math.min(g,Math.max(T,s));function He(s,T,{onActive:g,onHover:b,onOpen:M,mobile:x}){let h;try{h=new Me({canvas:s,antialias:!x,alpha:!1,powerPreference:"high-performance"})}catch{return null}const S=Math.min(window.devicePixelRatio||1,x?1.25:1.75);h.setPixelRatio(S),h.setClearColor(789515,1);const C=new ie;h.autoClear=!1;const f=new le({vertexShader:"void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",fragmentShader:Oe,transparent:!0,depthTest:!1,depthWrite:!1,uniforms:{uRes:{value:new N(1,1)},uTime:{value:0},uBump:{value:1},uRim:{value:P("#ff4d1f")},uGoo:{value:0}}}),l=new ce(new U(2,2),f);l.frustumCulled=!1;const u=new ie;u.add(l);const j=new Re;let v=window.__symbiote?1:0;const G=t=>{v=t.detail?1:v};window.addEventListener("symbiote:goo",G);const y=new Te(50,1,.1,160),_=T.length,fe=new je,p=T.map((t,o)=>{const a=fe.load(t.shot,()=>{a.userData.ready=!0});a.colorSpace=_e,a.anisotropy=4;const c=new le({vertexShader:Ie,fragmentShader:Ve,transparent:!0,depthWrite:!1,uniforms:{uTex:{value:a},uVel:{value:0},uTime:{value:0},uHover:{value:0},uOpacity:{value:1},uMouse:{value:new N(.5,.5)},uAccent:{value:P(t.accent)},uInk:{value:P("#0c0c0b")},uBone:{value:P("#ece8e0")}}}),m=new ce(new U(F,ue,28,18),c),i=new Se(new Ce(new U(F+.3,ue+.3)),new Ge({color:15526112,transparent:!0,opacity:.5})),d=new Ae;return d.add(m,i),d.position.set((o%2?1:-1)*3.5+Math.sin(o*1.7)*.7,Math.cos(o*1.3)*1.1,-o*W),d.rotation.set(Math.cos(o*.9)*.05,Math.sin(o*2.1)*.24,Math.sin(o*1.4)*.05),d.userData.bx=d.position.x,d.userData.ry=d.rotation.y,C.add(d),{group:d,mesh:m,mat:c,frame:i,hover:0,hoverT:0,mouse:new N(.5,.5)}}),L=x?500:1100,A=new Float32Array(L*3);for(let t=0;t<L;t++)A[t*3]=(Math.random()-.5)*36,A[t*3+1]=(Math.random()-.5)*20,A[t*3+2]=14-Math.random()*(_*W+30);const B=new Be;B.setAttribute("position",new Ee(A,3));const I=new ke(B,new ze({color:16731423,size:1.8,transparent:!0,opacity:.8,depthWrite:!1,sizeAttenuation:!1}));C.add(I);const e={progress:0,z:Y,x:0,y:0,vel:0,active:-1,dead:!1,raf:0,visible:!0,last:0,mx:0,my:0,mxs:0,mys:0,hovered:-1,w:1,h:1,dist:Y,xf:.55,init:!1,gov:{sum:0,n:0,level:0}},$=new De,X=new N,V=()=>{const t=s.clientWidth,o=s.clientHeight;if(!t||!o)return;e.w=t,e.h=o,h.setSize(t,o,!1);const a=h.getPixelRatio();f.uniforms.uRes.value.set(t*a,o*a),f.uniforms.uBump.value=.08*o*a,y.aspect=t/o,y.fov=t/o<1?70:50,y.updateProjectionMatrix();const c=t/o;e.dist=c<1?Math.min(15,F/.86/(2*Math.tan(Pe.degToRad(35))*c)):Y,e.xf=c<1?1:.55;const m=c<1?.28:1;p.forEach(i=>{i.group.position.x=i.group.userData.bx*m,i.group.rotation.y=i.group.userData.ry*(c<1?.45:1)}),e.init||(e.z=e.dist,e.init=!0)};V();const J=new ResizeObserver(V);J.observe(s);const Q=(t,o)=>{const a=s.getBoundingClientRect();X.set((t-a.left)/a.width*2-1,-((o-a.top)/a.height)*2+1),$.setFromCamera(X,y);const m=$.intersectObjects(p.map(i=>i.mesh),!1).find(i=>p.findIndex(d=>d.mesh===i.object)>=0&&i.distance<24);return m?{i:p.findIndex(i=>i.mesh===m.object),uv:m.uv}:null},Z=t=>{const o=s.getBoundingClientRect();e.mx=(t.clientX-o.left)/o.width*2-1,e.my=(t.clientY-o.top)/o.height*2-1;const a=Q(t.clientX,t.clientY),c=a?a.i:-1;c!==e.hovered&&(e.hovered=c,b&&b(c)),p.forEach((m,i)=>{m.hoverT=i===c?1:0}),a&&p[a.i].mouse.copy(a.uv)},K=()=>{e.hovered=-1,p.forEach(t=>{t.hoverT=0}),b&&b(-1)},ee=t=>{const o=Q(t.clientX,t.clientY);o?M&&M(o.i):x&&e.active>=0&&M&&M(e.active)};x||(s.addEventListener("pointermove",Z,{passive:!0}),s.addEventListener("pointerleave",K)),s.addEventListener("click",ee);const te=new IntersectionObserver(([t])=>{e.visible=t.isIntersecting,e.visible&&!e.dead&&!e.raf&&(e.last=0,e.raf=requestAnimationFrame(O))});te.observe(s);const he=performance.now();function O(t){if(e.raf=0,e.dead||!e.visible)return;const o=Math.min((t-(e.last||t))/1e3,.1);e.last=t;const a=r=>1-Math.exp(-r*o),c=(t-he)/1e3;if(o>0){const r=e.gov;if(r.sum+=o,r.n+=1,r.n>=45){const k=r.sum/r.n;r.sum=0,r.n=0,k>.03&&r.level<2&&(r.level+=1,r.level===1?(h.setPixelRatio(1),V()):B.setDrawRange(0,Math.floor(L*.4)))}}const m=D(e.progress,0,1)*(_-1),i=Math.min(Math.floor(m),_-2),d=_===1?0:m-i,q=qe(D(d,0,1)),oe=_===1?0:i+q,E=p[i].group.position,ae=p[Math.min(i+1,_-1)].group.position,me=-oe*W+e.dist,de=(E.x+(ae.x-E.x)*q)*e.xf,ve=(E.y+(ae.y-E.y)*q)*.7,pe=e.z;e.z+=(me-e.z)*a(5.5),e.x+=(de-e.x)*a(4),e.y+=(ve-e.y)*a(4);const ge=(pe-e.z)/Math.max(o,.001),se=x?.4:1.3;e.vel+=(D(ge*.045,-se,se)-e.vel)*a(8),e.mxs+=(e.mx-e.mxs)*a(3),e.mys+=(e.my-e.mys)*a(3),y.position.set(e.x+e.mxs*.7,e.y-e.mys*.45,e.z),y.rotation.set(-e.mys*.05,-e.mxs*.09,-e.mxs*.015+e.vel*.02);const H=Math.round(oe);H!==e.active&&(e.active=H,g&&g(H)),p.forEach((r,k)=>{r.hover+=(r.hoverT-r.hover)*a(8);const z=r.mat.uniforms;z.uVel.value=e.vel,z.uTime.value=c,z.uHover.value=r.hover,z.uMouse.value.lerp(r.mouse,a(14));const ne=y.position.z-r.group.position.z;r.frame.material.opacity=D(1-Math.abs(ne-e.dist)/34,0,.6)*(ne<1.5?0:1),r.group.position.y=Math.cos(k*1.3)*1.1+Math.sin(c*.6+k)*.08}),I.material.size=1.7+Math.min(1,Math.abs(e.vel))*1.2,h.clear(),f.uniforms.uTime.value=c,f.uniforms.uGoo.value+=(v-f.uniforms.uGoo.value)*a(1.4),h.render(u,j),h.render(C,y),e.raf=requestAnimationFrame(O)}return e.raf=requestAnimationFrame(O),{setProgress(t){e.progress=t},destroy(){e.dead=!0,cancelAnimationFrame(e.raf),te.disconnect(),J.disconnect(),s.removeEventListener("pointermove",Z),s.removeEventListener("pointerleave",K),s.removeEventListener("click",ee),p.forEach(t=>{t.mesh.geometry.dispose(),t.mat.uniforms.uTex.value.dispose(),t.mat.dispose(),t.frame.geometry.dispose(),t.frame.material.dispose()}),B.dispose(),I.material.dispose(),l.geometry.dispose(),f.dispose(),window.removeEventListener("symbiote:goo",G),h.dispose()}}}function $e({onOpen:s,onFallback:T}){const g=R.useRef(null),b=R.useRef(null),M=R.useRef(null),[x,h]=R.useState(0),S=xe();R.useEffect(()=>{const l=S?w.map(v=>({...v,shot:v.thumb})):w,u=He(b.current,l,{mobile:S,onActive:h,onOpen:v=>s(w[v].slug)});if(!u){T();return}M.current=u;const j=re.create({trigger:g.current,start:"top top",end:"bottom bottom",onUpdate:v=>u.setProgress(v.progress)});return()=>{j.kill(),u.destroy(),M.current=null}},[]),R.useEffect(()=>{if(!ye())return;const l=we(g.current,g.current.querySelector(".gal__stage")),u=requestAnimationFrame(()=>re.refresh());return()=>{cancelAnimationFrame(u),l()}},[]);const C=R.useCallback(l=>{const u=g.current,j=be(),v=u.offsetHeight-window.innerHeight,G=u.getBoundingClientRect().top+window.scrollY+l/(w.length-1)*v;j?j.scrollTo(G,{duration:1.8,easing:y=>1-Math.pow(1-y,4)}):window.scrollTo({top:G,behavior:"smooth"})},[]),f=w[x]||w[0];return n.jsx("div",{ref:g,className:"gal",style:{height:`${w.length*85+100}vh`},children:n.jsxs("div",{className:"gal__stage",children:[n.jsx("canvas",{ref:b,className:"gal__canvas","aria-hidden":"true"}),n.jsxs("div",{className:"gal__hud",children:[n.jsxs("div",{className:"gal__top",children:[n.jsx("span",{children:S?"Scroll to fly · tap a plane to open":"Scroll to fly · click a plane to open"}),n.jsxs("span",{className:"gal__count",children:[n.jsx("b",{children:String(x+1).padStart(2,"0")})," / ",String(w.length).padStart(2,"0")]})]}),n.jsx("ol",{className:"gal__ticks","aria-label":"Jump to project",children:w.map((l,u)=>n.jsx("li",{children:n.jsxs("button",{className:u===x?"is-on":"",onClick:()=>C(u),"aria-label":`Go to ${l.title}`,children:[n.jsx("span",{children:l.id}),n.jsx("i",{})]})},l.slug))}),n.jsxs("div",{className:"gal__info",style:{"--accent":f.accent},children:[n.jsxs("div",{className:"gal__cat",children:[n.jsx("i",{}),f.category," — ",f.year]}),n.jsx("h3",{className:"gal__title",children:n.jsx("span",{children:f.title})}),n.jsx("div",{className:"gal__row",children:n.jsxs("button",{className:"btn btn--solid",onClick:()=>s(f.slug),children:[n.jsx("span",{children:"Open case"}),n.jsx("i",{children:"↗"})]})})]},f.slug)]}),n.jsx("ul",{className:"sr-only",children:w.map(l=>n.jsx("li",{children:n.jsxs("a",{href:l.link,target:"_blank",rel:"noopener noreferrer",children:[l.title," — ",l.category]})},l.slug))})]})})}export{$e as default};
