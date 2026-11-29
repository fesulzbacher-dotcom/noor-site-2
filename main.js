'use strict';
(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LIVE=/^https?:$/.test(location.protocol)&&!/(claude|claudeusercontent|anthropic)\./.test(location.hostname)&&!/^(localhost|127\.)/.test(location.hostname);
window.NOOR_LIVE=LIVE;

/* Cabeçalho, menu e música */
const mast=$('.mast'),hero=$('.hero');
const onScroll=()=>mast.classList.toggle('solid',scrollY>innerHeight*.7);addEventListener('scroll',onScroll,{passive:true});onScroll();
const menu=$('.menu');$('.burger').onclick=()=>menu.classList.add('on');$('.menu .x').onclick=()=>menu.classList.remove('on');$$('.menu a').forEach(a=>a.onclick=()=>menu.classList.remove('on'));
const mus=$('#musica'),sb=$('.snd-btn');mus.volume=.55;
sb.onclick=()=>{if(mus.paused){mus.play().then(()=>{sb.setAttribute('aria-pressed','true');sb.setAttribute('aria-label','Desligar a música')}).catch(()=>{})}else{mus.pause();sb.setAttribute('aria-pressed','false');sb.setAttribute('aria-label','Ligar a música')}};

/* Como se fala Noor */
const sayBtn=$('.say');
function pronounce(){sayBtn.classList.add('on');setTimeout(()=>sayBtn.classList.remove('on'),1800);if(window.NoorSay)window.NoorSay('Nur.',{nome:true})}
sayBtn.onclick=pronounce;
$('.word').addEventListener('click',()=>pronounce());

/* Abertura: a luz acompanha o dedo */
const veil=$('.veil'),hint=$('.hint');
let tx=.5,ty=.42,x=.5,y=.42,r=17,tr=17,last=0,touched=false;
const move=(cx,cy)=>{const b=hero.getBoundingClientRect();tx=(cx-b.left)/b.width;ty=(cy-b.top)/b.height;last=performance.now();if(!touched){touched=true;hint.style.opacity=0}};
hero.addEventListener('pointermove',e=>move(e.clientX,e.clientY));
hero.addEventListener('pointerdown',e=>{move(e.clientX,e.clientY);tr=26});addEventListener('pointerup',()=>tr=17);
hero.addEventListener('touchmove',e=>{const t=e.touches[0];if(t)move(t.clientX,t.clientY)},{passive:true});
(function loop(now){requestAnimationFrame(loop);if(scrollY>innerHeight)return;if(now-last>2600){const k=now/1000;tx=.5+.22*Math.sin(k*.4);ty=.4+.12*Math.sin(k*.62+1)}
 const e=reduce?1:.05;x+=(tx-x)*e;y+=(ty-y)*e;r+=(tr-r)*.08;veil.style.setProperty('--x',(x*100).toFixed(2)+'%');veil.style.setProperty('--y',(y*100).toFixed(2)+'%');veil.style.setProperty('--r',r.toFixed(2)+'vmax')})(0);
const vid=$('.hero video');if(vid){vid.muted=true;vid.play().catch(()=>{})}

/* Trilho HUD lateral */
const rail=$('.hudrail'),secs=$$('[data-code]');
function railUpd(){const mid=innerHeight/2;let cur=0;secs.forEach((s,i)=>{if(s.getBoundingClientRect().top<mid)cur=i});const s=secs[cur],b=s.getBoundingClientRect();
 rail.classList.toggle('on',scrollY>innerHeight*.6&&!document.body.classList.contains('cg-open'));$('.hr-code',rail).textContent=String(cur).padStart(2,'0');$('.hr-name',rail).textContent=s.dataset.code;
 $('i b',rail).style.setProperty('--p',Math.max(0,Math.min(100,(mid-b.top)/b.height*100)).toFixed(1)+'%')}
addEventListener('scroll',railUpd,{passive:true});railUpd();

/* ================= LENTE em qualquer foto ================= */
const lv=$('.lv'),lvWrap=$('.lv-wrap'),lvMsg=$('.lv-msg');let hudNow=null;
async function lendo(src){
 const key='noor-lente:'+src;try{const c=localStorage.getItem(key);if(c)return JSON.parse(c)}catch(e){}
 const r=await fetch('/api/lente',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({imagem:src})});
 const d=await r.json().catch(()=>({}));if(!r.ok||!d.spots)throw new Error(d.erro||'A lente não conseguiu ler agora.');
 try{localStorage.setItem(key,JSON.stringify(d))}catch(e){}return d}
