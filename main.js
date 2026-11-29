'use strict';
(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* Cabeçalho translúcido e menu */
const mast=$('.mast'),hero=$('.hero');
const onScroll=()=>mast.classList.toggle('solid',scrollY>innerHeight*.7);addEventListener('scroll',onScroll,{passive:true});onScroll();
const menu=$('.menu');$('.burger').onclick=()=>menu.classList.add('on');$('.menu .x').onclick=()=>menu.classList.remove('on');$$('.menu a').forEach(a=>a.onclick=()=>menu.classList.remove('on'));

/* Como se fala Nóor */
const sayBtn=$('.say');
function pronounce(){sayBtn.classList.add('on');setTimeout(()=>sayBtn.classList.remove('on'),1800);const ok=window.NoorSay&&window.NoorSay('Nur. Nóor quer dizer luz.',{rate:.92});if(!ok){sayBtn.classList.add('ph');setTimeout(()=>sayBtn.classList.remove('ph'),2600)}}
sayBtn.onclick=pronounce;
$('.word').addEventListener('click',()=>{if(scrollY<innerHeight*.5)pronounce()});

/* Abertura: a luz acompanha o dedo, aberta, como vista de longe */
const veil=$('.veil'),hint=$('.hint');
let tx=.5,ty=.42,x=.5,y=.42,r=17,tr=17,last=0,touched=false;
const move=(cx,cy)=>{const b=hero.getBoundingClientRect();tx=(cx-b.left)/b.width;ty=(cy-b.top)/b.height;last=performance.now();if(!touched){touched=true;hint.style.opacity=0}};
hero.addEventListener('pointermove',e=>move(e.clientX,e.clientY));
hero.addEventListener('pointerdown',e=>{move(e.clientX,e.clientY);tr=26});addEventListener('pointerup',()=>tr=17);
hero.addEventListener('touchmove',e=>{const t=e.touches[0];if(t)move(t.clientX,t.clientY)},{passive:true});
(function loop(now){requestAnimationFrame(loop);if(scrollY>innerHeight)return;if(now-last>2600){const k=now/1000;tx=.5+.22*Math.sin(k*.4);ty=.4+.12*Math.sin(k*.62+1)}
 const e=reduce?1:.05;x+=(tx-x)*e;y+=(ty-y)*e;r+=(tr-r)*.08;veil.style.setProperty('--x',(x*100).toFixed(2)+'%');veil.style.setProperty('--y',(y*100).toFixed(2)+'%');veil.style.setProperty('--r',r.toFixed(2)+'vmax')})(0);
const vid=$('.hero video');if(vid){vid.muted=true;vid.play().catch(()=>{})}

/* Trilho HUD: em que capítulo a cliente está */
const rail=$('.hudrail'),secs=$$('[data-code]');
function railUpd(){const mid=innerHeight/2;let cur=0;secs.forEach((s,i)=>{if(s.getBoundingClientRect().top<mid)cur=i});const s=secs[cur],b=s.getBoundingClientRect();
 rail.classList.toggle('on',scrollY>innerHeight*.6&&!document.body.classList.contains('cg-open'));$('.hr-code',rail).textContent=String(cur).padStart(2,'0');$('.hr-name',rail).textContent=s.dataset.code;
 $('i b',rail).style.setProperty('--p',Math.max(0,Math.min(100,(mid-b.top)/b.height*100)).toFixed(1)+'%')}
addEventListener('scroll',railUpd,{passive:true});railUpd();

/* Editorial: baralho para folhear */
const ED=[['capa','Coroa de estrelas'],['brocado','Preto sobre ouro'],['mare','Maré vermelha'],['pedraria','Pedraria'],['veludo','Veludo noturno'],['seda','Seda à luz de vela'],['laco','O laço'],['estacao','A estação'],['lua','Lua sobre a cidade'],['cristal','Cristal'],['biblioteca','A biblioteca'],['paris','Paris'],['salao','O salão'],['noiva','Depois da chuva'],['prova','A prova'],['fachada','A casa']];
const deck=$('.deck');let di=0;
deck.innerHTML=ED.map((e,i)=>`<figure class="card" data-i="${i}"><img src="img/${e[0]}.webp" alt="${esc(e[1])}" loading="${i<3?'eager':'lazy'}"><span class="crn k1"></span><span class="crn k2"></span>${e[0]==='brocado'?'<a class="lens" href="#lente">LER A PEÇA COM A LENTE</a>':''}<figcaption class="cap"><b>${esc(e[1])}</b><small>ED · ${String(i+1).padStart(2,'0')}</small></figcaption></figure>`).join('');
const cards=$$('.card',deck);
function lay(drag=0){cards.forEach((c,i)=>{const k=(i-di+cards.length)%cards.length;let t,o=1,z=cards.length-k;
 if(k===0)t=`translateX(${drag}px) rotate(${drag/22}deg)`;else if(k<4)t=`translateY(${k*-14}px) scale(${1-k*.05}) rotate(${(k%2?1:-1)*k*1.6}deg)`;else if(k===cards.length-1){t=`translateX(-130%) rotate(-12deg)`;o=0;z=0}else{t=`translateY(-42px) scale(.85)`;o=0}
 c.style.transform=t;c.style.opacity=o;c.style.zIndex=z;c.style.filter=k===0?'none':`brightness(${1-k*.18})`;c.style.transition=drag?'none':''});
 $('.dcount').textContent=String(di+1).padStart(2,'0')+' / '+cards.length}
const go=d=>{di=(di+d+cards.length)%cards.length;lay()};
$('.dnext').onclick=()=>go(1);$('.dprev').onclick=()=>go(-1);
deck.addEventListener('keydown',e=>{if(e.key==='ArrowRight')go(1);if(e.key==='ArrowLeft')go(-1)});
let sx=null,dx=0,moved=false;
deck.addEventListener('pointerdown',e=>{if(e.target.closest('.lens'))return;sx=e.clientX;dx=0;moved=false;deck.setPointerCapture(e.pointerId)});
deck.addEventListener('pointermove',e=>{if(sx===null)return;dx=e.clientX-sx;if(Math.abs(dx)>6)moved=true;lay(dx)});
deck.addEventListener('pointerup',()=>{if(sx===null)return;sx=null;if(Math.abs(dx)>60)go(dx<0?1:-1);else if(!moved)go(1);else lay()});
deck.addEventListener('pointercancel',()=>{sx=null;lay()});
lay();

/* A Lente: HUD */
window.NoorHUD($('.stage'),[
 {x:54,y:50,t:'Corset estruturado',d:'Tafetá negro sobre barbatanas internas. Desenha a cintura e sustenta a postura a noite inteira.',tags:['SOB MEDIDA','BARBATANAS']},
 {x:55,y:70,t:'Ponta em V',d:'O corset termina em ponta sobre a saia e alonga a linha do tronco.',tags:['LINHA','PROPORÇÃO']},
 {x:64,y:79,t:'Borlas douradas',d:'Borlas metálicas presas uma a uma. Balançam a cada passo e acendem com a luz.',tags:['FEITO À MÃO','MOVIMENTO']},
 {x:51,y:91,t:'Bordado de medalhões',d:'Paetês, canutilhos e espelhos formam flores de ouro sobre o preto. Cada medalhão é montado à mão.',tags:['BORDADO','PRETO E OURO']},
 {x:33,y:90,t:'Bolsa de contas',d:'A cúpula de contas douradas completa o look. Peças como esta vivem no acervo da casa.',tags:['ACERVO']}
],{left:'NOOR · LENTE',right:'PRETO SOBRE OURO'});

/* Primeira Luz */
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

/* Antes do Sim: cada capítulo troca a imagem quando passa pelo meio da tela */
const pics=$$('.sim .pin img'),rl=$$('.sim .rail i');
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){const i=+e.target.dataset.i;pics.forEach((p,k)=>p.classList.toggle('on',k===i));rl.forEach((p,k)=>p.classList.toggle('on',k===i))}}),{rootMargin:'-45% 0px -45% 0px',threshold:0});
$$('.beat').forEach(b=>io.observe(b));

