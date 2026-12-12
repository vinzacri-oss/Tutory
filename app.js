{
/* ===== Tutory — motore dell'app (JS puro, nessun framework) ===== */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const V=$('#view'),pad=n=>String(n).padStart(2,'0');
const today=(d=new Date())=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const addDays=(s,n)=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return today(d)};
const itD=s=>s?s.slice(8,10)+'/'+s.slice(5,7)+'/'+s.slice(0,4):'';
const norm=s=>String(s??'').toLowerCase().replace(/[’‘`´]/g,"'").replace(/[.,!?;:"“”()]/g,' ').replace(/\s+/g,' ').trim();
const N=s=>norm(s).replace(/\bwon't\b/g,'will not').replace(/\bcan't\b/g,'cannot').replace(/\bcan not\b/g,'cannot').replace(/n't\b/g,' not').replace(/'m\b/g,' am').replace(/'re\b/g,' are').replace(/'ve\b/g,' have').replace(/'ll\b/g,' will').replace(/\s+/g,' ').trim();
const uid=()=>Math.random().toString(36).slice(2,10);
const L='ABCDEFGH';
const md=t=>esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/(^|\n)#+ (.+)/g,'$1<b>$2</b>');
let toastT;function toast(m){let t=$('.toast');if(!t){t=document.createElement('div');t.className='toast glass';document.body.append(t)}t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,3200)}
const SRS=[1,3,7,14];

/* ===== Stato ===== */
const DEF={v:1,ts:0,units:{},cur:1,minutes:{},level:[],mocks:[],writing:[],lex:{},errors:[],outbox:[],examDate:'',notionAt:0,lesson:null,exam:null,lt:null,goal:90,imported:false};
let S;try{S=Object.assign({},DEF,JSON.parse(localStorage.getItem('tutory')||'{}'))}catch(e){S={...DEF}}
const SETDEF={name:'',notionPlan:'',notionErr:'',notionLog:'',appUrl:'',unitsBy:'',target:180,fmt:'',theme:'auto',fs:20,glass:true,motion:true,voice:'',rate:1,liveAuto:true,liveFix:true,retr:5,eco:false,notionAuto:true,chatLen:8};
const SET=()=>(S.set=Object.assign({},SETDEF,S.set||{}));SET();
function applySet(){const t=SET(),r=document.documentElement;if(t.theme==='auto')r.removeAttribute('data-theme');else r.dataset.theme=t.theme;r.style.setProperty('--fs',t.fs+'px');r.classList.toggle('noglass',!t.glass);r.classList.toggle('nomo',!t.motion)}applySet();
const say=(text,o={})=>TTS?TTS.speak(text,Object.assign({language:'en',rate:SET().rate},SET().voice?{voice:SET().voice}:{},o)).catch(()=>{}):Promise.resolve();
let CACHE;try{CACHE=JSON.parse(localStorage.getItem('tutory_c')||'{}')}catch(e){CACHE={}}
let saveT,dbT,dbDirty=false;function save(){S.ts=Date.now();clearTimeout(saveT);saveT=setTimeout(persist,700)}
function persist(){clearTimeout(saveT);let j;try{j=JSON.stringify(S);localStorage.setItem('tutory',j)}catch{}dbDirty=true;if(!dbT)dbT=setTimeout(dbPush,5000)}
function dbPush(){dbT=0;if(!DBREF||!dbDirty)return;dbDirty=false;DBREF.set({ts:S.ts,json:JSON.stringify(S)}).catch(()=>{dbDirty=true})}
addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){persist();clearTimeout(dbT);dbPush()}});addEventListener('pagehide',()=>{persist();dbPush()});
function cacheSet(k,v){CACHE[k]=v;const ks=Object.keys(CACHE);if(ks.length>60)delete CACHE[ks[0]];try{localStorage.setItem('tutory_c',JSON.stringify(CACHE))}catch{}}

/* ===== Capacità della piattaforma (caricate senza bloccare) ===== */
const IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let AI=null,MCP=null,DL=null,TTS=null,DICT=null,DBREF=null,ME=null;
const cap=n=>(window.claude?claude.use(n):Promise.resolve(null)).catch(()=>null);
cap('sample').then(x=>{AI=x;refreshAI()});
cap('mcp').then(x=>{MCP=x;syncBadge();if(MCP&&!S.imported&&SET().notionAuto&&NCFG())setTimeout(()=>notionImport(true),800);else if(MCP)flush()});
cap('downloads').then(x=>DL=x);
/* Installazione come app (Mac / Windows tramite l'app Claude desktop) */
cap('desktop').then(async d=>{if(!d||!d.install)return;const b=document.createElement('button');b.type='button';b.className='sync';b.style.marginLeft='8px';
 const set=async()=>{let st='';try{st=await d.install.state()}catch{}if(st==='available'){b.textContent='⬇︎ Installa app';b.hidden=false;b.onclick=()=>d.install.request().then(set).catch(()=>toast('Installazione non riuscita'))}else if(st==='installed'&&d.install.open){b.textContent='Apri app';b.hidden=false;b.onclick=()=>d.install.open()}else b.hidden=true};
 $('#sync').after(b);set()});cap('tts').then(x=>TTS=x);cap('dictation').then(x=>DICT=x);
Promise.all([cap('db'),cap('user')]).then(async([db,u])=>{if(!db||!u)return;try{ME=await u.id();DBREF=db.doc('data/users/'+ME+'/state');const sn=await DBREF.get();if(sn.exists){const d=sn.data();if(d&&d.ts>S.ts&&d.json){S=Object.assign({},DEF,JSON.parse(d.json));try{localStorage.setItem('tutory',d.json)}catch{}route();applySeed()}}}catch{DBREF=null}});
function setCur(){for(let i=1;i<=28;i++){if(!S.units[i]||S.units[i].st!=='done'){if(S.cur!==i&&S.lesson&&S.lesson.u!==i)S.lesson=null;S.cur=i;return}}S.cur=29}
async function applySeed(url='materials/seed.json'){if(S.seeded)return;try{const rs=await fetch(url);if(!rs.ok)return false;const z=await rs.json();
 Object.entries(z.units).forEach(([n,[best,d,note,att]])=>{const u=S.units[n];if(u&&(u.st==='done'||(u.d||'')>d))return;S.units[n]=Object.assign(u||{},{best:Math.max(best,(u&&u.best)||0),att:Math.max(att||0,(u&&u.att)||0),d,st:best>=8?'done':'open',note})});
 const seen=new Set(S.errors.map(e=>N(e.ok)));z.err.forEach(([err,ok,rule,c,d,st])=>{if(seen.has(N(ok)))return;S.errors.push({id:uid(),err,ok,rule,cat:c==='l'?'lessico':'grammatica',d,st,lap:0,due:addDays(d,SRS[Math.min(st,3)]),src:'skill'})});
 S.errors.sort((a,b)=>a.d<b.d?-1:1);setCur();S.seeded=1;save();if(V&&CUR)route();return true}catch(e){console.warn('seed',e);return false}}
function refreshAI(){$('#fab').hidden=!AI}
/* ===== Modalità demo: fuori da Claude usa esercizi già scritti (demo.json) ===== */
const DEMO_MODE=!window.claude;let DEMO=null;
const getDemo=async()=>DEMO||(DEMO=await fetch('demo.json').then(r=>r.ok?r.json():{units:{}}).catch(()=>({units:{}})));
const sim=(a,b)=>{const A=N(a).split(' '),B=new Set(N(b).split(' '));if(!A[0])return 0;const hit=A.filter(w=>B.has(w)).length;return hit/Math.max(A.length,B.size)};
if(DEMO_MODE)getDemo().then(D=>{const b=document.createElement('div');b.className='card glass demo';b.style.margin='0 0 14px';
 b.innerHTML=`<b>Modalità demo</b> · Stai usando Tutory senza Claude: la lezione della <b>Unit 1</b> (e il test d'ingresso della Unit 2) usa esercizi già scritti, con correzione automatica. Chat, voce, Writing e Speaking richiedono Claude.<div class="row" style="margin-top:8px"><button class="btn s" id="dseed" type="button">Carica progressi di esempio</button>${D.claudeUrl?`<a class="btn v" href="${esc(D.claudeUrl)}" target="_blank" rel="noopener" style="text-decoration:none">Apri la versione completa con Claude</a>`:''}</div>`;
 V.before(b);$('#dseed').onclick=()=>{S.seeded=0;applySeed('materials/seed.example.json').then(ok=>toast(ok?'Progressi di esempio caricati (dati inventati)':'File di esempio non trovato'))}});

/* ===== Dati statici (caricati una sola volta, su richiesta) ===== */
let UNITS=null,LEVEL=null;
const getUnits=async()=>UNITS||(UNITS=await (await fetch('units.json')).json());
const getLevel=async()=>LEVEL||(LEVEL=await (await fetch('level.json')).json());
const unit=n=>UNITS&&UNITS.find(u=>u.n===n);

/* ===== Claude ===== */
async function ask(input,{tier='default',json=false,onText,signal}={}){
 if(!AI)throw{code:'na',message:DEMO_MODE?'Questa funzione usa Claude e nella demo non è attiva: apri la versione completa (link nel README).':'Claude non è disponibile in questa vista.'};
 const o={modelTier:SET().eco?'quick':tier,cache:false};if(onText)o.onText=onText;if(signal)o.signal=signal;
 const r=await AI(input,o);const t=r.text||'';
 if(!json)return t;const m=t.match(/[\[{][\s\S]*[\]}]/);if(!m)throw{code:'parse',message:'Risposta non leggibile'};return JSON.parse(m[0]);
}
const aiErr=e=>e&&e.code==='rate_limited'?'Troppe richieste: riprova tra poco.':e&&e.code==='not_granted'?'Hai disattivato Claude per questa pagina.':(e&&e.message)||'Claude non ha risposto.';

const FMT=`Rispondi SOLO con JSON valido: {"items":[...]}. Inglese britannico, item originali di livello C1, modellati su Cambridge e sugli errori tipici di un italofono. Ogni item ha "r" (regola in una riga, in italiano) e "h" (suggerimento in italiano che NON rivela la risposta). Tipi:
mcq {"t":"mcq","q":"frase con ___","o":["4 opzioni"],"a":indice0}
gap {"t":"gap","q":"frase con ___ (una sola parola)","a":["risposte accettate"]}
wf {"t":"wf","q":"frase con ___","w":"PAROLA BASE","a":["forme accettate"]}
kwt {"t":"kwt","s":"prima frase","k":"KEYWORD","q":"inizio ___ fine","a":["tutte le risposte complete accettate per il gap: 3-6 parole, keyword inclusa e invariata"]}
err {"t":"err","q":"frase con UN errore","a":["frase corretta"]}
ord {"t":"ord","w":["parole","in","ordine","sparso"],"a":"frase corretta"}
tr {"t":"tr","d":"it-en oppure en-it","q":"frase da tradurre","a":["traduzione modello naturale"]}`;
function unitCtx(u){const er=S.errors.filter(e=>e.u===u.n).slice(-6).map(e=>e.err+' → '+e.ok).join('; ');return `Unit ${u.n} — ${u.t}. Punti: ${u.f.map(r=>r[0]+' ('+r[1]+')').join('; ')}. Eccezioni: ${u.ex.join(' ')}${er?' Errori recenti dello studente: '+er:''}`}
const REMED=['error correction (err) e completamento di frasi (gap, wf)','un breve testo con gap (gap e mcq legati allo stesso contesto) e trasformazioni (kwt)','traduzioni mirate (tr) e riordino di parole (ord)','frasi da correggere (err), kwt e mini-produzione guidata (tr it-en)'];
const SPEC={
 test:'Test di apprendimento: esattamente 8 item da 1 punto (mescola mcq, gap, wf) seguiti da esattamente 6 kwt (2 punti). Solo sulla unit. Nessun item ripetuto rispetto ai test precedenti.',
 guided:'Esercizi guidati: 8 item di formati vari (mcq, gap, wf, kwt, err, ord), mai lo stesso formato due volte di fila, difficoltà crescente.',
 solo:'Esercizi da solo: 10 item misti (mcq, gap, wf, kwt, err), difficoltà C1.',
 transl:'Frasi da tradurre: 7 item tr alternando "it-en" e "en-it", frasi naturali che usano la struttura della unit.'
};
const INFL={};function genItems(u,kind,att=0,extra=''){const key=`${kind}:${u.n}:${att}`;if(CACHE[key])return Promise.resolve(CACHE[key]);return INFL[key]||(INFL[key]=genItems0(u,kind,att,extra,key).finally(()=>delete INFL[key]))}
async function genItems0(u,kind,att,extra,key){
 if(!AI&&DEMO_MODE){const D=await getDemo(),d=(D.units||{})[u.n],set=d&&d[kind];const list=set&&(Array.isArray(set[0])?set[att%set.length]:set);
  if(!list)throw{message:`Nella demo questa parte è disponibile solo per la Unit 1 (e il test d'ingresso della Unit 2). Con Claude gli esercizi si generano per tutte le 28 unit.`};return list}
 const spec=kind==='rem'?`Esercizi di recupero di TIPO DIVERSO dal test, con questo approccio: ${REMED[att%REMED.length]}. 9 item. Concentrati su questi errori dello studente: ${extra||'struttura generale della unit'}.`:SPEC[kind];
 const r=await ask(`${FMT}\n\n${unitCtx(u)}\n\nCompito: ${spec}${att?' Variante n. '+att+', item tutti nuovi.':''}`,{json:true});
 const it=(r.items||[]).filter(x=>x&&x.t);if(!it.length)throw{message:'Nessun esercizio generato'};
 cacheSet(key,it);return it;
}

/* ===== Motore degli esercizi ===== */
const pts=it=>it.t==='kwt'?2:1;
function itemHTML(it,i,mode){
 const n=`<span class="n">${i+1}</span>`;const gapIn=w=>`<input class="in" data-i="${i}" autocomplete="off" autocapitalize="off" spellcheck="false" style="width:${w}">`;
 const withGap=(q,w)=>esc(q).replace(/_{2,}/,gapIn(w));let h='';
 switch(it.t){
  case'mcq':h=`<div class="q">${n}${esc(it.q).replace(/_{2,}/,'_____')}</div><div class="opts">${it.o.map((o,j)=>`<button type="button" class="opt" data-i="${i}" data-o="${j}"><b>${L[j]}</b>${esc(o)}</button>`).join('')}</div>`;break;
  case'gap':h=`<div class="q">${n}${withGap(it.q,'8em')}</div>`;break;
  case'wf':h=`<div class="q">${n}${withGap(it.q,'10em')} <span class="kw">${esc(it.w)}</span></div>`;break;
  case'kwt':h=`<div class="q">${n}${esc(it.s)}</div><div class="kw" style="margin:4px 0 6px 26px">${esc(it.k)}</div><div class="q">${withGap(it.q,'min(22em,100%)')}</div><small>3-6 parole, parola chiave invariata</small>`;break;
  case'err':h=`<div class="q">${n}${esc(it.q)}</div><textarea class="f" rows="2" data-i="${i}" placeholder="Riscrivi la frase corretta"></textarea>`;break;
  case'tr':h=`<div class="q">${n}<span class="pill">${it.d==='en-it'?'EN → IT':'IT → EN'}</span> ${esc(it.q)}</div><textarea class="f" rows="2" data-i="${i}" placeholder="Traduzione"></textarea>`;break;
  case'ord':{const w=[...(it.w||[])].sort(()=>Math.random()-.5);h=`<div class="q">${n}Riordina le parole</div><div class="f ordout" data-i="${i}" style="min-height:48px;padding:10px"></div><div class="chips">${w.map((x,j)=>`<button type="button" class="chip" data-i="${i}" data-w="${j}">${esc(x)}</button>`).join('')}</div>`;break}
 }
 return `<div class="item" id="it${i}">${h}${mode==='guided'||mode==='step'?`<div class="row" style="margin-top:8px"><button type="button" class="btn s chk" data-i="${i}">Controlla</button>${mode==='guided'?`<button type="button" class="btn s hint" data-i="${i}">Aiuto</button>`:''}</div>`:''}<div class="fbx"></div></div>`;
}
function answerOf(root,it,i){
 if(it.t==='mcq'){const b=$(`.opt.sel[data-i="${i}"]`,root);return b?+b.dataset.o:null}
 if(it.t==='ord'){return $(`.ordout[data-i="${i}"]`,root).textContent.trim()}
 const f=$(`[data-i="${i}"].in,textarea[data-i="${i}"]`,root);return f?f.value.trim():''
}
function localGrade(it,a){
 if(a===null||a==='')return{s:0,sure:true};
 if(it.t==='mcq')return{s:a===it.a?1:0,sure:true};
 const acc=(Array.isArray(it.a)?it.a:[it.a]).map(N),A=N(a);
 if(it.t==='ord')return{s:A===acc[0]?1:0,sure:true};
 if(it.t==='kwt'){if(!A.includes(N(it.k)))return{s:0,sure:true,why:'Parola chiave mancante o modificata'};const wc=A.split(' ').length;if(wc<3||wc>6)return{s:0,sure:false};if(acc.some(x=>x===A))return{s:2,sure:true};return{s:0,sure:false}}
 if(acc.includes(A))return{s:1,sure:true};
 if(it.t==='gap'||it.t==='wf')return{s:0,sure:true};
 return{s:0,sure:false};
}
async function aiGrade(list){ // list: [{i,it,a,need}] → map i→{s,c,f,e}
 if(list.length&&!AI&&DEMO_MODE){const m={};list.forEach(x=>{const acc=Array.isArray(x.it.a)?x.it.a:[x.it.a];const best=Math.max(...acc.map(y=>sim(x.a,y)));const ok=best>=.8;
  m[x.i]={s:x.need?(x.it.t==='kwt'?(ok?2:0):(ok?1:0)):undefined,c:acc[0],f:ok?'':'Demo: confronto automatico con le risposte modello (con Claude la valutazione accetta anche altre formulazioni corrette).'};if(m[x.i].s===undefined)delete m[x.i].s});return m}
 if(!list.length||!AI)return{};
 const payload=list.map(x=>({i:x.i,tipo:x.it.t,frase:x.it.s?x.it.s+' | KEY: '+x.it.k+' | '+x.it.q:x.it.q,modello:x.it.a,risposta:x.a,da_valutare:x.need}));
 try{const r=await ask(`Sei un esaminatore Cambridge C1. Per ogni item: se da_valutare=true assegna "s" (kwt 0-2: 1 punto per ciascuna delle due parti corrette, parola chiave invariata, 3-6 parole, stesso significato; err/tr 0-1: 1 se corretta e naturale anche se diversa dal modello). Per ogni item sbagliato dai anche "e": una nuova frase d'esempio corretta. "c": la forma corretta migliore. "f": feedback in italiano, massimo 20 parole. Rispondi SOLO JSON {"res":[{"i":0,"s":1,"c":"","f":"","e":""}]}\n${JSON.stringify(payload)}`,{tier:'quick',json:true});
  const m={};(r.res||[]).forEach(x=>m[x.i]=x);return m}catch(e){return{}}
}
function bindSet(root,items,mode,done){
 root.addEventListener('click',async ev=>{
  const o=ev.target.closest('.opt');if(o&&!o.disabled){$$(`.opt[data-i="${o.dataset.i}"]`,root).forEach(b=>b.classList.toggle('sel',b===o));return}
  const c=ev.target.closest('.chip');if(c){const i=c.dataset.i,out=$(`.ordout[data-i="${i}"]`,root);out.textContent=(out.textContent+' '+c.textContent).trim();c.classList.add('used');return}
  const oo=ev.target.closest('.ordout');if(oo){oo.textContent='';$$(`.chip[data-i="${oo.dataset.i}"]`,root).forEach(x=>x.classList.remove('used'));return}
  const hb=ev.target.closest('.hint');if(hb){const it=items[hb.dataset.i];$('.fbx',$('#it'+hb.dataset.i,root)).innerHTML=`<div class="fb">💡 ${esc(it.h||'Rileggi la regola della unit.')}</div>`;return}
  const cb=ev.target.closest('.chk');if(cb){checkOne(root,items,+cb.dataset.i,mode,cb);return}
  if(ev.target.closest('.submit'))submitAll(root,items,mode,done);
  if(ev.target.closest('.nextset'))done&&done(root._res);
 });
}
async function checkOne(root,items,i,mode,btn){
 const it=items[i],a=answerOf(root,it,i),box=$('.fbx',$('#it'+i,root));let g=localGrade(it,a);
 if(!g.sure){btn.disabled=true;btn.innerHTML='<span class="ld"></span>';const m=await aiGrade([{i,it,a,need:true}]);btn.disabled=false;btn.textContent='Controlla';g={s:m[i]?+m[i].s||0:0,c:m[i]&&m[i].c,f:m[i]&&m[i].f}}
 const full=g.s>=pts(it);root._tries=root._tries||{};root._tries[i]=(root._tries[i]||0)+1;markField(root,it,i,full);
 if(full){box.innerHTML=`<div class="fb">✓ Corretto. ${esc(g.f||'')} <small>${esc(it.r||'')}</small></div>`;root._res=root._res||{};root._res[i]=root._tries[i]===1?1:.5;maybeAllDone(root,items)}
 else if(mode==='guided'&&root._tries[i]<2){box.innerHTML=`<div class="fb ko">Non ancora. 💡 ${esc(it.h||'Ripensa alla regola.')} Riprova.</div>`}
 else{box.innerHTML=`<div class="fb ko">✗ Soluzione: <b>${esc(g.c||sol(it))}</b>${g.f?'<br>'+esc(g.f):''}<br><small>${esc(it.r||'')}</small></div>`;root._res=root._res||{};root._res[i]=0;logErr(it,a,g.c||sol(it),'pratica');maybeAllDone(root,items)}
}
function maybeAllDone(root,items){if(Object.keys(root._res||{}).length===items.length){const b=$('.nextset',root);if(b)b.hidden=false}}
const sol=it=>it.t==='mcq'?it.o[it.a]:Array.isArray(it.a)?it.a[0]:it.a;
function markField(root,it,i,ok){const f=$(`[data-i="${i}"].in,textarea[data-i="${i}"]`,root);if(f){f.classList.remove('ok','ko');f.classList.add(ok?'ok':'ko')}if(it.t==='mcq')$$(`.opt[data-i="${i}"]`,root).forEach(b=>{b.classList.toggle('ok',+b.dataset.o===it.a);if(b.classList.contains('sel')&&+b.dataset.o!==it.a)b.classList.add('ko')})}
async function submitAll(root,items,mode,done){
 const btn=$('.submit',root);btn.disabled=true;btn.innerHTML='<span class="ld"></span> Correzione…';
 const ans=items.map((it,i)=>answerOf(root,it,i)),g=items.map((it,i)=>localGrade(it,ans[i]));
 const need=items.map((it,i)=>({i,it,a:ans[i],need:!g[i].sure})).filter((x,i)=>!g[i].sure||g[i].s<pts(items[i]));
 const m=await aiGrade(need.filter(x=>x.a!==''&&x.a!==null));
 let tot=0,max=0;const wrong=[],per=[];
 items.forEach((it,i)=>{let s=g[i].s;if(!g[i].sure&&m[i])s=Math.max(0,Math.min(pts(it),+m[i].s||0));tot+=s;max+=pts(it);const full=s>=pts(it);per[i]=full;markField(root,it,i,full);
  const given=it.t==='mcq'?(ans[i]===null?'—':it.o[ans[i]]):(ans[i]||'—'),corr=(m[i]&&m[i].c)||sol(it);
  $('.fbx',$('#it'+i,root)).innerHTML=full?`<div class="fb">✓ ${s}/${pts(it)}</div>`:`<div class="fb ko">${s}/${pts(it)} · Tua risposta: <b>${esc(given)}</b><br>Corretta: <b>${esc(corr)}</b><br>${esc(it.r||'')}${m[i]&&m[i].e?'<br><i>Esempio: '+esc(m[i].e)+'</i>':''}${m[i]&&m[i].f?'<br>'+esc(m[i].f):''}</div>`;
  if(!full){wrong.push((it.s||it.q)+' → '+corr);if(mode!=='rec')logErr(it,given,corr,mode)}
  $$(`[data-i="${i}"]`,root).forEach(x=>x.disabled=true)});
 btn.remove();root._res={tot,max,wrong,per};
 const voto=Math.round(tot/max*20)/2;
 $('.setres',root).innerHTML=`<div class="card glass" style="margin-top:12px"><div class="row"><div class="big">${mode==='test'?voto.toLocaleString('it-IT'):tot+'/'+max}</div><div>${mode==='test'?`<b>${tot}/${max} punti</b> · voto = punti / 2<br>`:''}${mode==='rec'?(wrong.length?wrong.length+' da rifare: restano in Recupero':'Tutto corretto 🎉'):wrong.length?wrong.length+' errori registrati nel Quaderno':'Nessun errore 🎉'}</div></div><button class="btn nextset" type="button" style="margin-top:12px">Continua</button></div>`;
 save();
}
function renderSet(host,items,mode,done,title=''){
 host.innerHTML=`<div class="card glass">${title}${items.map((it,i)=>itemHTML(it,i,mode)).join('')}${mode==='guided'||mode==='step'?`<button class="btn nextset" type="button" hidden style="margin-top:14px">Avanti</button>`:`<button class="btn submit" type="button" style="margin-top:14px">Consegna e correggi</button>`}<div class="setres"></div></div>`;
 bindSet(host.firstElementChild,items,mode,done);
}

/* ===== Quaderno degli errori (ripasso a +1,+3,+7,+14) ===== */
function logErr(it,given,ok,src){
 const u=S.lesson&&S.lesson.u;const e={id:uid(),err:(it.t==='kwt'?it.s+' ['+it.k+'] → ':it.q&&it.t!=='err'&&it.t!=='tr'?it.q.replace(/_{2,}/,'['+given+']'):given),ok:String(ok),rule:it.r||'',u,cat:u?'grammatica':'lessico',d:today(),due:addDays(today(),1),st:0,lap:0,src:'app'};
 if(S.errors.some(x=>N(x.ok)===N(e.ok)&&x.d===e.d))return;S.errors.push(e);if(S.errors.length>400)S.errors.shift();
 S.outbox.push({k:'err',e:{Errore:e.err.slice(0,180),'Forma corretta':e.ok.slice(0,180),Regola:e.rule.slice(0,200),Prova:'Use of English',Ripasso:'Dopo 1 giorno','date:Data:start':e.d,'date:Data:is_datetime':0}});
}
const dueErrors=()=>S.errors.filter(e=>e.st<4&&e.due<=today());
function srs(e,ok){if(ok){e.st++;e.due=e.st>=4?'9999':addDays(today(),SRS[e.st])}else{e.st=0;e.lap++;e.due=addDays(today(),1)}save()}

/* ===== Notion ===== */
/* Gli ID si inseriscono in Impostazioni → Notion (link o ID della pagina / del database): nessun ID nel codice. */
const NS='Notion',NID=x=>((String(x||'').replace(/-/g,'').match(/[0-9a-f]{32}/i)||[''])[0]).replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/,'$1-$2-$3-$4-$5');
const NC=()=>({plan:NID(SET().notionPlan),err:NID(SET().notionErr),log:NID(SET().notionLog)}),NCFG=()=>!!(NC().plan||NC().err);
function ntext(r){if(!r)return'';const p=r.payload??r.structuredContent;if(typeof p==='string')return p;if(p&&typeof p.text==='string')return p.text;const t=(r.content||[]).filter(c=>c.type==='text').map(c=>c.text).join('\n');if(t){try{const j=JSON.parse(t);if(j&&typeof j.text==='string')return j.text}catch{}return t}return p?JSON.stringify(p):''}
function nrows(r){const p=r&&(r.payload??r.structuredContent);if(p&&Array.isArray(p.results))return p.results;const t=(r&&r.content||[]).filter(c=>c.type==='text').map(c=>c.text).join('');try{const j=JSON.parse(t);return j.results||[]}catch{return[]}}
function syncBadge(st){const b=$('#sync');if(!MCP){b.textContent='Notion non collegato';return}if(!NCFG()){b.textContent='Notion · da configurare';return}b.textContent=st||(S.outbox.length?`Notion · ${S.outbox.length} da inviare`:S.notionAt?'Notion ✓ '+new Date(S.notionAt).toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'}):'Notion')}
const nErr=e=>({needs_reauth:'Ricollega Notion in claude.ai → Impostazioni → Connettori.',server_not_connected:'Notion non è collegato: aggiungilo in claude.ai → Impostazioni → Connettori.',not_in_manifest:'Hai negato a questa pagina l\'accesso a Notion.',approval_required:'Serve la tua approvazione per usare Notion.',blocked_by_policy:'Questo strumento Notion non è disponibile qui.',server_unavailable:'Notion non risponde ora: riprovo più tardi.'}[e&&e.code]||'Notion: '+((e&&e.message)||'errore'));
async function notionImport(auto){
 if(!MCP)return toast('Notion non è disponibile in questa vista.');syncBadge('Notion · importo…');
 try{
  await getUnits();
  if(!NCFG())throw{message:'Inserisci in Impostazioni → Notion il link della pagina «Piano di studio» e/o del database «Quaderno degli errori».'};
  const {plan:PLAN,err:DS_ERR}=NC();let rows=[];
  if(PLAN){const plan=ntext(await MCP.callTool(NS,'notion-fetch',{id:PLAN}));
  const sec=plan.split(/Avanzamento delle unit/)[1]||plan;
  sec.split('\n').forEach(l=>{const m=l.match(/^\|\s*(\d{1,2})\s*\|[^|]*\|([^|]*)\|([^|]*)\|/);if(!m)return;const n=+m[1],v=m[2],d=m[3].trim();const nums=(v.replace(/sotto\s*\d+/gi,'').match(/\d+(?:,\d)?/g)||[]).map(x=>+x.replace(',','.')).filter(x=>x<=10);if(!nums.length)return;
   const best=Math.max(...nums),dd=(d.match(/(\d\d)\/(\d\d)\/(\d{4})/)||[]);const date=dd[3]?`${dd[3]}-${dd[2]}-${dd[1]}`:today();
   S.units[n]=Object.assign(S.units[n]||{},{best,att:Math.max(nums.length,(S.units[n]||{}).att||0),d:date,st:best>=8&&!/sotto 8|da riprendere/i.test(v)?'done':'open',note:v.trim()})});
  if(!/Avanzamento delle unit/.test(plan))throw{message:'Non trovo la tabella "Avanzamento delle unit" nella pagina Piano di studio.'};
  setCur()}
  if(DS_ERR){const q=await MCP.callTool(NS,'notion-query-data-sources',{data:{mode:'sql',data_source_urls:['collection://'+DS_ERR],query:`SELECT url,"Errore","Forma corretta","Regola","Prova","Ripasso","date:Data:start" FROM "collection://${DS_ERR}" LIMIT 300`}});
  rows=nrows(q);const step={'Dopo 1 giorno':0,'Dopo 1 settimana':2,'Dopo 1 mese':3,'Acquisito':4};
  rows.forEach(r=>{if(S.errors.some(e=>e.nurl===r.url))return;const twin=S.errors.find(e=>!e.nurl&&N(e.ok)===N(r['Forma corretta']||''));if(twin){twin.nurl=r.url;return}const d=r['date:Data:start']||today(),st=step[r.Ripasso]??0;S.errors.push({id:uid(),nurl:r.url,err:r.Errore||'',ok:r['Forma corretta']||'',rule:r.Regola||'',cat:r.Prova==='Lessico'?'lessico':'grammatica',d,st,lap:0,due:st>=4?'9999':addDays(d,SRS[Math.min(st,3)]),src:'notion'})});
  }
  S.imported=true;S.notionAt=Date.now();save();syncBadge();if(!auto)toast(`Importati da Notion: ${rows.length} errori, unit fino alla ${S.cur}`);route();flush();
 }catch(e){syncBadge(MCP?'Notion · tocca per importare':'');if(!auto)toast(nErr(e));else console.warn('Import Notion',e)}
}
let flushing=false;
async function flush(manual){
 if(!MCP||flushing||!S.outbox.length)return;if(!manual&&SET().notionAuto===false){syncBadge();return}flushing=true;syncBadge('Notion · invio…');
 const box=S.outbox.splice(0).filter(x=>x.k==='log'?NC().log:x.k==='plan'?NC().plan:NC().err);const {plan:PLAN,err:DS_ERR,log:DS_LOG}=NC();
 const upds=box.filter(x=>x.k==='upd'),errs=box.filter(x=>x.k==='err').map(x=>({properties:x.e})),logs=box.filter(x=>x.k==='log').map(x=>({properties:x.e})),plans=box.filter(x=>x.k==='plan');
 try{
  if(errs.length)await MCP.callTool(NS,'notion-create-pages',{parent:{data_source_id:DS_ERR},pages:errs});
  for(const u of upds)await MCP.callTool(NS,'notion-update-page',{page_id:u.url,command:'update_properties',properties:{Ripasso:u.v}});
  if(logs.length)await MCP.callTool(NS,'notion-create-pages',{parent:{data_source_id:DS_LOG},pages:logs});
  if(plans.length){const txt=ntext(await MCP.callTool(NS,'notion-fetch',{id:PLAN}));const ups=[];
   plans.forEach(p=>{const line=txt.split('\n').find(l=>new RegExp('^\\|\\s*'+p.n+'\\s*\\|').test(l));const nl=`| ${p.n} | ${p.t} | ${p.v} | ${p.d} |`;if(line&&line.trim()!==nl)ups.push({old_str:line.trim(),new_str:nl})});
   if(ups.length)await MCP.callTool(NS,'notion-update-page',{page_id:PLAN,command:'update_content',content_updates:ups})}
  S.notionAt=Date.now();
 }catch(e){if(!['needs_reauth','server_not_connected','not_in_manifest','blocked_by_policy'].includes(e&&e.code))S.outbox.unshift(...box);toast(nErr(e))}
 flushing=false;save();syncBadge();
}
function nlog(title,prova,min,note,score){S.outbox.push({k:'log',e:{Lezione:title,Prova:prova,Stato:'Fatta',Minuti:Math.round(min||0),Note:note||'',...(score?{'Punteggio stimato':score}:{}),'date:Data:start':today(),'date:Data:is_datetime':0}});save();flush()}
$('#sync').onclick=()=>MCP&&!NCFG()?(location.hash='#impostazioni',toast('Inserisci i link delle tue pagine Notion')):MCP?(S.outbox.length?flush(true):notionImport(false)):toast('Collega Notion in claude.ai → Impostazioni → Connettori, poi riapri l\'app.');

/* ===== Tempo di studio (leggero: un controllo ogni 30 s) ===== */
let lastAct=Date.now();['pointerdown','keydown'].forEach(t=>addEventListener(t,()=>lastAct=Date.now(),{passive:true}));
setInterval(()=>{if(document.visibilityState==='visible'&&Date.now()-lastAct<180000){const d=today();S.minutes[d]=(S.minutes[d]||0)+.5;if(Math.round(S.minutes[d]*2)%4===0)save()}},30000);
const minsToday=()=>Math.round(S.minutes[today()]||0);

/* ===== Conversione punteggi Cambridge ===== */
const CONV={R:[[0,100],[23,160],[32,180],[43,200],[50,210]],U:[[0,100],[11,160],[16,180],[23,200],[28,210]],W:[[0,100],[16,160],[24,180],[34,200],[40,210]],L:[[0,100],[13,160],[18,180],[26,200],[30,210]],S:[[0,100],[30,160],[45,180],[66,200],[75,210]]};
function scale(k,raw){const t=CONV[k];for(let i=1;i<t.length;i++){if(raw<=t[i][0]){const[a,b]=[t[i-1],t[i]];return Math.round(a[1]+(raw-a[0])*(b[1]-a[1])/(b[0]-a[0]))}}return 210}
const band=s=>s>=200?'C2 · Grade A':s>=193?'C1 · Grade B':s>=180?'C1 · Grade C':s>=160?'Certificato B2':s>=142?'Nessun certificato':'Sotto la scala (<142)';
const showSc=s=>s<142?'<142':s;

/* ===== Router ===== */
const VIEWS={home:vHome,lezione:vLesson,recupero:vRecover,teoria:vTheory,esame:vExam,livello:vLevel,impostazioni:vSettings};
let CUR='home',SUB={teoria:'unit',esame:'uoe'};
async function route(){CUR=(location.hash.slice(1)||'home').split('-')[0];if(!VIEWS[CUR])CUR='home';$$('#tabs a').forEach(a=>a.classList.toggle('on',a.dataset.v===CUR));await getUnits();V.innerHTML='';VIEWS[CUR]();setCtx();scrollTo(0,0)}
addEventListener('hashchange',route);

/* ===== Dashboard ===== */
function vHome(){
 const done=Object.entries(S.units).filter(([,u])=>u.st==='done').length,u=unit(S.cur),lt=S.level[S.level.length-1],mk=S.mocks[S.mocks.length-1],due=dueErrors().length;
 const m=minsToday(),pc=Math.min(1,m/S.goal),C=2*Math.PI*52;
 const daysTo=S.examDate?Math.ceil((new Date(S.examDate+'T09:00')-new Date())/864e5):null;
 const rev=Object.entries(S.units).filter(([,x])=>x.st==='open'&&x.att).map(([n])=>+n);
 const week=[...Array(7)].map((_,i)=>{const d=addDays(today(),i-6);return{d,m:Math.round(S.minutes[d]||0)}});
 const unitsLeft=28-done,target=SET().unitsBy||(S.examDate?addDays(S.examDate,-42):addDays(today(),120)),daysT=Math.max(1,Math.ceil((new Date(target)-new Date())/864e5)),pace=(unitsLeft/daysT).toFixed(1);
 const topC=recTopics().slice(0,5).map(([k,l])=>[k,l.length]),recN=S.errors.filter(e=>e.st<4).length;
 V.innerHTML=`
 <section class="hero glass"><div><span class="pill g">Oggi · ${new Date().toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long'})}</span><h1 style="margin-top:10px">Ciao${SET().name?' '+esc(SET().name):''}.<br>Verso il C1.</h1>
 <p class="mut">${u?`Sei alla <b>Unit ${u.n} · ${esc(u.t)}</b>${S.units[u.n]&&S.units[u.n].att?` — ${S.units[u.n].att} test sotto 8: si resta qui finché non arriva l'8.`:'.'}`:'Programma di grammatica completato: passa alla preparazione d\'esame.'}</p>
 <div class="row"><a class="btn" href="#lezione" style="text-decoration:none">Continua la lezione</a>${due?`<a class="btn s" href="#lezione" style="text-decoration:none">${due} errori da ripassare</a>`:''}</div></div>
 <div style="display:grid;place-items:center"><svg class="ring" viewBox="0 0 120 120" style="width:170px;height:170px"><circle cx="60" cy="60" r="52" fill="none" stroke="currentColor" opacity=".1" stroke-width="12"/><circle cx="60" cy="60" r="52" fill="none" stroke="url(#rg)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-pc)}" transform="rotate(-90 60 60)"/><defs><linearGradient id="rg"><stop offset="0" stop-color="#12a36b"/><stop offset="1" stop-color="#7a4fe0"/></linearGradient></defs><text x="60" y="58" text-anchor="middle" font-size="28" font-weight="800" fill="currentColor">${m}′</text><text x="60" y="78" text-anchor="middle" font-size="11" fill="currentColor" opacity=".6">di ${S.goal} minuti</text></svg></div></section>
 <div class="g4" style="margin:14px 0">
  <div class="kpi glass"><b>${done}<small style="font-size:16px">/28</small></b><span>unit chiuse con ≥ 8</span></div>
  <div class="kpi glass"><b>${lt?esc(lt.overall):'—'}</b><span>ultimo level test ${lt?itD(lt.d):''}</span></div>
  <div class="kpi glass"><b>${mk?showSc(mk.avg):'—'}</b><span>${mk?esc(band(mk.avg)):'nessun mock ancora'}</span></div>
  <div class="kpi glass"><b>${daysTo!==null?daysTo:'—'}</b><span>${daysTo!==null?'giorni all\'esame':'<button class="chip" id="setex" type="button">Imposta data esame</button>'}</span></div>
 </div>
 <div class="grid">
  <div class="card glass"><h3>Unit di grammatica</h3><div class="units">${[...Array(28)].map((_,i)=>{const n=i+1,x=S.units[n]||{};return`<a class="u ${x.st==='done'?'done':x.att?'rev':''} ${n===S.cur?'cur':''}" href="#teoria" data-u="${n}" title="${esc((unit(n)||{}).t)}">${n}${x.best?`<i>${String(x.best).replace('.',',')}</i>`:''}</a>`}).join('')}</div>
  <p class="mut" style="margin-top:10px;font-size:15px">Verde: chiusa · Viola: tentata, sotto 8 · Ritmo richiesto per il ${itD(target).slice(0,5)}: <b>${pace} unit al giorno</b></p></div>
  <div class="card glass"><h3>Argomenti da riprendere</h3>${rev.length?`<p>${rev.map(n=>`<span class="pill">Unit ${n} · ${esc(unit(n).t)}</span>`).join(' ')}</p>`:''}${topC.length?`<table><tbody>${topC.map(([k,v])=>`<tr><td>${esc(k)}</td><td style="width:120px"><div class="bar"><i style="width:${Math.min(100,v/topC[0][1]*100)}%"></i></div></td><td style="width:2em;text-align:right">${v}</td></tr>`).join('')}</tbody></table>`:'<p class="mut">Nessun errore aperto.</p>'}${recN?`<a class="btn v" href="#recupero" style="margin-top:10px;display:inline-flex;align-items:center">Recupera ${recN} errori</a>`:''}</div>
  <div class="card glass"><h3>Ultimi 7 giorni</h3><div style="display:flex;align-items:flex-end;gap:8px;height:130px">${week.map(w=>`<div style="flex:1;text-align:center;font-size:12px"><div style="height:${Math.max(3,Math.min(100,w.m/S.goal*100))}px;border-radius:8px;background:linear-gradient(180deg,${w.m>=S.goal?'#12a36b,#0b7a50':'#9c7bf0,#7a4fe0'})"></div>${new Date(w.d+'T12:00').toLocaleDateString('it-IT',{weekday:'narrow'})}<br><span class="mut">${w.m}</span></div>`).join('')}</div></div>
  <div class="card glass"><h3>Andamento</h3>${chart()}</div>
 </div>
 <div class="card glass"><h3>Notion e memoria</h3><p class="mut" style="font-size:16px">Errori, lezioni, voti delle unit e mock vengono scritti nel Cruscotto Notion (Quaderno degli errori, Registro lezioni, Piano di studio). I progressi sono salvati anche nell'app e seguono il tuo account su Mac e iPhone.</p><div class="row"><button class="btn s" id="imp" type="button">Importa da Notion</button><button class="btn s" id="snd" type="button">Invia ora (${S.outbox.length})</button></div></div>`;
 $('#imp').onclick=()=>notionImport(false);$('#snd').onclick=flush;
 const se=$('#setex');if(se)se.onclick=()=>{const c=se.parentNode;c.innerHTML='<input type="date" class="in" id="exd" style="width:11em">';$('#exd').onchange=e=>{S.examDate=e.target.value;save();route()}};
 $$('.u').forEach(a=>a.onclick=()=>{SUB.teoria='u'+a.dataset.u});
}
function chart(){
 const pts=[...S.level.map(l=>({d:l.d,v:l.score,k:'L'})),...S.mocks.map(m=>({d:m.d,v:m.avg,k:'M'}))].sort((a,b)=>a.d<b.d?-1:1);
 if(!pts.length)return'<p class="mut">Fai un level test (sezione Livello) o un mock: qui vedrai la curva verso 180.</p>';
 const W=520,H=170,x=i=>20+i*(W-40)/Math.max(1,pts.length-1),y=v=>H-20-(Math.max(130,Math.min(210,v))-130)/80*(H-40);
 return`<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto"><line x1="20" x2="${W-20}" y1="${y(180)}" y2="${y(180)}" stroke="#7a4fe0" stroke-dasharray="5 5" opacity=".6"/><text x="${W-22}" y="${y(180)-6}" text-anchor="end" font-size="12" fill="#7a4fe0">C1 · 180</text><polyline fill="none" stroke="#12a36b" stroke-width="3" points="${pts.map((p,i)=>x(i)+','+y(p.v)).join(' ')}"/>${pts.map((p,i)=>`<circle cx="${x(i)}" cy="${y(p.v)}" r="5" fill="${p.k==='M'?'#7a4fe0':'#12a36b'}"/><text x="${x(i)}" y="${y(p.v)-10}" text-anchor="middle" font-size="12" fill="currentColor">${p.v}</text>`).join('')}</svg><small class="mut">Verde: level test (stima) · Viola: mock (Sample Paper ufficiali)</small>`;
}

/* ===== Lezione: ciclo della skill, una unit alla volta, si avanza solo con ≥ 8 ===== */
const PH=[['ripasso','Ripasso'],['lessico','Lessico'],['ingresso','Test d\'ingresso'],['regola','Regola'],['guidati','Guidati'],['dasolo','Da solo'],['traduzioni','Traduzioni'],['recupero','Recupero'],['test','Test'],['esito','Esito']];
function lessonFor(n){if(!S.lesson||S.lesson.u!==n)S.lesson={u:n,ph:'ripasso',t0:Date.now(),log:[]};return S.lesson}
/* Dopo un test d'ingresso sotto 8 si fanno tutti i passi (regola, guidati, da solo, traduzioni); dopo un test di apprendimento sotto 8, recupero mirato. */
const lessonOrder=x=>!x.att?['ripasso','lessico','ingresso','regola','guidati','dasolo','traduzioni','test','esito']:x.entryFail?['ripasso','lessico','regola','guidati','dasolo','traduzioni','test','esito']:['ripasso','lessico','regola','recupero','test','esito'];
function nextPh(){const L0=S.lesson,x=S.units[L0.u]||{};const order=lessonOrder(x);
 const i=order.indexOf(L0.ph);L0.ph=order[Math.min(order.length-1,i+1)];save();vLesson()}
function vLesson(){
 const u=unit(S.cur);if(!u){V.innerHTML='<div class="card glass"><h2>Tutte le 28 unit sono chiuse</h2><p>Ora si passa alla preparazione specifica: diagnostica ufficiale, parti d\'esame e mock.</p><a class="btn" href="#esame">Vai a Esame</a></div>';return}
 const Ls=lessonFor(u.n),x=S.units[u.n]||{};const order=lessonOrder(x);
 V.innerHTML=`<div class="row" style="justify-content:space-between"><div><span class="pill">Unit ${u.n}/28${u.c?' · C1':''}</span><h1 style="margin-top:8px">${esc(u.t)}</h1>${x.att?`<p class="mut">Tentativi sotto 8: ${x.att} (miglior voto ${String(x.best).replace('.',',')}). Si resta su questa unit, con un approccio diverso a ogni giro, finché non arriva l'8.</p>`:''}</div></div>
 <div class="steps">${order.map(p=>`<span class="${p===Ls.ph?'on':order.indexOf(p)<order.indexOf(Ls.ph)?'ok':''}">${PH.find(q=>q[0]===p)[1]}</span>`).join('')}</div><div id="lp"></div>`;
 const host=$('#lp');({ripasso:phRipasso,lessico:phLessico,ingresso:phTest,regola:phRegola,guidati:phGen,dasolo:phGen,traduzioni:phGen,recupero:phGen,test:phTest,esito:phEsito}[Ls.ph])(host,u,Ls);
}
function phRipasso(host,u){
 const due=dueErrors().sort((a,b)=>a.due<b.due?-1:1).slice(0,SET().retr);
 if(!due.length){host.innerHTML=`<div class="card glass"><h3>Ripasso attivo</h3><p>Nessuna voce del Quaderno in scadenza oggi.</p><button class="btn" id="go" type="button">Avanti: lessico</button></div>`;$('#go').onclick=nextPh;return}
 let i=0;const step=()=>{if(i>=due.length){host.innerHTML=`<div class="card glass"><h3>Ripasso completato</h3><p>Ripassate ${due.length} voci. Le sbagliate tornano domani.</p><button class="btn" id="go" type="button">Avanti: lessico</button></div>`;$('#go').onclick=nextPh;return}
  const e=due[i];host.innerHTML=`<div class="card glass"><h3>Ripasso attivo ${i+1}/${due.length}</h3><p class="mut">Senza suggerimenti. Scrivi la forma corretta.</p><div class="q" style="font-size:20px">✗ ${esc(e.err)}</div><textarea class="f" id="ra" rows="2"></textarea><div class="row" style="margin-top:10px"><button class="btn" id="rc" type="button">Controlla</button></div><div id="rf"></div></div>`;
  $('#rc').onclick=()=>{const a=$('#ra').value;const ok=N(e.ok).split(' / ').some(x=>N(a)===x||N(e.ok).includes(N(a))&&N(a).length>6);$('#rf').innerHTML=`<div class="fb ${ok?'':'ko'}">Forma corretta: <b>${esc(e.ok)}</b><br><small>${esc(e.rule)}</small></div><div class="row" style="margin-top:10px"><span>Era giusta?</span><button class="btn" id="y" type="button">Sì</button><button class="btn s" id="n" type="button">No</button></div>`;$('#y').onclick=()=>{srs(e,true);i++;step()};$('#n').onclick=()=>{srs(e,false);i++;step()}}};step();
}
function phLessico(host,u){
 const prev=Object.entries(S.lex).filter(([,v])=>v.due<=today()&&v.st<4).map(([k])=>k).slice(0,4);
 const cards=[...u.lx.map((l,j)=>({id:u.n+'.'+j,l})),...prev.map(id=>{const[a,b]=id.split('.');const uu=unit(+a);return uu&&uu.lx[+b]?{id,l:uu.lx[+b]}:null}).filter(Boolean)];
 host.innerHTML=`<div class="card glass"><h3>Lessico C1 · 15 minuti</h3><p class="mut">Leggi la voce in contesto, poi richiamala: dal significato italiano scrivi l'espressione inglese.</p><div class="grid">${u.lx.map((l,j)=>lxCard(l,u.n+'.'+j)).join('')}</div><button class="btn" id="lq" type="button" style="margin-top:14px">Fai il richiamo</button></div>`;
 bindTTS(host);
 $('#lq').onclick=()=>{let i=0,ok=0;const st=()=>{if(i>=cards.length){host.innerHTML=`<div class="card glass"><h3>Richiamo: ${ok}/${cards.length}</h3><p>Le voci sbagliate tornano domani, le giuste a +3, +7, +14 giorni.</p><button class="btn" id="go" type="button">Avanti</button></div>`;$('#go').onclick=nextPh;return}
  const c=cards[i];host.innerHTML=`<div class="card glass"><h3>Richiamo ${i+1}/${cards.length}</h3><span class="pill">${esc(c.l[0])}</span><p style="font-size:20px;margin-top:8px">«${esc(c.l[2])}»</p><p class="mut">${esc(c.l[3].replace(new RegExp(c.l[1].split(' ')[0],'i'),'_____'))}</p><input class="f" id="la" autocomplete="off" autocapitalize="off"><div class="row" style="margin-top:10px"><button class="btn" id="lc" type="button">Controlla</button></div><div id="lf"></div></div>`;
  $('#lc').onclick=()=>{const a=N($('#la').value),t=N(c.l[1].replace(/\bsb\b|\bsth\b|one's/g,''));const good=a&&(t.includes(a)&&a.length>=t.length*.6||a.includes(t));$('#lf').innerHTML=`<div class="fb ${good?'':'ko'}"><b>${esc(c.l[1])}</b> — ${esc(c.l[3])}</div><div class="row" style="margin-top:10px"><button class="btn" id="y" type="button">L'avevo</button><button class="btn s" id="n" type="button">Da ripassare</button></div>`;
   const g=v=>{const r=S.lex[c.id]||{st:0};if(v){r.st++;ok++}else r.st=0;r.due=r.st>=4?'9999':addDays(today(),v?SRS[Math.min(r.st,3)]:1);S.lex[c.id]=r;save();i++;st()};$('#y').onclick=()=>g(1);$('#n').onclick=()=>g(0)}};st()};
}
const lxCard=(l,id)=>`<div class="lx"><span class="pill">${esc(l[0])}</span> <button class="chip say" type="button" data-t="${esc(l[1])}. ${esc(l[3])}" aria-label="Ascolta" style="min-height:30px;padding:3px 10px">🔊</button><b style="margin-top:6px">${esc(l[1])}</b><em>${esc(l[2])}</em><div style="margin-top:4px;font-size:16px">${esc(l[3])}</div></div>`;
function bindTTS(root){$$('.say',root).forEach(b=>{if(!TTS){b.hidden=true;return}b.onclick=()=>say(b.dataset.t)})}
function phRegola(host,u){host.innerHTML=theoryHTML(u)+`<div class="card glass"><p>Hai dubbi su qualche punto? Chiedi al tutor (pulsante viola): si va avanti solo quando è chiaro.</p><div class="row"><button class="btn v" id="dub" type="button">Ho un dubbio</button><button class="btn" id="go" type="button">È chiaro, avanti</button></div></div>`;bindTTS(host);bindPdf(host,u);$('#go').onclick=nextPh;$('#dub').onclick=()=>openChat(`Ho un dubbio sulla regola della Unit ${u.n} (${u.t}): `)}
async function phGen(host,u,Ls){
 const kind={guidati:'guided',dasolo:'solo',traduzioni:'transl',recupero:'rem'}[Ls.ph],mode={guided:'guided',solo:'solo',transl:'step',rem:'guided'}[kind];
 const x=S.units[u.n]||{},att=kind==='rem'?(x.att||1)-1:0;
 const lbl={guided:['Esercizi guidati','Se sbagli ricevi un suggerimento e un secondo tentativo, poi la soluzione. «Aiuto» = suggerimento.'],solo:['Esercizi da solo','Nessun suggerimento: la correzione completa arriva alla consegna.'],transl:['Frasi da tradurre','Una alla volta, IT→EN ed EN→IT: correzione precisa e alternativa più naturale.'],rem:[`Recupero · approccio ${att%REMED.length+1}`,'Esercizi di tipo diverso dal test, concentrati sui tuoi errori. Poi un nuovo test con item nuovi.']}[kind];
 host.innerHTML=`<div class="card glass"><span class="ld"></span> Preparo gli esercizi…</div>`;
 try{const items=await genItems(u,kind,att,(x.wrong||[]).slice(0,6).join('; '));renderSet(host,items,mode,()=>nextPh(),`<h3>${lbl[0]}</h3><p class="mut">${lbl[1]}</p>`)}
 catch(e){host.innerHTML=`<div class="card glass"><p>${esc(aiErr(e))}</p><button class="btn" id="rt" type="button">Riprova</button> <button class="btn s" id="sk" type="button">Salta</button></div>`;$('#rt').onclick=()=>phGen(host,u,Ls);$('#sk').onclick=nextPh}
}
async function phTest(host,u,Ls){
 const x=S.units[u.n]=S.units[u.n]||{att:0};const isEntry=Ls.ph==='ingresso';const att=x.att||0;
 host.innerHTML=`<div class="card glass"><span class="ld"></span> Preparo il test (${isEntry?'ingresso':'tentativo '+(att+1)})…</div>`;
 try{const items=await genItems(u,'test',att);
  renderSet(host,items,'test',res=>{const voto=Math.round(res.tot/res.max*20)/2;x.att=(x.att||0)+(voto>=8?0:1);x.entryFail=isEntry&&voto<8;x.best=Math.max(x.best||0,voto);x.last=voto;x.wrong=res.wrong;x.d=today();
   Ls.voto=voto;Ls.entry=isEntry;Ls.ph='esito';
   if(voto>=8){x.st='done';S.outbox.push({k:'plan',n:u.n,t:u.t,v:String(voto).replace('.',',')+(isEntry?' (ingresso)':''),d:itD(today())})}
   const min=(Date.now()-Ls.t0)/60000;nlog(`Grammatica Unit ${u.n} (${u.t}) — ${isEntry?'test d\'ingresso':'test'} ${String(voto).replace('.',',')}`,'Use of English',min,`Punti ${res.tot}/${res.max}. ${voto>=8?'Unit chiusa.':'Sotto 8: si resta sulla unit con approccio diverso.'} Errori: ${res.wrong.slice(0,5).join('; ')}`);
   save();vLesson()},`<h3>${isEntry?'Test d\'ingresso':'Test di apprendimento'} · 20 punti</h3><p class="mut">8 item da 1 punto + 6 key word transformation da 2 punti. Niente suggerimenti, niente dizionario. Voto = punti / 2.</p>`)}
 catch(e){host.innerHTML=`<div class="card glass"><p>${esc(aiErr(e))}</p><button class="btn" id="rt" type="button">Riprova</button></div>`;$('#rt').onclick=()=>phTest(host,u,Ls)}
}
function phEsito(host,u,Ls){
 const x=S.units[u.n]||{},v=Ls.voto??x.last,ok=v>=8;
 host.innerHTML=`<div class="card glass" style="text-align:center"><div class="big" style="color:${ok?'var(--g)':'var(--v)'}">${v!=null?String(v).replace('.',','):'—'}</div><h2 style="margin-top:8px">${ok?(Ls.entry?'Unit già padroneggiata':'Unit chiusa'):'Sotto 8: la unit resta aperta'}</h2>
 <p>${ok?'Voto registrato su Notion. Si passa alla unit successiva.':`Errori principali: ${esc((x.wrong||[]).slice(0,4).join(' · '))}<br>${x.entryFail?'Ora regola, esercizi guidati, esercizi da solo e traduzioni, poi un nuovo test con item nuovi.':'Ora esercizi di tipo diverso, poi un nuovo test con item nuovi.'} Si va avanti solo con l'8.`}</p>
 <p class="mut" style="font-size:15px">Il voto di unit misura la padronanza (soglia 80%), non è una stima del punteggio Cambridge.</p>
 <button class="btn" id="go" type="button">${ok?'Inizia la Unit '+(u.n+1):x.entryFail?'Studia la regola':'Esercizi di recupero'}</button></div>`;
 $('#go').onclick=()=>{if(ok){S.cur=u.n+1;S.lesson=null}else{S.lesson.ph=x.entryFail?'regola':'recupero'}save();vLesson()};
}

/* ===== Teoria ===== */
function theoryHTML(u){return `<div class="card glass"><span class="pill">Unit ${u.n} · ${esc(u.cat)}</span><h2 style="margin-top:8px">${esc(u.t)}</h2>
 <h3>Regola</h3><div class="scroll"><table class="stack"><thead><tr><th>Forma</th><th>Uso</th><th>Esempio</th></tr></thead><tbody>${u.f.map(r=>`<tr><td><b>${esc(r[0])}</b></td><td>${esc(r[1])}</td><td><i>${esc(r[2])}</i></td></tr>`).join('')}</tbody></table></div>
 <h3 style="margin-top:16px">Eccezioni</h3><ul>${u.ex.map(e=>`<li>${esc(e)}</li>`).join('')}</ul>
 <h3>Errori tipici di un italofono</h3><ul>${u.it.map(e=>{const[a,b]=e.split(' → ');return`<li><s style="color:var(--ko)">${esc(a)}</s> → <b style="color:var(--g)">${esc(b||'')}</b></li>`}).join('')}</ul>
 <h3>Lessico C1: espressioni, perifrasi, informale, termini tecnici</h3><div class="grid">${u.lx.map((l,j)=>lxCard(l,u.n+'.'+j)).join('')}</div>
 <div class="row" style="margin-top:14px"><button class="btn s pdfu" type="button">Scarica dispensa PDF</button></div></div>`}
function bindPdf(root,u){const b=$('.pdfu',root);if(b)b.onclick=()=>pdfUnit(u)}
function vTheory(){
 const sub=SUB.teoria;
 V.innerHTML=`<h1>Teoria</h1><div class="seg glass">${[['unit','Per unit'],['arg','Per argomento'],['tools','Strumenti e risorse'],['err','Quaderno errori']].map(([k,l])=>`<button type="button" data-s="${k}" class="${sub===k||(k==='unit'&&sub[0]==='u'&&sub!=='unit')?'on':''}">${l}</button>`).join('')}</div><div id="tp"></div>`;
 $$('.seg button').forEach(b=>b.onclick=()=>{SUB.teoria=b.dataset.s;vTheory()});
 const tp=$('#tp');
 if(sub[0]==='u'&&sub!=='unit'){const u=unit(+sub.slice(1));tp.innerHTML=`<button class="btn s" id="bk" type="button">← Tutte le unit</button><div style="height:10px"></div>`+theoryHTML(u);$('#bk').onclick=()=>{SUB.teoria='unit';vTheory()};bindTTS(tp);bindPdf(tp,u);return}
 if(sub==='unit'||sub==='arg'){const groups=sub==='arg'?[...new Set(UNITS.map(u=>u.cat))]:[null];
  tp.innerHTML=groups.map(g=>`${g?`<h2 style="margin:18px 0 10px">${esc(g)}</h2>`:''}<div class="grid">${UNITS.filter(u=>!g||u.cat===g).map(u=>{const x=S.units[u.n]||{};return`<button type="button" class="card glass ucard" data-u="${u.n}" style="text-align:left;cursor:pointer;margin:0"><span class="pill ${x.st==='done'?'g':x.att?'':'w'}">Unit ${u.n}${x.best?' · '+String(x.best).replace('.',','):''}</span>${u.c?' <span class="pill">C1</span>':''}<h3 style="margin-top:8px">${esc(u.t)}</h3><small>${esc(u.f.map(r=>r[0]).slice(0,3).join(' · '))}</small></button>`}).join('')}</div>`).join('');
  $$('.ucard',tp).forEach(b=>b.onclick=()=>{SUB.teoria='u'+b.dataset.u;vTheory()});return}
 if(sub==='err'){const list=[...S.errors].reverse();tp.innerHTML=`<div class="card glass"><div class="row"><input class="f" id="eq" placeholder="Cerca nel quaderno" style="max-width:420px"><span class="mut">${list.length} voci · ${dueErrors().length} in scadenza</span><button class="btn s" id="epdf" type="button">PDF del quaderno</button></div><div class="scroll"><table class="stack" id="et"><thead><tr><th>Errore</th><th>Forma corretta</th><th>Regola</th><th>Ripasso</th></tr></thead><tbody></tbody></table></div></div>`;
  const draw=q=>{$('#et tbody').innerHTML=list.filter(e=>!q||N(e.err+' '+e.ok+' '+e.rule).includes(N(q))).slice(0,150).map(e=>`<tr><td>${esc(e.err)}</td><td><b>${esc(e.ok)}</b></td><td>${esc(e.rule)}</td><td>${e.st>=4?'<span class="pill g">acquisito</span>':itD(e.due)}</td></tr>`).join('')};draw('');$('#eq').oninput=ev=>draw(ev.target.value);$('#epdf').onclick=()=>pdfDoc('Quaderno degli errori',list.map(e=>({h:e.err,b:'→ '+e.ok+(e.rule?'\n'+e.rule:'')})),'quaderno-errori');return}
 tp.innerHTML=TOOLS();
}
const TOOLS=()=>`<div class="grid">
<div class="card glass"><h3>Formato dell'esame</h3><table class="stack"><thead><tr><th>Prova</th><th>Tempo</th><th>Peso</th></tr></thead><tbody><tr><td>Reading and Use of English · 8 parti, 56 domande</td><td>90 min</td><td>40%</td></tr><tr><td>Writing · essay + 1 a scelta (220-260 parole ciascuno)</td><td>90 min</td><td>20%</td></tr><tr><td>Listening · 4 parti, 30 domande</td><td>~40 min</td><td>20%</td></tr><tr><td>Speaking · 4 parti, in coppia</td><td>15 min</td><td>20%</td></tr></tbody></table><p class="mut" style="font-size:15px">Key word transformation al C1: 3-6 parole, parola chiave invariata.</p></div>
<div class="card glass"><h3>Punteggi Cambridge</h3><p style="font-size:17px">Scala 160-210: 180-199 = C1 (C 180-192, B 193-199), 200+ = C2, 160-179 = certificato B2, sotto 160 nessun certificato. 180 ≈ 60% delle risposte. Obiettivo operativo nei mock: media ≥ 184.</p><table><thead><tr><th>Prova</th><th>160</th><th>180</th><th>200</th></tr></thead><tbody><tr><td>Reading /50</td><td>23</td><td>32</td><td>43</td></tr><tr><td>Use of English /28</td><td>11</td><td>16</td><td>23</td></tr><tr><td>Writing /40</td><td>16</td><td>24</td><td>34</td></tr><tr><td>Listening /30</td><td>13</td><td>18</td><td>26</td></tr><tr><td>Speaking /75</td><td>30</td><td>45</td><td>66</td></tr></tbody></table></div>
<div class="card glass"><h3>Writing: struttura per genere</h3>${[['Essay','Intro con parafrasi della traccia · 2 paragrafi (uno per punto scelto) · conclusione con scelta motivata. Registro formale, connettivi vari.'],['Proposal','Titolo e sezioni con titoletti (Introduction, Current situation, Recommendations, Conclusion). Tono persuasivo, raccomandazioni con should/would.'],['Report','Titoletti, registro neutro-formale, fatti e valutazione, raccomandazioni finali. Passivi impersonali.'],['Review','Titolo accattivante, descrizione breve, valutazione con lessico ricco, raccomandazione al lettore.'],['Email/letter','Apertura e chiusura adeguate al destinatario, scopo chiaro nel primo paragrafo, richiesta/azione nel finale.']].map(([a,b])=>`<details><summary>${a}</summary><p style="font-size:17px">${b}</p></details>`).join('')}</div>
<div class="card glass"><h3>Speaking: frasi utili</h3><p style="font-size:17px"><b>Confrontare:</b> Whereas the first picture…, the second one… · <b>Ipotizzare:</b> They might well be…, It looks as if… · <b>Interagire:</b> What's your take on…? · That's a fair point, but… · <b>Decidere:</b> Shall we go for…? · On balance, I'd say…</p></div>
<div class="card glass"><h3>Risorse ufficiali gratuite</h3><ul style="font-size:17px"><li><a href="https://www.cambridgeenglish.org/exams-and-tests/qualifications/advanced/preparation/">Cambridge C1 Advanced · preparation</a></li><li><a href="https://www.cambridgeenglish.org/Images/167804-c1-advanced-handbook.pdf">Handbook for teachers</a></li><li><a href="https://www.cambridgeenglish.org/Images/210434-converting-practice-test-scores-to-cambridge-english-scale-scores.pdf">Conversione dei punteggi</a></li><li><a href="https://learnenglish.britishcouncil.org/free-resources/grammar/c1">British Council LearnEnglish · Grammar C1</a></li><li><a href="https://writeandimprove.com/">Write &amp; Improve</a></li><li><a href="https://www.bbc.co.uk/learningenglish">BBC Learning English</a></li></ul></div>
<div class="card glass"><h3>Libri consigliati</h3><p style="font-size:17px">C1 Advanced Trainer 2 o Official Practice Tests (CUP) · Complete Advanced · English Vocabulary in Use Advanced · Cambridge Grammar for CAE. Solo edizioni acquistate regolarmente.</p></div></div>`;

/* ===== PDF (jsPDF caricato solo quando serve) ===== */
let JSPDF=null;
function loadPdf(){return JSPDF?Promise.resolve(JSPDF):new Promise((ok,ko)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';s.onload=()=>ok(JSPDF=window.jspdf.jsPDF);s.onerror=ko;document.head.append(s)})}
const asc=t=>String(t).replace(/[’‘]/g,"'").replace(/[“”]/g,'"').replace(/[→]/g,'->').replace(/[–—]/g,'-').replace(/…/g,'...').replace(/[^\x00-\xFF]/g,'');
async function pdfDoc(title,blocks,file){
 try{const J=await loadPdf(),d=new J({unit:'mm',format:'a4'});let y=20;const W=180;
  const head=()=>{d.setFillColor(18,163,107);d.rect(0,0,210,8,'F');d.setFillColor(122,79,224);d.rect(140,0,70,8,'F')};head();
  d.setFont('helvetica','bold');d.setFontSize(18);d.text(asc(title),15,y);y+=6;d.setFont('helvetica','normal');d.setFontSize(9);d.setTextColor(110);d.text('Tutory - Cambridge C1 Advanced - '+itD(today()),15,y);d.setTextColor(0);y+=8;
  for(const b of blocks){const hl=b.h?d.splitTextToSize(asc(b.h),W):[],bl=b.b?d.splitTextToSize(asc(b.b),W):[];const need=(hl.length+bl.length)*5.6+6;if(y+need>285){d.addPage();head();y=18}
   if(hl.length){d.setFont('helvetica','bold');d.setFontSize(b.big?14:11.5);d.text(hl,15,y);y+=hl.length*(b.big?6.5:5.6)}if(bl.length){d.setFont('helvetica','normal');d.setFontSize(11);d.text(bl,15,y);y+=bl.length*5.4}y+=b.big?3:4}
  const data=d.output('blob');if(!DL)return toast('Il download non è disponibile in questa vista.');await DL.save({filename:file+'.pdf',data});toast('PDF pronto')}catch(e){toast(e&&e.code==='cancelled'?'Download annullato':'PDF non creato: '+((e&&e.message)||'errore'))}
}
function pdfUnit(u){pdfDoc(`Unit ${u.n} - ${u.t}`,[{h:'Regola',big:1},...u.f.map(r=>({h:r[0],b:r[1]+(r[2]?'\nEs.: '+r[2]:'')})),{h:'Eccezioni',big:1},...u.ex.map(e=>({b:'- '+e})),{h:'Errori tipici di un italofono',big:1},...u.it.map(e=>({b:'- '+e})),{h:'Lessico C1',big:1},...u.lx.map(l=>({h:l[1]+' ('+l[0]+')',b:l[2]+' - '+l[3]}))],`unit-${u.n}-dispensa`)}
function pdfItems(title,items){const q=items.map((it,i)=>({h:`${i+1}. `+(it.t==='kwt'?it.s+'  ['+it.k+']':it.t==='ord'?'Riordina: '+it.w.join(' / '):it.t==='tr'?(it.d==='en-it'?'EN->IT: ':'IT->EN: ')+it.q:it.q),b:it.t==='mcq'?it.o.map((o,j)=>L[j]+') '+o).join('    '):it.t==='kwt'?it.q:it.t==='wf'?'('+it.w+')  ______________':'______________________________________________'}));
 const k=items.map((it,i)=>({b:`${i+1}. ${sol(it)}${it.r?'  - '+it.r:''}`}));pdfDoc(title,[...q,{h:'Soluzioni',big:1},...k],title.toLowerCase().replace(/[^a-z0-9]+/g,'-'))}

/* ===== Paper d'esame: NON inclusi nel repository (copyright Cambridge) =====
   Chi li ha scaricati legalmente li mette in materials/ (vedi materials/README.md):
   materials/papers.json (chiavi e tracce), materials/p/*.jpg (pagine), materials/a/*.mp3 (audio). */
let P={};const PK=()=>Object.keys(P);
fetch('materials/papers.json').then(r=>r.ok?r.json():{}).then(j=>{P=j&&typeof j==='object'?j:{};if(CUR==='esame')route()}).catch(()=>{});
const NOP='<div class="card glass"><h3>Nessun paper ufficiale caricato</h3><p style="font-size:17px">Le prove ufficiali Cambridge non sono incluse nell\'app. Scarica i sample paper gratuiti dal sito Cambridge English e aggiungili in <b>materials/</b> seguendo <b>materials/README.md</b>. Intanto usa gli esercizi generati.</p></div>';
const spkPic=k=>{const x=PK().find(p=>P[p].spk&&P[p].spk[k]);return x?pages(x,'s',[P[x].spk[k]]):''};
const RPARTS={1:[2,3],2:[4],3:[5],4:[6,7],5:[8,9],6:[10,11],7:[12,13],8:[14,15]},RQ={1:[1,8],2:[9,16],3:[17,24],4:[25,30],5:[31,36],6:[37,40],7:[41,46],8:[47,56]};
const LPARTS={1:[2,3],2:[4],3:[5],4:[6]},LQ={1:[1,6],2:[7,14],3:[15,20],4:[21,30]},LAUD={1:[0,1,2],2:[3],3:[4],4:[5]};
const RLET={1:4,5:4,6:4,7:7,8:5},LLET={1:3,3:4,4:8};
const img=(p,k,i)=>`materials/p/${p}${k}-${k==='r'?pad(i):i}.jpg`;
const pages=(p,k,list)=>`<div class="pages">${list.map(i=>`<img loading="lazy" decoding="async" src="${img(p,k,i)}" alt="${P[p].n}, pagina ${i}">`).join('')}</div><small class="mut">Scorri le pagine · materiale caricato da te in materials/</small>`;
function sheetHTML(qs,letters){return`<div class="sheet">${qs.map(([q,nl])=>`<label><b>${q}</b>${nl?`<span class="abc" data-q="${q}">${L.slice(0,nl).split('').map(c=>`<button type="button" data-c="${c}">${c}</button>`).join('')}</span>`:`<input class="in" data-q="${q}" autocomplete="off" autocapitalize="off" spellcheck="false" style="flex:1;width:auto">`}</label>`).join('')}</div>`}
function bindSheet(root){root.addEventListener('click',e=>{const b=e.target.closest('.abc button');if(b){$$('button',b.parentNode).forEach(x=>x.classList.toggle('sel',x===b))}})}
function readSheet(root){const a={};$$('.abc',root).forEach(s=>{const b=$('.sel',s);a[s.dataset.q]=b?b.dataset.c:''});$$('input[data-q]',root).forEach(i=>a[i.dataset.q]=i.value.trim());return a}
function markQ(key,q,a){const k=key[q];if(Array.isArray(k)){const A=N(a);return(k[0].some(x=>A.includes(N(x)))?1:0)+(k[1].some(x=>A.includes(N(x)))?1:0)}if(/^[A-H]$/.test(k))return a===k?1:0;return k.split('/').map(N).includes(N(a))?1:0}
const qRange=([a,b])=>[...Array(b-a+1)].map((_,i)=>a+i);
function scoreRUE(key,ans,parts){let R=0,U=0;const det={};parts.forEach(p=>{let s=0;qRange(RQ[p]).forEach(q=>{let m=markQ(key,q,ans[q]||'');if(p===5||p===6||p===7)m*=2;s+=m});det[p]=s;if([2,3,4].includes(p))U+=s;else R+=s});return{R,U,det}}
function keyLine(key,q){const k=key[q];return Array.isArray(k)?k[0][0].toUpperCase()+' | '+k[1][0].toUpperCase():String(k).toUpperCase()}

/* ===== Esame ===== */
const ESUB=[['uoe','Use of English'],['read','Reading'],['list','Listening'],['writ','Writing'],['spk','Speaking'],['mock','Fai l\'esame']];
function vExam(){
 V.innerHTML=`<h1>Preparati all'esame</h1><div class="seg glass">${ESUB.map(([k,l])=>`<button type="button" data-s="${k}" class="${SUB.esame===k?'on':''}">${l}</button>`).join('')}</div><div id="ep"></div>`;
 $$('.seg button').forEach(b=>b.onclick=()=>{SUB.esame=b.dataset.s;vExam();setCtx()});
 const ep=$('#ep');({uoe:()=>exParts(ep,[1,2,3,4]),read:()=>exParts(ep,[5,6,7,8]),list:()=>exListen(ep),writ:()=>exWrite(ep),spk:()=>exSpeak(ep),mock:()=>exMock(ep)})[SUB.esame]();
}
const STRAT={1:'Multiple-choice cloze (8): collocazioni, phrasal verbs, sfumature di significato. Leggi tutta la frase e prova ogni opzione: spesso conta la preposizione che segue.',2:'Open cloze (8): parole grammaticali (articoli, preposizioni, connettivi, ausiliari). Guarda prima e dopo il gap; una sola parola, ortografia esatta.',3:'Word formation (8): decidi la categoria (nome, aggettivo, avverbio), poi singolare/plurale e prefisso negativo. Spesso servono due cambi.',4:'Key word transformation (6 × 2 punti): 3-6 parole, parola chiave invariata. Cerca le due trasformazioni (grammaticale + lessicale) e rileggi la frase completa.',5:'Multiple choice su testo lungo (6 × 2): leggi la domanda, trova il passaggio, elimina i distrattori che usano parole del testo con senso diverso.',6:'Cross-text matching (4 × 2): sottolinea l\'opinione di ciascun recensore sul tema della domanda, poi confronta: chi concorda, chi dissente.',7:'Gapped text (6 × 2): sfrutta i riferimenti (pronomi, this/these, connettivi, tempi). Un paragrafo è in più.',8:'Multiple matching (10): leggi prima le affermazioni, poi cerca parafrasi nei testi, non parole identiche.'};
function exParts(ep,parts){
 const st=ep._st||(ep._st={p:PK()[0],part:parts[0]});if(!P[st.p])st.p=PK()[0];
 ep.innerHTML=`<div class="grid"><div class="card glass"><h3>Strategie</h3>${parts.map(p=>`<details ${p===st.part?'open':''}><summary>Part ${p}</summary><p style="font-size:17px">${STRAT[p]}</p></details>`).join('')}</div>
 <div class="card glass"><h3>Allenati</h3><p class="mut">Scegli il paper ufficiale e la parte. ${parts[0]===1?'Oppure genera un esercizio nuovo.':'Oppure genera un testo nuovo.'}</p><div class="seg glass" style="margin-bottom:8px">${PK().map(p=>`<button type="button" data-p="${p}" class="${st.p===p?'on':''}">${P[p].n}</button>`).join('')}</div><div class="seg glass">${parts.map(p=>`<button type="button" data-pt="${p}" class="${st.part===p?'on':''}">Part ${p}</button>`).join('')}</div>
 <div class="row">${P[st.p]?`<button class="btn" id="off" type="button">Apri Part ${st.part} · ${P[st.p].n}</button>`:''}${[1,2,3,4,5,8].includes(st.part)?`<button class="btn v" id="gen" type="button">Genera nuovo (Part ${st.part})</button>`:''}</div></div></div><div id="ex"></div>`;
 $$('[data-p]',ep).forEach(b=>b.onclick=()=>{st.p=b.dataset.p;exParts(ep,parts)});$$('[data-pt]',ep).forEach(b=>b.onclick=()=>{st.part=+b.dataset.pt;exParts(ep,parts)});
 if(!PK().length)$('#ex').innerHTML=NOP;else $('#off').onclick=()=>offPart(st.p,st.part,$('#ex'));const g=$('#gen');if(g)g.onclick=()=>genPart(st.part,$('#ex'));
}
function offPart(p,part,host){
 const qs=qRange(RQ[part]).map(q=>[q,RLET[part]||0]);
 host.innerHTML=`<div class="card glass"><h3>${P[p].n} · Part ${part}</h3>${pages(p,'r',RPARTS[part])}<h3 style="margin-top:14px">Foglio risposte</h3>${sheetHTML(qs)}<div class="row" style="margin-top:12px"><button class="btn" id="cor" type="button">Correggi</button><span class="timer" id="tm"></span></div><div id="res"></div></div>`;
 bindSheet(host);startTimer($('#tm',host),{1:8,2:8,3:8,4:9,5:18,6:12,7:15,8:15}[part]*60);
 $('#cor',host).onclick=()=>{const a=readSheet(host),key=P[p].r;let s=0,mx=0;const rows=qs.map(([q])=>{let m=markQ(key,q,a[q]||''),w=[4,5,6,7].includes(part)?2:1;if(part!==4)m*=w;s+=m;mx+=w;if(m<w&&part<=4)logExamErr(part,q,a[q],keyLine(key,q));return`<tr><td>${q}</td><td>${esc(a[q]||'—')}</td><td><b>${esc(keyLine(key,q))}</b></td><td>${m}/${w}</td></tr>`});
  $('#res',host).innerHTML=`<p class="big" style="margin-top:12px">${s}/${mx}</p><div class="scroll"><table><thead><tr><th>Q</th><th>Tua</th><th>Chiave</th><th>Punti</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`;nlog(`${P[p].n} Part ${part}`,part<=4?'Use of English':'Reading',0,`${s}/${mx}`);stopTimer()};
}
function logExamErr(part,q,a,k){S.errors.push({id:uid(),err:`Part ${part} Q${q}: ${a||'—'}`,ok:k,rule:'Sample Paper',cat:'grammatica',d:today(),due:addDays(today(),1),st:0,lap:0,src:'app'})}
let TM=null;function startTimer(el,sec){stopTimer();const end=Date.now()+sec*1000;const t=()=>{const r=Math.max(0,Math.round((end-Date.now())/1000));if(!el.isConnected)return stopTimer();el.textContent='⏱ '+pad(Math.floor(r/60))+':'+pad(r%60);if(!r){stopTimer();toast('Tempo scaduto')}};t();TM=setInterval(t,1000)}
function stopTimer(){clearInterval(TM);TM=null}
const GENP={1:'Part 1 multiple-choice cloze: un testo originale di circa 200 parole con 8 gap numerati scritti come [1]..[8]; per ogni gap 4 opzioni (collocazioni, phrasal verbs, sfumature). JSON {"title":"","text":"...[1]...","g":[{"o":["A","B","C","D"],"a":0,"r":"spiegazione in italiano"}]}',
 2:'Part 2 open cloze: testo originale di circa 200 parole con 8 gap [1]..[8], una parola per gap (parole grammaticali). JSON {"title":"","text":"...","g":[{"a":["risposte accettate"],"r":"spiegazione"}]}',
 3:'Part 3 word formation: testo originale di circa 200 parole con 8 gap [1]..[8]; per ogni gap la parola base in maiuscolo. JSON {"title":"","text":"...","g":[{"w":"BASE","a":["forma"],"r":"spiegazione"}]}',
 5:'Part 5: un testo originale di livello C1 (circa 600 parole, stile saggio/articolo) e 6 domande a scelta multipla (4 opzioni) su opinione, atteggiamento, dettagli, riferimenti. JSON {"title":"","text":"paragrafi separati da \\n\\n","g":[{"q":"domanda","o":["","","",""],"a":0,"r":"motivazione basata sul testo, in italiano"}]}',
 8:'Part 8: 4 brevi testi originali A-D (circa 150 parole ciascuno, quattro persone sullo stesso tema) e 10 affermazioni da abbinare. JSON {"title":"","texts":[{"k":"A","t":""}],"g":[{"q":"affermazione","a":"A","r":"motivazione"}]}'};
async function genPart(part,host){
 if(part===4){host.innerHTML='<div class="card glass"><span class="ld"></span> Genero 6 key word transformation…</div>';try{const r=await ask(`${FMT}\n\nCompito: 6 kwt di livello C1 su strutture miste (passivi impersonali, inversione, condizionali, reporting verbs, modali al passato, collocazioni), come Use of English Part 4.`,{json:true});renderSet(host,r.items,'solo',()=>{},'<h3>Part 4 · nuove trasformazioni</h3>')}catch(e){host.innerHTML=`<div class="card glass">${esc(aiErr(e))}</div>`}return}
 host.innerHTML='<div class="card glass"><span class="ld"></span> Claude sta scrivendo il testo…</div>';
 try{const r=await ask(`Sei un autore di materiali Cambridge C1 Advanced. Inglese britannico, contenuti originali. ${GENP[part]} Rispondi SOLO con JSON valido.`,{json:true});
  let body='';const gaps=r.g||[];
  if(part<=3){body=`<p style="font-size:20px;line-height:1.8">${esc(r.text).replace(/\[(\d)\]/g,(m,d)=>{const g=gaps[d-1]||{};return part===1?`<b class="kw">(${d})</b>`:`<b class="kw">(${d})</b> <input class="in" data-q="${d}" autocomplete="off" autocapitalize="off" style="width:8em">${part===3?` <small class="kw">${esc(g.w||'')}</small>`:''}`}).replace(/\n/g,'<br>')}</p>`+(part===1?`<div class="sheet">${gaps.map((g,i)=>`<label><b>${i+1}</b><span class="abc" data-q="${i+1}">${g.o.map((o,j)=>`<button type="button" data-c="${L[j]}" style="width:auto;padding:0 8px">${L[j]} ${esc(o)}</button>`).join('')}</span></label>`).join('')}</div>`:'')}
  else if(part===5){body=`${String(r.text).split(/\n\n+/).map(p=>`<p style="font-size:19px">${esc(p)}</p>`).join('')}${gaps.map((g,i)=>`<div class="item"><div class="q"><span class="n">${i+1}</span>${esc(g.q)}</div><div class="abc" data-q="${i+1}" style="display:grid;gap:6px">${g.o.map((o,j)=>`<button type="button" data-c="${L[j]}" style="width:100%;height:auto;text-align:left;padding:10px 12px">${L[j]} · ${esc(o)}</button>`).join('')}</div></div>`).join('')}`}
  else{body=`${(r.texts||[]).map(t=>`<h3>${esc(t.k)}</h3><p style="font-size:19px">${esc(t.t)}</p>`).join('')}${gaps.map((g,i)=>`<label class="row" style="margin:6px 0"><span>${i+1}. ${esc(g.q)}</span><span class="abc" data-q="${i+1}">${(r.texts||[]).map(t=>`<button type="button" data-c="${esc(t.k)}">${esc(t.k)}</button>`).join('')}</span></label>`).join('')}`}
  host.innerHTML=`<div class="card glass"><h3>${esc(r.title||'Esercizio nuovo')} · Part ${part}</h3>${body}<button class="btn" id="cor" type="button" style="margin-top:12px">Correggi</button><div id="res"></div></div>`;bindSheet(host);
  $('#cor',host).onclick=()=>{const a=readSheet(host);let s=0;const rows=gaps.map((g,i)=>{const q=i+1,given=a[q]||'',ok=part===1||part===5?given===L[g.a]:part===8?given===g.a:(g.a||[]).map(N).includes(N(given));if(ok)s++;return`<tr><td>${q}</td><td>${esc(given||'—')}</td><td><b>${esc(part===1||part===5?L[g.a]+' '+(g.o[g.a]||''):part===8?g.a:(g.a||[])[0])}</b></td><td>${ok?'✓':'✗'} <small>${esc(g.r||'')}</small></td></tr>`});$('#res',host).innerHTML=`<p class="big">${s}/${gaps.length}</p><div class="scroll"><table><tbody>${rows.join('')}</tbody></table></div>`};
 }catch(e){host.innerHTML=`<div class="card glass">${esc(aiErr(e))}</div>`}
}
function exListen(ep){
 const st=ep._st||(ep._st={p:PK()[0],part:1});if(!P[st.p])st.p=PK()[0];
 ep.innerHTML=`<div class="grid"><div class="card glass"><h3>Strategie</h3><p style="font-size:17px"><b>Part 1</b> tre estratti, 2 domande ciascuno: atteggiamento e scopo. <b>Part 2</b> sentence completion: parole esatte, ortografia corretta. <b>Part 3</b> intervista: le risposte parafrasano. <b>Part 4</b> due compiti in parallelo su cinque parlanti. Ogni traccia si ascolta due volte.</p></div>
 <div class="card glass"><h3>Allenati</h3><div class="seg glass" style="margin-bottom:8px">${PK().map(p=>`<button type="button" data-p="${p}" class="${st.p===p?'on':''}">${P[p].n}</button>`).join('')}</div><div class="seg glass">${[1,2,3,4].map(p=>`<button type="button" data-pt="${p}" class="${st.part===p?'on':''}">Part ${p}</button>`).join('')}</div><div class="row">${P[st.p]?`<button class="btn" id="off" type="button">Apri Part ${st.part}</button>`:''}<button class="btn v" id="gen" type="button">Ascolto generato (voce Claude)</button></div></div></div><div id="ex"></div>`;
 $$('[data-p]',ep).forEach(b=>b.onclick=()=>{st.p=b.dataset.p;exListen(ep)});$$('[data-pt]',ep).forEach(b=>b.onclick=()=>{st.part=+b.dataset.pt;exListen(ep)});
 if(!PK().length)$('#ex').innerHTML=NOP;else $('#off').onclick=()=>offListen(st.p,[st.part],$('#ex'));$('#gen').onclick=()=>genListen($('#ex'));
}
const audios=(p,parts)=>parts.flatMap(pt=>LAUD[pt]).map(i=>`<div style="margin:6px 0"><small class="mut">${['Part 1 · estratto 1','Part 1 · estratto 2','Part 1 · estratto 3','Part 2','Part 3','Part 4'][i]}</small><audio controls preload="none" src="materials/a/${P[p].aud[i]}.mp3" style="width:100%"></audio></div>`).join('');
function offListen(p,parts,host,onScore){
 const qs=parts.flatMap(pt=>qRange(LQ[pt]).map(q=>[q,LLET[pt]||0]));
 host.innerHTML=`<div class="card glass"><h3>${P[p].n} · Listening ${parts.length>1?'completo':'Part '+parts[0]}</h3>${audios(p,parts)}${pages(p,'l',parts.flatMap(pt=>LPARTS[pt]))}<h3 style="margin-top:14px">Foglio risposte</h3>${sheetHTML(qs)}<button class="btn" id="cor" type="button" style="margin-top:12px">Correggi</button><div id="res"></div></div>`;bindSheet(host);
 $('#cor',host).onclick=()=>{const a=readSheet(host),key=P[p].l;let s=0;const rows=qs.map(([q])=>{const m=markQ(key,q,a[q]||'');s+=m;return`<tr><td>${q}</td><td>${esc(a[q]||'—')}</td><td><b>${esc(String(key[q]).toUpperCase())}</b></td><td>${m?'✓':'✗'}</td></tr>`});$('#res',host).innerHTML=`<p class="big">${s}/${qs.length}</p><p class="mut">Riascolta i passaggi sbagliati e annota le parole non capite.</p><div class="scroll"><table><tbody>${rows.join('')}</tbody></table></div>`;if(onScore)onScore(s);else nlog(`${P[p].n} Listening Part ${parts.join(',')}`,'Listening',0,`${s}/${qs.length}`)};
}
async function genListen(host){
 if(!TTS){host.innerHTML='<div class="card glass">La voce di Claude non è disponibile in questa vista: usa gli audio ufficiali.</div>';return}
 host.innerHTML='<div class="card glass"><span class="ld"></span> Scrivo l\'ascolto…</div>';
 try{const r=await ask('Scrivi un ascolto originale stile Cambridge C1 Listening Part 3: intervista radiofonica di circa 300 parole tra "Interviewer" e un ospite (nome inventato), poi 5 domande a scelta multipla (4 opzioni) su opinioni e atteggiamenti, con distrattori che parafrasano. JSON {"title":"","lines":[{"s":"Interviewer","t":""}],"g":[{"q":"","o":["","","",""],"a":0,"r":"motivazione in italiano"}]}. Solo JSON.',{json:true});
  host.innerHTML=`<div class="card glass"><h3>${esc(r.title)}</h3><p class="mut">Leggi le domande, poi ascolta due volte. La trascrizione si apre dopo la correzione.</p><div class="row"><button class="btn v" id="play" type="button">▶︎ Ascolta</button><button class="btn s" id="stop" type="button">■ Stop</button></div>${r.g.map((g,i)=>`<div class="item"><div class="q"><span class="n">${i+1}</span>${esc(g.q)}</div><div class="abc" data-q="${i+1}" style="display:grid;gap:6px">${g.o.map((o,j)=>`<button type="button" data-c="${L[j]}" style="width:100%;height:auto;text-align:left;padding:10px 12px">${L[j]} · ${esc(o)}</button>`).join('')}</div></div>`).join('')}<button class="btn" id="cor" type="button">Correggi</button><div id="res"></div></div>`;
  bindSheet(host);const voices={};const vv=['glassy','buttery'];r.lines.forEach(l=>{if(!voices[l.s])voices[l.s]=vv[Object.keys(voices).length%2]});
  $('#play',host).onclick=()=>TTS.speak(r.lines.map(l=>({text:l.t,voice:voices[l.s],language:'en'}))).catch(()=>{});$('#stop',host).onclick=()=>TTS.stop();
  $('#cor',host).onclick=()=>{const a=readSheet(host);let s=0;const rows=r.g.map((g,i)=>{const ok=a[i+1]===L[g.a];if(ok)s++;return`<tr><td>${i+1}</td><td>${ok?'✓':'✗ '+esc(a[i+1]||'—')}</td><td><b>${L[g.a]}</b> <small>${esc(g.r)}</small></td></tr>`});$('#res',host).innerHTML=`<p class="big">${s}/5</p><table><tbody>${rows.join('')}</tbody></table><details><summary>Trascrizione</summary>${r.lines.map(l=>`<p><b>${esc(l.s)}:</b> ${esc(l.t)}</p>`).join('')}</details>`};
 }catch(e){host.innerHTML=`<div class="card glass">${esc(aiErr(e))}</div>`}
}
function exWrite(ep){
 const tasks=[...WT.map(t=>({...t,p:''})),...PK().flatMap(p=>(P[p].w||[]).map(t=>({...t,p})))];
 ep.innerHTML=`<div class="card glass"><h3>Scegli la traccia</h3><p class="mut">220-260 parole · 45 minuti a testo · correzione sui 4 criteri Cambridge (Content, Communicative Achievement, Organisation, Language, 0-5 ciascuno).</p><div class="grid">${tasks.map((t,i)=>`<button type="button" class="lx wt" data-i="${i}" style="text-align:left;cursor:pointer"><span class="pill">${t.p?P[t.p].n+' · Q'+t.q:'Traccia Tutory'}</span> <span class="pill g">${t.g}</span><div style="margin-top:6px;font-size:16px">${esc(t.t.slice(0,120))}…</div></button>`).join('')}<button type="button" class="lx wt" data-i="new" style="text-align:left;cursor:pointer"><span class="pill">Nuova</span><div style="margin-top:6px">Traccia nuova generata da Claude</div></button></div></div><div id="ex"></div>${S.writing.length?`<div class="card glass"><h3>Storico</h3><table><thead><tr><th>Data</th><th>Genere</th><th>C</th><th>CA</th><th>O</th><th>L</th><th>/20</th></tr></thead><tbody>${S.writing.slice(-8).reverse().map(w=>`<tr><td>${itD(w.d)}</td><td>${esc(w.g)}</td>${w.s.map(x=>`<td>${x}</td>`).join('')}<td><b>${w.s.reduce((a,b)=>a+b,0)}</b></td></tr>`).join('')}</tbody></table></div>`:''}`;
 $$('.wt',ep).forEach(b=>b.onclick=async()=>{let t;if(b.dataset.i==='new'){b.innerHTML='<span class="ld"></span>';try{t=await ask('Crea una traccia originale di C1 Advanced Writing Part 2 (a rotazione tra proposal, report, review, email). JSON {"g":"genere","t":"testo della traccia in inglese"}. Solo JSON.',{json:true,tier:'quick'})}catch(e){return toast(aiErr(e))}}else t=tasks[+b.dataset.i];writeTask($('#ex'),t)});
}
function writeTask(host,t,onDone){
 host.innerHTML=`<div class="card glass"><span class="pill g">${esc(t.g)}</span><p style="font-size:19px;margin-top:8px">${esc(t.t)}</p><div class="row"><span class="timer" id="wtm"></span><span class="mut" id="wc">0 parole</span></div><textarea class="f" id="wtx" rows="14" placeholder="Scrivi qui il tuo testo (220-260 parole)"></textarea><div class="row" style="margin-top:10px"><button class="btn" id="wcor" type="button">Correggi sui criteri Cambridge</button></div><div id="wres"></div></div>`;
 const ta=$('#wtx',host),k='w:'+t.t.slice(0,30);ta.value=localStorage.getItem(k)||'';const wc=()=>{const n=(ta.value.match(/\b[\w'’-]+\b/g)||[]).length;$('#wc',host).textContent=n+' parole'+(n<220?' · sotto il minimo':n>260?' · oltre il limite':'')};wc();
 ta.oninput=()=>{wc();try{localStorage.setItem(k,ta.value)}catch{}};if(!onDone)startTimer($('#wtm',host),45*60);
 $('#wcor',host).onclick=async()=>{const txt=ta.value.trim();if(txt.split(/\s+/).length<60)return toast('Scrivi almeno 60 parole');const b=$('#wcor',host);b.disabled=true;b.innerHTML='<span class="ld"></span> Correzione…';
  try{const r=await ask(`Sei un esaminatore Cambridge C1 Advanced Writing. Valuta con severità realistica (non gonfiare: se è B2 dillo) sui 4 criteri ufficiali 0-5. Traccia (${t.g}): ${t.t}\nTesto dello studente:\n"""${txt}"""\nRispondi SOLO JSON {"s":[C,CA,O,L],"crit":[{"k":"Content","bene":"","fare":"max 2 interventi con esempio riscritto"}],"errori":[{"x":"frase sbagliata","c":"correzione","r":"regola"}],"riscritte":[{"o":"frase originale","n":"versione C1"}],"codici":"altri errori segnalati con codici T, Pr, A, WO, Coll","compito":"breve compito di riscrittura","livello":"B2/C1/... con una riga di motivazione"}. Feedback in italiano, esempi in inglese. Massimo 3 errori e 2 frasi riscritte.`,{json:true});
   const sc=(r.s||[]).map(x=>Math.max(0,Math.min(5,+x||0))),tot=sc.reduce((a,b)=>a+b,0);S.writing.push({d:today(),g:t.g,s:sc});(r.errori||[]).forEach(e=>S.errors.push({id:uid(),err:e.x,ok:e.c,rule:e.r,cat:'writing',d:today(),due:addDays(today(),1),st:0,lap:0,src:'app'}));save();
   $('#wres',host).innerHTML=`<div class="row" style="margin-top:12px"><div class="big">${tot}/20</div><div><b>${esc(r.livello||'')}</b><br><span class="mut">Stima Writing (2 testi così): ~${showSc(scale('W',tot*2))}</span></div></div><table><tbody>${(r.crit||[]).map((c,i)=>`<tr><td><b>${esc(c.k)}</b><br>${sc[i]??''}/5</td><td>✓ ${esc(c.bene)}<br>→ ${esc(c.fare)}</td></tr>`).join('')}</tbody></table><h3>Errori principali</h3>${(r.errori||[]).map(e=>`<p><s style="color:var(--ko)">${esc(e.x)}</s> → <b>${esc(e.c)}</b><br><small>${esc(e.r)}</small></p>`).join('')}<h3>Frasi riscritte a livello C1</h3>${(r.riscritte||[]).map(e=>`<p>${esc(e.o)}<br>→ <b>${esc(e.n)}</b></p>`).join('')}<p class="mut">${esc(r.codici||'')}</p><div class="fb"><b>Compito:</b> ${esc(r.compito||'')}</div>`;
   nlog(`Writing ${t.g}`,'Writing',45,`${tot}/20 · ${r.livello||''}`);if(onDone)onDone(tot)}catch(e){toast(aiErr(e))}b.disabled=false;b.textContent='Correggi di nuovo'};
}
/* Tracce di Speaking originali, scritte per Tutory sul formato C1 (non copiate dai test ufficiali) */
const WT=[{q:1,g:'Essay',t:'Your class has been discussing how cities could encourage people to lead healthier lives. You have made the notes below. Ways cities could help: cycle lanes, free outdoor gyms, healthy food in schools. Write an essay discussing two of these ways, explaining which would be more effective and giving reasons.'},
 {q:2,g:'Proposal',t:'The manager of the language school where you study wants to make the student lounge more useful. Write a proposal describing how the space is used now, suggesting two changes and explaining how students would benefit.'},
 {q:3,g:'Review',t:'An online magazine is asking readers to review a podcast or YouTube channel that has helped them learn something new. Write a review describing the channel, explaining what makes it effective and saying who would find it most useful.'}];
const SPK={p1:['How do you usually spend your weekends?','What kind of work or study would you most like to do in the future?','Is there a place in your town that you particularly like? Why?','How do you prefer to keep in touch with friends?','What is something new you have learnt recently?','Do you think you are an organised person? Why or why not?'],
 p2:'Here are three situations: (A) a group of volunteers cleaning a beach, (B) colleagues brainstorming around a whiteboard, (C) a family cooking a meal together. Compare two of them, and say what the people might be gaining from working together and how they might be feeling.',
 p3:'Here are some things that can help people learn a new skill: online videos, a personal teacher, learning with friends, practising every day, setting clear goals. Talk together about how useful each one might be. Then decide which is the most important for success.',
 p4:['Do you think people today are more willing to try new things than in the past?','Some people say that failure is the best teacher. Do you agree?','Is it better to learn one skill very well or many skills a little?','How has technology changed the way people learn?']};
const spAsk=turns=>ask(`Sei un esaminatore Cambridge C1 Advanced Speaking. Valuta le risposte dello studente (trascritte dalla voce, quindi pronuncia non valutabile: dai a Pronunciation lo stesso voto di Discourse Management e dichiaralo) sui criteri Grammatical Resource, Lexical Resource, Discourse Management, Pronunciation, Interactive Communication (0-5). Non gonfiare. JSON {"s":[GR,LR,DM,P,IC],"bene":"","migliorare":["3 punti con esempio riformulato in inglese"],"livello":"","errori":[{"x":"frase sbagliata","c":"correzione","r":"regola in una riga, in italiano"}]}. Turni: ${JSON.stringify(turns).slice(0,9000)}`,{json:true});
/* ===== Microfono: listener registrati una volta, instradati al campo attivo ===== */
const MIC={on:false,t:null,init:0};
function micInit(){if(MIC.init||!DICT)return;MIC.init=1;
 DICT.onPartial(({text})=>MIC.t&&MIC.t.partial&&MIC.t.partial(text));
 DICT.onFinal(({text})=>MIC.t&&MIC.t.final&&MIC.t.final(text));
 DICT.onState(({state,reason})=>{MIC.on=state==='listening';const t=MIC.t;if(t&&t.state)t.state(MIC.on,reason)})}
function micGo(t){if(!DICT)return;micInit();if(MIC.on&&MIC.t===t){DICT.stop().catch(()=>{});return}
 if(TTS)try{TTS.stop()}catch{}MIC.t=t;
 DICT.start().catch(e=>{if(t.state)t.state(false,'err');toast(e&&e.code==='not_granted'?'Microfono non autorizzato: puoi scrivere':'Microfono non disponibile qui: puoi scrivere')})}
function micBind(btn,ta,label='🎙 Parla'){if(!btn)return;if(!DICT){btn.hidden=true;return}
 const t={final:x=>{if(ta.isConnected)ta.value=(ta.value+' '+x).trim()},state:on=>{if(btn.isConnected)btn.textContent=on?'■ Stop':label}};
 btn.onclick=()=>micGo(t)}
/* ===== Conversazione live a voce ===== */
const LIVE_M={p1:['Interview (Part 1)','Fai domande personali come nella Part 1 del C1 Advanced (casa, studio, lavoro, tempo libero, viaggi, progetti), una alla volta, con follow-up.'],
 p34:['Discussione (Part 3-4)','Conduci una discussione astratta come nelle Parts 3-4 su un tema d\'attualità (tecnologia, ambiente, lavoro, istruzione, società): chiedi opinioni, giustificazioni, controesempi.'],
 partner:['Partner simulato (Part 3)','Sei il candidato B di una Part 3: discutete insieme un compito collaborativo che proponi tu all\'inizio (una domanda centrale e 5 spunti), proponi idee, chiedi d\'accordo/disaccordo, poi negoziate una decisione.'],
 free:['Conversazione libera','Conversa liberamente sull\'argomento scelto dallo studente o, se non lo indica, su un tema interessante.']};
function exLive(ep){
 const L={m:'p1',topic:'',turns:[],t0:0,busy:false,auto:SET().liveAuto,fix:SET().liveFix};
 const setup=()=>{ep.innerHTML=`<div class="card glass"><button class="btn s" id="lbk" type="button">← Speaking</button><h3 style="margin-top:12px">Conversazione live</h3><div class="chips" id="lmode">${Object.entries(LIVE_M).map(([k,v])=>`<button class="chip${k===L.m?' sel':''}" data-k="${k}" type="button" aria-pressed="${k===L.m}">${v[0]}</button>`).join('')}</div><input class="f" id="ltopic" placeholder="Argomento (facoltativo): es. lavoro, viaggi, tecnologia…" maxlength="120"><div class="row" style="margin-top:10px"><label><input type="checkbox" id="lauto"${L.auto?' checked':''}> Il tutor parla ad alta voce</label><label><input type="checkbox" id="lfix"${L.fix?' checked':''}> Correzioni discrete</label></div><div class="row" style="margin-top:12px"><button class="btn v" id="lstart" type="button">Inizia</button></div>${DICT?'':'<p class="mut" style="font-size:16px">'+(IOS?'Su iPhone parla con il <b>microfono della tastiera</b> (tasto 🎙 accanto alla barra spaziatrice): detti la risposta, poi tocca Invia. Il tutor ti risponde ad alta voce.':'Il microfono non è disponibile in questa vista (serve l\'app Claude su Mac o Chrome): puoi conversare scrivendo, il tutor risponde comunque a voce.')+'</p>'}<p class="mut" style="font-size:16px">Tocca il microfono, parla, tocca di nuovo: il tutor risponde. Ricorda che la pronuncia non viene valutata dalla trascrizione.</p></div>`;
  $('#lbk',ep).onclick=()=>exSpeak(ep);
  $$('#lmode .chip',ep).forEach(b=>b.onclick=()=>{L.m=b.dataset.k;$$('#lmode .chip',ep).forEach(x=>(x.classList.toggle('sel',x===b),x.setAttribute('aria-pressed',x===b)))});
  $('#lstart',ep).onclick=()=>{L.topic=$('#ltopic',ep).value.trim();L.auto=$('#lauto',ep).checked;L.fix=$('#lfix',ep).checked;L.t0=Date.now();room();turn(null)}};
 const room=()=>{ep.innerHTML=`<div class="card glass"><div class="row"><span class="pill">${esc(LIVE_M[L.m][0])}</span><span class="timer" id="lt" style="font-size:18px"></span><button class="btn s" id="lend" type="button" style="margin-left:auto">Termina e valuta</button></div><div class="live" id="lv" aria-live="polite" style="margin-top:12px"></div><div class="part" id="lp"></div><div class="row" style="margin-top:10px;flex-wrap:nowrap">${DICT?'<button class="micbig" id="lmic" type="button" aria-label="Parla"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></svg></button>':''}<textarea class="f" id="lin" rows="2" placeholder="${DICT?'Oppure scrivi qui…':IOS?'Tocca qui, poi 🎙 sulla tastiera e parla…':'Scrivi la tua risposta…'}" style="flex:1"></textarea><button class="btn" id="lsend" type="button">Invia</button></div>${TTS?'<div class="row" style="margin-top:8px"><button class="btn s" id="lrep" type="button">🔊 Ripeti</button><button class="btn s" id="lslow" type="button">🐢 Più lento</button><button class="btn s" id="lstop" type="button">⏹ Silenzio</button></div>':''}</div>`;
  const tick=()=>{const e=$('#lt',ep);if(!e)return clearInterval(L.iv);const s=Math.round((Date.now()-L.t0)/1000);e.textContent='⏱ '+pad(Math.floor(s/60))+':'+pad(s%60)};clearInterval(L.iv);L.iv=setInterval(tick,1000);tick();
  const mic=$('#lmic',ep),inp=$('#lin',ep);let buf='';
  const t={partial:x=>{const p=$('#lp',ep);if(p)p.textContent=x},final:x=>{buf=(buf+' '+x).trim();const p=$('#lp',ep);if(p)p.textContent=buf},
   state:(on,why)=>{if(!mic||!mic.isConnected)return;mic.classList.toggle('on',on);mic.setAttribute('aria-label',on?'Smetti di parlare':'Parla');if(!on){const x=(buf||'').trim();buf='';const p=$('#lp',ep);if(p)p.textContent='';if(x&&why!=='hidden')turn(x);else if(x)inp.value=(inp.value+' '+x).trim()}}};
  if(mic)mic.onclick=()=>{if(L.busy&&!MIC.on)return toast('Aspetta la risposta del tutor');micGo(t)};
  $('#lsend',ep).onclick=()=>{const x=inp.value.trim();if(!x||L.busy)return;inp.value='';turn(x)};
  inp.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('#lsend',ep).click()}};
  const last=()=>{const a=L.turns.filter(x=>x.r==='a').pop();return a&&a.x};
  if(TTS){$('#lrep',ep).onclick=()=>last()&&say(last());$('#lslow',ep).onclick=()=>last()&&say(last(),{rate:Math.max(.7,SET().rate-.25)});$('#lstop',ep).onclick=()=>TTS.stop()}
  $('#lend',ep).onclick=finish};
 const bubble=(r,x,fix)=>{const lv=$('#lv',ep);if(!lv)return;const d=document.createElement('div');d.className='m '+(r==='u'?'u':'a');d.textContent=x;lv.append(d);if(fix){const f=document.createElement('div');f.className='fx';f.textContent='✎ '+fix;lv.append(f)}while(lv.childElementCount>40)lv.firstElementChild.remove();lv.scrollTop=lv.scrollHeight};
 const turn=async x=>{if(L.busy)return;L.busy=true;const mic=$('#lmic',ep);if(mic)mic.classList.add('busy');
  if(x){L.turns.push({r:'u',x});bubble('u',x)}
  const lv=$('#lv',ep),w=document.createElement('div');w.className='m a';w.innerHTML='<span class="ld"></span>';if(lv){lv.append(w);lv.scrollTop=lv.scrollHeight}
  const hist=L.turns.slice(-12).map(t=>(t.r==='u'?'Student: ':'You: ')+t.x).join('\n');
  try{const r=await ask(`Sei un interlocutore per lo Speaking del Cambridge C1 Advanced. Modalità: ${LIVE_M[L.m][1]}${L.topic?' Argomento scelto: '+L.topic+'.':''} Parla inglese britannico naturale, livello C1, con qualche espressione idiomatica utile. Risposta breve (max 45 parole, si legge ad alta voce): reagisci a ciò che ha detto lo studente e chiudi con UNA domanda. ${x?'':'È l\'inizio: saluta in una riga e fai la prima domanda.'} ${L.fix&&x?'Nel campo "fix" scrivi in italiano UNA correzione dell\'errore più importante dell\'ultima frase dello studente nel formato "sbagliato → corretto (regola breve)", oppure "" se non ci sono errori rilevanti. Non inventare errori.':'"fix" sempre "".'} Rispondi SOLO JSON {"reply":"","fix":""}.\nConversazione:\n${hist||'(vuota)'}`,{tier:'quick',json:true});
   w.remove();const rep=String(r.reply||'').trim()||'Could you say a bit more about that?';const fix=String(r.fix||'').trim();
   if(fix&&x){const lu=L.turns[L.turns.length-1];lu.fix=fix}
   L.turns.push({r:'a',x:rep});bubble('a',rep,fix&&x?fix:'');
   if(L.auto&&TTS)say(rep)}
  catch(e){w.remove();toast(aiErr(e))}
  L.busy=false;const m2=$('#lmic',ep);if(m2)m2.classList.remove('busy')};
 const finish=async()=>{clearInterval(L.iv);if(MIC.on)DICT.stop().catch(()=>{});if(TTS)try{TTS.stop()}catch{}
  const mine=L.turns.filter(t=>t.r==='u');const min=Math.max(1,Math.round((Date.now()-L.t0)/60000));
  if(mine.length<3){toast('Servono almeno 3 tuoi interventi per una valutazione');if(!mine.length)return exSpeak(ep)}
  ep.innerHTML='<div class="card glass"><span class="ld"></span> Valutazione della conversazione…</div>';
  try{const qa=[];L.turns.forEach((t,i)=>{if(t.r==='u')qa.push({q:(L.turns[i-1]||{}).x||'',a:t.x})});
   const r=await spAsk(qa);const sc=(r.s||[]).map(x=>Math.max(0,Math.min(5,+x||0))),raw=Math.round(sc.reduce((a,b)=>a+b,0)*3);
   (r.errori||[]).slice(0,6).forEach(e=>e&&e.x&&e.c&&logErr({t:'err',q:e.x,r:e.r||''},e.x,e.c));
   L.turns.forEach(t=>{if(t.fix){const m=t.fix.split('→');if(m.length>1)logErr({t:'err',q:m[0].trim(),r:(m[1].match(/\((.*)\)/)||[])[1]||''},m[0].trim(),m[1].replace(/\(.*\)/,'').trim())}});save();
   S.speak=S.speak||[];S.speak.push({d:today(),raw,k:'live',min});if(S.speak.length>60)S.speak.shift();
   ep.innerHTML=`<div class="card glass"><div class="row"><div class="big">${raw}/75</div><div><b>${esc(r.livello||'')}</b><br><span class="mut">${mine.length} interventi · ${min} min · stima Speaking ~${showSc(scale('S',raw))} (indicativa)</span></div></div><table><tbody>${['Grammatical Resource','Lexical Resource','Discourse Management','Pronunciation (non valutabile)','Interactive Communication'].map((k,i)=>`<tr><td>${k}</td><td>${sc[i]??''}/5</td></tr>`).join('')}</tbody></table><p>✓ ${esc(r.bene||'')}</p><ul>${(r.migliorare||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>${(r.errori||[]).length?'<h3>Errori (salvati nel quaderno)</h3>'+(r.errori||[]).map(e=>`<p><s style="color:var(--ko)">${esc(e.x)}</s> → <b>${esc(e.c)}</b><br><small>${esc(e.r)}</small></p>`).join(''):''}<div class="row"><button class="btn v" id="lagain" type="button">Nuova conversazione</button><button class="btn s" id="lback" type="button">Speaking</button></div></div>`;
   $('#lagain',ep).onclick=()=>exLive(ep);$('#lback',ep).onclick=()=>exSpeak(ep);nlog('Conversazione live: '+LIVE_M[L.m][0],'Speaking',min,`${raw}/75 · ${mine.length} interventi`)}
  catch(e){ep.innerHTML=`<div class="card glass">${esc(aiErr(e))}<div class="row"><button class="btn s" id="lback" type="button">Speaking</button></div></div>`;$('#lback',ep).onclick=()=>exSpeak(ep)}};
 setup();
}
/* ===== Registratore: la tua voce, riascolto, file, feedback ===== */
const REC={list:[]};
function recDrop(){while(REC.list.length>4){const o=REC.list.shift();try{URL.revokeObjectURL(o.url)}catch{}}}
function exRec(ep){
 const Q=[...SPK.p1.map(q=>({p:'Part 1',q,t:30})),{p:'Part 2 · Long turn',q:SPK.p2,t:60,img:1},...SPK.p4.map(q=>({p:'Part 4',q,t:60}))];
 let i=Math.floor(Math.random()*Q.length),mr=null,stream=null,chunks=[],tx='',useD=!!DICT,t0=0,iv=0;
 const canRec=!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.MediaRecorder);
 const draw=()=>{const f=Q[i];ep.innerHTML=`<div class="card glass"><button class="btn s" id="rbk" type="button">← Speaking</button><div class="row" style="margin-top:12px"><span class="pill">${esc(f.p)} · ${f.t} s</span><button class="btn s" id="rnx" type="button">Altra domanda</button>${TTS?'<button class="btn s" id="rhear" type="button">🔊 Ascolta</button>':''}</div><p style="font-size:21px;margin-top:10px"><b>Examiner:</b> ${esc(f.q)}</p>${f.img?spkPic('p2'):''}<div class="row" style="margin-top:12px"><button class="micbig" id="rbtn" type="button" aria-label="Registra"><svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="7"/></svg></button><div><div class="timer" id="rtm">⏱ 00:00 / ${pad(Math.floor(f.t/60))}:${pad(f.t%60)}</div><small class="mut" id="rst">${canRec?'Tocca per registrare. Parla finché scade il tempo.':DICT?'La registrazione audio non è consentita in questa vista: uso la trascrizione vocale.':IOS?'Su iPhone: registrati con Memo Vocali col timer qui sopra, poi detta la stessa risposta con il 🎙 della tastiera qui sotto per il feedback.':'Registrazione non disponibile qui: usa Memo Vocali e poi scrivi cosa hai detto.'}</small></div></div>${DICT&&canRec?'<label style="display:block;margin-top:8px"><input type="checkbox" id="rtx" checked> Trascrivi anche il parlato (per il feedback)</label>':''}<div id="rout"></div><h3 style="margin-top:14px">Le tue registrazioni</h3><div id="rlist"></div></div>`;
  $('#rbk',ep).onclick=()=>{stop();exSpeak(ep)};$('#rnx',ep).onclick=()=>{stop();i=(i+1)%Q.length;draw()};
  if(TTS)$('#rhear',ep).onclick=()=>say(f.q);
  const cb=$('#rtx',ep);if(cb)cb.onchange=()=>useD=cb.checked;
  $('#rbtn',ep).onclick=()=>mr||MIC.on?stop():start();list()};
 const list=()=>{const h=$('#rlist',ep);if(!h)return;h.innerHTML=REC.list.length?REC.list.slice().reverse().map((r,k)=>`<div style="margin:8px 0"><small class="mut">${esc(r.p)} · ${r.s} s</small><audio controls preload="metadata" src="${r.url}"></audio>${DL?`<button class="btn s" data-k="${REC.list.length-1-k}" type="button" style="min-height:36px;padding:6px 12px">Salva file</button>`:''}</div>`).join(''):'<small class="mut">Nessuna ancora: restano in memoria solo per questa sessione (le ultime 5), salva quelle che vuoi tenere.</small>';
  $$('button[data-k]',h).forEach(b=>b.onclick=async()=>{const r=REC.list[+b.dataset.k];try{await DL.save({filename:`tutory-speaking-${today()}.${r.ext}`,data:r.blob});toast('Registrazione salvata')}catch(e){toast(e&&e.code==='cancelled'?'Annullato':'Salvataggio non riuscito')}})};
 const tick=()=>{const e=$('#rtm',ep);if(!e)return stop();const f=Q[i],s=Math.round((Date.now()-t0)/1000);e.textContent=`⏱ ${pad(Math.floor(s/60))}:${pad(s%60)} / ${pad(Math.floor(f.t/60))}:${pad(f.t%60)}`;if(s>=f.t)toast('Tempo! Chiudi la frase e ferma.')};
 const start=()=>{tx='';const btn=$('#rbtn',ep);if(!canRec&&!DICT){t0=Date.now();iv=setInterval(tick,1000);btn.classList.add('on');const st=$('#rst',ep);if(st)st.innerHTML='<span class="recdot"></span> Parla ora (registra con Memo Vocali)… tocca per fermare';mr=1;return}
  if(useD&&DICT)micGo({final:x=>tx=(tx+' '+x).trim(),state:on=>{if(!on&&!mr)done(null)}});
  if(!canRec){if(!DICT)return toast('Registrazione non disponibile qui');t0=Date.now();iv=setInterval(tick,1000);btn.classList.add('on');$('#rst',ep).innerHTML='<span class="recdot"></span> Ti ascolto…';return}
  navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}}).then(st=>{stream=st;chunks=[];
   const type=['audio/mp4','audio/webm;codecs=opus','audio/webm'].find(t=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(t))||'';
   mr=new MediaRecorder(st,type?{mimeType:type,audioBitsPerSecond:48000}:{});mr.ondataavailable=e=>e.data.size&&chunks.push(e.data);
   mr.onstop=()=>{const b=new Blob(chunks,{type:mr.mimeType||type||'audio/webm'});chunks=[];done(b)};mr.start(1000);t0=Date.now();iv=setInterval(tick,1000);
   btn.classList.add('on');$('#rst',ep).innerHTML='<span class="recdot"></span> Sto registrando… tocca per fermare'}).catch(()=>{toast('Microfono non consentito per la registrazione in questa vista');$('#rst',ep).textContent=DICT?'Registrazione audio bloccata qui: uso solo la trascrizione.':'Registrazione bloccata qui: registrati con Memo Vocali, il timer parte lo stesso. Tocca di nuovo per fermare.';t0=Date.now();iv=setInterval(tick,1000);btn.classList.add('on');if(!MIC.on)mr=1})};
 const stop=()=>{clearInterval(iv);iv=0;if(mr===1){const b=$('#rbtn',ep);if(b)b.classList.remove('on');mr=null;done(null);t0=0;return}if(MIC.on&&DICT)DICT.stop().catch(()=>{});if(mr&&mr.state!=='inactive')mr.stop();else if(!mr&&t0){t0=0}if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}const b=$('#rbtn',ep);if(b)b.classList.remove('on')};
 const done=async b=>{const f=Q[i],sec=t0?Math.round((Date.now()-t0)/1000):0;mr=null;
  if(b&&b.size){REC.list.push({p:f.p,s:sec,blob:b,url:URL.createObjectURL(b),ext:/mp4/.test(b.type)?'m4a':'webm'});recDrop();list()}
  await new Promise(r=>setTimeout(r,400));const out=$('#rout',ep);if(!out)return;const $st=$('#rst',ep);if($st)$st.textContent='Fatto. Riascoltati qui sotto.';
  out.innerHTML=`<h3 style="margin-top:14px">Autovalutazione della pronuncia</h3><div class="chips">${['Parole chiave chiare','Accento sulla sillaba giusta','Intonazione non piatta','Pause naturali (non “ehm”)','Vocali brevi/lunghe (ship/sheep)','-ed e -s finali pronunciate'].map(x=>`<button class="chip tog" type="button">${x}</button>`).join('')}</div><textarea class="f" id="rtxt" rows="4" placeholder="Trascrizione di ciò che hai detto (correggila o scrivila tu)">${esc(tx)}</textarea><div class="row" style="margin-top:8px"><button class="btn v" id="rfb" type="button">Feedback del tutor</button></div><div id="rres"></div>`;
  $$('.tog',out).forEach(b=>b.onclick=()=>b.classList.toggle('sel'));$('#rfb',ep).onclick=async()=>{const a=$('#rtxt',ep).value.trim();if(a.split(/\s+/).length<8)return toast('Serve un po\' più di testo');const bt=$('#rfb',ep);bt.disabled=true;bt.innerHTML='<span class="ld"></span>';
   try{const r=await spAsk([{q:f.q,a,secondi:sec}]);const sc=(r.s||[]).map(x=>Math.max(0,Math.min(5,+x||0)));
    (r.errori||[]).slice(0,4).forEach(e=>e&&e.x&&e.c&&logErr({t:'err',q:e.x,r:e.r||''},e.x,e.c));save();
    $('#rres',ep).innerHTML=`<table><tbody>${['Grammatical Resource','Lexical Resource','Discourse Management'].map((k,j)=>`<tr><td>${k}</td><td>${sc[j]??''}/5</td></tr>`).join('')}<tr><td>Durata</td><td>${sec} s su ${f.t} s</td></tr></tbody></table><p>✓ ${esc(r.bene||'')}</p><ul>${(r.migliorare||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>${(r.errori||[]).map(e=>`<p><s style="color:var(--ko)">${esc(e.x)}</s> → <b>${esc(e.c)}</b><br><small>${esc(e.r)}</small></p>`).join('')}<p class="mut" style="font-size:16px">Ora ripeti la stessa risposta applicando i consigli e confronta le due registrazioni.</p>`;nlog('Speaking registrato '+f.p,'Speaking',Math.max(1,Math.round(sec/60)+3),'')}catch(e){toast(aiErr(e))}bt.disabled=false;bt.textContent='Feedback del tutor'}};
 draw();
}
function exSpeak(ep,onDone){
 const turns=[];let step=0;
 const flow=[{p:'Part 1 · Interview',q:SPK.p1[Math.floor(Math.random()*3)]},{p:'Part 1 · Interview',q:SPK.p1[3+Math.floor(Math.random()*3)]},{p:'Part 2 · Long turn (1 minuto)',q:SPK.p2,img:1,t:60},{p:'Part 3 · Collaborative task',q:SPK.p3,partner:1,t:120},{p:'Part 4 · Discussion',q:SPK.p4[0]},{p:'Part 4 · Discussion',q:SPK.p4[1+Math.floor(Math.random()*3)]}];
 const draw=()=>{const f=flow[step];if(!f)return evalSp();
  ep.innerHTML=`<div class="card glass"><span class="pill">${esc(f.p)} · ${step+1}/${flow.length}</span><p style="font-size:20px;margin-top:10px"><b>Examiner:</b> ${esc(f.q)}</p>${f.img?spkPic('p2'):''}${f.partner?spkPic('p3'):''}<div class="row"><span class="timer" id="stm"></span>${TTS?'<button class="btn s" id="hear" type="button">🔊 Ascolta la domanda</button>':''}${DICT?'<button class="btn v" id="mic" type="button">🎙 Parla</button>':''}</div><textarea class="f" id="sa" rows="5" placeholder="${DICT?'Parla col microfono o scrivi':'Rispondi a voce con un timer, poi scrivi qui la trascrizione'}" style="margin-top:10px"></textarea><div id="pt"></div><div class="row" style="margin-top:10px"><button class="btn" id="snx" type="button">${f.partner?'Rispondi al partner':'Avanti'}</button></div><p class="mut" style="font-size:15px">La pronuncia non si può valutare dal testo: registra la tua voce anche col telefono e riascoltati. Fai almeno 3-4 simulazioni con una persona vera.</p></div>`;
  startTimer($('#stm',ep),f.t||45);const h=$('#hear',ep);if(h)h.onclick=()=>say(f.q);
  micBind($('#mic',ep),$('#sa',ep));
  let pTurns=0;$('#snx',ep).onclick=async()=>{const a=$('#sa',ep).value.trim();if(!a)return toast('Rispondi prima di andare avanti');turns.push({p:f.p,q:f.q,a});
   if(f.partner&&pTurns<2&&AI){pTurns++;const b=$('#snx',ep);b.innerHTML='<span class="ld"></span>';try{const r=await ask(`Sei il candidato B in un C1 Advanced Speaking Part 3 (task: ${SPK.p3}). Rispondi in 2-3 frasi naturali al partner, aggiungendo un'idea e chiedendo la sua opinione. Partner: "${a}"`,{tier:'quick'});$('#pt',ep).innerHTML=`<div class="fb"><b>Candidate B:</b> ${esc(r)}</div>`;turns.push({p:f.p,q:'Candidate B',a:r});$('#sa',ep).value='';b.textContent=pTurns<2?'Rispondi al partner':'Avanti'}catch(e){toast(aiErr(e));b.textContent='Avanti'}if(pTurns<2)return}
   step++;draw()}};
 const evalSp=async()=>{stopTimer();ep.innerHTML='<div class="card glass"><span class="ld"></span> Valutazione…</div>';
  try{const r=await spAsk(turns.filter(t=>t.q!=='Candidate B'));
   const sc=(r.s||[]).map(x=>Math.max(0,Math.min(5,+x||0))),raw=Math.round(sc.reduce((a,b)=>a+b,0)*3);
   ep.innerHTML=`<div class="card glass"><div class="row"><div class="big">${raw}/75</div><div><b>${esc(r.livello)}</b><br><span class="mut">Stima Speaking ~${showSc(scale('S',raw))} (indicativa)</span></div></div><table><tbody>${['Grammatical Resource','Lexical Resource','Discourse Management','Pronunciation (non valutabile)','Interactive Communication'].map((k,i)=>`<tr><td>${k}</td><td>${sc[i]}/5</td></tr>`).join('')}</tbody></table><p>✓ ${esc(r.bene)}</p><ul>${(r.migliorare||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>${onDone?'<button class="btn" id="sdone" type="button">Vai al risultato</button>':'<button class="btn" id="again" type="button">Nuova simulazione</button>'}</div>`;
   if(onDone)$('#sdone').onclick=()=>onDone(raw);else{$('#again').onclick=()=>exSpeak(ep);nlog('Speaking simulato','Speaking',15,`${raw}/75`)}}catch(e){ep.innerHTML=`<div class="card glass">${esc(aiErr(e))}</div>`}};
 if(onDone){draw();return}
 ep.innerHTML=`<div class="grid"><div class="card glass"><h3>🗣 Conversazione live</h3><p style="font-size:18px">Parli a voce con il tutor, che ti risponde ad alta voce: interview, discussione di Part 3-4, partner simulato o conversazione libera. Correzione discreta degli errori mentre parli e valutazione finale sui criteri Cambridge.</p><button class="btn v" id="lgo" type="button">Inizia a parlare</button></div><div class="card glass"><h3>🎙 Registrati e riascoltati</h3><p style="font-size:18px">Registri la tua voce su una domanda d'esame con il timer, ti riascolti, salvi il file e ricevi un feedback sulla trascrizione. Per la pronuncia, il giudice sei tu con la checklist.</p><button class="btn" id="rgo" type="button">Registra</button></div></div><div class="grid"><div class="card glass"><h3>Simulazione d'esame</h3><p style="font-size:17px">Faccio io l'esaminatore, nell'ordine reale: Part 1 interview, Part 2 long turn con le foto ufficiali (1 minuto), Part 3 collaborative task con un partner simulato, Part 4 discussion. Rispondi a voce${DICT?' (microfono)':''} o scrivendo. Alla fine valutazione sui criteri Cambridge.</p><button class="btn" id="sgo" type="button">Inizia la simulazione</button></div>${PK().filter(p=>P[p].sp).slice(0,1).map(p=>`<div class="card glass"><h3>Materiali ufficiali</h3>${pages(p,'s',P[p].sp)}</div>`).join('')}</div>`;$('#sgo').onclick=draw;$('#lgo').onclick=()=>exLive(ep);$('#rgo').onclick=()=>exRec(ep);
}
function exMock(ep){
 if(S.exam&&!P[S.exam.p])S.exam=null;const M=S.exam;
 if(!M&&!PK().length){ep.innerHTML=NOP;return}
 if(!M){ep.innerHTML=`<div class="card glass"><h2>Simulazione completa</h2><p>Le quattro prove nell'ordine e con i tempi reali: Reading and Use of English (90′), Writing (90′), Listening (~40′), Speaking (~15′). Alla fine: punteggio per prova sulla scala Cambridge, media, fascia e decisione C1/B2 secondo il piano. Puoi interrompere e riprendere.</p><div class="row">${PK().map(p=>`<button class="btn ${p==='s2'?'v':''}" data-p="${p}" type="button">Inizia con ${P[p].n}</button>`).join('')}</div></div>${S.mocks.length?`<div class="card glass"><h3>Mock svolti</h3><table class="stack"><thead><tr><th>Data</th><th>Paper</th><th>R</th><th>UoE</th><th>W</th><th>L</th><th>S</th><th>Media</th></tr></thead><tbody>${S.mocks.map(m=>`<tr><td>${itD(m.d)}</td><td>${esc(m.p)}</td>${['R','U','W','L','S'].map(k=>`<td>${m.sc[k]??'—'}</td>`).join('')}<td><b>${showSc(m.avg)}</b> ${esc(band(m.avg))}</td></tr>`).join('')}</tbody></table></div>`:''}`;
  $$('[data-p]',ep).forEach(b=>b.onclick=()=>{S.exam={p:b.dataset.p,step:0,raw:{},t0:Date.now()};save();exMock(ep)});return}
 const p=M.p,steps=['Reading and Use of English','Writing','Listening','Speaking','Risultato'];
 const head=`<div class="steps">${steps.map((s,i)=>`<span class="${i===M.step?'on':i<M.step?'ok':''}">${s}</span>`).join('')}</div>`;
 const next=()=>{M.step++;save();exMock(ep)};
 if(M.step===0){const qs=qRange([1,56]).map(q=>{const pt=+Object.keys(RQ).find(k=>q>=RQ[k][0]&&q<=RQ[k][1]);return[q,RLET[pt]||0]});
  ep.innerHTML=head+`<div class="card glass"><div class="row" style="justify-content:space-between"><h3>${P[p].n} · Reading and Use of English</h3><span class="timer" id="mt"></span></div>${pages(p,'r',(P[p].rpages||qRange([2,P[p].rp])))}<h3 style="margin-top:14px">Foglio risposte (56)</h3>${sheetHTML(qs)}<div class="row" style="margin-top:12px"><button class="btn" id="mfin" type="button">Consegna Reading and Use of English</button><button class="btn s" id="mskip" type="button">Salta questa prova</button><button class="btn s" id="mquit" type="button">Annulla mock</button></div></div>`;
  bindSheet(ep);startTimer($('#mt',ep),90*60);
  $('#mfin',ep).onclick=()=>{const r=scoreRUE(P[p].r,readSheet(ep),[1,2,3,4,5,6,7,8]);M.raw.R=r.R;M.raw.U=r.U;M.det=r.det;stopTimer();next()}}
 else if(M.step===1){const ts=P[p].w;ep.innerHTML=head+`<div class="card glass"><h3>Writing · Part 1 (obbligatoria) + una Part 2</h3><p class="mut">90 minuti in tutto. Correggi ogni testo appena finito.</p><span class="timer" id="mt"></span></div><div id="w1"></div><div class="card glass"><h3>Part 2: scegli</h3><div class="row">${ts.slice(1).map((t,i)=>`<button class="btn s" data-w="${i+1}" type="button">Q${t.q} · ${t.g}</button>`).join('')}</div></div><div id="w2"></div><div class="row"><button class="btn" id="mfin" type="button">Chiudi Writing</button><button class="btn s" id="mskip" type="button">Salta questa prova</button></div>`;
  startTimer($('#mt',ep),90*60);M.wr=M.wr||{};writeTask($('#w1',ep),ts[0],s=>{M.wr[1]=s;save()});$$('[data-w]',ep).forEach(b=>b.onclick=()=>writeTask($('#w2',ep),ts[+b.dataset.w],s=>{M.wr[2]=s;save()}));
  $('#mfin',ep).onclick=()=>{if(M.wr[1]==null||M.wr[2]==null)return toast('Fai correggere entrambi i testi');M.raw.W=M.wr[1]+M.wr[2];stopTimer();next()}}
 else if(M.step===2){ep.innerHTML=head+'<div id="lh"></div><div class="row"><button class="btn s" id="mskip" type="button">Salta questa prova</button></div>';offListen(p,[1,2,3,4],$('#lh',ep),s=>{M.raw.L=s;save();setTimeout(next,1200)})}
 else if(M.step===3){ep.innerHTML=head+'<div id="sh"></div><div class="row"><button class="btn s" id="mskip" type="button">Salta questa prova</button></div>';exSpeak($('#sh',ep),raw=>{M.raw.S=raw;next()})}
 else{const sc={};Object.entries(M.raw).forEach(([k,v])=>sc[k]=scale(k,v));const ks=Object.keys(sc),avg=ks.length?Math.round(ks.reduce((a,k)=>a+sc[k],0)/ks.length):0;
  const ruOk=!(sc.R<160&&sc.U<160),dec=ks.length<5?'Mock incompleto: la media è indicativa.':avg>=180&&Math.min(...Object.values(sc))>=170?'Si resta sul C1.':avg>=165?'Si resta sul C1, con l\'obiettivo di un certificato B2 solido (160-179).':avg<160||!ruOk?'Da valutare il B2 First prima della scadenza d\'iscrizione.':'Zona incerta: lavora sulle prove più deboli.';
  const names={R:'Reading',U:'Use of English',W:'Writing',L:'Listening',S:'Speaking'},mx={R:50,U:28,W:40,L:30,S:75};
  ep.innerHTML=head+`<div class="card glass" style="text-align:center"><div class="big">${showSc(avg)}</div><h2>${esc(band(avg))}</h2><p>${esc(dec)}</p><p class="mut" style="font-size:15px">Stima: conversione con le tabelle Cambridge per i practice test ufficiali. Writing e Speaking sono valutati da Claude (indicativi). Zona incerta ±3 attorno a 160 e 180: obiettivo operativo 184.</p></div><div class="card glass"><table><thead><tr><th>Prova</th><th>Grezzo</th><th>Scala</th></tr></thead><tbody>${Object.keys(names).map(k=>`<tr><td>${names[k]}</td><td>${M.raw[k]!=null?M.raw[k]+'/'+mx[k]:'saltata'}</td><td><b>${sc[k]!=null?showSc(sc[k]):'—'}</b></td></tr>`).join('')}</tbody></table><button class="btn" id="msave" type="button" style="margin-top:12px">Salva il mock e chiudi</button></div>`;
  $('#msave',ep).onclick=()=>{S.mocks.push({d:today(),p:P[p].n,sc,avg,raw:M.raw});nlog(`Mock exam ${P[p].n}`,'Mock exam',(Date.now()-M.t0)/60000,Object.keys(sc).map(k=>names[k]+' '+sc[k]).join(', ')+' · '+dec,avg);S.exam=null;save();exMock(ep)}}
 const sk=$('#mskip',ep);if(sk)sk.onclick=()=>{stopTimer();next()};const q=$('#mquit',ep);if(q)q.onclick=()=>{stopTimer();S.exam=null;save();exMock(ep)};
}

/* ===== Level test ===== */
async function vLevel(){
 const LV=await getLevel();const T=S.lt;
 if(!T){V.innerHTML=`<h1>Testa il tuo livello</h1><div class="grid"><div class="card glass"><h3>Come funziona</h3><p style="font-size:18px">Circa 45 minuti, modellato sui level test ufficiali: 30 item di grammatica e lessico da B1 a C2 in blocchi da 5 (nessun feedback fino alla fine), una lettura con 4 domande, un Writing breve (~150 parole) valutato sui criteri Cambridge e, se vuoi, 2 domande di Speaking. Senza dizionario né traduttore.</p><p class="mut" style="font-size:15px">È una stima non ufficiale, con margine di incertezza: i dati ufficiali vengono dai mock su Sample Paper. Il Listening non si stima qui.</p><button class="btn" id="lgo" type="button">Inizia il test</button></div><div class="card glass"><h3>Storico</h3>${S.level.length?`<table><thead><tr><th>Data</th><th>Gramm./lessico</th><th>Reading</th><th>Writing</th><th>Globale</th></tr></thead><tbody>${S.level.slice().reverse().map(l=>`<tr><td>${itD(l.d)}</td><td>${esc(l.g)}</td><td>${esc(l.r)}</td><td>${esc(l.w||'—')}</td><td><b>${esc(l.overall)}</b></td></tr>`).join('')}</tbody></table>${chart()}`:'<p class="mut">Nessun test ancora. Il primo diventa la base per misurare i progressi.</p>'}</div></div>`;
  $('#lgo').onclick=()=>{const pick=(l,n)=>LV.items.map((x,i)=>({...x,id:i})).filter(x=>x.l===l).sort(()=>Math.random()-.5).slice(0,n);S.lt={items:[...pick('B1',6),...pick('B2',8),...pick('C1',8),...pick('C2',8)],ans:{},blk:0,ph:'g',wt:LV.writing[Math.floor(Math.random()*LV.writing.length)]};save();vLevel()};return}
 if(T.ph==='g'){const b=T.blk,items=T.items.slice(b*5,b*5+5);
  V.innerHTML=`<h1>Level test</h1><div class="steps">${[...Array(6)].map((_,i)=>`<span class="${i===b?'on':i<b?'ok':''}">Blocco ${i+1}</span>`).join('')}<span>Reading</span><span>Writing</span><span>Speaking</span></div><div id="lh"></div>`;
  const host=$('#lh');host.innerHTML=`<div class="card glass">${items.map((it,i)=>itemHTML(it,i,'solo')).join('')}<button class="btn" id="lnx" type="button" style="margin-top:12px">${b<5?'Blocco successivo':'Passa alla lettura'}</button></div>`;bindSet(host.firstElementChild,items,'solo');
  $('#lnx').onclick=()=>{items.forEach((it,i)=>T.ans[b*5+i]=answerOf(host,it,i));T.blk++;if(T.blk>5)T.ph='r';save();vLevel()};return}
 if(T.ph==='r'){const R=LV.reading;V.innerHTML=`<h1>Level test · Reading</h1><div class="card glass"><h3>${esc(R.title)}</h3>${R.text.split('\n\n').map(p=>`<p style="font-size:19px">${esc(p)}</p>`).join('')}${R.qs.map((g,i)=>`<div class="item"><div class="q"><span class="n">${i+1}</span>${esc(g.q)}</div><div class="abc" data-q="${i+1}" style="display:grid;gap:6px">${g.o.map((o,j)=>`<button type="button" data-c="${L[j]}" style="width:100%;height:auto;text-align:left;padding:10px 12px">${L[j]} · ${esc(o)}</button>`).join('')}</div></div>`).join('')}<button class="btn" id="lnx" type="button">Passa al Writing</button></div>`;bindSheet(V);
  $('#lnx').onclick=()=>{const a=readSheet(V);T.read=R.qs.filter((g,i)=>a[i+1]===L[g.a]).length;T.ph='w';save();vLevel()};return}
 if(T.ph==='w'){V.innerHTML=`<h1>Level test · Writing</h1><div class="card glass"><p style="font-size:19px">${esc(T.wt)}</p><textarea class="f" id="lw" rows="9" placeholder="Circa 150 parole"></textarea><div class="row" style="margin-top:10px"><button class="btn" id="lnx" type="button">Avanti</button><button class="btn s" id="lsk" type="button">Salta il Writing</button></div></div>`;
  $('#lnx').onclick=()=>{T.w=$('#lw').value.trim();T.ph='s';save();vLevel()};$('#lsk').onclick=()=>{T.w='';T.ph='s';save();vLevel()};return}
 if(T.ph==='s'){const qs=LV.speaking.slice(0,2);V.innerHTML=`<h1>Level test · Speaking (facoltativo)</h1><div class="card glass">${qs.map((q,i)=>`<p style="font-size:19px"><b>${esc(q)}</b></p><textarea class="f" data-s="${i}" rows="3" placeholder="Rispondi come parleresti (trascrizione)"></textarea>`).join('')}<div class="row" style="margin-top:10px"><button class="btn" id="lnx" type="button">Calcola il risultato</button></div></div>`;
  $('#lnx').onclick=()=>{T.sp=qs.map((q,i)=>({q,a:$(`[data-s="${i}"]`).value.trim()})).filter(x=>x.a);T.ph='res';save();levelResult()};return}
 levelResult();
}
async function levelResult(){
 const T=S.lt;V.innerHTML='<div class="card glass"><span class="ld"></span> Calcolo il risultato…</div>';
 const byL={B1:[0,0],B2:[0,0],C1:[0,0],C2:[0,0]},open=[];
 T.items.forEach((it,i)=>{const a=T.ans[i],g=localGrade(it,a);let s=g.s;if(!g.sure)open.push({i,it,a,need:true});byL[it.l][1]+=pts(it);byL[it.l][0]+=s});
 if(open.length){const m=await aiGrade(open.filter(x=>x.a));open.forEach(x=>{if(m[x.i])byL[x.it.l][0]+=Math.min(pts(x.it),+m[x.i].s||0)})}
 const acc=Object.fromEntries(Object.entries(byL).map(([k,[s,m]])=>[k,m?s/m:0]));
 let g='A2';for(const l of ['B1','B2','C1','C2']){if(acc[l]>=.6)g=l;else break}
 const gPlus=g!=='C2'&&acc[{A2:'B1',B1:'B2',B2:'C1',C1:'C2'}[g]]>=.4?g+'+':g;
 const r=T.read>=4?'B2+/C1':T.read>=3?'B2':'B1';
 let w=null,wfb='',sfb='';
 if((T.w&&T.w.length>40)||T.sp.length){try{const x=await ask(`Valuta come esaminatore Cambridge. ${T.w?`Writing breve (traccia: ${T.wt}): """${T.w}""" — dai livello CEFR e 2 righe di feedback in italiano.`:''} ${T.sp.length?`Speaking trascritto: ${JSON.stringify(T.sp)} — livello CEFR (pronuncia non valutabile) e 1 riga di feedback.`:''} JSON {"w":"B2","wf":"","s":"B2","sf":""}`,{json:true});w=x.w;wfb=x.wf;sfb=x.s?x.s+' · '+x.sf:''}catch{}}
 const rank={A2:1,'B1':2,'B1+':2.5,'B2':3,'B2+':3.5,'B2+/C1':3.7,'C1':4,'C1+':4.5,'C2':5};const parts=[gPlus,r,w].filter(Boolean).map(x=>rank[x]||3);const mean=parts.reduce((a,b)=>a+b,0)/parts.length;
 const overall=mean>=4.5?'C1+':mean>=3.9?'C1':mean>=3.4?'B2+':mean>=2.9?'B2':mean>=2.4?'B1+':'B1';const score=Math.round(140+(mean-2)*20);
 const res={d:today(),g:gPlus,r,w,s:sfb,overall,score,acc};S.level.push(res);S.lt=null;save();
 nlog('Level test del tutor (stima non ufficiale)','Diagnostica',45,`Grammatica/lessico ${gPlus} (B1 ${Math.round(acc.B1*100)}%, B2 ${Math.round(acc.B2*100)}%, C1 ${Math.round(acc.C1*100)}%, C2 ${Math.round(acc.C2*100)}%), Reading ${r}, Writing ${w||'—'}. Globale ${overall}.`,score);
 V.innerHTML=`<h1>Il tuo livello</h1><div class="hero glass"><div><span class="pill g">${itD(res.d)} · stima non ufficiale</span><div class="big" style="margin-top:10px">${overall}</div><p class="mut">Margine di incertezza: circa mezzo livello. Equivalente indicativo sulla scala Cambridge: ~${score} (±8).</p></div><div>${['B1','B2','C1','C2'].map(l=>`<div style="margin:8px 0"><div class="row" style="justify-content:space-between"><b>${l}</b><span>${Math.round(acc[l]*100)}%</span></div><div class="bar"><i style="width:${acc[l]*100}%"></i></div></div>`).join('')}</div></div>
 <div class="g4" style="margin-top:14px"><div class="kpi glass"><b>${gPlus}</b><span>grammatica e lessico</span></div><div class="kpi glass"><b>${r}</b><span>reading (${T.read}/4)</span></div><div class="kpi glass"><b>${esc(w||'—')}</b><span>writing</span></div><div class="kpi glass"><b>${esc((sfb||'—').split(' ')[0])}</b><span>speaking (testuale)</span></div></div>
 ${wfb?`<div class="card glass"><h3>Writing</h3><p>${esc(wfb)}</p></div>`:''}${sfb?`<div class="card glass"><h3>Speaking</h3><p>${esc(sfb)}</p></div>`:''}<div class="card glass"><p>Il risultato è salvato nello storico e nel Registro lezioni su Notion. Ripeti il test ogni due settimane per misurare il miglioramento.</p><a class="btn" href="#home">Vai alla dashboard</a></div>`;
}

/* ===== Chatbot del tutor (contesto per sezione, cronologia corta = pochi token) ===== */
const CH={msgs:[],busy:false,pend:null};
function ctxText(){const u=unit(S.cur);const ph=S.lesson&&S.lesson.ph;
 return{home:['Dashboard','Ruolo: tutor e coach dello studio. Puoi commentare progressi e priorità.'],lezione:[`Unit ${u?u.n:''}`,`Lezione in corso: Unit ${u?u.n+' '+u.t:''}, fase ${ph||'-'}. Puoi spiegare la regola, chiarire dubbi, dare esempi ed esercizi extra sulla unit. Non dare soluzioni del test in corso.`],teoria:['Teoria','Sezione teoria: spiega regole, lessico, strategie e risorse con esempi in inglese britannico.'],esame:[ESUB.find(x=>x[0]===SUB.esame)[1],`Sezione esame, parte: ${ESUB.find(x=>x[0]===SUB.esame)[1]}. Dai strategie, gestione del tempo, modelli e correzioni secondo i criteri Cambridge.`],livello:['Livello','Sezione level test: spiega i livelli CEFR e come interpretare i risultati, senza aiutare durante il test.']}[CUR]}
function setCtx(){const c=ctxText();$('#cctx').textContent=c?c[0]:''}
function openChat(pre){$('#chat').classList.add('open');document.body.classList.add('chat-open');setCtx();{const cm=$('#cmic');if(DICT&&cm.hidden){cm.hidden=false;micBind(cm,$('#cin'),'🎙')}}if(!CH.msgs.length)addMsg('a',`Ciao! Sono Tutory, il tuo tutor per il C1. In questa sezione posso spiegarti le regole, darti altri esercizi, farti ripassare, preparare un eserciziario (in app o PDF da stampare) o una dispensa.`);if(pre){$('#cin').value=pre;$('#cin').focus()}}
$('#fab').onclick=()=>openChat();$('#cclose').onclick=()=>{$('#chat').classList.remove('open');document.body.classList.remove('chat-open');if(MIC.on&&DICT)DICT.stop().catch(()=>{})};
function addMsg(r,t,html){const d=document.createElement('div');d.className='m '+r;if(html)d.innerHTML=html;else d.innerHTML=md(t);$('#cms').append(d);$('#cms').scrollTop=1e9;return d}
$('#cin').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('#cform').requestSubmit()}});
$('#cform').onsubmit=async e=>{e.preventDefault();const t=$('#cin').value.trim();if(!t||CH.busy)return;$('#cin').value='';addMsg('u',t);
 if(/eserciziario|esercizi|esercizio|schede?/i.test(t)&&/(fammi|crea|prepara|dammi|voglio|altri|genera)/i.test(t)){CH.pend=t;const d=addMsg('a','',`Lo vuoi <b>in app</b> (esercizi interattivi, cliccabili e compilabili) oppure in <b>PDF</b> da fare a penna, con le soluzioni in fondo?<div class="chips"><button class="chip" data-f="app" type="button">In app</button><button class="chip" data-f="pdf" type="button">PDF da stampare</button></div>`);$$('[data-f]',d).forEach(b=>b.onclick=()=>makeBook(b.dataset.f));return}
 if(/dispensa|riassunto in pdf|pdf della regola/i.test(t)&&CUR!=='esame'){const u=unit(S.cur);addMsg('a',`Preparo la dispensa PDF della Unit ${u.n} (${u.t}).`);pdfUnit(u);return}
 if(!AI)return addMsg('a','Claude non è disponibile in questa vista.');
 CH.msgs.push({role:'user',content:t});CH.msgs=CH.msgs.slice(-SET().chatLen);while(CH.msgs.length&&CH.msgs[0].role!=='user')CH.msgs.shift();CH.busy=true;const d=addMsg('a','…');
 const c=ctxText(),sys=`[Istruzioni per te] Sei Tutory, tutor personale di inglese di ${SET().name||'uno studente'} per Cambridge C1 Advanced (obiettivo ${SET().target}, esame ${S.examDate||'da fissare'}${SET().fmt?', '+SET().fmt:''}). Rispondi in italiano; esempi ed esercizi in inglese britannico. Tono da coach: diretto, motivante, onesto. Risposte brevi (max 150 parole) salvo richiesta. Un esercizio alla volta, mai la soluzione prima della risposta. Spiega sempre il perché. ${c[1]} Errori recenti: ${S.errors.slice(-4).map(e=>e.err+' → '+e.ok).join('; ')}`;
 try{const msgs=CH.msgs.map((m,i)=>i===0?{role:m.role,content:sys+'\n\n'+m.content}:m);let lt=0,pend=null,raf=0;const paint=()=>{raf=0;if(pend==null)return;d.innerHTML=md(pend);pend=null;lt=Date.now();const ms=$('#cms');ms.scrollTop=ms.scrollHeight;while(ms.childElementCount>60)ms.firstElementChild.remove()};const r=await ask(msgs,{onText:({text})=>{pend=text;if(!raf)raf=setTimeout(paint,Math.max(0,100-(Date.now()-lt)))}});clearTimeout(raf);pend=null;d.innerHTML=md(r);CH.msgs.push({role:'assistant',content:r})}catch(err){d.textContent=aiErr(err);CH.msgs.pop()}CH.busy=false};
