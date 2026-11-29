'use strict';
/* NOOR · camada de tecnologia: abertura de sistema, títulos decodificados, varredura nas imagens, poeira de luz */
(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* 1. Abertura de sistema: o visor liga e monta a marca */
let seen=false;try{seen=sessionStorage.getItem('noor-boot')==='1'}catch(e){}
if(!seen&&!reduce){
 const b=document.createElement('div');b.className='boot';b.setAttribute('aria-hidden','true');
 b.innerHTML=`<svg viewBox="0 0 300 300"><circle class="b1" cx="150" cy="150" r="118"/><circle class="b2" cx="150" cy="150" r="100"/><circle class="b3" cx="150" cy="150" r="84"/><g class="tk"></g></svg><div class="bw">NOOR<small>ATELIER</small></div><div class="bl"><span class="bt">INICIANDO A CAMADA LUZ</span><b class="bp">00</b></div>`;
 document.body.appendChild(b);document.documentElement.style.overflow='hidden';
 let tk='';for(let i=0;i<72;i++){const a=i/72*Math.PI*2,l=i%6===0?10:4;tk+=`<line x1="${150+132*Math.cos(a)}" y1="${150+132*Math.sin(a)}" x2="${150+(132-l)*Math.cos(a)}" y2="${150+(132-l)*Math.sin(a)}"/>`}$('.tk',b).innerHTML=tk;
 const msgs=['INICIANDO A CAMADA LUZ','CALIBRANDO A LENTE','ACENDENDO AS ROTAS','BEM VINDA À NOOR'];let p=0;
 const it=setInterval(()=>{p=Math.min(100,p+3);$('.bp',b).textContent=String(p).padStart(2,'0');$('.bt',b).textContent=msgs[Math.min(3,Math.floor(p/26))];if(p>=100){clearInterval(it);setTimeout(done,350)}},38);
 function done(){b.classList.add('out');document.documentElement.style.overflow='';setTimeout(()=>b.remove(),900);try{sessionStorage.setItem('noor-boot','1')}catch(e){}}
 b.addEventListener('click',()=>{clearInterval(it);done()});
}

/* 2. Títulos que se decodificam ao entrar na tela */
const CH='NOORLUZ·+◇01';
function scramble(el){if(el.dataset.done)return;el.dataset.done=1;const nodes=[];const walk=n=>{n.childNodes.forEach(c=>{if(c.nodeType===3&&c.textContent.trim())nodes.push([c,c.textContent]);else if(c.nodeType===1)walk(c)})};walk(el);
 if(reduce||!nodes.length)return;el.setAttribute('aria-label',el.textContent);const t0=performance.now(),dur=900;
 (function f(now){const k=Math.min(1,(now-t0)/dur);nodes.forEach(([n,txt])=>{const upto=Math.floor(txt.length*k);let out=txt.slice(0,upto);for(let i=upto;i<txt.length;i++)out+=txt[i]===' '?' ':CH[(Math.random()*CH.length)|0];n.textContent=out});if(k<1)requestAnimationFrame(f);else nodes.forEach(([n,txt])=>n.textContent=txt)})(t0)}
const so=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){scramble(e.target);so.unobserve(e.target)}}),{threshold:.6});
$$('.intro h2,.casa h2,.rotas h2,.sim .head h2').forEach(h=>so.observe(h));

/* 3. Varredura do visor nas imagens quando aparecem */
const targets=$$('.pl,.casa,.tile,.pk,.close');
targets.forEach(t=>{const s=document.createElement('i');s.className='sweep';s.setAttribute('aria-hidden','true');t.appendChild(s)});
const vo=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('seen');vo.unobserve(e.target)}}),{threshold:.35});
targets.forEach(t=>vo.observe(t));

/* 4. Poeira de luz que acompanha o dedo */
if(!reduce){
 const c=document.createElement('canvas');c.className='dust';c.setAttribute('aria-hidden','true');document.body.appendChild(c);const x=c.getContext('2d');let W=0,H=0,dpr=Math.min(2,devicePixelRatio||1);
 const fit=()=>{W=innerWidth;H=innerHeight;c.width=W*dpr;c.height=H*dpr;x.setTransform(dpr,0,0,dpr,0,0)};fit();addEventListener('resize',fit);
 const P=[];let lx=null,ly=null;
 const add=(px,py)=>{if(lx!==null){const d=Math.hypot(px-lx,py-ly);const n=Math.min(4,Math.floor(d/9));for(let i=0;i<n;i++)if(P.length<140)P.push({x:px+(Math.random()-.5)*8,y:py+(Math.random()-.5)*8,vx:(Math.random()-.5)*.5,vy:-Math.random()*.6-.1,l:1,s:Math.random()*1.6+.6})}lx=px;ly=py};
 addEventListener('pointermove',e=>add(e.clientX,e.clientY),{passive:true});
 addEventListener('touchmove',e=>{const t=e.touches[0];if(t)add(t.clientX,t.clientY)},{passive:true});
 addEventListener('touchend',()=>{lx=ly=null},{passive:true});
 (function loop(){requestAnimationFrame(loop);if(!P.length){x.clearRect(0,0,W,H);return}x.clearRect(0,0,W,H);x.globalCompositeOperation='lighter';
  for(let i=P.length-1;i>=0;i--){const p=P[i];p.x+=p.vx;p.y+=p.vy;p.l-=.018;if(p.l<=0){P.splice(i,1);continue}
   const g=x.createRadialGradient(p.x,p.y,0,p.x,p.y,p.s*4);g.addColorStop(0,`rgba(255,236,190,${.85*p.l})`);g.addColorStop(1,'rgba(255,200,120,0)');x.fillStyle=g;x.beginPath();x.arc(p.x,p.y,p.s*4,0,7);x.fill()}
  x.globalCompositeOperation='source-over'})();
}

/* 5. Brilho que corre sobre a foto do editorial */
const deck=$('.deck');
if(deck){deck.addEventListener('pointermove',e=>{const top=[...deck.querySelectorAll('.card')].sort((a,b)=>b.style.zIndex-a.style.zIndex)[0];if(!top)return;const r=top.getBoundingClientRect();top.style.setProperty('--gx',((e.clientX-r.left)/r.width*100).toFixed(1)+'%');top.style.setProperty('--gy',((e.clientY-r.top)/r.height*100).toFixed(1)+'%')},{passive:true})}
})();
