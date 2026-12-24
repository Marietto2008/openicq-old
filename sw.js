// Solo per i Firefox che non mostrano da soli gli avvisi dichiarativi (prima della versione 162).
self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('push',e=>{let t='C’è un messaggio. Apri OpenICQ';try{const b=e.data.json().notification.body;if(/^C’è un messaggio delle [\d.:]+\. Apri OpenICQ$/.test(b))t=b}catch{}e.waitUntil(self.registration.showNotification('OpenICQ',{body:t}))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.openWindow('./?da=trillo'))});
