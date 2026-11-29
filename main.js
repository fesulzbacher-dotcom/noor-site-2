'use strict';
(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const PG=document.getElementById('pages')||document.scrollingElement;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LIVE=/^https?:$/.test(location.protocol)&&!/(claude|claudeusercontent|anthropic)\./.test(location.hostname)&&!/^(localhost|127\.)/.test(location.hostname);
window.NOOR_LIVE=LIVE;

/* Cabeçalho, menu e música */
const mast=$('.mast'),hero=$('.hero');

const menu=$('.menu');$('.burger').onclick=()=>menu.classList.add('on');$('.menu .x').onclick=()=>menu.classList.remove('on');$$('.menu a').forEach(a=>a.onclick=()=>menu.classList.remove('on'));
const mus=$('#musica'),sb=$('.snd-btn');mus.volume=0;
const fadeTo=(v,ms)=>{const a=mus.volume,t0=performance.now();(function f(t){const k=Math.min(1,(t-t0)/ms);mus.volume=a+(v-a)*k;if(k<1)requestAnimationFrame(f);else if(v===0)mus.pause()})(t0)};
sb.onclick=()=>{if(mus.paused){mus.volume=0;mus.play().then(()=>{fadeTo(.28,2500);sb.setAttribute('aria-pressed','true');sb.setAttribute('aria-label','Desligar a música')}).catch(()=>{})}else{fadeTo(0,900);sb.setAttribute('aria-pressed','false');sb.setAttribute('aria-label','Ligar a música')}};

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
let lit=false;const litUp=()=>{if(lit)return;lit=true;hero.classList.add('lit');hint.style.opacity=0};setTimeout(litUp,reduce?0:4200);hero.addEventListener('pointerup',()=>setTimeout(litUp,1800));
(function loop(now){if(lit)return;requestAnimationFrame(loop);if(PG.scrollTop>innerHeight)return;if(now-last>2600){const k=now/1000;tx=.5+.22*Math.sin(k*.4);ty=.4+.12*Math.sin(k*.62+1)}
 const e=reduce?1:.05;x+=(tx-x)*e;y+=(ty-y)*e;r+=(tr-r)*.08;veil.style.setProperty('--x',(x*100).toFixed(2)+'%');veil.style.setProperty('--y',(y*100).toFixed(2)+'%');veil.style.setProperty('--r',r.toFixed(2)+'vmax')})(0);
const vid=$('.hero video');if(vid){vid.muted=true;vid.play().catch(()=>{});vid.addEventListener('ended',()=>{vid.pause()})}

/* Trilho HUD lateral */
const rail=$('.hudrail'),secs=$$('[data-code]');
function railUpd(){const mid=innerHeight/2;let cur=0;secs.forEach((s,i)=>{if(s.getBoundingClientRect().top<mid)cur=i});const s=secs[cur],b=s.getBoundingClientRect();
 rail.classList.toggle('on',PG.scrollTop>innerHeight*.6&&!document.body.classList.contains('cg-open'));$('.hr-code',rail).textContent=String(cur).padStart(2,'0');$('.hr-name',rail).textContent=s.dataset.code;
 $('i b',rail).style.setProperty('--p',Math.max(0,Math.min(100,(mid-b.top)/b.height*100)).toFixed(1)+'%')}
PG.addEventListener('scroll',railUpd,{passive:true});railUpd();

/* ================= LENTE em qualquer foto ================= */
const lv=$('.lv'),lvWrap=$('.lv-wrap'),lvMsg=$('.lv-msg');let hudNow=null;
async function lendo(src){
 const key='noor-lente:'+src;try{const c=localStorage.getItem(key);if(c)return JSON.parse(c)}catch(e){}
 const r=await fetch('/api/lente',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({imagem:'/'+String(src).replace(/^\.?\//,'')})});
 const d=await r.json().catch(()=>({}));if(!r.ok||!d.spots)throw new Error(d.erro||'A lente não conseguiu ler agora.');
 try{localStorage.setItem(key,JSON.stringify(d))}catch(e){}return d}
async function openLens(src,spots,title){
 lv.hidden=false;requestAnimationFrame(()=>lv.classList.add('on'));document.body.classList.add('lock');lvMsg.textContent='';
 if(hudNow){hudNow.destroy();hudNow=null}lvWrap.innerHTML='';
 const img=new Image();img.src=src;img.alt=title||'';
 await new Promise(ok=>{if(img.complete&&img.naturalWidth)ok();else{img.onload=ok;img.onerror=ok}});
 const ar=(img.naturalWidth||2)/(img.naturalHeight||3);
 const fit=()=>{const mw=innerWidth*.96,mh=innerHeight*.9;let w=mw,h=w/ar;if(h>mh){h=mh;w=h*ar}st.style.width=w+'px';st.style.height=h+'px'};
 const st=document.createElement('div');st.className='stage lv-stage';st.appendChild(img);const xb=document.createElement('button');xb.type='button';xb.className='lv-x2';xb.setAttribute('aria-label','Fechar a lente');xb.textContent='×';xb.onclick=e=>{e.stopPropagation();closeLens()};st.appendChild(xb);lvWrap.appendChild(st);fit();addEventListener('resize',fit);
 if(!spots){
  if(!LIVE){lvMsg.textContent='A lente desta peça chega em breve.';return}
  st.classList.add('reading');lvMsg.textContent='A lente está lendo a peça';
  try{const d=await lendo(src);spots=d.spots;title=title||d.titulo}catch(e){st.classList.remove('reading');lvMsg.textContent='A lente está se preparando para esta peça. Tente novamente em instantes.';return}
  st.classList.remove('reading');lvMsg.textContent='';
 }
 hudNow=window.NoorHUD(st,spots,{});
}
function closeLens(){lv.classList.remove('on');document.body.classList.remove('lock');setTimeout(()=>{lv.hidden=true;if(hudNow){hudNow.destroy();hudNow=null}lvWrap.innerHTML=''},400)}
$('.lv-x').onclick=closeLens;document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!lv.hidden)closeLens()});
window.NoorLens=openLens;

/* ================= EDITORIAL: revista que se folheia ================= */
const ED=window.NOOR_ED||[];
const deck=$('.deck');let di=0;
const lensIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M15.5 15.5l5 5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
$$('.lens-ic').forEach(b=>b.innerHTML=lensIcon);
deck.innerHTML=ED.map((e,i)=>`<figure class="card" data-i="${i}"><img src="img/${e[0]}.webp" alt="${esc(e[1])}" loading="${i<4?'eager':'lazy'}" draggable="false"><i class="fx" aria-hidden="true"></i><figcaption class="cap"><b>${esc(e[1])}</b><small>ED · ${String(i+1).padStart(2,'0')}</small></figcaption><button class="lensbtn" type="button" aria-label="Abrir a lente nesta foto">${lensIcon}<span>LENTE</span></button></figure>`).join('');
const cards=$$('.card',deck);
cards.forEach((c,i)=>$('.lensbtn',c).addEventListener('click',ev=>{ev.stopPropagation();const e=ED[i];openLens('img/'+e[0]+'.webp',e[2],e[1])}));
function lay(drag=0){const n=cards.length,w=deck.clientWidth||300,f=Math.max(-1,Math.min(1,-drag/w));
 const P=[[0,0,1,1],[58,-16,.93,.6],[100,-24,.86,.3],[135,-40,.8,0]],prev=[-120,36,.87,0];
 const pose=k=>k<0?prev:P[Math.min(k,3)];
 cards.forEach((c,i)=>{let k=(i-di+n)%n;if(k>n/2)k-=n;
  const t=k-Math.max(0,f)+Math.max(0,-f)*0,kk=Math.floor(t),fr=t-kk,A=pose(kk),B=pose(kk+1),m=j=>A[j]+(B[j]-A[j])*fr;
  const x=k===0&&drag?drag/w*100:m(0),ang=k===0&&drag?Math.min(0,drag/w*30):m(1);
  c.style.transform=`translateX(${x}%) rotateY(${ang}deg) scale(${m(2)})`;
  c.style.opacity=k===0&&drag<0?1:m(3);c.style.zIndex=k===0?20:k>0?10-k:1;c.style.filter=k===0?'none':'grayscale(1) brightness(.9)';
  c.style.transition=drag?'none':'';c.classList.toggle('top',k===0)});
 $('.dcount').textContent=String(di+1).padStart(2,'0')+' / '+String(n).padStart(2,'0')}
function go(d){di=(di+d+cards.length)%cards.length;lay()}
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
 if(i<3){const q=Q[i];flow.innerHTML=`<div class="step on"><span class="eye">02 · Primeira Luz · ${q.e}</span><h2>${q.h}</h2><div class="opts">${q.o.map(o=>`<button class="opt" type="button">${o}</button>`).join('')}</div>${pr}${i?'<button class="back" type="button">‹ voltar</button>':''}</div>`;
  $$('.opt',flow).forEach(b=>b.onclick=()=>{ans[i]=b.textContent;show(i+1)});const bk=$('.back',flow);if(bk)bk.onclick=()=>show(i-1)}
 else{flow.innerHTML=`<div class="step on"><span class="eye">02 · Primeira Luz · a sua ideia</span><h2>Ponto a ponto. <em>Feito para você.</em></h2><p class="sum">${PH[ans[0]]}, ${PH[ans[1]]}, ${PH[ans[2]]}. É assim que a Amanda começa a desenhar.</p><button class="cta" type="button">Reservar minha visita</button>${pr}<button class="back" type="button">‹ refazer</button></div>`;
  $('.cta',flow).onclick=()=>window.NoorAgenda(ans[0]);$('.back',flow).onclick=()=>show(0)}
}
show(0);

/* ================= ANTES DO SIM: uma tela, cinco capítulos ================= */
const CH=[['I · Os detalhes','O que só você vai sentir.','Amarrações, forros e acabamentos pensados para o dia inteiro. Na última prova, a beleza encontra o vestido.'],['II · O sim','Vestir com a Amanda.','No dia, a equipe cuida do fechamento e da cauda. A própria Amanda pode vestir você, onde estiver.']];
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
const ACC_TYPES=['Bolsa','Bota','Chapéu'];
const ACC=[['ac:b-degrau','Bolsa','Bolsa Degrau'],['ac:b-eclipse','Bolsa','Bolsa Eclipse'],['ac:b-indigo','Bolsa','Bolsa Índigo'],['ac:b-tulipa','Bolsa','Bolsa Tulipa'],['ac:b-onda','Bolsa','Bolsa Onda'],['ac:b-no','Bolsa','Bolsa Nó'],['ac:b-bordeaux','Bolsa','Bolsa Bordeaux'],['ac:b-infinito','Bolsa','Bolsa Infinito Cacau'],['ac:b-champagne','Bolsa','Bolsa Champagne'],['ac:b-escultura','Bolsa','Bolsa Escultura'],['ac:b-perola','Bolsa','Bolsa Pérola'],
 ['ac:w-bota-raizes','Bota','Bota Raízes'],['ac:w-bota-aurora','Bota','Bota Aurora'],['ac:w-chapeu-raizes','Chapéu','Chapéu Raízes'],['ac:w-chapeu-aurora','Chapéu','Chapéu Aurora']];
const accThumb=id=>{const k=id.slice(3);return k.startsWith('b-')?'img/'+k+'-t.webp':'img/'+k+'.webp'};

/* ================= PROVADOR ================= */

// provador gratuito: modelos abertos de prova virtual (Hugging Face), rodando a partir do aparelho da cliente
async function provadorLivre(){
 const foto=got.corpo||got.rosto;if(!foto)throw new Error('sem foto');
 const urlPeca=piece.startsWith('ed:')?location.origin+'/pecas/'+piece.slice(3)+'.jpg':location.origin+'/cat/f/'+piece.slice(4)+'.jpg';
 const {Client,handle_file}=await import('https://cdn.jsdelivr.net/npm/@gradio/client/+esm');
 const pessoa=await (await fetch(foto)).blob(),roupa=await (await fetch(urlPeca)).blob(),nome=nameOf(piece)||'vestido de alta costura';
 const tenta=[
  async()=>{const c=await Client.connect('yisol/IDM-VTON');const r=await c.predict('/tryon',{dict:{background:handle_file(pessoa),layers:[],composite:null},garm_img:handle_file(roupa),garment_des:nome,is_checked:true,is_checked_crop:false,denoise_steps:30,seed:42});return r.data[0]},
  async()=>{const c=await Client.connect('Kwai-Kolors/Kolors-Virtual-Try-On');const r=await c.predict('/tryon',{person_img:handle_file(pessoa),garment_img:handle_file(roupa),seed:0,randomize_seed:true});return r.data[0]}
 ];
 for(const f of tenta){try{const o=await f();const u=o&&(o.url||o.path||(typeof o==='string'?o:''));if(u)return u}catch(e){console.warn('provador livre',e)}}
 throw new Error('provador indisponível')}
const pv=$('.pv2'),got={};
$$('.pv-nav button').forEach(b=>b.onclick=()=>{const k=+b.dataset.s;$$('.pv-nav button').forEach(x=>x.setAttribute('aria-selected',String(x===b)));$$('.pv-step').forEach((st,i)=>st.classList.toggle('on',i===k))});
let piece=null;const accSel=new Set();
const EDP=[['ed:brocado','img/brocado.webp','Preto sobre ouro'],['ed:mare','img/mare.webp','Maré vermelha'],['ed:pedraria','img/pedraria.webp','Pedraria']];
function shrink(file){return new Promise((ok,no)=>{const im=new Image();im.onload=()=>{const m=1024,k=Math.min(1,m/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(im.src);ok(c.toDataURL('image/jpeg',.88))};im.onerror=no;im.src=URL.createObjectURL(file)})}
const nameOf=id=>{if(id.startsWith('ac:'))return (ACC.find(a=>a[0]===id)||[,,''])[2];if(id.startsWith('ed:'))return (EDP.find(e=>e[0]===id)||[,,''])[2];const c=CAT.find(x=>x.id===+id.slice(4));return c?c.n:''};
function selTxt(){const parts=[];if(piece)parts.push(nameOf(piece));accSel.forEach(a=>parts.push(nameOf(a)));$('.pv-sel',pv).textContent=parts.length?parts.join(' · '):'Escolha a peça';$('.pv-acc-n',pv).textContent=accSel.size?accSel.size+' de 3':'opcional';$('.pv-go',pv).disabled=!piece;const mini=$('.pv-mini',pv);if(mini){const ids=[piece,...accSel].filter(Boolean);mini.innerHTML=ids.map(id=>{const src=id.startsWith('ac:')?accThumb(id):id.startsWith('cat:')?'cat/t/'+id.slice(4)+'.webp':(EDP.find(e=>e[0]===id)||[,''])[1];return `<img src="${src}" alt="">`}).join('')}}
function chip(id,src,name){const full=id.startsWith('cat:')?'cat/f/'+id.slice(4)+'.jpg':id.startsWith('ac:')?'img/'+id.slice(3)+'.webp':src;return `<div class="pcw"><button type="button" class="pc" data-id="${id}" aria-pressed="false"><img src="${src}" alt="" loading="lazy"><span>${esc(name)}</span><i class="tick"></i></button><button type="button" class="pc-lens" data-src="${full}" data-n="${esc(name)}" aria-label="Lente em ${esc(name)}">${lensIcon}</button></div>`}
function wireLens(root){$$('.pc-lens',root).forEach(b=>b.onclick=e=>{e.stopPropagation();const ed=ED.find(x=>'img/'+x[0]+'.webp'===b.dataset.src);openLens(b.dataset.src,ed?ed[2]:null,b.dataset.n)})}
catReady.then(()=>{
 const dresses=CAT.filter(c=>['Vestido','Corset','Conjunto'].includes(c.t)).slice(0,14);
 $('.pv-dress',pv).innerHTML=EDP.map(e=>chip(e[0],e[1],e[2])).join('')+dresses.map(c=>chip('cat:'+c.id,'cat/t/'+c.id+'.webp',c.n)).join('');
 $$('.pv-dress .pc',pv).forEach(b=>b.onclick=()=>{piece=b.dataset.id;$$('.pv-dress .pc',pv).forEach(x=>x.setAttribute('aria-pressed',String(x===b)));selTxt()});wireLens($('.pv-dress',pv));
 accTab('Bolsa');selTxt();
});
function accTab(t){$$('.pv-tabs button',pv).forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===t)));
 $('.pv-acc',pv).innerHTML=ACC.filter(a=>a[1]===t).map(a=>chip(a[0],accThumb(a[0]),a[2])).join('');
 wireLens($('.pv-acc',pv));$$('.pv-acc .pc',pv).forEach(b=>{b.setAttribute('aria-pressed',String(accSel.has(b.dataset.id)));b.onclick=()=>{const id=b.dataset.id;if(accSel.has(id))accSel.delete(id);else{if(accSel.size>=3)return;accSel.add(id)}b.setAttribute('aria-pressed',String(accSel.has(id)));selTxt()}})}
