import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import sharp from "sharp";
import "./notices.mjs";
for (const n of [192, 512])
  await sharp("public/mark.svg")
    .resize(n)
    .png()
    .toFile("dist/icon-" + n + ".png");
const files = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => f.parentPath.replaceAll("\\", "/").slice(4) + "/" + f.name)
  .filter((f) => f != "/sw.js");
const hash = createHash("sha256");
for (const f of files) hash.update(f).update(readFileSync("dist" + f));
writeFileSync(
  "dist/sw.js",
  `
const prefix='studyos:'+self.registration.scope+':',cache=prefix+'${hash.digest("hex").slice(0, 16)}',list=${JSON.stringify(files.map((f) => "." + f))};
// Pair the precached document with this build, even while CDN edges are updating.
const html=${JSON.stringify(readFileSync("dist/index.html", "utf8"))};
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(async c=>{
 await c.addAll(list.filter(f=>f!=='./index.html').map(f=>new Request(new URL(f,self.registration.scope),{cache:'reload'})));
 await c.put(new URL('./index.html',self.registration.scope),new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8'}}));
})));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==cache)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
 const url=new URL(e.request.url);url.search='';url.hash='';if(url.pathname===new URL(self.registration.scope).pathname)url.pathname+='index.html';
 e.respondWith(caches.open(cache).then(async c=>(await c.match(url.href))||fetch(e.request)))})
`,
);