/* Provador de Luz: no site publicado chama /api/provador; na demonstração mostra a leitura */
const LIVE=/^https?:$/.test(location.protocol)&&!/(claude|claudeusercontent|anthropic)\./.test(location.hostname)&&location.hostname!=='localhost';
const pv=$('.pv'),got={};let piece='brocado';
$$('.pk',pv).forEach(b=>b.onclick=()=>{piece=b.dataset.p;$$('.pk',pv).forEach(x=>x.setAttribute('aria-pressed',String(x===b)))});
function shrink(file){return new Promise((ok,no)=>{const im=new Image();im.onload=()=>{const m=1024,k=Math.min(1,m/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(im.src);ok(c.toDataURL('image/jpeg',.86))};im.onerror=no;im.src=URL.createObjectURL(file)})}
$$('.slot',pv).forEach(sl=>{const inp=$('input',sl),im=$('img',sl);inp.onchange=async()=>{const f=inp.files&&inp.files[0];if(!f||!f.type.startsWith('image/'))return;im.src=URL.createObjectURL(f);im.hidden=false;$('.ph',sl).hidden=true;sl.classList.add('got');try{got[sl.dataset.k]=await shrink(f)}catch(e){got[sl.dataset.k]=null}$('.pv-go',pv).disabled=!(got.corpo||got.rosto)}});
$('.pv-go',pv).onclick=async()=>{const go=$('.pv-go',pv),out=$('.pv-out',pv);out.hidden=false;go.disabled=true;
 const st=['Lendo o rosto','Mapeando a silhueta','Vestindo a peça','Acendendo a luz'];
 out.innerHTML=`<div class="steps2">${st.map(s=>`<span>${s}</span>`).join('')}</div>`;const sp=$$('.steps2 span',out);
 out.scrollIntoView({behavior:'smooth',block:'nearest'});
 if(!LIVE){sp.forEach((s,i)=>setTimeout(()=>s.classList.add('ok'),reduce?0:700*(i+1)));setTimeout(()=>{out.insertAdjacentHTML('beforeend',`<h3>Leitura concluída.</h3><p>Nesta demonstração a imagem não é gerada. No site publicado, com o serviço de IA ligado, você aparece aqui vestindo a peça.</p>`);go.disabled=false},reduce?0:3200);return}
 let i=0;const tick=setInterval(()=>{if(i<sp.length-1)sp[i++].classList.add('ok')},2600);
 try{const r=await fetch('/api/provador',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({rosto:got.rosto||null,corpo:got.corpo||null,peca:piece})});
  const d=await r.json().catch(()=>({}));clearInterval(tick);sp.forEach(s=>s.classList.add('ok'));
  if(!r.ok||!d.imagem)throw new Error(d.erro||'Não foi possível gerar a imagem agora.');
  const src=String(d.imagem);if(!/^(https:|data:image\/)/.test(src))throw new Error('Resposta inesperada.');
  const fig=document.createElement('figure');fig.className='pv-res';const img=document.createElement('img');img.alt='Você vestindo a peça escolhida';img.src=src;fig.appendChild(img);
  const cap=document.createElement('figcaption');cap.innerHTML='<b>Assim a peça fica em você.</b><span>Gostou? A Amanda ajusta tudo sob medida na prova.</span>';fig.appendChild(cap);
  const btn=document.createElement('button');btn.type='button';btn.className='cta';btn.textContent='Reservar minha prova';btn.onclick=()=>window.NoorAgenda&&window.NoorAgenda(null);
  out.appendChild(fig);out.appendChild(btn);fig.scrollIntoView({behavior:'smooth',block:'center'})}
 catch(e){clearInterval(tick);const p=document.createElement('p');p.className='pv-err';p.textContent=e.message||'Não foi possível gerar a imagem agora.';out.appendChild(p)}
 go.disabled=false};

