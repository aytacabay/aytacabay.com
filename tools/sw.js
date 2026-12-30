const version="aytac-tools-6";
const base=new URL("./",self.location);
const url=path=>new URL(path,base).href;
const shell=["./","games.html","games.css","../live/access.js","box.svg","manifest.webmanifest","icon-192.png","icon-512.png","icon-180.png","theme.js","install.js","tools.css","icons.js","ui.js","main.js","../css/styles.css","../js/i18n.js","../js/config.js","../js/store.js","../js/toolkit.js","../favicon.svg","../fonts/PlaypenSans.woff2","../fonts/Manrope.woff2","credits.html"];
const optional=[
  ..."birds rain thunder cafe fire".split(" ").map(x=>"ambience/"+x+".mp3"),
  ..."images paint files media text daily codes photo studio compose vision document sunrun together voice join focus duo party night prompts tabletop hockey karaoke stage links ../js/directory soundscape scenes notes everyday translate".split(" ").map(x=>x+".js"),
  ..."heic canvas clean gif marked qr reader zip pdf mediabunny.min aac mp3".split(" ").map(x=>"vendor/"+x+".mjs"),
  ..."ocr.mjs ort.wasm.min.js ort-wasm.wasm tesseract-core-lstm.wasm tesseract-core-lstm.js tur.traineddata.gz eng.traineddata.gz u2netp.onnx worker.min.js bg.js".split(" ").map(x=>"vendor/vision/"+x)
];
const known=new Set([...shell,...optional].map(url));
async function fetchFile(cache,key) {
  const response=await fetch(key,{cache:"reload"});
  if (response.ok && response.status===200) {
    try { await cache.put(key,response.clone()); } catch {}
  }
  return response;
}
self.addEventListener("install",e=>e.waitUntil((async()=>{
  const cache=await caches.open(version);
  await cache.addAll(shell.map(x=>new Request(url(x),{cache:"reload"})));
  await self.skipWaiting();
})()));
self.addEventListener("activate",e=>e.waitUntil((async()=>{
  for (const key of await caches.keys()) if (key.startsWith("aytac-tools-") && key!==version) await caches.delete(key);
  await clients.claim();
})()));
self.addEventListener("fetch",e=>{
  if (e.request.method!=="GET") return;
  const resource=new URL(e.request.url);
  resource.search="";
  const key=resource.href===url("index.html")?url("./"):resource.href;
  if (!known.has(key)) return;
  e.respondWith((async()=>{
    const cache=await caches.open(version);
    return await cache.match(key) || fetchFile(cache,key);
  })());
});
self.addEventListener("message",e=>{
  if (e.data!=="download" || !e.ports[0]) return;
  const reply=message=>e.ports[0].postMessage(message);
  e.waitUntil((async()=>{
    try {
      const cache=await caches.open(version);
      let i=0;
      for (const key of known) {
        if (!await cache.match(key)) {
          await fetchFile(cache,key);
          if(!await cache.match(key)) throw Error();
        }
        reply({progress:++i+" / "+known.size});
      }
      reply({ok:true});
    } catch { reply({ok:false}); }
  })());
});