$$('.pv-tabs button',pv).forEach(b=>b.onclick=()=>accTab(b.dataset.tab));
$$('.rail-nav button',pv).forEach(b=>b.onclick=()=>{const r=$('.'+b.dataset.r,pv);r.scrollBy({left:+b.dataset.d*r.clientWidth*.8,behavior:'smooth'})});
$$('.slot',pv).forEach(sl=>{const inp=$('input',sl),im=$('img',sl);inp.onchange=async()=>{const f=inp.files&&inp.files[0];if(!f||!f.type.startsWith('image/'))return;im.src=URL.createObjectURL(f);im.hidden=false;$('.ph',sl).hidden=true;sl.classList.add('got');try{got[sl.dataset.k]=await shrink(f)}catch(e){got[sl.dataset.k]=null}selTxt()}});
window.NoorProvar=id=>{catReady.then(()=>{const c=CAT.find(x=>'cat:'+x.id===id);if(!c)return;if(ACC_TYPES.includes(c.t)){accTab(c.t);if(!accSel.has(id)&&accSel.size<3)accSel.add(id);accTab(c.t)}else{piece=id;const b=$(`.pv-dress .pc[data-id="${id}"]`,pv);if(!b){$('.pv-dress',pv).insertAdjacentHTML('afterbegin',chip(id,'cat/t/'+c.id+'.webp',c.n));const nb=$(`.pv-dress .pc[data-id="${id}"]`,pv);nb.onclick=()=>{piece=id;$$('.pv-dress .pc',pv).forEach(x=>x.setAttribute('aria-pressed',String(x===nb)));selTxt()}}$$('.pv-dress .pc',pv).forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.id===id)))}selTxt();$('#provador').scrollIntoView({behavior:'smooth'})})};
$('.pv-go',pv).onclick=async()=>{const go=$('.pv-go',pv),out=$('.pv-out',pv);out.hidden=false;go.disabled=true;
 const st=(got.rosto||got.corpo)?['Lendo o rosto','Preservando seus traços','Vestindo a peça','Ajustando os acessórios']:['Lendo a modelo','Preservando rosto e corpo','Trocando os acessórios','Finalizando'];
 out.innerHTML=`<div class="steps2">${st.map(s=>`<span>${s}</span>`).join('')}</div>`;const sp2=$$('.steps2 span',out);
 
 if(!LIVE){sp2.forEach((s,i)=>setTimeout(()=>s.classList.add('ok'),reduce?0:700*(i+1)));setTimeout(()=>{out.insertAdjacentHTML('beforeend',`<p class="pv-err">Esta é a prévia. No site publicado, a imagem é gerada aqui.</p>`);go.disabled=false},reduce?0:3200);return}
 let i=0;const tick=setInterval(()=>{if(i<sp2.length-1)sp2[i++].classList.add('ok')},2800);
 try{const r=await fetch('/api/provador',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({rosto:got.rosto||null,corpo:got.corpo||null,peca:piece,acessorios:[...accSel]})});
  let d=await r.json().catch(()=>({}));
  if(!r.ok||!d.imagem){d={imagem:await provadorLivre()}}
  clearInterval(tick);
  sp2.forEach(s=>s.classList.add('ok'));
  const src=String(d.imagem);if(!/^(https:|data:image\/|blob:)/.test(src))throw new Error('Resposta inesperada.');
  const fig=document.createElement('figure');fig.className='pv-res';const img=document.createElement('img');img.alt='Você vestindo a peça escolhida';img.src=src;fig.appendChild(img);
  const cap=document.createElement('figcaption');cap.innerHTML='<b>Assim fica em você.</b><span>A Amanda ajusta tudo sob medida na prova.</span>';fig.appendChild(cap);
  const btn=document.createElement('button');btn.type='button';btn.className='cta';btn.textContent='Reservar minha prova';btn.onclick=()=>window.NoorAgenda&&window.NoorAgenda(null);
  out.appendChild(fig);out.appendChild(btn);const fu=document.createElement('div');fu.className='pv-full';fu.innerHTML='<button type="button" class="x" aria-label="Fechar">×</button><img alt="Você vestindo a peça escolhida"><p>Assim fica em você.</p>';fu.querySelector('img').src=src;const b2=btn.cloneNode(true);b2.onclick=()=>{fu.remove();window.NoorAgenda&&window.NoorAgenda(null)};fu.appendChild(b2);fu.querySelector('.x').onclick=()=>fu.remove();document.body.appendChild(fu)}
 catch(e){clearInterval(tick);const p=document.createElement('p');p.className='pv-err';p.textContent='Nosso provador está atendendo muitas clientes agora. Tente novamente em alguns instantes, ou reserve uma prova no ateliê.';out.appendChild(p);const b=document.createElement('button');b.type='button';b.className='cta';b.textContent='Reservar minha prova';b.onclick=()=>window.NoorAgenda&&window.NoorAgenda(null);out.appendChild(b)}
 go.disabled=false};