/* Fechamento: luzes douradas sobre a foto em preto e branco, e a assinatura sendo escrita */
const close=$('.close'),cp=$('.cpic'),cim=$('img',cp);
const L=[[37.5,31,9],[49.5,39.5,4],[2,52.5,6],[16,52.5,6],[8,43.5,3],[22.5,45.5,3],[67,46,3],[60,40,2.5]],ST=[[9,66,8,26],[15,62,5,16]],FAR=[[4,40],[11,41.5],[14,38],[19,43],[26,44],[29,40.5],[33,46],[7,47],[24,48.5],[58,44],[63,42.5],[70,44.5],[74,41],[45,44],[52,46]];
cp.insertAdjacentHTML('beforeend',L.map(l=>`<i class="glow" style="left:${l[0]}%;top:${l[1]}%;width:${l[2]*2}%;aspect-ratio:1;animation-delay:${(Math.random()*3).toFixed(2)}s"></i>`).join('')+FAR.map(f=>`<i class="glow far" style="left:${f[0]}%;top:${f[1]}%;width:${(1.2+Math.random()*1.4).toFixed(2)}%;aspect-ratio:1;animation-duration:${(2.4+Math.random()*4).toFixed(2)}s;animation-delay:${(Math.random()*4).toFixed(2)}s"></i>`).join('')+ST.map(s=>`<i class="glow streak" style="left:${s[0]}%;top:${s[1]}%;width:${s[2]}%;height:${s[3]}%"></i>`).join(''));
function fitClose(){const W=close.clientWidth,H=close.clientHeight,ar=(cim.naturalWidth||863)/(cim.naturalHeight||1536);let w=W,h=W/ar;if(h<H){h=H;w=H*ar}cp.style.width=w+'px';cp.style.height=h+'px'}
new ResizeObserver(fitClose).observe(close);cim.addEventListener('load',fitClose);
new IntersectionObserver((es,o)=>{if(es[0].isIntersecting){close.classList.add('write');o.disconnect()}},{threshold:.4}).observe(close);
})();
