// מחתימים דרכון · service worker · 4.3.3 · 7.1.0: TILE_HOSTS is written by build.py from the registry (the screen tiles' providers)
// Shell: the page opens from the saved copy (cache-first) and the copy is refreshed in the background - 11.29.0 (task launch-fast; decisions
// 2026-11-19 · The launch screen, Q4): an opening never waits for the network; the first opening (nothing saved) goes to the network. Libraries and fonts: cache-first.
// The groups loaded on demand (diet-mechanism): saved with the page in their own cache, each file fetched once (its name holds its hash).
// Map tiles: cache-first, capped by size - storage (decisions 2026-11-23 · Storage on the phone, Q2-Q3): kept only at a known size (fetched with CORS,
// never an opaque response, which Chrome counts as several MB), 200 MB at most, the least recently used going first past it. Shared files (share_target POST) go to the share cache, then the app opens with ?shared=files.
// A new version installs in the background and waits; the page asks it for its version ('version' on a MessageChannel port): the same
// as the open page - the page sends 'skip' quietly; an older page - the app's "🆕 יש גרסה חדשה" bar, whose "רענון" sends 'skip' - 11.29.1
// (task sw-bar-quiet; decisions 2026-11-19 · The "יש גרסה חדשה" bar only when the open page is really old). A failed precache fails the
// install (the current worker stays; the browser tries again later), and the old shell is deleted only when the new one holds the page.
const VERSION = '11.47.1'; // written by build.py from APP_VERSION (arch-guard item 4) - this value is only read in the source
const APP_ID = 'budapest-trip'; // written by build.py from the app's file prefix (BACKUP_APP): an app file shared as text is recognised by it
const SHELL = 'darkon-shell-' + VERSION, LIBS = 'darkon-libs', TILES = 'darkon-tiles', SHARE = 'darkon-share';
const TILE_CAP = 200 * 1048576; // storage (Q3): the tiles kept on the way, by size (replaces the count cap of 2,500 tiles); offline maps (IndexedDB) are not counted
const TILE_INDEX = '__tiles-index'; // storage (Q2): the size and last use of every kept tile, one small entry in the tile cache (data-stores.js reads it for the settings section)
const TILE_HOSTS = ['tile.openstreetmap.org', 'server.arcgisonline.com', 'ibasemaps-api.arcgis.com', 'static-map-tiles-api.arcgis.com', 'tile.openmaps.fr'];
const FONT_FILES = ['./fonts/rubik-hebrew.woff2', './fonts/rubik-latin.woff2', './fonts/frank-ruhl-libre-hebrew.woff2', './fonts/frank-ruhl-libre-latin.woff2']; // legal-server (11.41.0): the two text fonts, offline too; legal-server-fixes (Q4): their hebrew and latin files only (tests/textfonts.py SHELL, SHELL_SCRIPTS) - latin-ext loads when a text needs it (unicode-range) and is kept then, like a heading font (same origin, below)
const SHELL_FILES = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './terms.html', './licenses.txt', './install.html', './countries-110m.json', ...FONT_FILES]; // 11.39.0 (legal-page): the terms page and the licences, offline too; countries-visited: the world's borders
const PAGES = { '/terms': './terms.html', '/terms.html': './terms.html', '/licenses.txt': './licenses.txt', '/install': './install.html', '/install.html': './install.html', '/about': './about.html', '/about.html': './about.html' }; // 11.39.0: pages of the site outside the app - a navigation to one gets that page, not the app (task terms-inside: licenses.txt too - opened inside the app it is a navigation of its frame); brochure-page (decisions 2026-11-27 · The brochure's tasks brought up to date, Q1): the brochure /about too (and /about/, redirected below) - saved once opened, not at install (its shots stay on the network)
const LIB_HOSTS = ['cdnjs.cloudflare.com']; // legal-credits-2 (S9): no jsDelivr - the route pictures' borders are a file of the site (LIB_FILES) // legal-server (11.41.0): the fonts come from the site (FONT_FILES), not from Google Fonts
const LIB_KEEP = []; // written by build.py: the page's library addresses (LIB_HOSTS), the site's font files and the 3D map's engine (maplibre/) - the library cache keeps only these at activate (arch-guard item 4: an old Leaflet does not stay forever); empty - nothing pruned
const GROUP_FILES = []; // written by build.py (diet-mechanism; decisions 2026-11-23 · A diet for the main script, Q5): the files of the groups loaded on demand (g-<group>.<hash>.js) - saved with the page at install; empty in the source
const GROUPS = 'darkon-groups'; // their cache: a file's name carries its content's hash, so an update fetches only a group that changed and activate drops the ones no longer named

