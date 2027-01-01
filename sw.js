/* Игра без интернета. Список файлов с отпечатками собирает сборка: меняется файл — скачивается только он */
'use strict';
const FILES = {
 "index.html": "6681df1e7755",
 "style.css": "680d468431b1",
 "script.js": "d5a69fc34e3d",
 "manifest.webmanifest": "2129db820f2e",
 "lib/three.min.js": "170c6789f432",
 "fonts/sofia-sans-cyrillic-wght-normal.woff2": "292d82dc1d98",
 "fonts/sofia-sans-extra-condensed-cyrillic-wght-normal.woff2": "6d08a1f43cad",
 "fonts/sofia-sans-extra-condensed-latin-wght-normal.woff2": "6ee9a1e072d5",
 "fonts/sofia-sans-latin-wght-normal.woff2": "541ba74db205",
 "icons/icon-180.png": "96dcbd64ce3d",
 "icons/icon-192.png": "22f939dd2eee",
 "icons/icon-512.png": "33c536ef7029",
 "icons/icon-mask-512.png": "a2f603a35ec5",
 "people/b_jersey.js": "961edfd6c772",
 "people/b_staff.js": "4769ea990396",
 "people/b_tank.js": "d4822440650f",
 "people/b_woman.js": "9e04de8993e4",
 "people/comm.js": "134b84b6affb",
 "people/courts.js": "a5e76f335174",
 "people/crowd.js": "ae64f03c0d16",
 "people/faces.js": "5f879c38c2a5",
 "people/h_amara.js": "425bf28cab47",
 "people/h_berg.js": "4c2f61d184e2",
 "people/h_dronov.js": "fc7e20163867",
 "people/h_haddar.js": "1c1bec117f12",
 "people/h_hollis.js": "7aa01eeea042",
 "people/h_isabel.js": "8ec5f95c2ac7",
 "people/h_kenji.js": "3e4f3673425d",
 "people/h_kessidi.js": "a94d1f27bfc0",
 "people/h_leo.js": "064efdc7d177",
 "people/h_matteo.js": "7bc6d2c6e0c4",
 "people/h_nika.js": "c572bd9bf0c6",
 "people/h_park.js": "e35bad6ea074",
 "people/h_salsara.js": "6d3b2be16a51",
 "people/h_sofia.js": "673b1c348c72",
 "people/h_ump.js": "bc818bddfc34",
 "people/h_viktor.js": "c09ffaa91ef6",
 "people/looks.js": "4c62de60d392",
 "people/t_amara.js": "3171e1fc0b58",
 "people/t_isabel.js": "642789f34609",
 "people/t_kenji.js": "1ba183141019",
 "people/t_leo.js": "f3f49777ea19",
 "people/t_matteo.js": "0bc3d40d0e54",
 "people/t_minef.js": "e87b8393692a",
 "people/t_minem.js": "fa72896e577f",
 "people/t_nika.js": "6a8189fd19da",
 "people/t_sofia.js": "80008782f727",
 "people/t_viktor.js": "e0c98dcd4728",
 "people/voice.js": "cce451fa5f32",
 "people/wow.js": "e1aa68cb0f3e"
};
const BOX = 'tc3d-files', BASE = new URL('./', self.location).href;
const CORE = f => !/^people\/(t_|h_|b_|voice|comm|wow)/.test(f);
const key = f => BASE + f + '?v=' + FILES[f];
const get = async f => { const c = await caches.open(BOX), k = key(f), was = await c.match(k); if (was) return was; const r = await fetch(BASE + f, { cache: 'no-cache' }); if (!r.ok || r.redirected && !/^index/.test(f)) throw new Error(f + ' ' + r.status); if (/\.html$/.test(f) && !(await r.clone().text()).includes('id="game"')) throw new Error('не та страница'); const n = r.redirected ? new Response(await r.blob(), { headers: { 'content-type': r.headers.get('content-type') || '' } }) : r; await c.put(k, n.clone()); return n; };
const has = async () => { const c = await caches.open(BOX); for (const f of Object.keys(FILES)) if (!await c.match(key(f))) return false; return true; };
const tell = async m => { for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage(m); };
let busy = null;
const fill = () => busy = busy || (async () => { for (const f of Object.keys(FILES)) { try { await get(f); } catch (e) { return; } } if (await has()) await tell('full'); })().finally(() => { busy = null; });
self.addEventListener('install', e => e.waitUntil(Promise.all(Object.keys(FILES).filter(CORE).map(get))));
self.addEventListener('activate', e => e.waitUntil((async () => { const c = await caches.open(BOX), ok = new Set(Object.keys(FILES).map(key)); for (const q of await c.keys()) if (!ok.has(q.url)) await c.delete(q); await self.clients.claim(); })()));
self.addEventListener('message', e => { if (e.data === 'go') self.skipWaiting(); if (e.data === 'fill') e.waitUntil(fill()); });
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || !u.href.startsWith(BASE)) return;
  let f = u.pathname.slice(new URL(BASE).pathname.length); if (f === '' && q.mode === 'navigate') f = 'index.html';
  if (!Object.prototype.hasOwnProperty.call(FILES, f)) return; // net.json, sw.js и всё остальное идёт в сеть
  e.respondWith(get(f).catch(() => fetch(q)));
});
