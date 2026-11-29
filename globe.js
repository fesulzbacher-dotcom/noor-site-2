'use strict';
/* NOOR · Rotas de Luz: holograma (padrão) ou globo, todas as rotas acendendo juntas a partir de São Paulo */
(()=>{
const box=document.getElementById('globe');if(!box)return;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const TEX=box.dataset.tex,tagsEl=document.querySelector('.rotas .tags');
function fallback(){box.innerHTML=`<img src="${TEX}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.6">`}
if(!window.THREE){fallback();return}
const T=THREE,deg=Math.PI/180;
const SP={n:'São Paulo',lat:-23.55,lon:-46.63};
const D=[{n:'Nova York',lat:40.71,lon:-74.0,o:[0,12]},{n:'Paris',lat:48.86,lon:2.35,o:[-14,12]},{n:'Mônaco',lat:43.73,lon:7.42,o:[22,-34]},{n:'Israel',lat:32.08,lon:34.78,o:[-12,12]},{n:'Dubai',lat:25.2,lon:55.27,o:[18,-34]},{n:'Singapura',lat:1.35,lon:103.82,o:[0,12]},
 {n:'Cuiabá',lat:-15.6,lon:-56.1,br:1},{n:'Curitiba',lat:-25.43,lon:-49.27,br:1},{n:'Florianópolis',lat:-27.6,lon:-48.55,br:1},{n:'Porto Alegre',lat:-30.03,lon:-51.23,br:1}];
const km=(a,b)=>{const p1=a.lat*deg,p2=b.lat*deg,dp=p2-p1,dl=(b.lon-a.lon)*deg;const h=Math.sin(dp/2)**2+Math.cos(p1)*Math.cos(p2)*Math.sin(dl/2)**2;return Math.round(6371*2*Math.asin(Math.sqrt(h))/10)*10};
let renderer;try{renderer=new T.WebGLRenderer({antialias:true,alpha:true})}catch(e){fallback();return}
renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));box.appendChild(renderer.domElement);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.01,100);
const tex=new T.TextureLoader().load(TEX);tex.anisotropy=8;
const cv=document.createElement('canvas');cv.width=cv.height=64;{const c=cv.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,244,214,.95)');g.addColorStop(.2,'rgba(255,214,140,.55)');g.addColorStop(1,'rgba(255,200,120,0)');c.fillStyle=g;c.fillRect(0,0,64,64)}
const glowTex=new T.CanvasTexture(cv);
let mode='plane',world=null,routes=[],spDot,t0=0;
const N=120,AMARELO=0xf6c548;
const v3g=(lat,lon,r=1)=>{const p=(90-lat)*deg,t=(lon+180)*deg;return new T.Vector3(-r*Math.sin(p)*Math.cos(t),r*Math.cos(p),r*Math.sin(p)*Math.sin(t))};
const v3p=(lat,lon,y=0)=>new T.Vector3(lon/180*2,y,-lat/90);
const sprite=(s,o)=>{const m=new T.Sprite(new T.SpriteMaterial({map:glowTex,transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:mode==='globe',opacity:o}));m.scale.set(s,s,1);return m};
function build(){
 if(world){scene.remove(world);world.traverse(o=>{if(o.geometry)o.geometry.dispose()})}
 world=new T.Group();scene.add(world);routes=[];
 if(mode==='globe'){
  world.add(new T.Mesh(new T.SphereGeometry(1,160,160),new T.MeshBasicMaterial({map:tex})));
 }else{
  const pl=new T.Mesh(new T.PlaneGeometry(4,2,1,1),new T.MeshBasicMaterial({map:tex}));pl.rotation.x=-Math.PI/2;world.add(pl);
 }
 const P=mode==='globe'?(p,y)=>v3g(p.lat,p.lon,1.003+(y||0)):(p,y)=>v3p(p.lat,p.lon,.003+(y||0));
 spDot=sprite(mode==='globe'?.05:.06,.9);spDot.position.copy(P(SP));world.add(spDot);
 D.forEach((d,i)=>{
  const pts=[];
  if(mode==='globe'){const a=v3g(SP.lat,SP.lon).normalize(),b=v3g(d.lat,d.lon).normalize(),ang=a.angleTo(b),h=.01+.26*ang/Math.PI;
   for(let k=0;k<=N;k++){const t=k/N,p=a.clone().multiplyScalar(Math.sin((1-t)*ang)/Math.sin(ang)).add(b.clone().multiplyScalar(Math.sin(t*ang)/Math.sin(ang)));p.multiplyScalar(1+h*Math.sin(Math.PI*t));pts.push(p)}}
  else{const a=v3p(SP.lat,SP.lon),b=v3p(d.lat,d.lon),L=a.distanceTo(b),h=.01+L*.32;for(let k=0;k<=N;k++){const t=k/N,p=a.clone().lerp(b,t);p.y=.003+h*Math.sin(Math.PI*t);pts.push(p)}}
  const curve=new T.CatmullRomCurve3(pts),rad=mode==='globe'?.0012:.0014,L=curve.getLength();
  const geo=new T.TubeGeometry(curve,N,rad,5,false);
  // fio de LED: tracinhos que acendem e apagam de verdade, sem nada viajando
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   uniforms:{uT:{value:0},uA:{value:0},uN:{value:Math.max(14,Math.round(L*90))},uS:{value:Math.random()*100},uC:{value:new T.Color(AMARELO)}},
   vertexShader:'varying float vU;void main(){vU=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
   fragmentShader:'uniform float uT,uA,uN,uS;uniform vec3 uC;varying float vU;float h(float n){return fract(sin(n)*43758.5453);}void main(){float p=vU*uN;float id=floor(p);float seg=step(.18,fract(p))*step(fract(p),.82);float tick=floor(uT*7.0+h(id+uS)*7.0);float on=step(.42,h(id*1.7+uS+tick*3.1));float wave=.5+.5*sin(uT*2.2-vU*9.0+uS);float a=seg*(.16+.84*on*(.55+.45*wave));gl_FragColor=vec4(uC,a*uA);}'});
  const line=new T.Mesh(geo,mat);world.add(line);
  const pulse=[];
  const dot=sprite(d.br?.02:.03,0);dot.position.copy(P(d));world.add(dot);
  routes.push({d,line,pulse,dot,end:P(d),km:km(SP,d),ph:Math.random(),sp:.1+Math.random()*.06,fl:Math.random()*10});
 });
 tagsEl.innerHTML=routes.filter(r=>!r.d.br).map(r=>`<div class="tg"><b>${r.d.n}</b><small>${r.km.toLocaleString('pt-BR')} KM</small></div>`).join('')+`<div class="tg br"><b>Curitiba · Floripa · Porto Alegre · Cuiabá</b><small>BRASIL</small></div><div class="tg sp"><b>São Paulo</b><small>ORIGEM</small></div>`;
 t0=performance.now();
}
function frame(){
 const w=box.clientWidth,h=box.clientHeight;cam.aspect=w/h;
 if(mode==='globe'){world.rotation.set(.18,Math.PI/2-(-12+180)*deg,0);const tf=Math.tan(15*deg)*2;const d=Math.max(2.3/(tf*.86),2.3/(tf*.9*cam.aspect));cam.position.set(0,0,d);cam.lookAt(0,0,0)}
 else{world.rotation.set(0,0,0);
  const port=cam.aspect<1,cx=port?-.12:.2,cz=port?-.05:-.1,span=port?1.9:3.1,tilt=(port?82:64)*deg,tf=Math.tan(15*deg)*2;
  const d=Math.min(span/(tf*cam.aspect),port?9:2.4/(tf*.66));
  cam.position.set(cx,d*Math.sin(tilt),cz+d*Math.cos(tilt));cam.lookAt(cx,0,cz)}
 cam.updateProjectionMatrix();
}
function size(){const w=box.clientWidth,h=box.clientHeight;renderer.setSize(w,h,true);frame()}
const pr=new T.Vector3(),cd=new T.Vector3();
function place(el,v,dy,dx){pr.copy(v).applyMatrix4(world.matrixWorld);let front=true;if(mode==='globe'){cd.copy(cam.position).sub(pr);front=pr.clone().normalize().dot(cd.normalize())>.05}pr.project(cam);
 const x=(pr.x+1)/2*box.clientWidth+(dx||0),y=(1-pr.y)/2*box.clientHeight-(dy||10);el.style.left=x+'px';el.style.top=y+'px';return front&&x>8&&x<box.clientWidth-8&&y>60&&y<box.clientHeight-60}