async function openLens(src,spots,title){
 lv.hidden=false;requestAnimationFrame(()=>lv.classList.add('on'));document.documentElement.style.overflow='hidden';lvMsg.textContent='';
 if(hudNow){hudNow.destroy();hudNow=null}lvWrap.innerHTML='';
 const img=new Image();img.src=src;img.alt=title||'';
 await new Promise(ok=>{if(img.complete&&img.naturalWidth)ok();else{img.onload=ok;img.onerror=ok}});
 const ar=(img.naturalWidth||2)/(img.naturalHeight||3);
 const fit=()=>{const mw=innerWidth*.94,mh=innerHeight*.84;let w=mw,h=w/ar;if(h>mh){h=mh;w=h*ar}st.style.width=w+'px';st.style.height=h+'px'};
 const st=document.createElement('div');st.className='stage lv-stage';st.appendChild(img);lvWrap.appendChild(st);fit();addEventListener('resize',fit);
 if(!spots){
  if(!LIVE){lvMsg.textContent='No site publicado, a lente lê esta peça sozinha com inteligência artificial.';return}
  st.classList.add('reading');lvMsg.textContent='A lente está lendo a peça';
  try{const d=await lendo(src);spots=d.spots;title=title||d.titulo}catch(e){st.classList.remove('reading');lvMsg.textContent=e.message;return}
  st.classList.remove('reading');lvMsg.textContent='';
 }
 hudNow=window.NoorHUD(st,spots,{left:'NOOR · LENTE',right:(title||'').toUpperCase().slice(0,26)});
}
function closeLens(){lv.classList.remove('on');document.documentElement.style.overflow='';setTimeout(()=>{lv.hidden=true;if(hudNow){hudNow.destroy();hudNow=null}lvWrap.innerHTML=''},400)}
$('.lv-x').onclick=closeLens;document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!lv.hidden)closeLens()});
window.NoorLens=openLens;

/* ================= EDITORIAL: revista que se folheia ================= */
const ED=window.NOOR_ED||[];
const deck=$('.deck');let di=0;
const lensIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" stroke-dasharray="3 2.2"/><circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3" stroke="currentColor"/></svg>';
$$('.lens-ic').forEach(b=>b.innerHTML=lensIcon);
deck.innerHTML=ED.map((e,i)=>`<figure class="card" data-i="${i}"><img src="img/${e[0]}.webp" alt="${esc(e[1])}" loading="${i<4?'eager':'lazy'}" draggable="false"><i class="fx" aria-hidden="true"></i><figcaption class="cap"><b>${esc(e[1])}</b><small>ED · ${String(i+1).padStart(2,'0')}</small></figcaption><button class="lensbtn" type="button" aria-label="Abrir a lente nesta foto">${lensIcon}<span>LENTE</span></button></figure>`).join('');
const cards=$$('.card',deck);
cards.forEach((c,i)=>$('.lensbtn',c).addEventListener('click',ev=>{ev.stopPropagation();const e=ED[i];openLens('img/'+e[0]+'.webp',e[2],e[1])}));
function lay(drag=0){const n=cards.length;cards.forEach((c,i)=>{const k=(i-di+n)%n;let t,o=1,z=n-k;
 if(k===0)t=`translateX(${drag}px) rotate(${drag/26}deg)`;
 else if(k<=3)t=`translate(${k*10}px,${k*-12}px) scale(${1-k*.045}) rotate(${k*2.2}deg)`;
 else if(k===n-1){t='translateX(-125%) rotate(-14deg)';o=0;z=0}
 else{t='translate(30px,-36px) scale(.86) rotate(6deg)';o=0}
 c.style.transform=t;c.style.opacity=o;c.style.zIndex=z;c.style.transition=drag?'none':'';c.classList.toggle('top',k===0)});
 $('.dcount').textContent=String(di+1).padStart(2,'0')+' / '+String(n).padStart(2,'0')}