async function makeBook(fmt){const u=unit(S.cur),t=CH.pend||'';const d=addMsg('a','',`<span class="ld"></span> Preparo l'eserciziario ${fmt==='pdf'?'in PDF':'in app'}…`);
 try{const r=await ask(`${FMT}\n\n${unitCtx(u)}\n\nCompito: eserciziario di 15 item vari (mcq, gap, wf, kwt, err, ord, tr) sulla richiesta dello studente: "${t}". Se la richiesta nomina un altro argomento, usa quello.`,{json:true});
  if(fmt==='pdf'){d.textContent='Ecco il PDF: soluzioni e regole in fondo.';pdfItems(`Eserciziario Unit ${u.n} - ${u.t}`,r.items)}
  else{d.textContent='Eserciziario pronto: lo trovi qui sotto nella pagina, interattivo.';$('#chat').classList.remove('open');const host=document.createElement('div');V.prepend(host);renderSet(host,r.items,'solo',()=>host.remove(),`<h3>Eserciziario · Unit ${u.n}</h3><p class="mut">Rispondi a tutti, poi consegna: correzione completa e errori nel Quaderno.</p>`);scrollTo(0,0)}}catch(e){d.textContent=aiErr(e)}}

if(S.imported&&!Object.keys(S.units).length)S.imported=false;
route();applySeed();

