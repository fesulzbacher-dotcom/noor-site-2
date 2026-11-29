'use strict';
/* NOOR · Rotas de Luz: globo de satélite ou mesa holográfica, rotas em LED saindo de São Paulo */
(()=>{
const box=document.getElementById('globe');if(!box)return;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const TEX=box.dataset.tex;
function fallback(){box.innerHTML=`<img src="${TEX}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.7">`}
if(!window.THREE){fallback();return}
const T=THREE,deg=Math.PI/180;
const SP={n:'São Paulo',lat:-23.55,lon:-46.63};
const D=[{n:'Paris',lat:48.86,lon:2.35},{n:'Curitiba',lat:-25.43,lon:-49.27},{n:'Nova York',lat:40.71,lon:-74.0},{n:'Florianópolis',lat:-27.6,lon:-48.55},{n:'Israel',lat:32.08,lon:34.78},{n:'Porto Alegre',lat:-30.03,lon:-51.23},{n:'Dubai',lat:25.2,lon:55.27},{n:'Cuiabá',lat:-15.6,lon:-56.1},{n:'Mônaco',lat:43.73,lon:7.42},{n:'Singapura',lat:1.35,lon:103.82}];
const km=(a,b)=>{const p1=a.lat*deg,p2=b.lat*deg,dp=p2-p1,dl=(b.lon-a.lon)*deg;const h=Math.sin(dp/2)**2+Math.cos(p1)*Math.cos(p2)*Math.sin(dl/2)**2;return Math.round(6371*2*Math.asin(Math.sqrt(h))/10)*10};
const fmt=n=>n.toLocaleString('pt-BR');
let renderer;try{renderer=new T.WebGLRenderer({antialias:true,alpha:true})}catch(e){fallback();return}
renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));box.appendChild(renderer.domElement);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.01,100);
const tex=new T.TextureLoader().load(TEX);tex.anisotropy=8;
const cv=document.createElement('canvas');cv.width=cv.height=64;{const c=cv.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,240,205,.95)');g.addColorStop(.18,'rgba(255,214,140,.55)');g.addColorStop(1,'rgba(255,200,120,0)');c.fillStyle=g;c.fillRect(0,0,64,64)}
const glowTex=new T.CanvasTexture(cv);
const sprite=(s,o=1)=>{const m=new T.Sprite(new T.SpriteMaterial({map:glowTex,transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:mode==='globe',opacity:o}));m.scale.set(s,s,1);return m};
const tagEl=document.querySelector('.tag'),tagB=tagEl.querySelector('b'),tagS=tagEl.querySelector('small');
const N=140;
let mode='globe',world=null,routes=[],spGlow,head,cur=-1,phase='idle',t0=0;
// câmera animada
const camS={d:9,tx:0,ty:0,tz:0,rx:0,ry:0},camT={...camS};
let baseD=9;

