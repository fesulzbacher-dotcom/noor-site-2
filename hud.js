'use strict';
/* NOOR · Lente: pontos discretos sobre a peça; ao tocar, a lente aproxima o detalhe. window.NoorHUD(stage, spots, opt) */
(()=>{
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
window.NoorHUD=function(stage,spots,opt={}){
 const img=stage.querySelector('img');
 stage.classList.add('lens2');
 const ui=document.createElement('div');ui.className='l2';
 ui.innerHTML=`<span class="l2-tag">NOOR · LENTE</span><div class="l2-scan"></div>`;
 stage.appendChild(ui);
 const panel=document.createElement('div');panel.className='l2-panel';panel.setAttribute('aria-live','polite');
 const short=stage.clientHeight<innerHeight*.6&&stage.parentNode;
 if(short){panel.classList.add('below');panel.style.width=stage.clientWidth+'px';stage.parentNode.appendChild(panel)}else stage.appendChild(panel);
 const back=document.createElement('button');back.type='button';back.className='l2-back';back.textContent='‹ peça inteira';stage.appendChild(back);
 const dots=spots.map((s,i)=>{const b=document.createElement('button');b.type='button';b.className='l2-dot';b.setAttribute('aria-label',s.t);b.innerHTML='<i></i>';b.style.left=s.x+'%';b.style.top=s.y+'%';b.addEventListener('click',e=>{e.stopPropagation();pick(i)});stage.appendChild(b);return b});
 let cur=-1,typer=0,dead=false;
 function type(el,text){clearInterval(typer);if(reduce){el.textContent=text;return}let n=0;el.textContent='';typer=setInterval(()=>{n+=2;el.textContent=text.slice(0,n);if(n>=text.length)clearInterval(typer)},18)}
 function zoom(s){
  // aproxima o detalhe: centraliza o ponto e amplia
  const k=2.4,W=stage.clientWidth,H=stage.clientHeight;
  let tx=W/2-s.x/100*W*k,ty=H*(short?.5:.36)-s.y/100*H*k;
  tx=Math.min(0,Math.max(W-W*k,tx));ty=Math.min(0,Math.max(H-H*k,ty));
  img.style.transformOrigin='0 0';img.style.transform=`translate(${tx}px,${ty}px) scale(${k})`;
 }
 function pick(i){
  cur=i;const s=spots[i];stage.classList.add('zoomed');
  dots.forEach((d,j)=>d.classList.toggle('act',j===i));
  zoom(s);
  panel.classList.remove('on');
  panel.innerHTML=`<small>${String(i+1).padStart(2,'0')} / ${String(spots.length).padStart(2,'0')}</small><strong>${esc(s.t)}</strong><p></p>${s.tags&&s.tags.length?`<div class="l2-tags">${s.tags.map(t=>`<span>${esc(t)}</span>`).join('')}</div>`:''}<div class="l2-nav"><button type="button" data-d="-1" aria-label="Detalhe anterior">‹</button><button type="button" data-d="1" aria-label="Próximo detalhe">›</button></div>`;
  panel.querySelectorAll('.l2-nav button').forEach(b=>b.onclick=e=>{e.stopPropagation();pick((cur+ +b.dataset.d+spots.length)%spots.length)});
  setTimeout(()=>{if(dead)return;panel.classList.add('on');type(panel.querySelector('p'),s.d)},reduce?0:450);
 }
 function unzoom(){cur=-1;stage.classList.remove('zoomed');img.style.transform='';panel.classList.remove('on');dots.forEach(d=>d.classList.remove('act'))}
 back.addEventListener('click',e=>{e.stopPropagation();unzoom()});
 stage.addEventListener('click',e=>{if(e.target===img&&cur>=0)unzoom()});
 requestAnimationFrame(()=>{stage.classList.add('l2-on');dots.forEach((d,i)=>setTimeout(()=>d.classList.add('on'),reduce?0:500+i*160))});
 return{destroy(){dead=true;clearInterval(typer);panel.remove()}};
};
})();