/* ===== Recupero: si rifanno gli errori aperti finché non spariscono ===== */
const topicOf=e=>e.u?('Unit '+e.u+' · '+((unit(e.u)||{}).t||'')):(e.cat==='lessico'?'Lessico e collocazioni':'Grammatica (da Notion)');
function recTopics(){const m={};S.errors.filter(e=>e.st<4).forEach(e=>{const k=topicOf(e);(m[k]=m[k]||[]).push(e)});return Object.entries(m).sort((a,b)=>b[1].length-a[1].length)}
function errAcquired(e){e.st=4;e.due='9999';e.fixed=today();if(e.nurl)S.outbox.push({k:'upd',url:e.nurl,v:'Acquisito'})}
function vRecover(){
 const tops=recTopics(),open=Object.entries(S.units).filter(([,x])=>x.st==='open'&&x.att).map(([n])=>+n),tot=tops.reduce((a,[,l])=>a+l.length,0),fixed=S.errors.filter(e=>e.fixed).length;
 V.innerHTML=`<h1>Recupero</h1><p class="mut">Rifai gli errori degli argomenti da riprendere. Ogni errore che risolvi correttamente esce dalla lista (su Notion diventa "Acquisito"); quelli sbagliati restano e tornano al prossimo giro.</p>
 <div class="g4" style="margin:12px 0 16px"><div class="kpi card glass"><b>${tot}</b><span>errori da recuperare</span></div><div class="kpi card glass"><b>${tops.length}</b><span>argomenti</span></div><div class="kpi card glass"><b>${fixed}</b><span>già recuperati</span></div></div>
 ${tot?`<div class="row" style="margin-bottom:14px"><button class="btn v" id="rall" type="button">Recupera tutto (8 errori misti)</button></div>`:'<div class="card glass"><h3>Niente da recuperare 🎉</h3><p>Il quaderno è pulito. Nuovi errori dalle lezioni compariranno qui.</p></div>'}
 ${open.length?`<div class="card glass"><h3>Unit da chiudere</h3>${open.map(n=>`<div class="srow"><span><b>Unit ${n} · ${esc((unit(n)||{}).t||'')}</b><small>${S.units[n].att} test sotto 8 · miglior voto ${String(S.units[n].best??'—').replace('.',',')}</small></span><a class="btn s" href="#lezione">Vai alla lezione</a></div>`).join('')}</div>`:''}
 <div class="grid">${tops.map(([k,l],ti)=>`<div class="card glass"><div class="row" style="justify-content:space-between"><h3 style="margin:0">${esc(k)}</h3><span class="pill">${l.length}</span></div>
  <details style="margin:8px 0"><summary>Vedi gli errori</summary>${l.slice(0,30).map(e=>`<div class="srow"><span><s style="color:var(--ko)">${esc(e.err)}</s><small>→ ${esc(e.ok)}</small></span><button class="btn s rx" data-id="${e.id}" type="button" title="Segna come risolto" style="min-height:32px;padding:4px 10px">✓</button></div>`).join('')}</details>
  <button class="btn rgo" data-t="${ti}" type="button">Recupera ${Math.min(8,l.length)} errori</button></div>`).join('')}</div>`;
 $$('.rx',V).forEach(b=>b.onclick=()=>{const e=S.errors.find(x=>x.id===b.dataset.id);if(e){errAcquired(e);save();flush();toast('Segnato come risolto');vRecover()}});
 const pick=l=>l.slice().sort((a,b)=>(b.lap||0)-(a.lap||0)||(a.d<b.d?-1:1)).slice(0,8);
 $$('.rgo',V).forEach(b=>b.onclick=()=>recSession(pick(tops[+b.dataset.t][1]),tops[+b.dataset.t][0]));
 const ra=$('#rall');if(ra)ra.onclick=()=>{const all=[];let i=0;while(all.length<8&&tops.some(([,l])=>l[i])){tops.forEach(([,l])=>{if(l[i]&&all.length<8)all.push(l[i])});i++}recSession(all,'Recupero misto')};
}
async function recSession(errs,title){
 if(!AI&&!DEMO_MODE)return toast('Claude non è disponibile in questa vista.');
 V.innerHTML=`<button class="btn s" id="rbk" type="button">← Recupero</button><h1 style="margin-top:12px">${esc(title)}</h1><div id="rh"><div class="card glass"><span class="ld"></span> Preparo un esercizio nuovo per ciascuno dei ${errs.length} errori…</div></div>`;
 $('#rbk').onclick=vRecover;const t0=Date.now();
 try{const r=!AI?{items:errs.map((e,i)=>({t:'err',q:e.err.replace(/\s*\([^)]*\)\s*$/,''),a:[e.ok],r:e.rule||'',h:'Riscrivi la frase corretta.',x:i}))}:await ask(`${FMT}\n\nCompito: esercizi di RECUPERO. Per ciascun errore qui sotto crea UN item nuovo (frase diversa, stessa regola), variando i tipi (err, gap, kwt, mcq, tr, wf), e aggiungi a ogni item il campo "x" con l'indice dell'errore. Nessuna soluzione visibile nella consegna.\nErrori dello studente:\n${errs.map((e,i)=>`${i}. ${e.err} → ${e.ok} (${e.rule||''})`).join('\n')}`,{json:true});
  const items=(r.items||[]).filter(x=>x&&x.t&&x.x!=null&&errs[+x.x]);if(!items.length)throw{message:'Nessun esercizio generato'};
  const host=$('#rh');if(!host)return;
  renderSet(host,items,'rec',res=>{const per=(res&&res.per)||[];let ok=0;
   const by={};items.forEach((it,i)=>{const k=+it.x;by[k]=by[k]==null?!!per[i]:(by[k]&&!!per[i])});
   Object.entries(by).forEach(([k,good])=>{const e=errs[+k];if(!e)return;if(good){errAcquired(e);ok++}else{e.st=0;e.lap=(e.lap||0)+1;e.due=addDays(today(),1)}});
   save();nlog('Recupero: '+title,'Use of English',(Date.now()-t0)/60000,`${ok}/${Object.keys(by).length} errori recuperati`);
   toast(ok?`${ok} errori recuperati e tolti dalla lista`:'Nessun errore recuperato: riprova al prossimo giro');vRecover()},
   `<p class="mut">Senza suggerimenti. Alla consegna: ciò che è giusto esce dagli argomenti da riprendere.</p>`);
  bindTTS(host)}
 catch(e){const h=$('#rh');if(h)h.innerHTML=`<div class="card glass">${esc(aiErr(e))}</div>`}
}