function v3g(lat,lon,r=1){const p=(90-lat)*deg,t=(lon+180)*deg;return new T.Vector3(-r*Math.sin(p)*Math.cos(t),r*Math.cos(p),r*Math.sin(p)*Math.sin(t))}
function v3p(lat,lon,y=0){return new T.Vector3(lon/180*2,y,-lat/90)}
function build(){
 if(world){scene.remove(world);world.traverse(o=>{if(o.geometry)o.geometry.dispose()})}
 world=new T.Group();scene.add(world);routes=[];
 if(mode==='globe'){
  world.add(new T.Mesh(new T.SphereGeometry(1,128,128),new T.MeshBasicMaterial({map:tex})));
  world.add(new T.Mesh(new T.SphereGeometry(1.035,96,96),new T.ShaderMaterial({transparent:true,side:T.BackSide,blending:T.AdditiveBlending,depthWrite:false,
   vertexShader:'varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
   fragmentShader:'varying vec3 n;void main(){float i=pow(0.72-dot(n,vec3(0,0,1.0)),3.2);gl_FragColor=vec4(1.0,0.82,0.5,1.0)*i*.75;}'})));
 }else{
  const pl=new T.Mesh(new T.PlaneGeometry(4,2),new T.MeshBasicMaterial({map:tex,transparent:true,opacity:.92}));pl.rotation.x=-Math.PI/2;world.add(pl);
  const grid=new T.GridHelper(4,72,0xd9c08a,0xd9c08a);grid.scale.z=.5;grid.position.y=.002;grid.material.transparent=true;grid.material.opacity=.13;grid.material.blending=T.AdditiveBlending;world.add(grid);
  const fr=new T.LineSegments(new T.EdgesGeometry(new T.PlaneGeometry(4,2)),new T.LineBasicMaterial({color:0xffe2a6,transparent:true,opacity:.6}));fr.rotation.x=-Math.PI/2;fr.position.y=.003;world.add(fr);
 }
 const P=mode==='globe'?(p,y)=>v3g(p.lat,p.lon,1.002+(y||0)):(p,y)=>v3p(p.lat,p.lon,.004+(y||0));
 spGlow=sprite(mode==='globe'?.055:.035);spGlow.position.copy(P(SP));world.add(spGlow);
 D.forEach(d=>{
  const pts=[];
  if(mode==='globe'){const a=v3g(SP.lat,SP.lon).normalize(),b=v3g(d.lat,d.lon).normalize(),ang=a.angleTo(b),h=.012+.3*ang/Math.PI;
   for(let i=0;i<=N;i++){const t=i/N,p=a.clone().multiplyScalar(Math.sin((1-t)*ang)/Math.sin(ang)).add(b.clone().multiplyScalar(Math.sin(t*ang)/Math.sin(ang)));p.multiplyScalar(1+h*Math.sin(Math.PI*t));pts.push(p)}}
  else{const a=v3p(SP.lat,SP.lon),b=v3p(d.lat,d.lon),L=a.distanceTo(b),h=.03+L*.38;for(let i=0;i<=N;i++){const t=i/N,p=a.clone().lerp(b,t);p.y=.004+h*Math.sin(Math.PI*t);pts.push(p)}}
  const near=km(SP,d)<2500,rad=mode==='globe'?.0062*(near?.45:1):(near?.0018:.008);
  const base=new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0xd9c08a,transparent:true,opacity:0,depthWrite:false}));world.add(base);
  const lit=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),N,rad,6,false),new T.MeshBasicMaterial({color:0xf2c878,transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false}));lit.geometry.setDrawRange(0,0);world.add(lit);
  const ds=mode==='globe'?(near?.022:.04):(near?.012:.028);const dot=sprite(ds,.4);dot.position.copy(P(d));world.add(dot);
  routes.push({d,pts,base,lit,dot,ds,end:P(d),km:km(SP,d),near});
 });
 head=sprite(mode==='globe'?.065:.04,0);world.add(head);
}
function aim(r){
 // globo: gira até o meio da rota; perto de casa, aproxima a câmera de São Paulo
 if(mode==='globe'){
  const lon=r.near?SP.lon:(SP.lon+r.d.lon)/2,lat=r.near?SP.lat:(SP.lat+r.d.lat)/2*.55;
  camT.ry=Math.PI/2-(lon+180)*deg;camT.rx=lat*deg;camT.d=r.near?1.75:baseD;camT.tx=camT.ty=camT.tz=0;
 }else{
  const a=v3p(SP.lat,SP.lon),b=v3p(r.d.lat,r.d.lon),m=a.clone().lerp(b,.5);
  camT.tx=r.near?a.x:m.x;camT.tz=r.near?a.z:m.z;camT.d=r.near?.85:Math.max(2.1,a.distanceTo(b)*1.55+1.1)*(baseD/7.5);
 }
}
function size(){const w=box.clientWidth,h=box.clientHeight;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
 const tf=Math.tan(16*deg)*2;baseD=Math.max(2/(tf*.72),2/(tf*.86*cam.aspect));if(mode==='plane')baseD=7.5*Math.max(1,.9/cam.aspect);if(cur>=0)aim(routes[cur]);else{camT.d=baseD;camS.d=baseD}}
