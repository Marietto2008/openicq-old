// Solo per i Firefox che non mostrano da soli gli avvisi dichiarativi (prima della versione 162).
self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('push',e=>{let t='C’è un messaggio. Apri OpenICQ';try{const b=e.data.json().notification.body;if(/^C’è un messaggio delle [\d.:]+\. Apri OpenICQ$/.test(b))t=b}catch{}e.waitUntil((async()=>{let esito='mostrato';try{await self.registration.showNotification('OpenICQ',{body:t})}catch(x){esito='non mostrato: '+x}await segna(Date.now(),esito)})())});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.openWindow('./?da=trillo'))});
// Annota quando l'avviso e' arrivato: la pagina lo riporta nel registro alla prossima apertura.
const segna=(quando,esito)=>new Promise(ok=>{const q=indexedDB.open('oicq13',1);q.onupgradeneeded=()=>q.result.createObjectStore('x');q.onerror=()=>ok();q.onsuccess=()=>{const t=q.result.transaction('x','readwrite'),o=t.objectStore('x'),r=o.get('trilli');r.onsuccess=()=>o.put([...(r.result||[]),[quando,esito]].slice(-50),'trilli');t.oncomplete=t.onabort=()=>{q.result.close();ok()}}});