function go(d){di=(di+d+cards.length)%cards.length;lay();const top=cards[di];top.classList.remove('flash');void top.offsetWidth;if(!reduce)top.classList.add('flash')}
$('.dnext').onclick=()=>go(1);$('.dprev').onclick=()=>go(-1);
deck.addEventListener('keydown',e=>{if(e.key==='ArrowRight')go(1);if(e.key==='ArrowLeft')go(-1)});
let sx=null,dx=0,moved=false;
deck.addEventListener('pointerdown',e=>{if(e.target.closest('.lensbtn'))return;sx=e.clientX;dx=0;moved=false;deck.setPointerCapture(e.pointerId)});
deck.addEventListener('pointermove',e=>{if(sx===null)return;dx=e.clientX-sx;if(Math.abs(dx)>6)moved=true;lay(dx)});
deck.addEventListener('pointerup',()=>{if(sx===null)return;sx=null;if(Math.abs(dx)>50)go(dx<0?1:-1);else if(!moved)go(1);else lay()});
deck.addEventListener('pointercancel',()=>{sx=null;lay()});
lay();

/* ================= PRIMEIRA LUZ ================= */
const Q=[
 {e:'O ENCONTRO',h:'Para qual <em>momento?</em>',o:['Meu casamento','Uma celebração','Um evento especial']},
 {e:'A SILHUETA',h:'O que te <em>encanta?</em>',o:['Estrutura e presença','Leveza e movimento','Bordados e brilho']},
 {e:'A ATMOSFERA',h:'Uma primeira <em>intuição.</em>',o:['Marfim e tons claros','Preto e tons profundos','Cor e personalidade']}
];
const flow=$('.flow'),ans=[];
const PH={'Estrutura e presença':'um corset que desenha a silhueta','Leveza e movimento':'sedas que se movem com você','Bordados e brilho':'bordados que acendem com a luz','Marfim e tons claros':'em marfim','Preto e tons profundos':'em preto profundo','Cor e personalidade':'em cor e personalidade','Meu casamento':'Para o seu casamento','Uma celebração':'Para a sua celebração','Um evento especial':'Para o seu evento'};
function show(i){
 const pr=`<div class="prog">${[0,1,2,3].map(k=>`<i class="${k<=i?'on':''}"></i>`).join('')}</div>`;
 if(i<3){const q=Q[i];flow.innerHTML=`<div class="step on"><span class="eye">PRIMEIRA LUZ · ${q.e}</span><h2>${q.h}</h2><div class="opts">${q.o.map(o=>`<button class="opt" type="button">${o}</button>`).join('')}</div>${pr}${i?'<button class="back" type="button">‹ voltar</button>':''}</div>`;
  $$('.opt',flow).forEach(b=>b.onclick=()=>{ans[i]=b.textContent;show(i+1)});const bk=$('.back',flow);if(bk)bk.onclick=()=>show(i-1)}
 else{flow.innerHTML=`<div class="step on"><span class="eye">PRIMEIRA LUZ · A SUA IDEIA</span><h2>Ponto a ponto. <em>Feito para você.</em></h2><p class="sum">${PH[ans[0]]}, ${PH[ans[1]]}, ${PH[ans[2]]}. É assim que a Amanda começa a desenhar.</p><button class="cta" type="button">Reservar minha visita</button>${pr}<button class="back" type="button">‹ refazer</button></div>`;
  $('.cta',flow).onclick=()=>window.NoorAgenda(ans[0]);$('.back',flow).onclick=()=>show(0)}
}
show(0);