function next(){cur=(cur+1)%routes.length;const r=routes[cur];aim(r);phase='turn';t0=performance.now();tagEl.classList.remove('on','arrive')}
const pr=new T.Vector3(),cd=new T.Vector3();
function place(v,show){pr.copy(v).applyMatrix4(world.matrixWorld);let front=true;if(mode==='globe'){cd.copy(cam.position).sub(pr);front=pr.clone().normalize().dot(cd.normalize())>0.02}pr.project(cam);
 tagEl.style.left=((pr.x+1)/2*box.clientWidth)+'px';tagEl.style.top=((1-pr.y)/2*box.clientHeight-14)+'px';tagEl.classList.toggle('on',show&&front)}
let vis=true;new IntersectionObserver(e=>{vis=e[0].isIntersecting}).observe(box);
function frame(now){
 requestAnimationFrame(frame);if(!vis)return;
 const k=reduce?1:.04;
 for(const key of ['d','tx','ty','tz','rx']){camS[key]+=(camT[key]-camS[key])*k}
 let dy=camT.ry-camS.ry;dy=Math.atan2(Math.sin(dy),Math.cos(dy));camS.ry+=dy*k;
 if(mode==='globe'){world.rotation.set(camS.rx,camS.ry+Math.sin(now/5200)*.03,0);cam.position.set(0,0,camS.d);cam.lookAt(0,0,0)}
 else{world.rotation.set(0,0,0);const tilt=58*deg;cam.position.set(camS.tx,camS.d*Math.sin(tilt),camS.tz+camS.d*Math.cos(tilt));cam.lookAt(camS.tx,0,camS.tz)}
 world.updateMatrixWorld();
 spGlow.material.opacity=.55+.2*Math.sin(now/260);
 routes.forEach((r,i)=>{if(i!==cur){r.base.material.opacity=Math.max(r.base.material.opacity-.004,r.seen?.18:0);r.dot.material.opacity=r.seen?.5+.25*Math.sin(now/380+i):.3}});
 if(cur>=0){const r=routes[cur],e=now-t0;
  if(phase==='turn'&&e>(reduce?0:1400)){phase='draw';t0=now}
  else if(phase==='draw'){const q=Math.min(1,e/(reduce?1:2300)),ez=q<.5?2*q*q:1-Math.pow(-2*q+2,2)/2,n=Math.max(1,Math.floor(ez*N)),tail=Math.max(0,n-42);
   r.lit.geometry.setDrawRange(tail*36,(n-tail)*36);head.material.opacity=.8;head.position.copy(r.pts[n]);r.base.material.opacity=.38*ez;
   tagB.textContent=fmt(Math.round(r.km*ez/10)*10)+' km';tagS.textContent='São Paulo → '+r.d.n;place(r.pts[n],true);
   if(q>=1){phase='hold';t0=now;r.seen=true;tagEl.classList.add('arrive');tagB.textContent=r.d.n;tagS.textContent=fmt(r.km)+' km desde São Paulo'}}
  else if(phase==='hold'){const q=e/2600;const s0=N-42+Math.floor(Math.min(1,q*1.4)*42);r.lit.geometry.setDrawRange(s0*36,(N-s0)*36);head.material.opacity=Math.max(0,1-q*2);
   const blink=Math.sin(now/110)>0?.85:.2;r.dot.material.opacity=blink;r.dot.scale.setScalar(r.ds*(1.2+.4*Math.abs(Math.sin(now/220))));place(r.end,true);
   if(q>=1){phase='rest';t0=now;r.dot.scale.setScalar(r.ds);r.lit.geometry.setDrawRange(0,0);tagEl.classList.remove('on')}}
  else if(phase==='rest'&&e>400)next();
 }
 renderer.render(scene,cam);
}
build();new ResizeObserver(size).observe(box);size();camS.ry=camT.ry=Math.PI/2-(-20+180)*deg;camS.rx=camT.rx=-.05;
requestAnimationFrame(frame);setTimeout(next,700);
// alternar entre globo e mesa holográfica
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>{if(mode===b.dataset.view)return;mode=b.dataset.view;document.querySelectorAll('[data-view]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
 routes.forEach(r=>r.seen=false);build();size();const r=routes[cur>=0?cur:0];aim(r);Object.assign(camS,camT);if(mode==='plane'){camS.d*=1.6}phase='turn';t0=performance.now();tagEl.classList.remove('on')}));
})();