let vis=true;new IntersectionObserver(e=>{vis=e[0].isIntersecting}).observe(box);
function loop(now){
 requestAnimationFrame(loop);if(!vis)return;
 const e=(now-t0)/1000;world.updateMatrixWorld();
 spDot.material.opacity=.7+.3*Math.sin(now/300);
 const tags=[...tagsEl.children];let ti=0;
 routes.forEach((r,i)=>{
  const grow=reduce?1:Math.min(1,Math.max(0,(e-.2-i*.05)/1.2));
  r.line.material.uniforms.uA.value=grow;r.line.material.uniforms.uT.value=reduce?0:e;
  r.dot.material.opacity=grow>=1?(.55+.35*Math.abs(Math.sin(now/420+r.fl))):0;
  if(!r.d.br){const el=tags[ti++];const o=r.d.o||[0,12];if(el)el.classList.toggle('on',grow>=1&&place(el,r.end,o[1],o[0]))}
 });
 const brEl=tags[ti],spEl=tags[ti+1];
 if(brEl)brEl.classList.remove('on')
 if(spEl){spEl.classList.toggle('on',place(spEl,spDot.position,14))}
 renderer.render(scene,cam);
}
// LUPA DO BRASIL: as rotas nacionais ampliadas
(()=>{const L0=-62,T0=-9,K=7.4,W=170;const X=l=>(l-L0)*K,Y=a=>(T0-a)*K;
 const lp=document.createElement('div');lp.className='lupa';lp.setAttribute('aria-hidden','true');
 lp.style.backgroundImage=`url(${TEX})`;lp.style.backgroundSize=`${360*K}px ${180*K}px`;lp.style.backgroundPosition=`${-(L0+180)*K}px ${-(90-T0)*K}px`;
 const br=D.filter(d=>d.br).concat([{n:'Rio de Janeiro',lat:-22.91,lon:-43.17,br:1},{n:'Belo Horizonte',lat:-19.92,lon:-43.94,br:1},{n:'Brasília',lat:-15.79,lon:-47.88,br:1}]);
 const sx=X(SP.lon),sy=Y(SP.lat);
 const arc=d=>{const x=X(d.lon),y=Y(d.lat),mx=(sx+x)/2,my=(sy+y)/2,dx=x-sx,dy=y-sy,L=Math.hypot(dx,dy),h=L*.28;return `M${sx.toFixed(1)} ${sy.toFixed(1)} Q${(mx+dy/L*h).toFixed(1)} ${(my-dx/L*h).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`};
 lp.innerHTML=`<svg viewBox="0 0 ${W} ${W}">${br.map((d,i)=>`<path class="b" d="${arc(d)}"/><path class="p" style="--d:${(i*.37).toFixed(2)}s" d="${arc(d)}" pathLength="100"/><circle cx="${X(d.lon).toFixed(1)}" cy="${Y(d.lat).toFixed(1)}" r="1.8"/>`).join('')}<circle class="sp" cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="2.6"/></svg>${br.map(d=>`<span style="left:${(X(d.lon)/W*100).toFixed(1)}%;top:${(Y(d.lat)/W*100).toFixed(1)}%">${d.n.replace('Florianópolis','Floripa')}</span>`).join('')}<b>BRASIL</b>`;
 box.parentNode.appendChild(lp);
 document.addEventListener('click',e=>{if(e.target.closest('[data-view]'))lp.classList.toggle('off',document.querySelector('[data-view="globe"]').getAttribute('aria-pressed')==='true')});
})();
build();new ResizeObserver(size).observe(box);size();requestAnimationFrame(loop);
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>{if(mode===b.dataset.view)return;mode=b.dataset.view;document.querySelectorAll('[data-view]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));build();frame()}));
})();
