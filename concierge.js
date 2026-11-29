'use strict';
/* Concierge NOOR: inteligência com voz que responde sobre a casa, e a agenda de visitas */
(()=>{
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const WK=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'],wk=['dom','seg','ter','qua','qui','sex','sáb'],MO=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const ADDR='Rua Inglaterra, 88, Jardim Europa, São Paulo';
let tts=null,dict=null,sample=null,voiceOn=true,speaking=false;
if(window.claude&&claude.use){claude.use('sample').then(s=>sample=s).catch(()=>{});claude.use('tts').then(t=>{tts=t;if(t){t.onState(({state})=>{speaking=state==='speaking'});document.body.classList.add('has-tts')}}).catch(()=>{});claude.use('dictation').then(d=>{dict=d;if(d){document.body.classList.add('has-mic');attachDict()}}).catch(()=>{})}
const LIVEC=/^https?:$/.test(location.protocol)&&!/(claude|claudeusercontent|anthropic)\./.test(location.hostname)&&!/^(localhost|127\.)/.test(location.hostname);
const player=new Audio();player.preload='auto';player.volume=.8;player.onplay=()=>speaking=true;player.onended=player.onpause=()=>speaking=false;
const SILENT=(()=>{const n=800,b=new ArrayBuffer(44+n),v=new DataView(b),w=(o,t)=>{for(let i=0;i<t.length;i++)v.setUint8(o+i,t.charCodeAt(i))};w(0,'RIFF');v.setUint32(4,36+n,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,8000,true);v.setUint16(32,1,true);v.setUint16(34,8,true);w(36,'data');v.setUint32(40,n,true);for(let i=0;i<n;i++)v.setUint8(44+i,128);return URL.createObjectURL(new Blob([b],{type:'audio/wav'}))})();
let unlocked=false;function unlock(){if(unlocked)return;unlocked=true;try{player.src=SILENT;player.play().catch(()=>{})}catch(e){}}
addEventListener('pointerdown',unlock,{once:true});
const vozCache=new Map();
const FALADO=t=>String(t).replace(/\bNOOR\b|\bNoor\b/g,'Nur');
function pedeVoz(text){if(vozCache.has(text))return vozCache.get(text);
 const pr=fetch('/api/voz',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({texto:text})}).then(r=>r.json()).then(d=>{if(!d.audio)throw 0;return d.audio});
 pr.catch(()=>vozCache.delete(text));vozCache.set(text,pr);return pr}
// voz do sistema como reserva: escolhe a voz feminina mais natural do aparelho
let vozSis=null;const PREF=[/luciana/i,/francisca/i,/fernanda/i,/vit[oó]ria/i,/thalita/i,/maria/i,/female|feminin/i,/google portugu[eê]s do brasil/i];
function escolhe(){const vs=(window.speechSynthesis&&speechSynthesis.getVoices())||[];const br=vs.filter(v=>/pt[-_]BR/i.test(v.lang));const pool=br.length?br:vs.filter(v=>/^pt/i.test(v.lang));
 for(const re of PREF){const v=pool.find(v=>re.test(v.name)&&/enhanced|aprimorad|premium|natural/i.test(v.name))||pool.find(v=>re.test(v.name));if(v)return vozSis=v}vozSis=pool[0]||null}
if(window.speechSynthesis){escolhe();speechSynthesis.onvoiceschanged=escolhe}
function falaSis(text){return; if(!window.speechSynthesis)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(FALADO(text));u.lang='pt-BR';if(vozSis)u.voice=vozSis;u.rate=.94;u.pitch=1.02;u.onstart=()=>speaking=true;u.onend=()=>speaking=false;speechSynthesis.speak(u)}catch(e){}}
addEventListener('pointerdown',()=>{try{if(window.speechSynthesis){const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u)}}catch(e){}},{once:true});
if(LIVEC)setTimeout(()=>{pedeVoz('Nur.');pedeVoz(saudacao())},1800);
function saudacao(){const h=new Date().getHours();return (h>=12&&h<18?'Boa tarde':h>=18?'Boa noite':'Bom dia')+'. Eu sou a concierge da NOOR. Posso te contar sobre as criações, as noivas, o acervo ou reservar a sua visita.'}
function say(text,opt){opt=opt||{};
 if(LIVEC){let pronto=false;const tm=setTimeout(()=>{pronto=true},20000);
  pedeVoz(text).then(url=>{if(pronto)return;pronto=true;clearTimeout(tm);if(window.speechSynthesis)speechSynthesis.cancel();player.src=url;player.play().catch(()=>falaSis(text))}).catch(()=>{if(!pronto){pronto=true;clearTimeout(tm);falaSis(text)}});return true}
 if(tts){tts.speak(text,{voice:'glassy',language:'pt-BR'}).catch(()=>{});return true}
 falaSis(text);return true}
