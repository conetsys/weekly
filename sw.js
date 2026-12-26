// 바탕화면/앱 설치용 최소 서비스워커. 화면은 캐시하지 않고 항상 최신 파일을 받아옵니다.
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",e=>{
  if(e.request.mode!=="navigate")return;
  e.respondWith(fetch(e.request).catch(()=>new Response("<meta charset=utf-8><p style='font:16px sans-serif;padding:24px'>인터넷에 연결되어 있지 않아요. 연결 후 다시 열어주세요.</p>",{headers:{"Content-Type":"text/html; charset=utf-8"}})));
});
// 🔔 푸시 알림 (v4.14.0) — 서버 함수 wk-push 가 보낸 알림을 알림창에 띄우고, 누르면 rhy:se 의 그 화면으로
self.addEventListener("push",e=>{
  let d={};try{d=e.data?e.data.json():{}}catch(_){d={title:"rhy:se",body:e.data?e.data.text():""}}
  const opt={body:d.body||"",icon:"icon-192.png",badge:"icon-192.png",data:{go:d.go||"alerts"},lang:"ko"};
  if(d.tag){opt.tag=d.tag;opt.renotify=true}
  e.waitUntil(self.registration.showNotification(d.title||"rhy:se",opt));
});
self.addEventListener("notificationclick",e=>{
  e.notification.close();const go=(e.notification.data&&e.notification.data.go)||"alerts",base=self.registration.scope;
  e.waitUntil((async()=>{
    const all=await self.clients.matchAll({type:"window",includeUncontrolled:true});
    const w=all.find(c=>c.url.startsWith(base)&&!/\/pm\//.test(c.url))||all.find(c=>c.url.startsWith(base));
    if(w){try{await w.focus()}catch(_){}w.postMessage({wkGo:go});return}
    await self.clients.openWindow(base+"?go="+encodeURIComponent(go));
  })());
});