/* ================= ANTES DO SIM: uma tela, cinco capítulos ================= */
const CH=[['I · O encontro','Primeiro, a conversa.','Sobre você, o lugar, a hora do sim. A Amanda escuta antes de desenhar.'],['II · A primeira prova','O vestido encontra o corpo.','Cada ajuste é marcado à mão, no manequim e em você.'],['III · O laço','Os detalhes que só você vai sentir.','Amarrações, forros e acabamentos pensados para o dia inteiro.'],['IV · A véspera','Vestido e beleza, juntos.','Na última prova, maquiagem e cabelo encontram o vestido no ateliê.'],['V · O sim','Vestir com a Amanda.','No dia, a equipe cuida do fechamento e da cauda. A própria Amanda pode vestir você, onde estiver.']];
const sim=$('.sim2'),sp=$$('.sim-pics img',sim),card=$('.sim-card',sim),tabs=$('.sim-tabs',sim);let si=0,simAuto=true,simT=0;
tabs.innerHTML=CH.map((c,i)=>`<button type="button" role="tab" aria-selected="${i===0}"><b></b><span>${c[0].split(' · ')[0]}</span></button>`).join('');
function chap(i){si=(i+CH.length)%CH.length;sp.forEach((p,k)=>p.classList.toggle('on',k===si));$$('button',tabs).forEach((b,k)=>{b.setAttribute('aria-selected',String(k===si));b.classList.remove('run');if(k===si&&simAuto&&!reduce){void b.offsetWidth;b.classList.add('run')}});
 card.classList.remove('in');void card.offsetWidth;$('small',card).textContent=CH[si][0];$('h3',card).textContent=CH[si][1];$('p',card).textContent=CH[si][2];card.classList.add('in')}
$$('button',tabs).forEach((b,i)=>b.onclick=()=>{simAuto=false;chap(i)});
let ssx=null;sim.addEventListener('pointerdown',e=>{ssx=e.clientX});sim.addEventListener('pointerup',e=>{if(ssx===null)return;const d=e.clientX-ssx;ssx=null;if(Math.abs(d)>50){simAuto=false;chap(si+(d<0?1:-1))}});
let simVis=false;new IntersectionObserver(es=>{simVis=es[0].isIntersecting},{threshold:.4}).observe(sim);
setInterval(()=>{if(simAuto&&simVis&&!document.hidden)chap(si+1)},6500);
chap(0);

/* ================= CATÁLOGO ================= */
let CAT=[];const catReady=fetch('cat/acervo.json').then(r=>r.json()).then(d=>{CAT=d;return d}).catch(()=>[]);
const ACC_TYPES=['Bolsa','Bota','Quimono'];

/* ================= PROVADOR ================= */
const pv=$('.pv2'),got={};let piece=null;const accSel=new Set();
const EDP=[['ed:brocado','img/brocado.webp','Preto sobre ouro'],['ed:mare','img/mare.webp','Maré vermelha'],['ed:pedraria','img/pedraria.webp','Pedraria']];
function shrink(file){return new Promise((ok,no)=>{const im=new Image();im.onload=()=>{const m=1024,k=Math.min(1,m/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(im.src);ok(c.toDataURL('image/jpeg',.88))};im.onerror=no;im.src=URL.createObjectURL(file)})}
const nameOf=id=>{if(id.startsWith('ed:'))return (EDP.find(e=>e[0]===id)||[,,''])[2];const c=CAT.find(x=>x.id===+id.slice(4));return c?c.n:''};
function selTxt(){const parts=[];if(piece)parts.push(nameOf(piece));accSel.forEach(a=>parts.push(nameOf(a)));$('.pv-sel',pv).textContent=parts.length?parts.join(' · '):'Escolha a peça';$('.pv-acc-n',pv).textContent=accSel.size?accSel.size+' de 3':'opcional';$('.pv-go',pv).disabled=!(piece&&(got.rosto||got.corpo))}
function chip(id,src,name){return `<button type="button" class="pc" data-id="${id}" aria-pressed="false"><img src="${src}" alt="" loading="lazy"><span>${esc(name)}</span><i class="tick"></i></button>`}
catReady.then(()=>{
 const dresses=CAT.filter(c=>['Vestido','Corset','Conjunto'].includes(c.t)).slice(0,14);
 $('.pv-dress',pv).innerHTML=EDP.map(e=>chip(e[0],e[1],e[2])).join('')+dresses.map(c=>chip('cat:'+c.id,'cat/t/'+c.id+'.webp',c.n)).join('');
 $$('.pv-dress .pc',pv).forEach(b=>b.onclick=()=>{piece=b.dataset.id;$$('.pv-dress .pc',pv).forEach(x=>x.setAttribute('aria-pressed',String(x===b)));selTxt()});
 accTab('Bolsa');selTxt();
});
function accTab(t){$$('.pv-tabs button',pv).forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===t)));
 $('.pv-acc',pv).innerHTML=CAT.filter(c=>c.t===t).map(c=>chip('cat:'+c.id,'cat/t/'+c.id+'.webp',c.n)).join('');
 $$('.pv-acc .pc',pv).forEach(b=>{b.setAttribute('aria-pressed',String(accSel.has(b.dataset.id)));b.onclick=()=>{const id=b.dataset.id;if(accSel.has(id))accSel.delete(id);else{if(accSel.size>=3)return;accSel.add(id)}b.setAttribute('aria-pressed',String(accSel.has(id)));selTxt()}})}