window.NoorSay=say;

/* ---------- AGENDA ---------- */
const ag=document.createElement('div');ag.className='ag';ag.setAttribute('role','dialog');ag.setAttribute('aria-label','Reservar uma visita');document.body.appendChild(ag);
const S={m:null,d:null,h:null,n:'',p:''};let step=0;
const days=[];{const d=new Date();d.setHours(12,0,0,0);while(days.length<8){d.setDate(d.getDate()+1);if(d.getDay()!==0)days.push(new Date(d))}}
const HRS=['10h','11h30','14h','15h30','17h','18h30'];
const prog=n=>`<div class="pr">${[0,1,2,3,4].map(i=>`<i class="${i<=n?'on':''}"></i>`).join('')}</div>`;
const when=()=>`${WK[S.d.getDay()]}, ${S.d.getDate()} de ${MO[S.d.getMonth()]}, às ${HRS[S.h]}`;
function gcal(){const d=S.d,[hh,mm]=HRS[S.h].replace('h',':').split(':');const st=new Date(d);st.setHours(+hh,+(mm||0),0,0);const en=new Date(st.getTime()+90*60000);const f=x=>x.getFullYear()+String(x.getMonth()+1).padStart(2,'0')+String(x.getDate()).padStart(2,'0')+'T'+String(x.getHours()).padStart(2,'0')+String(x.getMinutes()).padStart(2,'0')+'00';
 return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent('Visita ao ateliê NOOR')+'&dates='+f(st)+'/'+f(en)+'&ctz=America/Sao_Paulo&location='+encodeURIComponent(ADDR)+'&details='+encodeURIComponent('Visita privada · '+(S.m||''))}
