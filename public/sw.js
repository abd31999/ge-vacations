// Never cache employee data, API responses or sign-in pages.
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 if(e.request.mode!=='navigate'||new URL(e.request.url).pathname!=='/')return
 e.respondWith((async()=>{
 try{
 const r=await fetch(e.request)
 if(r.status<500)return r
 }catch{}
 return new Response(`<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>GE vacations</title>
 <body style="text-align:center;padding:25vh 7%;font:18px sans-serif;color:#17283b;background:#f7f7f2"><h1 style="color:#235440">GE vacations</h1><p>يتعذّر الاتصال بالخادم حاليًا. تحقّق من الإنترنت ثم أعد المحاولة.</p><button style="background:#235440;color:white;border:0;padding:15px 28px;border-radius:12px;font:inherit" onclick="location.reload()">إعادة المحاولة</button></body></html>`,{headers:{'Content-Type':'text/html; charset=utf-8'}})
 })())
})