$$('.pv-tabs button',pv).forEach(b=>b.onclick=()=>accTab(b.dataset.tab));
$$('.slot',pv).forEach(sl=>{const inp=$('input',sl),im=$('img',sl);inp.onchange=async()=>{const f=inp.files&&inp.files[0];if(!f||!f.type.startsWith('image/'))return;im.src=URL.createObjectURL(f);im.hidden=false;$('.ph',sl).hidden=true;sl.classList.add('got');try{got[sl.dataset.k]=await shrink(f)}catch(e){got[sl.dataset.k]=null}selTxt()}});
window.NoorProvar=id=>{catReady.then(()=>{const c=CAT.find(x=>'cat:'+x.id===id);if(!c)return;if(ACC_TYPES.includes(c.t)){accTab(c.t);if(!accSel.has(id)&&accSel.size<3)accSel.add(id);accTab(c.t)}else{piece=id;const b=$(`.pv-dress .pc[data-id="${id}"]`,pv);if(!b){$('.pv-dress',pv).insertAdjacentHTML('afterbegin',chip(id,'cat/t/'+c.id+'.webp',c.n));const nb=$(`.pv-dress .pc[data-id="${id}"]`,pv);nb.onclick=()=>{piece=id;$$('.pv-dress .pc',pv).forEach(x=>x.setAttribute('aria-pressed',String(x===nb)));selTxt()}}$$('.pv-dress .pc',pv).forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.id===id)))}selTxt();$('#provador').scrollIntoView({behavior:'smooth'})})};
$('.pv-go',pv).onclick=async()=>{const go=$('.pv-go',pv),out=$('.pv-out',pv);out.hidden=false;go.disabled=true;
 const st=['Lendo o rosto','Preservando seus traços','Vestindo a peça','Ajustando os acessórios'];
 out.innerHTML=`<div class="steps2">${st.map(s=>`<span>${s}</span>`).join('')}</div>`;const sp2=$$('.steps2 span',out);
 out.scrollIntoView({behavior:'smooth',block:'nearest'});
 if(!LIVE){sp2.forEach((s,i)=>setTimeout(()=>s.classList.add('ok'),reduce?0:700*(i+1)));setTimeout(()=>{out.insertAdjacentHTML('beforeend',`<p class="pv-err">Esta é a prévia. No site publicado, a imagem é gerada aqui.</p>`);go.disabled=false},reduce?0:3200);return}
 let i=0;const tick=setInterval(()=>{if(i<sp2.length-1)sp2[i++].classList.add('ok')},2800);
 try{const r=await fetch('/api/provador',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({rosto:got.rosto||null,corpo:got.corpo||null,peca:piece,acessorios:[...accSel]})});
  const d=await r.json().catch(()=>({}));clearInterval(tick);
  if(!r.ok||!d.imagem)throw new Error(d.erro||'Não foi possível gerar a imagem agora.');
  sp2.forEach(s=>s.classList.add('ok'));
  const src=String(d.imagem);if(!/^(https:|data:image\/)/.test(src))throw new Error('Resposta inesperada.');
  const fig=document.createElement('figure');fig.className='pv-res';const img=document.createElement('img');img.alt='Você vestindo a peça escolhida';img.src=src;fig.appendChild(img);
  const cap=document.createElement('figcaption');cap.innerHTML='<b>Assim fica em você.</b><span>A Amanda ajusta tudo sob medida na prova.</span>';fig.appendChild(cap);
  const btn=document.createElement('button');btn.type='button';btn.className='cta';btn.textContent='Reservar minha prova';btn.onclick=()=>window.NoorAgenda&&window.NoorAgenda(null);
  out.appendChild(fig);out.appendChild(btn);fig.scrollIntoView({behavior:'smooth',block:'center'})}
 catch(e){clearInterval(tick);const p=document.createElement('p');p.className='pv-err';p.textContent=e.message||'Não foi possível gerar a imagem agora.';out.appendChild(p)}
 go.disabled=false};