/* ================= FECHAMENTO: só as luzes dos postes, fixas ================= */
const close=$('.close'),cp=$('.cpic'),cim=$('img',cp);
const LAMP=[[37.7,31.4,9,1],[49.9,40,5.5,.95],[33.4,38.2,4,.8],[52.9,35.4,4,.8],[8.9,43.6,3.4,.85],[16.8,44.8,3,.8],[22.9,45.4,3,.8]];
cp.insertAdjacentHTML('beforeend','<i class="city" aria-hidden="true"></i>'+LAMP.map(l=>`<i class="glow" style="left:${l[0]}%;top:${l[1]}%;width:${l[2]*2}%;opacity:${l[3]}"></i>`).join(''));
function fitClose(){const W=close.clientWidth,H=close.clientHeight,ar=(cim.naturalWidth||863)/(cim.naturalHeight||1536);let w=W,h=W/ar;if(h<H){h=H;w=H*ar}cp.style.width=w+'px';cp.style.height=h+'px'}
new ResizeObserver(fitClose).observe(close);cim.addEventListener('load',fitClose);
const sig=$('.sig',close);sig.innerHTML='<span class="ink" aria-hidden="true">Amanda Freitas</span><i class="pen" aria-hidden="true"></i>';
new IntersectionObserver((es,o)=>{if(es[0].isIntersecting){close.classList.add('write');o.disconnect()}},{threshold:.35}).observe(close);
/* ================= WESTERN COUTURE ================= */
(()=>{const wc=$('.wc');if(!wc)return;
const S=(x,y,t,d,tags)=>({x,y,t,d,tags});
const LINES=[
 {nome:'NOOR · Raízes',sub:'Western Heritage · luxo atemporal',lead:'Marrom cacau profundo, para quem leva a estrada no sangue.',
  pal:['#4E3328','#73523F','#33241F','#A99470','#E4D8C5'],
  txt:'Feltro ultrafino, copa estruturada, couro entrelaçado à mão na bandinha, pequenas aplicações de ouro envelhecido e borda cuidadosamente polida. A bota acompanha em camurça cacau com bordado de folhagem em fio champagne.',
  pecas:[
   {img:'img/w-chapeu-raizes.webp',t:'Chapéu Raízes',ana:[[55,24,'Vinco central','l'],[44,36,'Copa','r'],[38,53,'Bandinha trançada','r',9],[64,52,'Medalhão','l',-14],[14,52,'Aba bordada','r'],[82,67,'Borda com cristais','l',7]],
    spots:[S(55,24,'Vinco central','Vinco longitudinal com depressões laterais, a assinatura da copa cattleman.',['COPA','FELTRO']),S(38,53,'Bandinha trançada','Couro cacau entrelaçado à mão, com placa de ouro envelhecido.',['COURO','À MÃO']),S(64,52,'Medalhão','Concho dourado vazado com cristal ao centro.',['OURO','CRISTAL']),S(15,55,'Aba bordada','Folhagem em fios dourados e cristais que acompanham a curva da aba.',['BORDADO','CRISTAIS']),S(82,67,'Borda','Borda debruada com contas douradas, polida peça por peça.',['ACABAMENTO'])]},
   {img:'img/w-bota-raizes.webp',t:'Bota Raízes',ana:[[37,40,'Bordado de folhagem',1],[26,14,'Alça',0],[26,55,'Vivo dourado',0],[23,76,'Salto empilhado',0],[52,74,'Biqueira bordada',1]],
    spots:[S(37,40,'Bordado de folhagem','Folhas em fio champagne, desenhadas para alongar a perna.',['BORDADO','FIO CHAMPAGNE']),S(26,55,'Vivo dourado','Filete fino que marca a costura lateral e desenha a silhueta.',['ACABAMENTO']),S(52,74,'Biqueira','Ponta fina com bordado espelhado ao cano.',['BICO FINO']),S(23,76,'Salto','Salto cubano em madeira empilhada, firme para o palco.',['MADEIRA'])]}
  ]},
 {nome:'NOOR · Aurora',sub:'Western Couture · alta chapelaria',lead:'Marfim champagne, concebido para figurinos especiais, apresentações e editoriais.',
  pal:['#E6DFCF','#F3EEE6','#C9BFAA','#B9A47A','#A9A8A3'],
  txt:'Feltro claro aveludado, aba larga esculpida, bandinha de couro marfim e trabalho artesanal de microcristais com fios metálicos champagne. Bordado inspirado na alta costura, sem transformar a peça em fantasia.',
  pecas:[
   {img:'img/w-chapeu-aurora.webp',t:'Chapéu Aurora',ana:[[50,23,'Vinco central','l'],[38,34,'Copa','r'],[49,49,'Medalhão','l',-12],[10,48,'Aba esculpida','r',10],[90,52,'Microcristais','l'],[50,69,'Pérolas','l',6]],
    spots:[S(50,23,'Vinco central','Copa aveludada com vinco suave, em feltro marfim.',['COPA','FELTRO']),S(49,49,'Bandinha','Couro marfim lavrado com medalhão de filigrana e cristal.',['FILIGRANA','CRISTAL']),S(10,50,'Aba esculpida','Arabescos em fio champagne cravejados de microcristais.',['BORDADO','MICROCRISTAIS']),S(50,69,'Borda','Contorno de pérolas e cristais que segue toda a aba.',['PÉROLAS'])]},
   {img:'img/w-bota-aurora.webp',t:'Bota Aurora',ana:[[40,32,'Arabescos de cristal',1],[43,27,'Rosácea',0],[27,56,'Filete dourado',0],[22,74,'Salto em madeira',0],[52,74,'Biqueira bordada',1]],
    spots:[S(43,28,'Rosácea','Flor de cristal que ilumina o cano.',['CRISTAL']),S(40,40,'Arabescos','Fios dourados contornando microcristais em movimento.',['BORDADO','FIO DOURADO']),S(27,56,'Filete','Vivo metálico que desenha a costura lateral.',['ACABAMENTO']),S(52,74,'Biqueira','Bico fino com folhagem cravejada.',['MICROCRISTAIS']),S(22,74,'Salto','Madeira natural empilhada, acabamento acetinado.',['MADEIRA'])]}
  ]}
];
const tabs=$$('.wc-tabs button',wc),rail=$('.wc-rail',wc);
function show(l){const L=LINES[l];tabs.forEach((b,i)=>b.setAttribute('aria-selected',String(i===l)));wc.dataset.l=l;
 $('.wc-sub',wc).textContent=L.sub;$('.wc-name',wc).textContent=L.nome;$('.wc-lead',wc).textContent=L.lead;$('.wc-txt',wc).textContent=L.txt;
 $('.wc-pal',wc).innerHTML=L.pal.map(c=>`<i style="background:${c}" title="${c}"></i>`).join('');
 rail.innerHTML=L.pecas.map((p,i)=>`<figure class="wc-card"><div class="wc-pic"><img src="${p.img}" alt="${esc(p.t)}" loading="lazy" draggable="false"><span class="wc-sig" aria-hidden="true">NOOR</span>
  <svg class="wc-ana" viewBox="0 0 100 133.3" preserveAspectRatio="none" aria-hidden="true">${p.ana.map(a=>{const R=a[3]?a[3]==='r':a[0]<50,dy=a[4]??-6,y=a[1]*1.333,lx=R?a[0]+12:a[0]-12,ly=(a[1]+dy)*1.333;return `<g><circle cx="${a[0]}" cy="${y}" r=".9"/><polyline points="${a[0]},${y} ${lx},${ly}"/></g>`}).join('')}</svg>
  ${p.ana.map(a=>{const R=a[3]?a[3]==='r':a[0]<50,lx=R?a[0]+12:a[0]-12;return `<span class="wc-lab ${R?'r':'l'}" style="left:${lx}%;top:${a[1]+(a[4]??-6)}%">${esc(a[2])}</span>`}).join('')}
  </div><figcaption><b>${esc(p.t)}</b><span><button type="button" class="wc-lens" aria-label="Lente em ${esc(p.t)}">${lensIcon}</button></span></figcaption></figure>`).join('');
 $$('.wc-card',rail).forEach((c,i)=>{const p=L.pecas[i];
  $('.wc-lens',c).onclick=()=>openLens(p.img,p.spots,p.t);$('.wc-pic',c).onclick=()=>openLens(p.img,p.spots,p.t)});
 rail.scrollLeft=0}
tabs.forEach((b,i)=>b.onclick=()=>show(i));show(0);
// os detalhes aparecem só ao tocar na lupa (lente)
})();
/* ================= BOLSAS ================= */
(()=>{const bs=$('.bg2');if(!bs)return;
const S=(x,y,t,d,tags)=>({x,y,t,d,tags});
const B=[
 ['degrau','Degrau','dia','Camurça caramelo e couro',[S(57,57,'Recorte em degrau','A camurça encontra o couro num corte arquitetônico, marcado por vivo fino.',['RECORTE','COURO']),S(40,48,'Camurça caramelo','Toque aveludado, cor de café com leite ao sol.',['CAMURÇA']),S(68,30,'Alça ajustável','Passante de couro que regula a altura no ombro.',['AJUSTE']),S(75,78,'Base em couro','Couro liso que protege e dá forma à bolsa.',['ESTRUTURA'])]],
 ['eclipse','Eclipse','dia','Couro marfim e verde floresta',[S(62,60,'Painel marfim','Um disco de couro claro, como a lua sobre a floresta.',['COURO','MARFIM']),S(20,62,'Lateral esculpida','Volume verde moldado em curva contínua.',['ESCULTURA']),S(40,28,'Zíper dourado','Fecho metálico escondido no contorno.',['METAL']),S(60,10,'Alça','Alça marfim pespontada, firme na mão.',['PESPONTO'])]],
 ['indigo','Índigo','dia','Tecelagem azul e couro preto',[S(55,73,'Tecelagem índigo','Fios azul cobalto, preto e prata trançados em diagonal.',['TRAMA','ÍNDIGO']),S(17,83,'Terminal de couro','Laterais em couro preto que estruturam o cilindro.',['COURO']),S(70,40,'Fivela','Fivela metálica para regular a alça.',['METAL']),S(75,58,'Fecho','Zíper discreto ao longo do topo.',['FECHO'])]],
 ['tulipa','Tulipa','dia','Couro mostarda, forro bordô',[S(35,60,'Gomos','Painéis costurados que desenham uma flor fechada.',['VOLUME']),S(52,48,'Cordão','Fechamento em cordão com terminais de couro.',['CORDÃO']),S(45,22,'Forro bordô','Camurça vinho que aparece ao abrir.',['FORRO']),S(82,85,'Alça longa','Para usar transversal, com as mãos livres.',['TRANSVERSAL'])]],
 ['onda','Onda','dia','Linho lilás e moldura de madeira',[S(45,45,'Relevo de ondas','Ondas em alto relevo, costuradas à mão sobre o linho.',['RELEVO','À MÃO']),S(55,23,'Moldura de madeira','Fecho em madeira nobre polida com trava dourada.',['MADEIRA']),S(25,60,'Linho lilás','Trama aparente em tom de lavanda.',['LINHO']),S(60,85,'Alça ameixa','Couro ameixa que contrasta com o lilás.',['COURO'])]],
 ['no','Nó','dia','Couro azul tempestade',[S(68,48,'Torção','A alça se enrola sobre o corpo num nó macio.',['NÓ','COURO']),S(60,73,'Prega diagonal','Uma dobra que segue o movimento do corpo.',['DRAPEADO']),S(52,15,'Alça larga','Larga e confortável, assenta no ombro.',['CONFORTO'])]],
 ['bordeaux','Bordeaux','dia','Camurça vinho e couro',[S(40,52,'Camurça vinho','Cor de vinho envelhecido, toque profundo.',['CAMURÇA']),S(65,58,'Recorte curvo','Uma linha em couro que atravessa a frente.',['RECORTE']),S(48,25,'Alça vazada','Alça de mão recortada no próprio couro.',['ALÇA']),S(82,70,'Cantoneiras','Couro nas pontas para proteger e desenhar.',['ACABAMENTO'])]],
 ['infinito','Infinito Cacau','noite','Couro cacau, ouro e pérolas',[S(52,37,'Fecho infinito','Laço do infinito em ouro cravejado de cristais.',['OURO','CRISTAIS']),S(20,62,'Pingente','Franjas de correntes douradas com o símbolo da casa.',['FRANJA']),S(45,60,'Folhas de pérolas','Folhagem em couro texturizado contornada por pérolas.',['PÉROLAS','BORDADO']),S(63,72,'Filete dourado','Uma onda de metal que separa o liso do bordado.',['METAL']),S(21,88,'Pés dourados','Pequenos apoios que protegem a base.',['DETALHE'])]],
 ['champagne','Champagne','noite','Cetim champagne e cristais',[S(60,48,'Cristal central','Cristal em lapidação esmeralda abraçado por pavé.',['CRISTAL']),S(35,20,'Alça cravejada','Arco dourado coberto de pedras.',['PAVÉ']),S(22,52,'Pingente de pérola','Pérola com franja de gotas de cristal.',['PÉROLA']),S(40,70,'Pregas de cetim','Cetim drapeado em leque sob a aba.',['CETIM']),S(20,84,'Franja de cristais','Gotas que se movem a cada passo.',['MOVIMENTO'])]],
 ['escultura','Escultura','dia','Couro bordô e aço',[S(68,32,'Alça de aço','Um arco de metal escovado que vira escultura.',['METAL']),S(40,60,'Faixas cruzadas','Couro bordô que se envolve em camadas.',['COURO','ESCULTURA']),S(52,48,'Pesponto','Costura tom sobre tom que acompanha as curvas.',['PESPONTO'])]],
 ['perola','Pérola','noite','Madrepérola e ouro',[S(50,58,'Madrepérola','Lâminas de madrepérola com brilho iridescente.',['MADREPÉROLA']),S(51,21,'Botão de cristal','Flor de pavé com cristal facetado ao centro.',['CRISTAL']),S(25,55,'Lâminas douradas','Ouro polido que desenha uma concha em movimento.',['OURO']),S(72,40,'Pavé','Faixa cravejada que contorna a forma.',['PAVÉ'])]]
];
const grid=$('.bg2-grid',bs),tabs=$$('.bg2-tabs button',bs);
grid.innerHTML=B.map((b,i)=>`<button type="button" class="bg2-c" data-k="${b[2]}" data-i="${i}" aria-label="Abrir a lente na bolsa ${esc(b[1])}"><img src="img/b-${b[0]}-t.webp" alt="" loading="lazy" draggable="false"><span class="bg2-cap"><b>${esc(b[1])}</b><small>${esc(b[3])}</small></span><i class="bg2-l" aria-hidden="true">${lensIcon}</i></button>`).join('');
$$('.bg2-c',grid).forEach(c=>c.onclick=()=>{const b=B[+c.dataset.i];openLens('img/b-'+b[0]+'.webp',b[4],b[1])});
tabs.forEach(t=>t.onclick=()=>{const f=t.dataset.f;tabs.forEach(x=>x.setAttribute('aria-selected',String(x===t)));$$('.bg2-c',grid).forEach(c=>c.hidden=!(f==='all'||c.dataset.k===f))});
})();
/* ================= JOALHERIA ================= */
(()=>{const jw=$('.jw');if(!jw)return;
const S=(x,y,t,d,tags)=>({x,y,t,d,tags});
const J=[
 {k:'esmeralda',n:'Asas de Esmeralda',tipo:'Colar de alta joalheria',d:'Duas asas de diamantes que se encontram numa esmeralda em gota, como um voo que pousa no colo.',spec:['Esmeralda em lapidação gota','Diamantes redondos e baguetes','Ouro rosé','Pendente de diamante'],
  spots:[S(51,61,'Esmeralda gota','Verde profundo em lapidação pera, presa por garras finas.',['ESMERALDA']),S(74,47,'Asas cravejadas','Fileiras de diamantes que se abrem como penas.',['PAVÉ','DIAMANTES']),S(68,58,'Baguetes','Diamantes retangulares que dão ritmo às asas.',['BAGUETE']),S(51,81,'Gota final','Um diamante pera que balança abaixo da esmeralda.',['DIAMANTE']),S(13,40,'Ouro rosé','Estrutura em ouro rosé que abraça o pescoço.',['OURO ROSÉ'])]},
 {k:'gota',n:'Gota de Luz',tipo:'Colar e brincos',d:'Um fio de luz que se cruza no colo e solta uma gota de diamante. Os brincos repetem o mesmo gesto.',spec:['Diamante em lapidação gota','Aro cravejado','Ouro rosé polido','Brincos combinando'],
  spots:[S(51,78,'Gota de diamante','Pendente em lapidação pera que capta toda a luz.',['DIAMANTE']),S(52,70,'Laço cruzado','O aro se cruza sobre si, leve e fluido.',['DESENHO']),S(75,57,'Aro cravejado','Diamantes alinhados ao longo do colar.',['PAVÉ']),S(20,13,'Brinco espiral','Uma espiral cravejada que acompanha o lóbulo.',['BRINCO']),S(20,20,'Gota do brinco','A mesma gota do colar, em escala menor.',['CONJUNTO'])]},
 {k:'perola',n:'Pérola Imperial',tipo:'Colar e brincos',d:'Dois fios de pérolas presos por folhas de diamante, com uma pérola em gota ao centro. Clássico, para durar gerações.',spec:['Pérolas em fio duplo','Pérola gota central','Folhas cravejadas','Ouro rosé'],
  spots:[S(51,77,'Pérola gota','Pérola de brilho acetinado pendendo das folhas.',['PÉROLA']),S(50,62,'Folhas de diamante','Folhagem cravejada que une os dois fios.',['PAVÉ']),S(20,56,'Fio duplo','Duas voltas de pérolas uniformes.',['PÉROLAS']),S(19,12,'Brinco folha','Folha cravejada com pérola gota.',['BRINCO'])]}
];
const img=$('.jw-stage img',jw),stage=$('.jw-stage',jw),th=$('.jw-thumbs',jw);$('.jw-l',jw).innerHTML=lensIcon;let ji=0,jt=0;
th.innerHTML=J.map((j,i)=>`<button type="button" role="tab" aria-label="${esc(j.n)}"><img src="img/j-${j.k}-t.webp" alt="" loading="lazy"><span>${esc(j.n)}</span></button>`).join('');
function show(i,auto){ji=(i+J.length)%J.length;const j=J[ji];
 stage.classList.remove('in');void stage.offsetWidth;img.src='img/j-'+j.k+'.webp';img.alt=j.n;stage.classList.add('in');
 $('.jw-n',jw).textContent=String(ji+1).padStart(2,'0')+' · '+j.tipo;$('h3',jw).textContent=j.n;$('.jw-d',jw).textContent=j.d;
 $('.jw-spec',jw).innerHTML=j.spec.map(x=>`<li>${esc(x)}</li>`).join('');
 $$('button',th).forEach((b,k)=>b.setAttribute('aria-selected',String(k===ji)))}
$$('button',th).forEach((b,i)=>b.onclick=()=>{clearInterval(jt);show(i)});
stage.onclick=()=>{clearInterval(jt);const j=J[ji];openLens('img/j-'+j.k+'.webp',j.spots,j.n)};
$('.jw-go',jw).onclick=()=>window.NoorAgenda&&window.NoorAgenda(null);
let sx=null;stage.addEventListener('pointerdown',e=>sx=e.clientX);stage.addEventListener('pointerup',e=>{if(sx!==null&&Math.abs(e.clientX-sx)>50){clearInterval(jt);show(ji+(e.clientX<sx?1:-1));stage.dataset.sw=1;setTimeout(()=>delete stage.dataset.sw,50)}sx=null});
stage.addEventListener('click',e=>{if(stage.dataset.sw){e.stopImmediatePropagation()}},true);
show(0);new IntersectionObserver(es=>{clearInterval(jt);if(es[0].isIntersecting&&!reduce)jt=setInterval(()=>show(ji+1),7000)},{threshold:.5}).observe(jw);
})();
})();

(()=>{const f=document.querySelectorAll('.pl .film img');if(f.length<2)return;const dur=[13000,8000,8000];let i=0;
 const step=()=>{const o=f[i];i=(i+1)%f.length;const n=f[i];n.classList.remove('on');void n.offsetWidth;n.classList.add('on');setTimeout(()=>o.classList.remove('on'),2300);setTimeout(step,dur[i])};
 setTimeout(step,dur[0])})();
(()=>{const p=document.getElementById('provador');if(p)new IntersectionObserver(es=>document.body.classList.toggle('in-prov',es[0].isIntersecting),{threshold:.25}).observe(p)})();