self.addEventListener('install', e => {
  // round12-fixes-2 (t1272): a version already saved fetches nothing again - Chrome checks for an update when "רענון" activates the waiting
  // worker and installs the same version once more (it compares with the old worker), and holds the page's reload until that install ends:
  // on a weak network it downloaded the whole page again first. A version's files never change (build-deterministic, the version in the name).
  e.waitUntil(Promise.all([caches.open(SHELL).then(async c => { const have = new Set((await c.keys()).map(r => r.url)); // 11.29.1: a failure fails the install - never a worker with no saved page
      await c.addAll(SHELL_FILES.filter(f => !have.has(new URL(f, self.registration.scope).href))); }),
    caches.open(GROUPS).then(async c => { const have = new Set((await c.keys()).map(r => r.url)); // diet-mechanism (Q5): only the groups this cache lacks; a failure fails the install too
      await c.addAll(GROUP_FILES.filter(f => !have.has(new URL(f, self.registration.scope).href))); })]));
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys(), mine = await (await caches.open(SHELL)).match('./index.html');
    if (mine) await Promise.all(keys.filter(k => k.startsWith('darkon-shell-') && k !== SHELL).map(k => caches.delete(k)));
    if (mine && keys.includes(GROUPS)) try { // diet-mechanism (Q5): a group file this version no longer names goes
      const keep = new Set(GROUP_FILES.map(f => new URL(f, self.registration.scope).href)), c = await caches.open(GROUPS);
      await Promise.all((await c.keys()).filter(r => !keep.has(r.url)).map(r => c.delete(r)));
    } catch (err) {}
    if (LIB_KEEP.length && keys.includes(LIBS)) try { // the library cache: what this version's page no longer asks for goes
      const keep = new Set(LIB_KEEP.map(u => new URL(u, self.registration.scope).href)), c = await caches.open(LIBS);
      await Promise.all((await c.keys()).filter(r => !keep.has(r.url.split(/[?#]/)[0])).map(r => c.delete(r)));
    } catch (err) {} // a failed prune never stops the activation
    await self.clients.claim();
  })());
});
// round12-fixes item 1 (G90): Chrome activates a waiting worker after skipWaiting only when this one is idle - a background refresh of the
// page or a tile on a weak network held it, and "רענון" did nothing. Every network fetch of this worker goes through net(), so 'yield' (the
// page's "רענון", while a successor waits) aborts them all at once; from then on a navigation never takes this worker's own copy first, so
// the reload that follows brings the new version even if this worker still answers it (round12-fixes-2, below: from the waiting version's copy).
// round12-fixes-2 item 1 (decisions 2026-11-29 · Review of `round12-fixes`, Q1): after 'yield' a navigation is answered from the waiting
// version's saved page (waitingCopy) at once, with no network - the reload ends in the new version even on a weak network or none, and even
// when this worker still answers it; with no such copy, the network for NET_LIMIT at most (net's ms), then this worker's own saved copy.
// Proven on the built site (t1272): Chrome holds the reload's navigation while the new worker waits to activate, and activates it only
// once this worker is idle - a page that keeps asking for files (tiles) on a weak network kept it busy, so nothing came. So after 'yield'
// no other request of this worker goes to the network: it is answered from the caches or fails at once, and the new worker takes over.
// round12-fixes-3 item 2 (decisions 2026-11-29 · Review of `round12-fixes-2`, Q1): the refusal has an end - 'yield' is cancelled when no
// worker waits any more (self.registration.waiting is null: the successor activated, failed or was replaced) or YIELD_MAX after it at most,
// and this worker then works as before 'yield'; a switch that never comes never leaves the app without tiles and site files.
// round12-fixes-3 item 3 (Q2): the background refresh of a saved page (the app's and the site's) is limited to REFRESH_LIMIT - past it the
// refresh is dropped (the next opening tries again), so this worker is idle soon and a quiet swap of the same version never holds an opening
// for long. The first opening (nothing saved) is not a refresh: it waits for the network as before.
const INFLIGHT = new Set(); let YIELD = false, YIELD_T = 0; const NET_LIMIT = 3000, YIELD_MAX = 10000, REFRESH_LIMIT = 5000;
function unyield() { YIELD = false; clearTimeout(YIELD_T); YIELD_T = 0; }
function yielding() { if (YIELD && !self.registration.waiting) unyield(); return YIELD; }
function net(req, init, ms) { if (yielding() && !ms) return Promise.reject(new TypeError('yield')); // after 'yield': only a navigation, with its limit
  const a = new AbortController(); INFLIGHT.add(a); const t = ms ? setTimeout(() => a.abort(), ms) : 0;
  return fetch(req, { ...init, signal: a.signal }).finally(() => { clearTimeout(t); INFLIGHT.delete(a); }); }
const verCmp = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };
async function waitingCopy(path) { // the newest darkon-shell-* other than this worker's own that holds the page (the waiting worker saved it at install)
  const ks = (await caches.keys()).filter(k => k.startsWith('darkon-shell-') && k !== SHELL).sort((a, b) => verCmp(b.slice(13), a.slice(13)));
  for (const k of ks) { const c = await caches.open(k), h = (await c.match(path)) || (path === './index.html' ? await c.match('./') : null); if (h) return h; }
  return null;
}
// sw-pages (Q5, X3): the app's own page - the scope's root or its index.html, with any query; only it is answered and refreshed as the app
function appPage(url) { const root = new URL(self.registration.scope).pathname; return url.origin === location.origin && (url.pathname === root || url.pathname === root + 'index.html'); }
async function plain(hit) { return hit && hit.redirected ? new Response(await hit.blob(), { status: 200, headers: hit.headers }) : hit; } // a navigation may not be answered by a redirected response
self.addEventListener('message', e => {
  if (e.data === 'skip') self.skipWaiting();
  else if (e.data === 'yield') { YIELD = true; clearTimeout(YIELD_T); YIELD_T = setTimeout(unyield, YIELD_MAX); INFLIGHT.forEach(a => a.abort()); INFLIGHT.clear(); }
  else if (e.data === 'version' && e.ports && e.ports[0]) e.ports[0].postMessage(VERSION); // 11.29.1: the page compares it with its own
  else if (e.data === 'tiles-cleared') TIDX = null; // storage (Q5): the page cleared the tile cache - the index is read anew (empty)
});

// storage (Q2, Q3): the tile index - url -> [bytes, last use in seconds]; read once from the cache, written back a moment after a change
let TIDX = null, TIDX_SAVE = null; const NO_CORS = new Set(); // a host that answered without CORS: served from the network, never kept
const tidxKey = () => self.registration.scope + TILE_INDEX, nowS = () => Math.round(Date.now() / 1000);
async function tilesIndex() {
  if (TIDX) return TIDX;
  try { const r = await (await caches.open(TILES)).match(tidxKey()); TIDX = new Map(r ? Object.entries(await r.json()) : []); } catch (err) { TIDX = new Map(); }
  return TIDX;
}
function tilesIndexSave() { // one write for the changes of the next two seconds
  if (!TIDX_SAVE) TIDX_SAVE = new Promise(r => setTimeout(r, 2000)).then(async () => { TIDX_SAVE = null; if (!TIDX) return;
    try { await (await caches.open(TILES)).put(tidxKey(), new Response(JSON.stringify(Object.fromEntries(TIDX)), { headers: { 'Content-Type': 'application/json' } })); } catch (err) {} });
  return TIDX_SAVE;
}
async function trimTiles(idx, c) { // past the cap the least recently used go, down to 90% of it
  let total = 0; idx.forEach(v => { total += v[0]; }); if (total <= TILE_CAP) return;
  const old = [...idx.entries()].sort((a, b) => a[1][1] - b[1][1]), gone = [];
  for (const [u, v] of old) { if (total <= TILE_CAP * 0.9) break; total -= v[0]; idx.delete(u); gone.push(u); }
  await Promise.all(gone.map(u => c.delete(u).catch(() => false)));
}
async function tileFetch(req, host) { // CORS first, so the response's size is known; a host with no CORS gets the page's own request (opaque, not kept)
  if (!NO_CORS.has(host)) try { return await net(req.url, { mode: 'cors', credentials: 'omit' }); }
  catch (err) { const r = await net(req); if (r && r.type === 'opaque') NO_CORS.add(host); return r; } // no network throws again here (nothing marked)
  return net(req);
}
async function tileServe(e, req, host) {
  const c = await caches.open(TILES), idx = await tilesIndex(), hit = await c.match(req.url);
  if (hit) { const v = idx.get(req.url); if (v) { if (nowS() - v[1] > 60) { v[1] = nowS(); e.waitUntil(tilesIndexSave()); } } else { e.waitUntil(hit.clone().blob().then(b => { idx.set(req.url, [b.size, nowS()]); return tilesIndexSave(); }).catch(() => {})); } return hit; }
  try {
    const r = await tileFetch(req, host);
    if (r && r.ok && r.type !== 'opaque') e.waitUntil((async () => { // a known size only (storage, Q2) - an opaque answer is served and never kept
      try { const b = await r.clone().blob(); await c.put(req.url, new Response(b, { status: r.status, headers: r.headers })); idx.set(req.url, [b.size, nowS()]); await trimTiles(idx, c); await tilesIndexSave(); }
      catch (err) { try { await trimTiles(idx, c); } catch (x) {} } // a full device: the tile is only shown
    })());
    return r;
  } catch (err) { return Response.error(); }
}
// hostile-hour (decisions 2026-12-02 · Review of `quality-review-2`, Q1, X2): a share sheet sends no Referer; a form on another site does -
// such a POST is refused (the share's error line), only this site's own pages or none may post here
function shareFromElsewhere(req) { const r = req.referrer || req.headers.get('Referer') || ''; if (!r || r === 'about:client' || r === 'no-referrer') return false;
  try { return new URL(r).origin !== location.origin; } catch (e) { return true; } }
async function handleShare(req) {
  const scope = self.registration.scope;
  if (shareFromElsewhere(req)) return Response.redirect(scope + '?shared=error', 303);
  try {
    const form = await req.formData(); const c = await caches.open(SHARE); let n = 0;
    for (const f of form.getAll('files')) {
      if (!f || typeof f === 'string') continue;
      await c.put(new Request(scope + '__shared/' + Date.now() + '-' + n), new Response(await f.text(), { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Name': encodeURIComponent(f.name || '') } })); n++;
    }
    const title = form.get('title') || '', text = form.get('text') || '', url = form.get('url') || '';
    if (!n && /^\s*\{/.test(text) && text.includes(APP_ID)) { // an app file shared as text
      await c.put(new Request(scope + '__shared/' + Date.now() + '-t'), new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Name': encodeURIComponent(title || 'shared.json') } })); n++;
    }
    if (n) return Response.redirect(scope + '?shared=files', 303);
    const q = new URLSearchParams(); if (title) q.set('title', title); if (text) q.set('text', text); if (url) q.set('url', url);
    return Response.redirect(scope + (q.toString() ? '?' + q.toString() : ''), 303);
  } catch (err) { return Response.redirect(scope + '?shared=error', 303); }
}
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method === 'POST' && url.origin === location.origin && url.pathname.endsWith('/share-target')) { e.respondWith(handleShare(req)); return; }
  if (req.method !== 'GET') return;
  const page = req.mode === 'navigate' && url.origin === location.origin && PAGES['/' + url.pathname.split('/').pop()];
  // install-help (decisions 2026-11-28 · Clear install instructions, Q3): /install/ goes to /install, as the site itself answers (Netlify's 301) -
  // so the page's relative addresses (its icon, the fonts) stay right; the app's own root ends with "/" and is not a page
  // sw-pages (decisions 2026-12-02 · Review of `quality-review-2`, Q5, X4): the target is built from the origin, its leading slashes collapsed -
  // a path that starts with "//" (//other.site/about/) is never a protocol-relative address, so the redirect never leaves the site
  if (req.mode === 'navigate' && url.origin === location.origin && url.pathname.length > 1 && url.pathname.endsWith('/') && PAGES['/' + url.pathname.slice(0, -1).split('/').pop()]) { e.respondWith(Response.redirect(url.origin + url.pathname.replace(/^\/+/, '/').slice(0, -1) + url.search, 301)); return; }
  if (page) { // 11.39.0 (legal-page): the saved copy first, refreshed in the background; the network when nothing is saved
    e.respondWith((async () => {
      const c = await caches.open(SHELL), hit = await plain(await c.match(page)), y = yielding(); // as the app's page: never a redirected response
      if (y) { const w = await plain(await waitingCopy(page)); if (w) return w; } // round12-fixes-2: the waiting version's copy, no network
      const fresh = net(req, undefined, y ? NET_LIMIT : hit ? REFRESH_LIMIT : 0).then(async r => { if (r && r.ok && r.type === 'basic' && !r.redirected) await c.put(page, r.clone()); return r; });
      if (hit && !y) { e.waitUntil(fresh.catch(() => {})); return hit; } // round12-fixes-3: the refresh in the background, REFRESH_LIMIT at most
      try { return await fresh; } catch (err) { return hit || Response.error(); }
    })());
    return;
  }
  if (req.mode === 'navigate' && !appPage(url)) { // sw-pages (Q5, X3): another file of the site (/package.json, a brochure shot, a function's
    // source) - the network as it is, never stored as the app; its own saved copy only when the network fails (offline), else the failure
    e.respondWith((async () => { try { return await net(req, undefined, yielding() ? NET_LIMIT : 0); } catch (err) { return (await plain(await caches.match(req))) || Response.error(); } })());
    return;
  }
  if (req.mode === 'navigate') { // the app's own page (appPage): the saved copy, refreshed in the background
    e.respondWith((async () => {
      const c = await caches.open(SHELL), hit = await plain((await c.match('./index.html')) || (await c.match('./'))), y = yielding();
      if (y) { const w = await plain(await waitingCopy('./index.html')); if (w) return w; } // round12-fixes-2 item 1: the new version at once, no network
      const fresh = net(req, undefined, y ? NET_LIMIT : hit ? REFRESH_LIMIT : 0).then(async r => { if (r && r.ok && r.type === 'basic') await c.put('./index.html', r.clone()); return r; });
      if (hit && !y) { e.waitUntil(fresh.catch(() => {})); return hit; } // the saved copy now (round12-fixes-3: its refresh REFRESH_LIMIT at most); a new version reaches the page through the update bar or at the next opening
      try { return await fresh; } catch (err) { return hit || (await caches.match('./index.html')) || Response.error(); } // after 'yield' with no waiting copy: the network for NET_LIMIT, then the saved copy
    })());
    return;
  }
  if (TILE_HOSTS.some(h => url.hostname === h || url.hostname.endsWith('.' + h))) { e.respondWith(tileServe(e, req, url.hostname)); return; } // storage (Q2): 4.36.1's CORS copy for a picture is now the only copy
  if (url.hostname === 'upload.wikimedia.org') { // 4.25.0: 📚 images the app kept (only discoveries that were opened)
    e.respondWith((async () => { const hit = await caches.match(req, { cacheName: 'darkon-disc-img' }); if (hit) return hit; try { return await net(req); } catch (err) { return Response.error(); } })());
    return;
  }
  if (LIB_HOSTS.includes(url.hostname)) {
    e.respondWith((async () => {
      const c = await caches.open(LIBS); const hit = await c.match(req); if (hit) return hit;
      const r = await net(req); if (r && r.ok) c.put(req, r.clone()); return r; // security-rest (X5): a CORS answer only - never an opaque one (no size, no integrity check)
    })());
    return;
  }
  if (url.origin === location.origin && (url.pathname.includes('/fonts/') || url.pathname.includes('/maplibre/') || url.pathname.endsWith('/countries-50m.json'))) { // legal-credits-2 (S9): the route pictures' borders, kept once fetched // legal-server (11.41.0): a font file - kept once fetched (a heading font a trip shows); map-3d: the 3D map's engine (its file names carry their version)
    e.respondWith((async () => { const hit = await caches.match(req); if (hit) return hit; const r = await net(req); if (r && r.ok) (await caches.open(LIBS)).put(req, r.clone()); return r; })());
    return;
  }
  if (url.origin === location.origin) {
    e.respondWith(caches.match(req).then(hit => hit || net(req)));
  }
  // weather, currency and geocoding APIs: network only (the app keeps its own caches)
});