/* ================= OBJETOS DE LUZ: vitrines na própria página ================= */
const vit=$('.vitrine');let vitCat=null;
const CATN={Bolsa:'Bolsas da casa',Bota:'Botas',Quimono:'Quimonos',Acervo:'Acervo da casa'};
$$('.tile').forEach(t=>t.onclick=()=>catReady.then(()=>{const c=t.dataset.cat;if(vitCat===c&&!vit.hidden){vit.hidden=true;vitCat=null;$$('.tile').forEach(x=>x.classList.remove('on'));return}
 vitCat=c;$$('.tile').forEach(x=>x.classList.toggle('on',x===t));
 const items=c==='Acervo'?CAT.filter(x=>!ACC_TYPES.includes(x.t)):CAT.filter(x=>x.t===c);
 vit.innerHTML=`<div class="vit-h"><h3>${CATN[c]}</h3><span>${items.length} peças</span><button type="button" class="vit-x" aria-label="Fechar vitrine">×</button></div><div class="vit-grid">${items.map(x=>`<article class="it"><div class="it-img"><img src="cat/t/${x.id}.webp" alt="${esc(x.n)}" loading="lazy"></div><h4>${esc(x.n)}</h4><small>${esc(x.t)}${x.c&&x.c.length?' · '+esc(x.c.join(', ')):''}</small><div class="it-b"><button type="button" data-lens="${x.id}">${lensIcon}Lente</button><button type="button" data-try="cat:${x.id}">Ver em mim</button></div></article>`).join('')}</div>`;
 vit.hidden=false;$('.vit-x',vit).onclick=()=>{vit.hidden=true;vitCat=null;$$('.tile').forEach(x=>x.classList.remove('on'))};
 $$('[data-lens]',vit).forEach(b=>b.onclick=()=>{const x=CAT.find(q=>q.id===+b.dataset.lens);openLens('cat/f/'+b.dataset.lens+'.jpg',null,x?x.n:'')});
 $$('[data-try]',vit).forEach(b=>b.onclick=()=>window.NoorProvar(b.dataset.try));
 vit.scrollIntoView({behavior:'smooth',block:'start'})}));

/* ================= FECHAMENTO: só as luzes dos postes, fixas ================= */
const close=$('.close'),cp=$('.cpic'),cim=$('img',cp);
const LAMP=[[37.6,30.6,7,1],[5,40.5,2.4,.85],[11,42,2,.8],[15.5,40.5,2,.75],[20,43,1.8,.7],[25.5,44.5,1.6,.6],[2.5,52.5,4,.38],[15.5,52.5,4,.38]];
cp.insertAdjacentHTML('beforeend',LAMP.map(l=>`<i class="glow" style="left:${l[0]}%;top:${l[1]}%;width:${l[2]*2}%;opacity:${l[3]}"></i>`).join('')+`<i class="glow streak" style="left:9%;top:66%;width:7%;height:24%;opacity:.5"></i>`);
function fitClose(){const W=close.clientWidth,H=close.clientHeight,ar=(cim.naturalWidth||863)/(cim.naturalHeight||1536);let w=W,h=W/ar;if(h<H){h=H;w=H*ar}cp.style.width=w+'px';cp.style.height=h+'px'}
new ResizeObserver(fitClose).observe(close);cim.addEventListener('load',fitClose);
new IntersectionObserver((es,o)=>{if(es[0].isIntersecting){close.classList.add('write');o.disconnect()}},{threshold:.35}).observe(close);
})();