const waze='https://www.waze.com/ul?q='+encodeURIComponent(ADDR)+'&navigate=yes';
const uber='https://m.uber.com/ul/?action=setPickup&pickup=my_location&dropoff[formatted_address]='+encodeURIComponent(ADDR)+'&dropoff[nickname]='+encodeURIComponent('NOOR Atelier');
function render(){
 let h=`<button class="x" type="button" aria-label="Fechar">×</button>${step>0&&step<5?'<button class="bk" type="button">‹ voltar</button>':''}<div class="in"><div class="pane">`;
 if(step===0)h+=`${prog(0)}<h3>Para qual momento?</h3><p class="sub">Uma visita privada ao ateliê.</p><div class="list">${['Meu casamento','Uma celebração','Um evento especial','Conhecer o acervo'].map(m=>`<button type="button" data-m="${m}">${m}</button>`).join('')}</div>`;
 if(step===1)h+=`${prog(1)}<h3>Escolha o dia</h3><p class="sub">${esc(S.m)}</p><div class="days">${days.map((d,i)=>`<button type="button" data-d="${i}"><small>${wk[d.getDay()]}</small><b>${d.getDate()}</b></button>`).join('')}</div>`;
 if(step===2)h+=`${prog(2)}<h3>Qual horário?</h3><p class="sub">${WK[S.d.getDay()]}, ${S.d.getDate()} de ${MO[S.d.getMonth()]}</p><div class="hrs">${HRS.map((x,i)=>`<button type="button" data-h="${i}">${x}</button>`).join('')}</div>`;
 if(step===3)h+=`${prog(3)}<h3>Como devemos te chamar?</h3><p class="sub">${when()}</p><input id="agn" autocomplete="given-name" placeholder="Seu nome" value="${esc(S.n)}"><button class="ok" type="button" ${S.n?'':'disabled'}>Continuar</button>`;
 if(step===4)h+=`${prog(4)}<h3>Seu WhatsApp</h3><p class="sub">Enviamos a confirmação, o lembrete do dia e o caminho até o ateliê.</p><input id="agp" inputmode="tel" autocomplete="tel" placeholder="(11) 90000 0000" value="${esc(S.p)}"><button class="ok" type="button" ${S.p.replace(/\D/g,'').length>=10?'':'disabled'}>Reservar</button>`;
 if(step===5)h+=`<div class="seal"><i></i></div><h3>Pedido enviado, ${esc(S.n.split(' ')[0])}.</h3><p class="sub">${when()}<br>Rua Inglaterra, 88 · Jardim Europa</p>
  <ol class="tl"><li><b>Agora</b><span>A equipe confirma o horário no seu WhatsApp.</span></li><li><b>Na véspera</b><span>Você recebe o lembrete com o convite para a sua agenda.</span></li><li><b>No dia</b><span>Chega o caminho até o ateliê, com Waze e Uber a um toque.</span></li></ol>
  <a class="cal" href="${gcal()}" target="_blank" rel="noopener">Adicionar ao meu calendário</a>`;
 ag.innerHTML=h+'</div></div>';
 $('.x',ag).onclick=close;const bk=$('.bk',ag);if(bk)bk.onclick=()=>{step--;render()};
 ag.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{S.m=b.dataset.m;step=1;render()});
 ag.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{S.d=days[+b.dataset.d];step=2;render()});
 ag.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>{S.h=+b.dataset.h;step=3;render()});
 const n=$('#agn',ag);if(n){const go=()=>{if(S.n){step=4;render()}};n.oninput=()=>{S.n=n.value.trim().slice(0,40);$('.ok',ag).disabled=!S.n};n.onkeydown=e=>{if(e.key==='Enter')go()};$('.ok',ag).onclick=go;setTimeout(()=>n.focus(),300)}
 const p=$('#agp',ag);if(p){const ok=()=>S.p.replace(/\D/g,'').length>=10;const go=()=>{if(ok()){step=5;render()}};p.oninput=()=>{S.p=p.value.slice(0,20);$('.ok',ag).disabled=!ok()};p.onkeydown=e=>{if(e.key==='Enter')go()};$('.ok',ag).onclick=go;setTimeout(()=>p.focus(),300)}
}
function open(m){S.m=m||null;step=m?1:0;render();ag.classList.add('on')}
function close(){ag.classList.remove('on')}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&ag.classList.contains('on'))close()});
window.NoorAgenda=open;

