'use strict';
/* NOOR · HUD: lê a peça como um visor. window.NoorHUD(stage, spots) */
(()=>{
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
window.NoorHUD=function(stage,spots,opt={}){
 const img=stage.querySelector('img');
 const hud=document.createElement('div');hud.className='hud';
 hud.innerHTML=`<svg aria-hidden="true"><g class="frame"></g><g class="cross"></g><g class="tgs"></g><g class="callg"></g><rect class="scan" x="0" y="0" width="100%" height="2" fill="#ffe2a6" style="filter:drop-shadow(0 0 10px #ffe2a6)"/></svg>
 <div class="chip tl flick">${esc(opt.left||'NOOR · LENTE')}<br><b class="st">INICIANDO</b></div><div class="chip tr">${esc(opt.right||'')}<br><b class="ct">0/${spots.length}</b></div>
 <div class="bar">VARREDURA<i></i></div>`;
 stage.appendChild(hud);
 const svg=hud.querySelector('svg'),F=svg.querySelector('.frame'),X=svg.querySelector('.cross'),T=svg.querySelector('.tgs'),C=svg.querySelector('.callg');
 const st=hud.querySelector('.st'),ct=hud.querySelector('.ct'),bar=hud.querySelector('.bar i');
 const panel=document.createElement('div');panel.className='hp';panel.setAttribute('aria-live','polite');stage.appendChild(panel);
 const off=document.createElement('button');off.className='hoff';off.type='button';off.setAttribute('aria-label','Desligar lente');off.innerHTML='<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="6.5" fill="none" stroke="#ffe2a6"/><circle cx="10" cy="10" r="1.6" fill="#ffe2a6"/></svg>';stage.appendChild(off);
 off.addEventListener('click',e=>{e.stopPropagation();const o=stage.classList.toggle('hud-off');off.setAttribute('aria-label',o?'Ligar lente':'Desligar lente')});
 const hits=spots.map((s,i)=>{const b=document.createElement('button');b.type='button';b.className='hspot';b.setAttribute('aria-label',s.t);b.addEventListener('click',e=>{e.stopPropagation();auto=false;pick(i)});stage.appendChild(b);return b});
 let W=0,H=0,cur=-1,auto=true,typer=0,tour=0,booted=false;
 const pos=s=>{const nw=img.naturalWidth||1089,nh=img.naturalHeight||1444,sc=Math.max(W/nw,H/nh);return[(W-nw*sc)/2+s.x/100*nw*sc,(H-nh*sc)/2+s.y/100*nh*sc]};
 function frame(){
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
  let f='';const c=18,k=7;
  // cantos com corte diagonal
  f+=`<path class="g" stroke-width="1.2" d="M10 ${10+c} V${10+k} L${10+k} 10 H${10+c}"/><path class="g" stroke-width="1.2" d="M${W-10-c} 10 H${W-10-k} L${W-10} ${10+k} V${10+c}"/><path class="g" stroke-width="1.2" d="M10 ${H-10-c} V${H-10-k} L${10+k} ${H-10} H${10+c}"/><path class="g" stroke-width="1.2" d="M${W-10-c} ${H-10} H${W-10-k} L${W-10} ${H-10-k} V${H-10-c}"/>`;
  // réguas laterais
  for(let y=70;y<H-60;y+=10){const big=(y-70)%50===0;f+=`<line class="dim" x1="10" x2="${big?20:15}" y1="${y}" y2="${y}" stroke-width=".8"/><line class="dim" x1="${W-10}" x2="${W-(big?20:15)}" y1="${y}" y2="${y}" stroke-width=".8"/>`}
  // arco superior com graduação e agulha
  const cx=W/2,cy=86,r=Math.min(64,W*.16);let a='';for(let d=-60;d<=60;d+=6){const rad=(d-90)*Math.PI/180,l=d%30===0?7:3.5;a+=`<line x1="${cx+r*Math.cos(rad)}" y1="${cy+r*Math.sin(rad)}" x2="${cx+(r-l)*Math.cos(rad)}" y2="${cy+(r-l)*Math.sin(rad)}"/>`}
  f+=`<g class="dim" stroke-width=".9">${a}</g><path class="g" stroke-width="1" d="M${cx+r*Math.cos(-150*Math.PI/180)} ${cy+r*Math.sin(-150*Math.PI/180)} A${r} ${r} 0 0 1 ${cx+r*Math.cos(-30*Math.PI/180)} ${cy+r*Math.sin(-30*Math.PI/180)}"/><g class="needle" style="transform-origin:${cx}px ${cy}px;transition:transform 1s cubic-bezier(.2,.8,.2,1)"><line class="g" x1="${cx}" y1="${cy-r+10}" x2="${cx}" y2="${cy-r-4}" stroke-width="1.6"/></g>`;
  // marcadores que seguem o alvo nas réguas
  f+=`<path class="gf mk mkl" d="M22 0 l7 -4 v8z" style="transition:transform .6s"/><path class="gf mk mkr" d="M${W-22} 0 l-7 -4 v8z" style="transition:transform .6s"/>`;
  F.innerHTML=f;
  // alvos
  T.innerHTML=spots.map((s,i)=>{const[x,y]=pos(s);const L=26,q=7;return `<g class="tg${booted?' on':''}" data-i="${i}" transform="translate(${x} ${y})">
   <circle class="ping dim" r="10" stroke-width="1"/>
   <circle class="r1 g spin" r="19" stroke-width="1" stroke-dasharray="2.5 4.5"/>
   <circle class="g spinr" r="12.5" stroke-width="1.6" stroke-dasharray="17 9.2"/>
   <circle class="gf" r="2.4"/>
   <path class="g" stroke-width=".9" d="M-26 0 h5 M21 0 h5 M0 -26 v5 M0 21 v5"/>
   <text class="txt" x="24" y="-17">N·0${i+1}</text>
   <g class="lock"><path class="g" stroke-width="1.4" d="M${-L} ${-L+q} V${-L} H${-L+q} M${L-q} ${-L} H${L} V${-L+q} M${L} ${L-q} V${L} H${L-q} M${-L+q} ${L} H${-L} V${L-q}"/></g></g>`}).join('');
  spots.forEach((s,i)=>{const[x,y]=pos(s);hits[i].style.left=x+'px';hits[i].style.top=y+'px'});
  if(cur>=0)draw(cur,false);
 }
 function draw(i,anim){
  const s=spots[i],[x,y]=pos(s);
  T.querySelectorAll('.tg').forEach(g=>g.classList.toggle('act',+g.dataset.i===i));
  X.innerHTML=`<line class="dim" x1="22" x2="${W-22}" y1="${y}" y2="${y}" stroke-width=".6" stroke-dasharray="2 6"/><line class="dim" x1="${x}" x2="${x}" y1="70" y2="${H-40}" stroke-width=".6" stroke-dasharray="2 6"/>`;
  svg.querySelector('.mkl').style.transform=`translateY(${y}px)`;svg.querySelector('.mkr').style.transform=`translateY(${y}px)`;
  svg.querySelector('.needle').style.transform=`rotate(${((x/W)-.5)*110}deg)`;
  const left=x>W/2,pw=panel.offsetWidth,ph=panel.offsetHeight;
  let py=Math.max(64,Math.min(H-ph-58,y-ph*.35));const px=left?16:W-16-pw;
  panel.style.left=px+'px';panel.style.top=py+'px';
  const edge=left?px+pw:px,my=py+22;const dy=my-y,dx=Math.min(Math.abs(dy),Math.max(0,Math.abs(x-edge)-30));
  const ex=x+(left?-1:1)*dx,ey=y+Math.sign(dy)*dx;
  const d=`M${x+(left?-1:1)*20*Math.SQRT1_2} ${y+Math.sign(dy||1)*20*Math.SQRT1_2} L${ex} ${ey} L${ex} ${my} L${edge} ${my}`;
  C.innerHTML=`<path class="g call" stroke-width="1" d="${d}"/><circle class="gf" cx="${edge}" cy="${my}" r="2.6"/>`;
  const p=C.querySelector('.call'),L=p.getTotalLength();p.style.setProperty('--L',L);
  if(anim){requestAnimationFrame(()=>requestAnimationFrame(()=>p.classList.add('draw')))}else p.classList.add('draw');
 }
 function type(el,text){clearInterval(typer);el.classList.remove('done');if(reduce){el.textContent=text;el.classList.add('done');return}let n=0;el.textContent='';typer=setInterval(()=>{n+=2;el.textContent=text.slice(0,n);if(n>=text.length){clearInterval(typer);el.classList.add('done')}},22)}
 function pick(i){
  cur=i;const s=spots[i];
  T.querySelectorAll('.tg').forEach(g=>g.classList.toggle('act',+g.dataset.i===i));
  panel.classList.remove('on');
  panel.innerHTML=`<div class="hp-top"><span>N·0${i+1}</span><i></i><i></i><i></i><span class="sp"></span><span>LEITURA</span></div><strong>${esc(s.t)}</strong><p></p>${s.tags?`<div class="hp-tags">${s.tags.map(t=>`<span>${esc(t)}</span>`).join('')}</div>`:''}${s.link?`<a href="${esc(s.link[0])}">${esc(s.link[1])}</a>`:''}`;
  draw(i,true);
  setTimeout(()=>{panel.classList.add('on');type(panel.querySelector('p'),s.d)},380);
  st.textContent='ALVO TRAVADO';ct.textContent=(i+1)+'/'+spots.length;
 }
 const ro=new ResizeObserver(()=>{W=stage.clientWidth;H=stage.clientHeight;frame()});ro.observe(stage);
 if(!img.complete)img.addEventListener('load',()=>{W=stage.clientWidth;H=stage.clientHeight;frame()});
 const io=new IntersectionObserver(es=>{if(!es.some(e=>e.isIntersecting))return;io.disconnect();boot()},{threshold:.45});io.observe(stage);
 function boot(){
  hud.classList.add('boot');stage.classList.add('hud-live');st.textContent='VARRENDO';let p=0;const pi=setInterval(()=>{p=Math.min(100,p+4);bar.style.setProperty('--p',p+'%');if(p>=100)clearInterval(pi)},reduce?1:90);
  T.querySelectorAll('.tg').forEach((g,i)=>setTimeout(()=>g.classList.add('on'),reduce?0:700+i*300));
  setTimeout(()=>{booted=true;st.textContent=spots.length+' DETALHES';},reduce?0:2400);
  setTimeout(()=>{if(dead)return;pick(0);tour=setInterval(()=>{if(auto&&!document.hidden)pick((cur+1)%spots.length)},6800)},reduce?0:3000);
 }
 let dead=false;
 return{destroy(){dead=true;clearInterval(tour);clearInterval(typer);ro.disconnect();io.disconnect()}};
};
})();