/* ===== Impostazioni ===== */
const APPURL=()=>String(SET().appUrl||'').trim();

let DESK=null;cap('desktop').then(d=>DESK=d);
function vSettings(){const t=SET();
 const sw=(k,lab,sub='')=>`<label class="srow"><span>${lab}${sub?`<small>${sub}</small>`:''}</span><input type="checkbox" class="sw" data-k="${k}"${t[k]?' checked':''}></label>`;
 const sel=(k,lab,opts,sub='')=>`<label class="srow"><span>${lab}${sub?`<small>${sub}</small>`:''}</span><select class="f" data-k="${k}">${opts.map(([v,l])=>`<option value="${v}"${String(t[k])===String(v)?' selected':''}>${l}</option>`).join('')}</select></label>`;
 const kb=(JSON.stringify(S).length/1024).toFixed(0),ckb=((localStorage.getItem('tutory_c')||'').length/1024).toFixed(0);
 const done=Object.values(S.units).filter(u=>u.st==='done').length;
 V.innerHTML=`<h1>Impostazioni</h1>
 <div class="grid">
 <div class="card glass"><h3>Profilo ed esame</h3>
  <label class="srow"><span>Nome</span><input class="f" data-k="name" value="${esc(t.name)}" maxlength="30" style="max-width:12em"></label>
  ${sel('target','Obiettivo',[[180,'180 · C1 (grade C)'],[193,'193 · C1 grade B'],[200,'200 · C2'],[160,'160 · minimo B2']])}
  <label class="srow"><span>Data d'esame</span><input type="date" class="f" id="sexd" value="${esc(S.examDate||'')}" style="max-width:11em"></label>
  ${sel('fmt','Formato esame',[['','Da decidere'],['su carta','Su carta'],['al computer','Al computer']])}
  <label class="srow"><span>Finire le 28 unit entro<small>vuoto = 6 settimane prima dell'esame</small></span><input type="date" class="f" data-k="unitsBy" value="${esc(t.unitsBy)}" style="max-width:11em"></label>
  <label class="srow"><span>Minuti di studio al giorno</span><input type="number" class="f" id="sgoal" min="15" max="240" step="5" value="${S.goal}" style="max-width:6em"></label>
 </div>
 <div class="card glass"><h3>Aspetto</h3>
  ${sel('theme','Tema',[['auto','Automatico (come il sistema)'],['light','Chiaro'],['dark','Scuro']])}
  ${sel('fs','Dimensione testo',[[17,'Piccola'],[18,'Media'],[20,'Grande (20 pt)'],[22,'Molto grande']])}
  ${sw('glass','Effetto vetro (liquid glass)','Spegnilo per risparmiare batteria')}
  ${sw('motion','Animazioni')}
 </div>
 <div class="card glass"><h3>Voce del tutor</h3>
  ${TTS?sel('voice','Voce',[['','Quella predefinita'],['buttery','Buttery'],['airy','Airy'],['glassy','Glassy'],['rounded','Rounded']])+sel('rate','Velocità',[[.8,'Lenta'],[.9,'Un po\' lenta'],[1,'Normale'],[1.15,'Veloce (come all\'esame)']])+'<div class="row" style="margin:8px 0"><button class="btn s" id="vtest" type="button">🔊 Prova la voce</button></div>':'<p class="mut">La voce non è disponibile in questa vista.</p>'}
  ${sw('liveAuto','Conversazione live: risposta ad alta voce')}
  ${sw('liveFix','Conversazione live: correzioni mentre parli')}
 </div>
 <div class="card glass"><h3>Lezione</h3>
  ${sel('retr','Ripasso a inizio lezione',[[3,'3 errori'],[4,'4 errori'],[5,'5 errori'],[8,'8 errori']])}
  <p class="mut" style="font-size:16px">Soglia per chiudere una unit: <b>8/10</b>, fissa (metodo del corso). Finché non arriva l'8 si resta sulla unit, cambiando approccio.</p>
 </div>
 <div class="card glass"><h3>Claude e consumi</h3>
  ${sw('eco','Modalità risparmio','Usa il modello rapido per tutto: meno token, esercizi un po\' meno curati')}
  ${sel('chatLen','Memoria della chat',[[4,'Ultimi 4 messaggi'],[8,'Ultimi 8'],[12,'Ultimi 12']],'Meno messaggi = meno token')}
  <div class="srow"><span>Esercizi già generati in memoria<small>${ckb} KB · si riusano senza richiedere a Claude</small></span><button class="btn s" id="sclc" type="button">Svuota</button></div>
 </div>
 <div class="card glass"><h3>Notion</h3>
  <div class="srow"><span>Stato<small>${MCP?(S.notionAt?'Ultimo import '+new Date(S.notionAt).toLocaleString('it-IT'):'Collegato, mai importato'):'Non collegato: claude.ai → Impostazioni → Connettori'}</small></span><span class="pill ${MCP?'g':''}">${MCP?'collegato':'offline'}</span></div>
  <label class="srow"><span>Pagina «Piano di studio»<small>con la tabella «Avanzamento delle unit»</small></span><input class="f" data-k="notionPlan" value="${esc(t.notionPlan)}" placeholder="link o ID" style="max-width:14em"></label><label class="srow"><span>Database «Quaderno degli errori»<small>Errore, Forma corretta, Regola, Prova, Ripasso, Data</small></span><input class="f" data-k="notionErr" value="${esc(t.notionErr)}" placeholder="link o ID" style="max-width:14em"></label><label class="srow"><span>Database «Registro lezioni»<small>facoltativo</small></span><input class="f" data-k="notionLog" value="${esc(t.notionLog)}" placeholder="link o ID" style="max-width:14em"></label>
  ${sw('notionAuto','Sincronizzazione automatica','Errori e lezioni vanno su Notion da soli')}
  <div class="row" style="margin-top:8px"><button class="btn s" id="snimp" type="button"${MCP?'':' disabled'}>Importa ora</button><button class="btn s" id="snfl" type="button"${MCP&&S.outbox.length?'':' disabled'}>Invia ${S.outbox.length} in attesa</button></div>
 </div>
 <div class="card glass" style="grid-column:1/-1"><h3>Unit di grammatica</h3><p class="mut" style="font-size:16px">${done}/28 chiuse · unit attuale ${S.cur<=28?S.cur:'—'}. Correggi qui un voto o uno stato se serve.</p>
  <div class="scroll"><table class="stack"><thead><tr><th>Unit</th><th>Stato</th><th>Miglior voto</th><th>Test sotto 8</th></tr></thead><tbody>${UNITS.map(u=>{const x=S.units[u.n]||{};return`<tr><td data-l="Unit"><b>${u.n}</b> ${esc(u.t)}</td><td data-l="Stato"><select class="f us" data-n="${u.n}" style="max-width:10em"><option value=""${!x.st?' selected':''}>Da fare</option><option value="open"${x.st==='open'?' selected':''}>In corso</option><option value="done"${x.st==='done'?' selected':''}>Chiusa (≥ 8)</option></select></td><td data-l="Voto"><input type="number" class="in ub" data-n="${u.n}" min="0" max="10" step=".5" value="${x.best??''}" style="width:5em"></td><td data-l="Sotto 8"><input type="number" class="in ua" data-n="${u.n}" min="0" max="20" value="${x.att||0}" style="width:4em"></td></tr>`}).join('')}</tbody></table></div>
 </div>
 <div class="card glass"><h3>Dati e backup</h3>
  <p class="mut" style="font-size:16px">Progressi: ${kb} KB · ${S.errors.length} errori nel quaderno · salvati su questo dispositivo${DBREF?' e nel tuo spazio Claude (sincronizzati tra Mac e iPhone)':''}.</p>
  <div class="row"><button class="btn s" id="sexp" type="button">Esporta backup</button><label class="btn s" style="display:inline-flex;align-items:center">Importa backup<input type="file" id="simp" accept="application/json,.json" hidden></label></div>
  <div class="row" style="margin-top:10px"><button class="btn s" id="sseed" type="button">Carica progressi iniziali (materials/seed.json)</button><button class="btn s" id="sres" type="button" style="color:var(--ko)">Cancella tutti i dati</button></div>
 </div>
 <div class="card glass"><h3>App</h3>
  <div class="row"><button class="btn" id="sinst" type="button" hidden>⬇︎ Installa sul Mac</button></div>
  <p class="mut" style="font-size:16px">Mac: installala dall'app Claude per desktop, si apre in una finestra sua con barra laterale.<br>Tutory · Cambridge C1 Advanced · i paper ufficiali non sono inclusi: aggiungili tu in materials/ (vedi README).</p>
 </div>
 <div class="card glass"><h3>📱 Installa su iPhone</h3>
  <label class="srow"><span>Link della tua app<small>Il link claude.ai della tua copia di Tutory</small></span><input class="f" data-k="appUrl" value="${esc(t.appUrl)}" placeholder="https://claude.ai/…" style="max-width:14em"></label>
  <ol style="font-size:16px;padding-left:1.2em;margin:12px 0">${IOS?'':'<li>Apri il link in <b>Safari</b> (non Chrome), con l\'accesso a claude.ai.</li>'}<li>Tocca <b>Condividi</b> <span aria-hidden="true">⬆︎</span> nella barra di Safari.</li><li>Scegli <b>Aggiungi alla schermata Home</b>, poi <b>Aggiungi</b>.</li><li>Apri Tutory dall\'icona: parte a tutto schermo, con la grafica per iPhone (barra in basso, testi e pulsanti a misura di dito).</li></ol>
  <div class="row"><button class="btn s" id="scopy" type="button">Copia il link</button></div>
  <p class="mut" style="font-size:15px">I progressi sono gli stessi del Mac (salvati nel tuo spazio Claude). Su iPhone per parlare usa il 🎙 della tastiera.</p>
 </div></div>`;
 const up=()=>{save();applySet()};
 $$('[data-k]',V).forEach(el=>el.onchange=()=>{const k=el.dataset.k;let v=el.type==='checkbox'?el.checked:el.value;if(['fs','retr','chatLen','target','rate'].includes(k))v=+v;t[k]=v;S.set=t;up();if(k==='notionAuto'&&v)flush()});
 $('#sexd').onchange=e=>{S.examDate=e.target.value;save();toast('Data d\'esame salvata')};
 $('#sgoal').onchange=e=>{S.goal=Math.max(15,Math.min(240,+e.target.value||90));save()};
 const vt=$('#vtest');if(vt)vt.onclick=()=>say('Good morning! This is how I will sound when we practise speaking together.');
 $('#sclc').onclick=()=>{CACHE={};try{localStorage.removeItem('tutory_c')}catch{}toast('Memoria esercizi svuotata');vSettings()};
 $('#snimp').onclick=()=>notionImport(false);$('#snfl').onclick=()=>flush(true).then(()=>vSettings());
 const uset=(n,f)=>{const x=S.units[n]=S.units[n]||{};f(x);if(!x.st&&!x.best&&!x.att)delete S.units[n];setCur();save()};
 $$('.us',V).forEach(e=>e.onchange=()=>uset(e.dataset.n,x=>{x.st=e.value||undefined;if(e.value==='done'&&!(x.best>=8))x.best=8;if(!x.d)x.d=today()}));
 $$('.ub',V).forEach(e=>e.onchange=()=>uset(e.dataset.n,x=>{const v=e.value===''?undefined:Math.max(0,Math.min(10,+e.value));x.best=v;if(v>=8){x.st='done'}else if(v!=null&&x.st==='done')x.st='open';x.d=x.d||today();vSettings()}));
 $$('.ua',V).forEach(e=>e.onchange=()=>uset(e.dataset.n,x=>{x.att=Math.max(0,+e.value||0)}));
 $('#sexp').onclick=async()=>{if(!DL)return toast('Download non disponibile in questa vista');try{await DL.save({filename:`tutory-backup-${today()}.json`,data:new Blob([JSON.stringify(S)],{type:'application/json'})});toast('Backup salvato')}catch(e){toast(e&&e.code==='cancelled'?'Annullato':'Backup non riuscito')}};
 $('#simp').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const j=JSON.parse(await f.text());if(!j||typeof j!=='object'||!j.units)throw 0;S=Object.assign({},DEF,j);SET();S.ts=Date.now();persist();applySet();toast('Backup importato');route()}catch{toast('File non valido: serve un backup di Tutory')}};
 $('#sseed').onclick=()=>{S.seeded=0;applySeed().then(ok=>toast(ok?'Progressi iniziali caricati (unit e quaderno)':'Nessun file materials/seed.json: vedi materials/seed.example.json'))};
 let arm=0;$('#sres').onclick=e=>{const b=e.currentTarget;if(!arm){arm=1;b.textContent='Tocca di nuovo per cancellare tutto';setTimeout(()=>{arm=0;if(b.isConnected)b.textContent='Cancella tutti i dati'},4000);return}
  const keep=S.set;S={...DEF,set:keep,seeded:1};CACHE={};try{localStorage.removeItem('tutory_c')}catch{}persist();toast('Dati cancellati');location.hash='#home'};
 $('#scopy').onclick=()=>{const u=APPURL();if(!u)return toast('Inserisci prima il link della tua app');navigator.clipboard.writeText(u).then(()=>toast('Link copiato'),()=>toast(u))};
 const ib=$('#sinst');if(DESK&&DESK.install)DESK.install.state().then(st=>{if(st==='available'){ib.hidden=false;ib.onclick=()=>DESK.install.request().catch(()=>toast('Installazione non riuscita'))}}).catch(()=>{});
}

}