/* ---------- ESFERA (estilo visor) ---------- */
document.body.insertAdjacentHTML('beforeend',`<button class="orb" type="button" aria-label="Abrir o concierge NOOR" aria-expanded="false"><span class="lbl">CONCIERGE NOOR</span><canvas width="176" height="176"></canvas></button>
<section class="cg" role="dialog" aria-label="Concierge NOOR"><div class="cg-h"><canvas class="mini" width="72" height="72"></canvas><div><b>Concierge NOOR</b></div><button class="vo" type="button" aria-label="Desligar a voz" aria-pressed="true"><svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z" fill="none" stroke="currentColor" stroke-width="1.4"/><path class="w" d="M16 9c1.5 1.5 1.5 4.5 0 6M18.5 6.5c3 3 3 8 0 11" fill="none" stroke="currentColor" stroke-width="1.4"/></svg></button><button class="cx" type="button" aria-label="Fechar">×</button></div><div class="cg-m" aria-live="polite"></div><div class="cg-s"></div><form class="cg-f"><input placeholder="Pergunte sobre a NOOR" aria-label="Sua pergunta" maxlength="300"><button class="mic" type="button" aria-label="Falar"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="12" rx="3" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" fill="none" stroke="currentColor" stroke-width="1.4"/></svg></button><button class="snd" type="submit" aria-label="Enviar"><svg viewBox="0 0 20 20"><path d="M4 10h11M11 5l5 5-5 5" fill="none" stroke="#1a130a" stroke-width="1.8" stroke-linecap="round"/></svg></button></form></section>`);
const WA_NUMERO='';// coloque aqui o número do ateliê, só dígitos com 55 e DDD
document.body.insertAdjacentHTML('beforeend',`<a class="wa" href="https://wa.me/${WA_NUMERO}?text=${encodeURIComponent('Olá, NOOR. Vim pelo site e gostaria de falar com o ateliê.')}" target="_blank" rel="noopener" aria-label="Falar com a NOOR pelo WhatsApp"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/></svg></a>`);
const orb=$('.orb'),cg=$('.cg'),M=$('.cg-m',cg),SG=$('.cg-s',cg),form=$('.cg-f',cg),inp=$('input',form);
function drawOrb(c,small){const x=c.getContext('2d'),W=c.width,H=c.height,cx=W/2,cy=H/2,R=W*(small?.3:.22);
 const n=small?26:52,P=[];for(let i=0;i<n;i++){const y=1-2*(i+.5)/n,r=Math.sqrt(1-y*y),t=i*2.399963;P.push([Math.cos(t)*r,y,Math.sin(t)*r])}
 (function loop(t){requestAnimationFrame(loop);if(document.hidden)return;x.clearRect(0,0,W,H);const tt=t/1000,amp=speaking?1:.35,ay=tt*.5,ax=.35+Math.sin(tt*.3)*.15;
  const ca=Math.cos(ay),sa=Math.sin(ay),cb=Math.cos(ax),sb=Math.sin(ax);
  const Q=P.map(([px,py,pz])=>{let X=px*ca+pz*sa,Z=-px*sa+pz*ca,Y=py*cb-Z*sb;Z=py*sb+Z*cb;const k=1+(speaking?.06*Math.sin(tt*9+px*4):0);return[cx+X*R*k,cy+Y*R*k,Z]});
  // conexões
  x.lineWidth=small?.6:.8;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const a=P[i],b=P[j],d=(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;if(d<(small?.55:.3)){const z=(Q[i][2]+Q[j][2])/2,al=(.15+.55*(z+1)/2)*(1-d/(small?.55:.3));x.strokeStyle=`rgba(255,226,166,${al.toFixed(3)})`;x.beginPath();x.moveTo(Q[i][0],Q[i][1]);x.lineTo(Q[j][0],Q[j][1]);x.stroke()}}
  // pulsos de luz viajando entre os nós
  x.shadowColor='#ffe2a6';x.shadowBlur=small?4:8;
  Q.forEach((q,i)=>{const z=(q[2]+1)/2,fl=.5+.5*Math.sin(tt*3+i*1.7);x.fillStyle=`rgba(255,240,205,${(.35+.65*z*fl).toFixed(3)})`;x.beginPath();x.arc(q[0],q[1],(small?.9:1.3)+z*(small?.8:1.4),0,7);x.fill()});
  // ondas de som ao redor e anéis
  x.shadowBlur=0;const m=small?20:44,r0=R*1.42;for(let i=0;i<m;i++){const ang=i/m*Math.PI*2,v=(Math.sin(tt*3.1+i*.7)+Math.sin(tt*5.3+i*1.9)+2)/4,l=W*(.025+.07*v*amp);x.strokeStyle=`rgba(255,226,166,${(.25+.5*v).toFixed(3)})`;x.lineWidth=small?.8:1.2;x.beginPath();x.moveTo(cx+Math.cos(ang)*r0,cy+Math.sin(ang)*r0);x.lineTo(cx+Math.cos(ang)*(r0+l),cy+Math.sin(ang)*(r0+l));x.stroke()}
  x.strokeStyle='rgba(255,226,166,.75)';x.lineWidth=small?.8:1.1;x.shadowBlur=small?3:6;for(let k=0;k<3;k++){x.beginPath();x.arc(cx,cy,R*1.25,tt*1.2+k*2.094,tt*1.2+k*2.094+1.1);x.stroke()}x.shadowBlur=0})(0)}
drawOrb($('canvas',orb),false);drawOrb($('.mini',cg),true);

