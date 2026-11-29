'use strict';
/* NOOR · camada de tecnologia: abertura de sistema e títulos decodificados */
(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* 1. Abertura de sistema: o visor liga e monta a marca */
let seen=false;try{seen=sessionStorage.getItem('noor-boot')==='1'}catch(e){}
if(!seen&&!reduce){
 const b=document.createElement('div');b.className='sysboot';b.setAttribute('aria-hidden','true');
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
$$('.intro h2,.casa h2,.rotas h2,.sim-head h2').forEach(h=>so.observe(h));
})();
