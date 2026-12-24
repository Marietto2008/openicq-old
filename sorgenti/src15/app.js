import {generateSecretKey,getPublicKey,finalizeEvent,verifyEvent} from 'nostr-tools/pure';
import * as nip44 from 'nostr-tools/nip44';
import {sha256} from '@noble/hashes/sha2.js';
const $=s=>document.querySelector(s),dorme=ms=>new Promise(r=>setTimeout(r,ms)),T=x=>new TextEncoder().encode(x);
const RELAY=[['oxtr','ws://oxtrdevav64z64yb7x6rjg4ntzqjhedm5b5zjqulugknhzr46ny2qbad.onion'],['gnostr2','ws://gnostr2jnapk72mnagq3cuykfon73temzp77hcbncn4silgt77boruid.onion']];
const MOZILLA='https://updates.push.services.mozilla.com/',BANCO=window.OICQ_BANCO||'',KIND=4243,GIORNO=86400;
const buono=e=>typeof e==='string'&&(e.startsWith(MOZILLA)||(BANCO&&e.startsWith(BANCO)));
const hex=b=>[...b].map(x=>x.toString(16).padStart(2,'0')).join(''),daHex=h=>Uint8Array.from(h.match(/../g),x=>parseInt(x,16)),H=x=>/^[0-9a-f]{64}$/.test(x);
const mem=(k,v)=>{if(v===undefined){try{return JSON.parse(localStorage['oicq15_'+k]??'null')}catch{return null}}localStorage['oicq15_'+k]=JSON.stringify(v)};
const errore=e=>String(e?.message||e).slice(0,200),sec=ms=>(ms/1000).toFixed(1).replace('.',',')+' s',ora=t=>new Date(t).toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'}),durata=s=>s<90?s+' s':Math.floor(s/60)+' min '+s%60+' s';
/* ---------- registro ---------- */
let R=mem('reg')||[];const nota=t=>{R.push([Date.now(),t]);R=R.slice(-250);mem('reg',R);disegnaReg()};
const disegnaReg=()=>{$('#registro').textContent=R.map(([d,t])=>new Date(d).toLocaleString('it-IT',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'})+'  '+t).join('\n')};
$('#copia').onclick=async()=>{const t='OpenICQ prova 015b · '+(io?.n||'')+'\n'+navigator.userAgent+'\n'+$('#registro').textContent;try{await navigator.clipboard.writeText(t);$('#copia').textContent='Copiato'}catch{getSelection().selectAllChildren($('#registro'));$('#copia').textContent='Testo selezionato: copialo a mano'}};
/* ---------- identità e rete ----------
   La parola della rete sta dopo il cancelletto dell'indirizzo: il sito che ospita la pagina non la riceve. */
const m=location.hash.match(/^#rete=([a-z0-9-]{12,64})$/);if(m)mem('rete',m[1]);if(location.hash)history.replaceState(0,'',location.pathname+location.search);
const rete=mem('rete'),STANZA=rete&&hex(sha256(T('openicq stanza '+rete))).slice(0,32),CHIAVE=rete&&sha256(T('openicq chiave '+rete));
let io=mem('io'),gente=mem('gente')||{},msg=mem('msg')||[],aperto=null;
const salva=()=>{mem('gente',gente);mem('msg',msg.slice(-300))};
/* ---------- Tor e relay ---------- */
const db=(modo,f)=>new Promise((ok,no)=>{const q=indexedDB.open('oicq13',1);q.onupgradeneeded=()=>q.result.createObjectStore('x');q.onerror=()=>no(q.error);q.onsuccess=()=>{const t=q.result.transaction('x',modo),r=f(t.objectStore('x'));t.oncomplete=()=>{q.result.close();ok(r.result)};t.onabort=()=>no(t.error)}});
let fase='',inizio=0;const di=t=>{if(!fase)inizio=Date.now();fase=t;stato()};
function stato(){const su=canali.filter(c=>c.pronto).length;$('#stato').textContent=su?`In rete · ${Object.keys(gente).length?Object.keys(gente).length+(Object.keys(gente).length===1?' contatto':' contatti'):'nessun altro ancora'}`:fase?fase+' '+durata(Math.round((Date.now()-inizio)/1000)):'';$('#stato').dataset.su=su?1:''}
setInterval(()=>stato(),1000);
let tor_=null;
const tor=()=>tor_??=(async()=>{const t=performance.now();di('Entro in Tor, la prima volta servono alcuni minuti…');const w=await import(new URL('tor/webtor_wasm.js',location.href).href);await w.default();
  let seme;try{seme=await db('readonly',s=>s.get('seme'));const d=seme&&w.describeDirectory(seme);if(d&&(Date.now()>+new Date(d.validUntil)||d.timePeriodAt(Date.now())!==d.timePeriod))seme=undefined}catch{seme=undefined}
  let mb=0;const c=await w.WebtorClient.create({directorySeed:seme,connectionTimeoutMs:600000,onLog:(m,l)=>{if((l==='warn'||l==='error')&&!/HSDir/.test(m))nota('Tor '+l+': '+String(m).slice(0,140))},onDirectoryChange:x=>{mb=x.length/1e6;db('readwrite',s=>s.put(x,'seme')).catch(()=>{})}});
  nota(`entrato in Tor in ${sec(performance.now()-t)} · ${mb?`elenco scaricato, ${mb.toFixed(1)} MB`:'elenco già in memoria'}`);di('Cerco i relay…');return c})().catch(e=>{tor_=null;throw e});
class Canale{ // un collegamento stabile per relay: riceve in tempo reale e conferma le spedizioni
  constructor(n,u){this.n=n;this.u=u;this.ok=new Map();this.pronto=false;this.mai=true}
  async vivi(){for(let att=4000;;att=Math.min(att*2,this.mai?600000:60000)){
    try{const c=await tor(),t=performance.now();this.w=await c.connectWebSocket(this.u,{timeoutMs:120000});
      await this.w.send(JSON.stringify(['REQ','q',{kinds:[KIND],'#t':[STANZA,io.c],limit:300}]));
      for(;;){const x=await this.w.receive();if(!x)throw Error('collegamento chiuso');if(x.type!=='text')continue;let j;try{j=JSON.parse(x.text)}catch{continue}
        if(j[0]==='EVENT'&&j[2])arriva(j[2],this.n);
        else if(j[0]==='OK'){this.ok.get(j[1])?.([j[2],j[3]]);this.ok.delete(j[1])}
        else if(j[0]==='CLOSED')throw Error('lettura rifiutata: '+j[2]);
        else if(j[0]==='EOSE'){att=4000;this.pronto=true;this.mai=false;nota(`relay ${this.n}: collegato in ${sec(performance.now()-t)}`);stato();disegna();spedisciTutto()}}}
    catch(e){nota(`relay ${this.n}: ${this.pronto?'':'ERRORE '}${/HTTP 404/.test(errore(e))?'non pubblicato nella rete Tor, spento o irraggiungibile':errore(e)}`);if(!canali.some(c=>c!==this&&c.pronto)){fase='';di('Non collegato, riprovo…')}}
    this.pronto=false;for(const f of this.ok.values())f([false,'collegamento perso']);this.ok.clear();this.w?.close?.().catch(()=>{});stato();await dorme(att)}}
  async manda(ev){if(!this.pronto)return[false,'non collegato'];const p=new Promise(r=>{this.ok.set(ev.id,r);setTimeout(()=>r([false,'nessuna conferma']),60000)});try{await this.w.send(JSON.stringify(['EVENT',ev]))}catch(e){return[false,errore(e)]}return p}}
const canali=RELAY.map(r=>new Canale(...r));
async function deposita(ev,che){const r=await Promise.all(canali.map(async c=>{const[ok,perche]=await c.manda(ev);if(!ok&&c.pronto)nota(`${che}: ${c.n} rifiuta, ${perche}`);return ok&&c.n}));return r.filter(Boolean)}
const busta=(dest,testo,chiave,sk)=>{const t=Math.floor(Date.now()/1000);return finalizeEvent({kind:KIND,created_at:t,tags:[['t',dest],['expiration',String(t+7*GIORNO)]],content:nip44.encrypt(testo,chiave)},sk)};
const perLui=(g,interno)=>{const e=generateSecretKey();return busta(g.c,JSON.stringify(interno),nip44.getConversationKey(e,g.k),e)}; // chiave esterna usa e getta: il relay non vede chi scrive
/* ---------- arrivi ---------- */
const visti=new Set(mem('visti')||[]);const visto=id=>{visti.add(id);mem('visti',[...visti].slice(-500))};
function arriva(ev,via){if(!ev||visti.has(ev.id)&&ev.tags.some(t=>t[1]===io.c))return;if(!verifyEvent(ev))return;
  if(ev.tags.some(t=>t[0]==='t'&&t[1]===STANZA)){let s;try{s=JSON.parse(nip44.decrypt(ev.content,CHIAVE))}catch{return}
    if(s.k!==ev.pubkey||s.k===io.k||typeof s.n!=='string'||!/^[0-9a-f]{32}$/.test(s.c))return;const g=gente[s.k];if(g&&g.d>=ev.created_at)return;
    gente[s.k]={k:s.k,n:s.n.slice(0,30),c:s.c,e:buono(s.e)?s.e:null,p:s.p,a:s.a,d:ev.created_at};salva();if(!g)nota('contatto trovato: '+gente[s.k].n);disegna();stato();spedisciTutto();return}
  let x;try{x=JSON.parse(nip44.decrypt(ev.content,nip44.getConversationKey(daHex(io.s),ev.pubkey)))}catch{return}
  if(!x||!verifyEvent(x)||!x.tags.some(t=>t[0]==='p'&&t[1]===io.k))return;const g=gente[x.pubkey];
  if(!g){attesa.push([ev,via]);return}
  visto(ev.id);
  if(x.kind===15){const y=msg.find(q=>q.id===x.content&&q.con===x.pubkey);if(y&&!y.letto){y.letto=Date.now();salva();nota(`CONSEGNATO a ${g.n} · ${durata(Math.round((y.letto-y.o)/1000))} dopo l’invio`);disegna()}return}
  if(x.kind!==14||msg.some(q=>q.id===x.id))return;
  const o=+(x.tags.find(t=>t[0]==='ms')?.[1]||x.created_at*1000);msg.push({id:x.id,con:x.pubkey,t:x.content.slice(0,2000),o,r:Date.now(),da:1,via});salva();
  nota(`MESSAGGIO RICEVUTO da ${g.n} via ${via} · ${sec(performance.now())} dopo l’apertura · ${durata(Math.max(0,Math.round((Date.now()-o)/1000)))} dopo l’invio`);if(!aperto)aperto=x.pubkey;disegna();
  spedisciTutto()}
const attesa=[];
/* ---------- invio ---------- */
// Tutto cio' che manca viene riletto dalla memoria a ogni giro; una richiesta arrivata durante un giro ne fa partire un altro.
let inCorso=false,ancora=false,timer=0;
async function spedisciTutto(){if(inCorso){ancora=true;return}if(!canali.some(c=>c.pronto))return;inCorso=true;ancora=false;try{
  for(const x of attesa.splice(0))if(!visti.has(x[0].id))arriva(...x);
  if(!mem('scheda')||Date.now()-mem('scheda')>GIORNO*1000){const su=await deposita(busta(STANZA,JSON.stringify({n:io.n,k:io.k,c:io.c,...io.push}),CHIAVE,daHex(io.s)),'presentazione');if(su.length){mem('scheda',Date.now());nota('presentato alla rete su '+su.join(' e '))}}
  for(const y of msg.filter(q=>!q.da&&!q.su)){const g=gente[y.con];if(!g)continue;const su=await deposita(perLui(g,y.ev),'messaggio');if(!su.length)continue;y.su=su;delete y.ev;salva();nota(`copia accettata da ${su.join(' e ')} dopo ${sec(Date.now()-y.o)}`);disegna()}
  for(const y of msg.filter(q=>q.da&&!q.ric)){const g=gente[y.con];if(!g)continue;const su=await deposita(perLui(g,finalizeEvent({kind:15,created_at:Math.floor(Date.now()/1000),tags:[['p',g.k]],content:y.id},daHex(io.s))),'conferma');if(su.length){y.ric=1;salva()}}
  for(const y of msg.filter(q=>!q.da&&q.su&&!q.trillo&&!q.letto)){const g=gente[y.con];if(!g?.e){y.trillo='no';salva();disegna();continue}
    try{const s=await suona(g,`C’è un messaggio delle ${ora(y.o)}. Apri OpenICQ`);nota('trillo: Mozilla risponde '+s);y.trillo=s===201?'ok':'no'}catch(e){nota('trillo: ERRORE '+errore(e));y.trillo='no'}salva();disegna()}
  }finally{inCorso=false}
  if(ancora)return spedisciTutto();
  if(!mem('scheda')||msg.some(q=>gente[q.con]&&(q.da?!q.ric:!q.su))){clearTimeout(timer);timer=setTimeout(spedisciTutto,8000)}}
const B=x=>Uint8Array.from(atob(x.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)),U=(...a)=>new Uint8Array(a.flatMap(x=>[...x])),S=crypto.subtle;
async function suona(d,testo){ // RFC 8291. L'avviso contiene solo l'ora, mai il testo del messaggio.
  const E={name:'ECDH',namedCurve:'P-256'},m=await S.generateKey(E,true,['deriveBits']),mp=new Uint8Array(await S.exportKey('raw',m.publicKey)),up=B(d.p),sale=crypto.getRandomValues(new Uint8Array(16));
  const hk=async(k,salt,info,n)=>new Uint8Array(await S.deriveBits({name:'HKDF',hash:'SHA-256',salt,info},await S.importKey('raw',k,'HKDF',false,['deriveBits']),n*8));
  const z=new Uint8Array(await S.deriveBits({name:'ECDH',public:await S.importKey('raw',up,E,false,[])},m.privateKey,256)),k=await hk(z,B(d.a),U(T('WebPush: info\0'),up,mp),32);
  const ck=await hk(k,sale,T('Content-Encoding: aes128gcm\0'),16),iv=await hk(k,sale,T('Content-Encoding: nonce\0'),12);
  const j=JSON.stringify({web_push:8030,notification:{title:'OpenICQ',body:testo,navigate:location.origin+location.pathname+'?da=trillo'}});
  const c=new Uint8Array(await S.encrypt({name:'AES-GCM',iv},await S.importKey('raw',ck,'AES-GCM',false,['encrypt']),U(T(j),[2])));
  return (await fetch(d.e,{method:'POST',headers:{TTL:'86400',Urgency:'high','Content-Encoding':'aes128gcm','Content-Type':'application/notification+json'},body:U(sale,[0,0,16,0],[65],mp,c)})).status}
/* ---------- schermo ---------- */
const nodo=(t,x,c)=>{const e=document.createElement(t);e.textContent=x;if(c)e.className=c;return e};
const dice=y=>y.letto?'Consegnato':!y.su?'Solo su questo telefono, non chiudere':'Copia cifrata sul relay · '+(y.trillo==='ok'?'avviso inviato, puoi chiudere':y.trillo==='no'?'avviso non riuscito':'invio l’avviso…');
function disegna(){if(!io)return;const l=Object.values(gente).sort((a,b)=>a.n.localeCompare(b.n));
  $('#gente').replaceChildren(...l.map(g=>{const b=nodo('button',g.n,'b');b.onclick=()=>{aperto=g.k;disegna();$('#testo').focus()};const n=msg.filter(q=>q.con===g.k&&q.da&&!q.v).length;if(n)b.append(nodo('b',' · '+n+(n===1?' nuovo':' nuovi')));return b}));
  $('#vuoto').hidden=l.length>0;const g=gente[aperto];$('#lista').hidden=!!g;$('#chat').hidden=!g;if(!g)return;
  $('#conChi').textContent=g.n;let c=0;$('#msg').replaceChildren(...msg.filter(q=>q.con===g.k).map(y=>{if(y.da&&!y.v&&!document.hidden){y.v=1;c=1}const d=nodo('div','',y.da?'suo':'mio');d.append(nodo('p',y.t),nodo('small',ora(y.o)+(y.da?' · arrivato '+ora(y.r):' · '+dice(y))));return d}));if(c)salva();$('#msg').scrollTop=1e9}
$('#indietro').onclick=()=>{aperto=null;disegna()};
$('#modulo').onsubmit=e=>{e.preventDefault();const t=$('#testo').value.trim(),g=gente[aperto];if(!t||!g)return;const o=Date.now(),ev=finalizeEvent({kind:14,created_at:Math.floor(o/1000),tags:[['p',g.k],['ms',String(o)]],content:t.slice(0,2000)},daHex(io.s));
  msg.push({id:ev.id,con:g.k,t:t.slice(0,2000),o,ev});salva();$('#testo').value='';nota('messaggio scritto a '+g.n);disegna();spedisciTutto()};
/* ---------- ingresso ---------- */
async function avvisi(){if(!('serviceWorker'in navigator)||!('PushManager'in window))throw Error('questo browser non offre gli avvisi');
  if(await Notification.requestPermission()!=='granted')throw Error('permesso per le notifiche negato');
  await navigator.serviceWorker.register('sw.js');const g=await navigator.serviceWorker.ready,j=(await g.pushManager.getSubscription()??await g.pushManager.subscribe({userVisibleOnly:true})).toJSON();
  if(!buono(j.endpoint))throw Error('serve Firefox');return{e:j.endpoint,p:j.keys.p256dh,a:j.keys.auth}}
async function rinnova(){try{const p=await avvisi();if(p.e!==io.push?.e){io.push=p;mem('io',io);mem('scheda',null)}$('#senza').hidden=true}catch(e){nota('avvisi: ERRORE '+errore(e));$('#senza').hidden=false;$('#senza').textContent='Avvisi non attivi: '+errore(e)+'. Riceverai i messaggi solo a pagina aperta.'}}
let luce;const accendi=async()=>{try{luce=await navigator.wakeLock?.request('screen')}catch{}};
function parti(){$('#ingresso').hidden=true;$('#dentro').hidden=false;$('#nome').textContent=io.n;disegna();di('Avvio…');accendi();canali.forEach(c=>c.vivi())}
$('#entra').onsubmit=async e=>{e.preventDefault();const n=$('#mioNome').value.trim();if(!n)return;$('#entra button').disabled=true;const s=generateSecretKey();io={n:n.slice(0,30),s:hex(s),k:getPublicKey(s),c:hex(crypto.getRandomValues(new Uint8Array(16)))};await rinnova();mem('io',io);nota('entrato come '+io.n);parti()};
const leggiTrilli=async()=>{try{const l=await db('readonly',s=>s.get('trilli'))||[],da=mem('trilli')||0;for(const[q,e]of l)if(q>da){nota(`avviso arrivato alle ${new Date(q).toLocaleTimeString('it-IT')} · ${e}`);mem('trilli',q)}}catch{}};
document.addEventListener('visibilitychange',()=>{nota(document.hidden?'pagina nascosta':'pagina visibile');if(!document.hidden){leggiTrilli();disegna();accendi()}});
$('#ff').hidden=/Firefox\//.test(navigator.userAgent);disegnaReg();leggiTrilli();
if(new URLSearchParams(location.search).get('da')==='trillo'){nota('aperta toccando l’avviso');history.replaceState(0,'',location.pathname)}
(async()=>{if(!rete){$('#ingresso').hidden=true;$('#noRete').hidden=false;return}
  if(navigator.locks){const solo=await new Promise(r=>navigator.locks.request('oicq15',{ifAvailable:true},l=>{r(!!l);return l?new Promise(()=>{}):0}));if(!solo){$('#ingresso').hidden=true;$('#doppia').hidden=false;return}}
  if(io){await rinnova();parti()}})();