/* ---------- CONVERSA ---------- */
const CTX=`Você é a concierge da NOOR Atelier, uma mulher elegante; fale sempre no feminino. Responda em português do Brasil, com elegância e calor, em no máximo três frases curtas. Nunca use hífens.
Fatos que você pode usar (não invente nada além disso):
NOOR Atelier é a casa de criações de Amanda Freitas. Ateliê na Rua Inglaterra, 88, Jardim Europa, São Paulo, com visitas com hora marcada. Noor se pronuncia "Nur" e significa luz.
Cria peças sob medida para casamentos, celebrações e eventos especiais. O processo começa com uma conversa, segue com o desenho e as provas no ateliê.
Noivas: na última prova é possível reunir vestido e maquiagem no ateliê; no dia do casamento a equipe pode acompanhar o fechamento e a cauda, e Amanda pode vestir a noiva conforme a agenda e o deslocamento.
A casa tem um acervo de peças para alugar: corsets bordados, vestidos de malha de cristais, vestidos de seda, kimonos japoneses, bolsas indianas douradas e prateadas.
Amanda começou em Maringá ajustando uniformes e aos quinze anos já tinha uma grife de crochê.
Na imprensa: ¡HOLA! mostrou o vestido de festa de Lorena em Punta del Este; a Central da Noiva mostrou o segundo vestido de Isabella Markman em Trancoso.
Regras: nunca informe preços, prazos ou disponibilidade; diga que a equipe do ateliê confirma pessoalmente. Se a pessoa quiser visitar, agendar, provar ou conversar com a equipe, termine a resposta com o marcador [[AGENDA]].`;
const LOCAL=[
 [/pre[cç]o|valor|quanto custa|custa/i,'Cada criação nasce sob medida, por isso o valor é apresentado pessoalmente pela equipe, depois da primeira conversa. [[AGENDA]]','preco'],
 [/prazo|quanto tempo|demora|anteced/i,'O tempo de cada peça depende do desenho e das provas. A equipe confirma o prazo com você na primeira visita. [[AGENDA]]','prazo'],
 [/onde|endere|fica|chegar|localiza/i,'O ateliê fica na Rua Inglaterra, 88, no Jardim Europa, em São Paulo. As visitas são com hora marcada, e no dia enviamos o caminho pelo Waze ou Uber. [[AGENDA]]','onde'],
 [/noiva|casamento|casar/i,'Para noivas, a NOOR acompanha tudo, da primeira conversa à última prova com a maquiagem. No grande dia a equipe pode estar com você, e a própria Amanda pode vestir a noiva. [[AGENDA]]','noiva'],
 [/alug|acervo/i,'O acervo da casa tem corsets bordados, vestidos de malha de cristais, sedas, kimonos e bolsas indianas. Você pode conhecer as peças numa visita. [[AGENDA]]','acervo'],
 [/pronunc|fala|nome|significa|n[oó]or/i,'Noor se pronuncia "Nur" e quer dizer luz. É essa luz que a Amanda quer levar a quem veste suas criações.','nome'],
 [/amanda|quem|hist[oó]ria/i,'Amanda Freitas começou em Maringá e, aos quinze anos, já tinha sua própria grife de crochê. Hoje assina cada criação da NOOR.','amanda'],
 [/sob medida|criar|cria[cç][aã]o|funciona|processo/i,'Tudo começa com uma conversa sobre o seu momento. Depois vêm o desenho e as provas no ateliê, até a peça ser só sua. [[AGENDA]]','sob'],
 [/agend|visita|marcar|reserv|hor[aá]rio/i,'Com prazer. Escolha o dia e o horário da sua visita. [[AGENDA]]','agenda']
];
const NEXT={inicio:['Como funciona o sob medida?','Vocês vestem noivas?','Como se pronuncia Noor?','Onde fica o ateliê?'],sob:['Quanto tempo leva?','Quantas provas são?','Quero reservar uma visita'],noiva:['A Amanda me veste no dia?','Posso provar com a maquiagem?','Quero reservar uma visita'],acervo:['Que peças tem no acervo?','Como funciona o aluguel?','Quero reservar uma visita'],onde:['Como chego lá?','Quero reservar uma visita','Quem é a Amanda?'],nome:['Quem é a Amanda?','Como funciona o sob medida?','Vocês vestem noivas?'],amanda:['O que significa Noor?','Vocês vestem noivas?','Quero reservar uma visita'],preco:['Como funciona o sob medida?','Quero reservar uma visita','Onde fica o ateliê?'],prazo:['Como funciona o sob medida?','Quero reservar uma visita'],agenda:['Onde fica o ateliê?','Vocês vestem noivas?'],outro:['Como funciona o sob medida?','Vocês vestem noivas?','Quero reservar uma visita']};
let hist=[],busy=false;
function chips(key){SG.innerHTML=(NEXT[key]||NEXT.outro).map(s=>`<button type="button">${esc(s)}</button>`).join('');SG.querySelectorAll('button').forEach(b=>b.onclick=()=>/reservar uma visita/i.test(b.textContent)?(add('me',b.textContent),open(null)):ask(b.textContent))}
function topic(q){const h=LOCAL.find(([re])=>re.test(q));return h?h[2]:'outro'}
function add(role,text,key){const d=document.createElement('div');d.className='msg '+role;M.appendChild(d);
 if(role==='ai'){const wants=/\[\[AGENDA\]\]/.test(text);text=text.replace(/\s*\[\[AGENDA\]\]\s*/g,'').trim();if(voiceOn)say(text);let i=0;const t=setInterval(()=>{i+=3;d.textContent=text.slice(0,i);M.scrollTop=M.scrollHeight;if(i>=text.length){clearInterval(t);if(wants){const b=document.createElement('button');b.type='button';b.className='go';b.textContent='Reservar uma visita';b.onclick=()=>open(null);d.appendChild(b)}chips(key);M.scrollTop=M.scrollHeight}},reduce?1:16)}
 else d.textContent=text;M.scrollTop=M.scrollHeight}
async function ask(q){
 if(busy||!q)return;busy=true;SG.innerHTML='';add('me',q);hist.push({role:'user',content:q});
 const dots=document.createElement('div');dots.className='dots';dots.innerHTML='<i></i><i></i><i></i>';M.appendChild(dots);M.scrollTop=M.scrollHeight;
 let ans='';
 if(LIVEC){try{const r=await fetch('/api/concierge',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({historico:hist.slice(-8)})});const d=await r.json().catch(()=>({}));if(r.ok&&d.resposta)ans=String(d.resposta)}catch(e){}}
 if(!ans&&sample){try{const r=await sample([{role:'user',content:CTX+'\n\nConversa até agora:\n'+hist.slice(-6).map(m=>(m.role==='user'?'Cliente: ':'Concierge: ')+m.content).join('\n')+'\n\nResponda à última mensagem da cliente.'}],{modelTier:'quick',cache:false});ans=(r&&r.text||'').trim()}catch(e){ans=''}}
 if(!ans){await new Promise(r=>setTimeout(r,800));const hit=LOCAL.find(([re])=>re.test(q));ans=hit?hit[1]:'Posso te contar sobre as criações sob medida, as noivas, o acervo e a história da Amanda, ou reservar sua visita ao ateliê. [[AGENDA]]'}
 dots.remove();hist.push({role:'assistant',content:ans});add('ai',ans,topic(q));busy=false}
function saud(){const h=new Date().getHours();return h>=12&&h<18?'Boa tarde':h>=18?'Boa noite':'Bom dia'}
function hello(){if(M.childElementCount)return;add('ai',saudacao(),'inicio')}
function toggle(o){cg.classList.toggle('on',o);orb.setAttribute('aria-expanded',String(o));document.body.classList.toggle('cg-open',o);if(o){hello();setTimeout(()=>{if(matchMedia('(min-width:700px)').matches)inp.focus()},350)}else if(tts)tts.stop()}
orb.onclick=()=>toggle(!cg.classList.contains('on'));$('.cx',cg).onclick=()=>toggle(false);
const vo=$('.vo',cg);vo.onclick=()=>{voiceOn=!voiceOn;vo.setAttribute('aria-pressed',String(voiceOn));vo.setAttribute('aria-label',voiceOn?'Desligar a voz':'Ligar a voz');if(voiceOn){const last=[...M.querySelectorAll('.msg.ai')].pop();if(last)say(last.firstChild?last.firstChild.textContent:last.textContent)}else{if(tts)tts.stop()}};
const mic=$('.mic',cg);let listening=false,base='';
mic.onclick=()=>{if(!dict)return;if(listening){dict.stop().catch(()=>{});return}base=inp.value?inp.value+' ':'';dict.start().catch(()=>{});};
function attachDict(){dict.onPartial(({text})=>{inp.value=base+text});dict.onFinal(({text})=>{base+=text+' ';inp.value=base});dict.onState(({state})=>{listening=state==='listening';mic.classList.toggle('on',listening);if(!listening&&inp.value.trim()){const q=inp.value.trim();inp.value='';ask(q)}})}
form.onsubmit=e=>{e.preventDefault();const q=inp.value.trim();inp.value='';ask(q)};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&cg.classList.contains('on')&&!ag.classList.contains('on'))toggle(false)});
setTimeout(()=>{orb.classList.add('hello');setTimeout(()=>orb.classList.remove('hello'),4200)},3000);
window.NoorConcierge=toggle;
})();
