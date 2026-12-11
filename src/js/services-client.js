// ---- state: per provider (in this session) + the daily counters and recent troubles (row "svcDiag", on this phone) ----
// the queue's own clock: monotonic (a waiting time, not a date), so a changed or frozen phone date never stalls it
function svcT() { return performance.now(); }
// t830-steady (11.63.1): the state as at the app's start, in one place - the session's own (SVC), and the one a page for people starts with
// (fmapPack, sessionState): a page never carries this session's queues, down times, timers or the keys waiting for the network
function svcStart() { const s = { p: {}, gaveUp: {}, wait: {} }; Object.keys(PROVIDERS).forEach(id => { s.p[id] = { q: [], active: 0, last: -Infinity, pauseUntil: 0, step: 0, blockedDay: '', timer: 0 }; }); return s; }
const SVC = sessionState('SVC', svcStart);
let _svcDiag = null, _svcDiagT = 0;
function svcDiag() { if (!_svcDiag) { _svcDiag = regRead('svcDiag'); _svcDiag.n = _svcDiag.n || {}; _svcDiag.errs = _svcDiag.errs || []; _svcDiag.blocked = _svcDiag.blocked || {}; } return _svcDiag; }
function svcDiagSave() { clearTimeout(_svcDiagT); _svcDiagT = setTimeout(() => { const d = svcDiag(); d.errs = d.errs.filter(e => Date.now() - e.at < 7 * DAY_MS).slice(-50); regWrite('svcDiag', d); }, 1500); }
function svcCount(prov) { const d = svcDiag(), day = tmPhoneDate(); const c = d.n[prov] && d.n[prov].day === day ? d.n[prov] : { day, n: 0 }; c.n++; d.n[prov] = c; svcDiagSave(); }
function svcCountToday(prov) { const c = svcDiag().n[prov]; return c && c.day === tmPhoneDate() ? c.n : 0; }
function svcTrouble(prov, svc, why) { svcDiag().errs.push({ at: Date.now(), p: prov, s: svc, why: String(why || '').slice(0, 140) }); svcDiagSave(); }
// OpenFreeMap's budget per trip (ש6): the offline download and the picture's background together (3,000 tiles / 50MB)
function svcBudget(trip, bytes) { if (!trip) return; const d = svcDiag(); d.budget = d.budget || {}; const b = d.budget[trip] = d.budget[trip] || { tiles: 0, bytes: 0 }; b.tiles++; b.bytes += bytes || 0; svcDiagSave(); }
function svcBudgetOf(trip) { const b = (svcDiag().budget || {})[trip]; return b || { tiles: 0, bytes: 0 }; }
function svcBlocked(prov) { const b = svcDiag().blocked[prov]; return !!b && b === tmPhoneDate(); }
// ---- no network (ש4): the phone says so (navigator.onLine), or a request did not reach its server - then that provider is
// "not reached" and tried again after 30 s → 2 → 5 min (the others go on; one unreachable host is not "no network" for all) ----
// one-way (12): "is there a network" and "the network is back" are asked here only - svcOnline (the phone's word), svcOnBack(fn): fn runs
// when the network comes back, after the client's own resume below (the one 'online' listener, coalesced by sysOn, in the order registered)
function svcOnline() { return !!navigator.onLine; }
function svcOnBack(fn) { sysOn(window, 'online', fn); }
function svcNetDown() { return !svcOnline(); }
function svcProvDown(prov) { const P = SVC.p[prov]; return svcNetDown() || (!!P && !!P.downUntil && svcT() < P.downUntil); }
function svcNetLost(prov) { const P = SVC.p[prov]; if (P) P.downUntil = svcT() + [30e3, 120e3, 300e3][Math.min(P.downStep = (P.downStep || 0) + 1, 3) - 1]; svcTick(); }
function svcNetBack(prov) { const P = SVC.p[prov], was = !!(P && P.downStep); if (P) { P.downUntil = 0; P.downStep = 0; } if (was) svcResume(); }
function svcResume() { SVC.gaveUp = {}; if (typeof SCHEM_FAILED !== 'undefined') SCHEM_FAILED.clear(); Object.keys(SVC.p).forEach(svcPump); svcTick(); if (document.getElementById('main')) redrawSoon(); } // waiting work is asked again by the screens that need it
svcOnBack(() => { Object.values(SVC.p).forEach(P => { P.downUntil = 0; P.downStep = 0; }); svcResume(); });
// ---- the queue: one per provider (its rate, how many at once), someone waiting on screen before background ----
function svcAsk(svc, o) { // o: { build(prov) -> {url, init, as: 'json'|'text'|'bytes'|'img', ms} | null, parse(data, prov) -> value | SVC_EMPTY, prio, key, noWait (a busy answer returns at once) }
  const S = SERVICES[svc]; if (!S) return Promise.resolve({ kind: 'error', why: 'no service' });
  if (o.key && SVC.gaveUp[svc] && SVC.gaveUp[svc].has(o.key)) return Promise.resolve({ kind: 'error', why: 'gave up until the next open' });
  if (svcNetDown()) { svcWaitMark(svc, o.key); return Promise.resolve({ kind: 'offline' }); }
  return new Promise(res => svcEnqueue({ svc, o, res, tries: 0, pi: 0, prio: o.prio || S.prio, at: Date.now() }));
}
function svcProvsOf(job) { return (job.o.order || SERVICES[job.svc].providers).filter(p => SERVICES[job.svc].providers.includes(p)); } // a request may ask its providers in another order
function svcEnqueue(job) {
  const provs = svcProvsOf(job); let pi = job.pi;
  while (pi < provs.length && !job.o.build(provs[pi])) pi++; // the first provider from here that can answer this
  const free = x => !svcBlocked(provs[x]) && job.o.build(provs[x]), now = svcT();
  let q = pi; while (q < provs.length && !(free(q) && SVC.p[provs[q]].pauseUntil <= now && !svcProvDown(provs[q]))) q++; // ... not blocked today and not waiting (busy): the next answers meanwhile
  if (q >= provs.length) { q = pi; while (q < provs.length && !free(q)) q++; } // all busy: the first that is not blocked waits
  if (q < provs.length) pi = q; else if (pi < provs.length) return svcDone(job, { kind: 'blocked' });
  if (pi >= provs.length) return svcDone(job, { kind: 'error', why: 'no provider' });
  job.pi = pi; const P = SVC.p[provs[pi]];
  if (job.prio === 'screen') { const i = P.q.findIndex(x => x.prio !== 'screen'); if (i < 0) P.q.push(job); else P.q.splice(i, 0, job); } else P.q.push(job);
  svcTick(); svcPump(provs[pi]);
}
function svcPump(prov) {
  const P = SVC.p[prov], R = PROVIDERS[prov]; clearTimeout(P.timer);
  while (P.q.length && P.active < R.conc) {
    if (svcProvDown(prov)) { const q = P.q.splice(0); q.forEach(j => { svcWaitMark(j.svc, j.o.key); j.res({ kind: 'offline' }); }); svcTick(); return; } // not reached (or no network): the work waits for the network
    const now = svcT(), bg = P.q[0].prio !== 'screen', viaQ = R.queue && !svcQueueDown(prov), gap = R.queue && !viaQ && bg ? R.direct : R.rate.gap; // legal-server: the queue down - background requests at the slow direct pace
    const wait = Math.max(P.pauseUntil - now, P.last + gap - now, viaQ && bg ? svcQueueBgWait(now) : 0); // round6-behaviour: the background's share of the edge's minute
    if (wait > 0) { P.timer = setTimeout(() => svcPump(prov), wait); return; }
    const job = P.q.shift(); if (job.o.alive && !job.o.alive()) { svcDone(job, { kind: 'error', why: 'not wanted' }); continue; } // limits-and-safety: o.alive - still wanted
    if (viaQ && bg) SVC_QBG.push(now);
    P.active++; P.last = job.sent = now; svcRun(prov, job).finally(() => { P.active--; svcPump(prov); });
  }
}
// limits-and-safety (along-stuck Q2): { name, ms } of the soonest paused provider when all a service can ask are paused, else null
function svcWaitLeft(svc) { const now = svcT(), ps = SERVICES[svc].providers.filter(p => !svcBlocked(p));
  if (!ps.length || ps.some(p => SVC.p[p].pauseUntil <= now)) return null; const p = ps.reduce((a, b) => SVC.p[b].pauseUntil < SVC.p[a].pauseUntil ? b : a);
  return { name: PROVIDERS[p].name, ms: SVC.p[p].pauseUntil - now }; }
function svcWaitMark(svc, key) { (SVC.wait[svc] = SVC.wait[svc] || new Set()).add(key || '*'); }
async function svcRun(prov, job) {
  const req = job.o.build(prov), R = PROVIDERS[prov]; let r = null;
  svcCount(prov); job.tries++;
  if (req.as === 'img') { // a picture the code draws (a tile for the trip picture, Wikipedia's picture): the one place that loads one
    const im = await new Promise(res => { const im = new Image(); im.crossOrigin = 'anonymous'; let done = false; const fin = ok => { if (done) return; done = true; res(ok ? im : ok === null ? null : false); };
      im.onload = () => fin(im.naturalWidth > 0); im.onerror = () => fin(null); setTimeout(() => fin(false), req.ms || 20000); im.src = req.url; });
    // an image gives no status: a failed load counts as "error" (or no network when the phone says so), a timeout as busy
    if (im) { svcNetBack(prov); SVC.p[prov].step = 0; return svcDone(job, { kind: 'ok', value: im, prov }); } // svc-busy-burst: a provider that answers goes back to step 0 (as svcAnswer)
    if (!svcOnline()) { svcNetLost(prov); return svcDone(job, { kind: 'offline' }); }
    return svcRetry(job, prov, im === false ? 'busy' : 'error', im === false ? 'timeout' : 'image');
  }
  if (R.queue && !svcQueueDown(prov) && await svcViaQueue(prov, job, req)) return; // legal-server (Q12): the shared queue first; false (null) - not answered, so directly
  { const P = SVC.p[prov], w = (P.sent == null ? -Infinity : P.sent) + R.rate.gap - svcT(); if (w > 0) await new Promise(r => setTimeout(r, w)); P.sent = svcT(); } // price-level-note (11.44.1, the owner): the provider's gap from the last real send - a failed queue attempt took time after P.last, so the direct send could follow the previous one sooner than the gap
  const ac = window.AbortController ? new AbortController() : null, tm = setTimeout(() => { if (ac) ac.abort(); }, req.ms || 20000);
  try { r = await fetch(req.url, { ...(req.init || {}), headers: { ...((req.init || {}).headers || {}), ...(R.headers && (!R.headerHosts || R.headerHosts.some(h => req.url.includes('//' + h + '/'))) ? R.headers : {}) }, signal: ac ? ac.signal : undefined }); }
  catch (e) { clearTimeout(tm);
    if (e && e.name === 'AbortError') return svcRetry(job, prov, 'busy', 'timeout');
    svcNetLost(prov);
    // limits-and-safety (along-stuck Q2): one server refused, the phone online - the next server at once
    { const provs = svcProvsOf(job), nx = provs.findIndex((p, i) => i > job.pi && !svcBlocked(p) && !svcProvDown(p) && job.o.build(p));
      if (svcOnline() && nx >= 0 && job.tries < 3) { svcTrouble(prov, job.svc, 'לא נענה'); job.pi = nx; return svcEnqueue(job); } }
    svcWaitMark(job.svc, job.o.key); return svcDone(job, { kind: 'offline' }); } // did not reach the server
  clearTimeout(tm); svcNetBack(prov);
  return svcAnswer(prov, job, req, r, '');
}
// a server's answer, read once for every way it came (directly, or through the shared queue - `via` names it in the troubles)
async function svcAnswer(prov, job, req, r, via) { let value;
  if (r.status === 429 || r.status === 503 || r.status === 504) { const ra = +(r.headers.get('Retry-After') || 0); return svcRetry(job, prov, 'busy', 'HTTP ' + r.status + via, ra > 0 ? ra * 1000 : 0); }
  if (r.status === 403) { svcDiag().blocked[prov] = tmPhoneDate(); svcTrouble(prov, job.svc, 'HTTP 403 - חסום עד מחר' + via); return svcRetry(job, prov, 'blocked', 'HTTP 403' + via); }
  // phone-round-4b-fixes P1 (G92): 401 - the address asks for a sign-in (the test address's Netlify login once it lapsed; the page itself
  // comes from the worker's copy): asking again in 2 s gets the same answer, so it is given up at once (an error, not "blocked until tomorrow")
  if (r.status === 401) { svcTrouble(prov, job.svc, 'HTTP 401' + via); return svcGiveUp(job, 'error', 'HTTP 401' + via); }
  if (r.status === 404 && req.empty404) { return svcDone(job, { kind: 'empty', value: SVC_EMPTY, prov }); }
  if (!r.ok) return svcRetry(job, prov, 'error', 'HTTP ' + r.status + via);
  try { const data = req.as === 'text' ? await r.text() : req.as === 'bytes' ? new Uint8Array(await r.arrayBuffer()) : req.as === 'resp' ? r : await r.json();
    value = await job.o.parse(data, prov); }
  catch (e) { return svcRetry(job, prov, 'error', (e && e.message) || 'parse'); }
  if (value === undefined) return svcRetry(job, prov, 'error', 'unusable answer');
  const P = SVC.p[prov]; P.step = 0; // a provider that answers: its pause step back to 0 (svc-busy-burst: and in svcRun for a picture)
  return svcDone(job, { kind: value === SVC_EMPTY ? 'empty' : 'ok', value, prov });
}
// the shared queue's client (svcViaQueue, the background's share of the edge's minute) is in js/services-queue.js, the next part (split at this seam in round6-behaviour, when this part reached its size light)
// busy: the provider waits (as asked, or longer each time), the next provider answers meanwhile, the request goes back to the queue
// error: the next provider at once, up to 3 tries, then until the next open; blocked: until tomorrow
// svc-busy-burst (decisions 2026-12-10 · Review of tiles-fail-picture, Q1): busy answers of requests that were in flight together are one
// burst and raise the step once - the window is a request's own flight: one sent before the step was last raised (job.sent <= P.busyAt,
// svcPump) was already asked when the provider went busy, so its busy answer (four timeouts at once: 4 x 20 s) says nothing new. Before,
// OpenFreeMap's four tiles in flight timing out together paused it 30 minutes. A Retry-After the server gives still sets the pause (ms)
function svcRetry(job, prov, kind, why, ms) {
  const P = SVC.p[prov]; svcTrouble(prov, job.svc, why);
  if (kind === 'busy') { const now = svcT(), burst = job.sent != null && P.busyAt != null && job.sent <= P.busyAt;
    if (!burst) { P.pauseUntil = now + (ms || [30e3, 120e3, 600e3, 1800e3][Math.min(P.step, 3)]); P.step++; P.busyAt = now; } else if (ms) P.pauseUntil = now + ms; }
  if (kind === 'busy' && job.o.noWait) return svcDone(job, { kind, why }); // points-lookup: a request that asked not to wait (the background lookup with another provider answering)
  if (job.tries >= 3 && kind !== 'busy') return svcGiveUp(job, kind, why);
  if (job.tries >= 6) return svcGiveUp(job, kind, why);
  const provs = svcProvsOf(job), next = provs.findIndex((p, i) => i > job.pi && !svcBlocked(p) && job.o.build(p));
  if (next >= 0) job.pi = next; else if (kind === 'blocked') return svcGiveUp(job, kind, why); else job.pi = provs.findIndex(p => !svcBlocked(p) && job.o.build(p));
  if (job.pi < 0) return svcGiveUp(job, kind, why);
  svcEnqueue(job);
}
function svcGiveUp(job, kind, why) { if (job.o.key) (SVC.gaveUp[job.svc] = SVC.gaveUp[job.svc] || new Set()).add(job.o.key); svcDone(job, { kind, why }); }
function svcDone(job, r) { job.res(r); svcTick(); }
// ---- memories (ש8): kept in the data registry's "cache" rows; an entry keeps its moment (at) and whether it was empty (none) ----
function svcFresh(svc, e) { if (e == null) return false; const k = SERVICES[svc].keep, empty = !!(e && typeof e === 'object' && e.none), d = empty ? k.empty : k.ok;
  if (d === Infinity) return true; if (!d) return false; const at = e && typeof e === 'object' ? e.at : 0; return !!at && Date.now() - at < d * DAY_MS; }
// ---- the one "X מתוך Y" line (ש10): icon + "N מתוך M" + what is counted, one state suffix; gone when done ----
let _svcTickT = 0;
function svcTick() { clearTimeout(_svcTickT); _svcTickT = setTimeout(() => document.querySelectorAll('.svc-line[data-v]').forEach(el => { const f = SVC_LINES[el.id]; if (!f) return; const h = f(); if (!h) { el.remove(); return; } const t = document.createElement('div'); t.innerHTML = h; const n = t.firstElementChild; if (n && n.outerHTML !== el.outerHTML) el.replaceWith(n); }), 250); }
const SVC_WAIT_NET = 'ממתין לרשת'; // 11.10.0 (small-fixes 17; decisions 2026-11-12 "Review of the 11.7.0 summary" Q1): one wording in every "X מתוך Y" line
const SVC_LINES = {}; // line id -> () => html, for refreshing in place
function svcSuffix(svc, left) {
  const provs = SERVICES[svc].providers.filter(p => !SERVICES[svc].declared);
  if (svcNetDown() || (provs.length && provs.every(svcProvDown))) return SVC_WAIT_NET;
  if (provs.length && provs.every(svcBlocked)) return 'לא זמין היום';
  const paused = provs.map(p => SVC.p[p].pauseUntil - svcT()).filter(x => x > 0); if (paused.length && paused.length === provs.length) return `עמוס, עוד ${tmFmt('dur', Math.max(1, Math.round(Math.min(...paused) / 6e4)))}`;
  if (left) return `${left} לא חושבו`; // short, so it fits 360 (when they are asked again - in the explanation)
  return '';
}
function svcLine(id, svc, n, of, refresh, o) { // o: { what, icon, gaveUp (count not computed this session) }
  o = o || {}; if (refresh) SVC_LINES[id] = refresh; const S = SERVICES[svc], st = S.status || {}, left = o.gaveUp || 0;
  if (!of || (n >= of && !left)) return '';
  const sfx = svcSuffix(svc, left), esc = escH;
  const off = sfx === SVC_WAIT_NET; // 10.1.0 (design-1): offline - the cloud-off icon leads the line
  return `<button type="button" class="svc-line${off ? ' svc-off' : ''}" id="${id}" data-act="svc.explain" data-v="${svc}"${o.dest ? ` data-dest="${escH(o.dest)}"` : ''}><span class="sl-t">${off ? msi('cloud_off', { size: 16 }) : st.icon ? msi(st.icon, { size: 16 }) : ''} <bdi>${n}</bdi> מתוך <bdi>${of}</bdi> ${esc(o.what || st.what || '')}${sfx ? `${SEP}${esc(sfx)}` : ''}</span></button>`;
}
function svcGaveUpCount(svc) { return SVC.gaveUp[svc] ? SVC.gaveUp[svc].size : 0; }
const SVC_EXPLAIN = {
  geocode: 'מקומות שנמצאים לפי הכתובת שלהם. פעם אחת לכל כתובת, והמיקום נשמר בטלפון. כתובת שלא נמצאה נבדקת שוב אחרי חודש.',
  route: 'זמן ומרחק אמיתיים בין המקומות, לפי הדרכים. כל קטע מחושב פעם אחת ונשמר. עד שהוא מחושב - הערכה מסומנת ≈.',
  transit: 'זמן ומרחק בתחבורה ציבורית. נשמר שבועיים, כי לוחות הזמנים מתחלפים. עד שמחושב - הערכה מסומנת ≈.',
  pointImage: 'התמונה של כל מקום מוויקיפדיה, פעם אחת לכל מקום. מקום שאין לו תמונה נבדק שוב אחרי חודש. גם תמונת השער של טיול - התמונה של היעד הראשי, פעם אחת, ושוב רק כשהיעד הראשי משתנה.',
  schem: 'הרקע של תמונת הטיול: מים, פארקים, דרכים ושמות, מ-OpenFreeMap. פעם אחת לטיול, נשמר בטלפון.',
  picTiles: 'המפה שמתחת לתמונת הטיול, בסוג המפה שנבחר. נבנית פעם אחת ונשמרת עם הטיול.',
  offmaps: 'המפה של אזורי הטיול, לשימוש בלי רשת. לכל טיול יש מקום של עד 50MB (תנאי השימוש של OpenFreeMap), והאפליקציה מחלקת אותו לבד: קודם איפה שמטיילים ונוהגים, אחר כך שאר הדרכים. טיסה לא צריכה מפה. 10% נשמרים לעדכון אם הטיול ישתנה. מה שלא נכנס במקום אפשר להחליף: ✕ על אזור אחר ו-＋ להכניס.',
};
var SVC_EXPLAIN_DEST = '';
// 9.5.0 (12ה, ס13): text cut with … shows its full text in the bubble on a tap (only when it is really cut)
act('txt.full', c => { const e = c.el; if ([e, ...e.querySelectorAll('.head-f, .nm, .t-ell')].some(x => x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 2 || x.classList.contains('cut'))) showChipBubble(e, e.textContent.replace(/ⓘ/g, '').trim(), 2600); return 'quiet'; }); // a title: any of its parts cut (headFit)
act('svc.explain', c => { SVC_EXPLAIN_DEST = c.el.dataset.dest || ''; openSvcExplain(c.v); });
const SVC_MS = { geocode: 'location_on', placeSearch: 'search', route: 'route', transit: 'directions_transit', elev: 'landscape', forecast: 'partly_cloudy_day', climate: 'thermostat',
  mclim: 'thermostat', discWiki: 'auto_stories', discOsm: 'travel_explore', pointImage: 'image', schem: 'map', offmaps: 'download_for_offline', picTiles: 'map', screenTiles: 'map',
  esriCheck: 'key', rate: 'currency_exchange', relief: 'landscape', map3d: 'view_in_ar' };
function openSvcExplain(svc) { layerNote(openSvcExplain, arguments); const sheet = document.getElementById('sheet'), S = SERVICES[svc]; if (!S) return;
  const sfx = svcSuffix(svc, svcGaveUpCount(svc)), off = { wait: 'בלי רשת העבודה נעצרת, וממשיכה לבד כשהרשת חוזרת. בינתיים מוצגת הערכה מסומנת ≈ כשיש.', memory: 'בלי רשת מוצג מה שנשמר בטלפון, עם השעה שבה נשמר.', none: 'בלי רשת הפעולה לא זמינה.' }[S.offline];
  const credit = SERVICES[svc].declared ? '' : svcCredits(S.providers);
  // 10.5.0 (design-4 part 2, look.md "Pop-ups and system states"): icon and name, what it does, what happens offline, a related action, the credits small
  sheet.innerHTML = `${fmHead(`${msi(SVC_MS[svc] || 'info', { cls: 'head-ic' })} ${nameB(S.name)}`)}
    <p>${SVC_EXPLAIN[svc] || ''}</p>${sfx ? `<p class="sh-hint">עכשיו: ${sfx}${svcGaveUpCount(svc) && !svcNetDown() ? ' - השרת לא ענה עליהם, וננסה שוב בפתיחה הבאה' : ''}.</p>` : ''}<div class="svc-off">${msi('cloud_off', { size: 20 })}<span>${off}</span></div>
    ${svc === 'geocode' ? `<button type="button" class="sh-secondary svc-act" data-act="svc.diagPlaces" data-v="${escH(SVC_EXPLAIN_DEST)}">${msi('monitor_heart', { size: 18 })} מקומות שלא על המפה</button>` : ''}
    <p class="svc-credit">${credit}</p>`;
  showSheetBackdrop('openSvcExplain'); }
// ---- attribution (ש6): from the provider's row, wherever its data is shown ----
// legal-credits: o.as names another credit of the same row (the relief of Esri: as 'hillshade'); o.fix adds "לתקן את המפה", o.give the donation link
function svcCredit(prov, o) { const A = PROVIDERS[prov].attr, esc = escH; o = o || {};
  return `<span class="svc-cr" data-prov="${prov}">${o.as ? `<a href="${esc(A.u)}" target="_blank" rel="noopener" dir="auto">${crWhole(A[o.as])}</a>` : svcCreditLinks(A)}${o.fix && A.fix ? `${SEP}<a href="${esc(A.fix)}" target="_blank" rel="noopener">לתקן את המפה</a>` : ''}${o.give && A.give ? `${SEP}<a href="${esc(A.give)}" target="_blank" rel="noopener">תרומה</a>` : ''}</span>`; }
// legal-credits-2 (C18): a row's credit as links - one link to its page, or, when the row has `parts` ([text, address] in the order of its
// text), each owner's part linked to its own address and the words between them plain (t810: the parts are found in the text, in order)
// G121: each link isolated (dir=auto): its © stays with its owner
function svcCreditLinks(A) { const esc = escH, a = (t, u) => `<a href="${esc(u)}" target="_blank" rel="noopener" dir="auto">${crWhole(t)}</a>`; if (!A.parts) return a(A.t, A.u);
  let rest = A.t, out = ''; A.parts.forEach(([t, u]) => { const i = rest.indexOf(t); if (i < 0) return; out += esc(rest.slice(0, i)) + a(t, u); rest = rest.slice(i + t.length); }); return out + esc(rest); }
// nav-short-page (G136): each credit of a line (the text between SEPs) one unit - the line wraps between credits, never inside one
// ("Copernicus DEM GLO-90" broke at its hyphen); a credit wider than the whole line still wraps inside its unit (.cr-w, inline-block)
function crWhole(t) { const u = String(t).split(SEP); return u.map((x, i) => `<span class="cr-w">${escH(x)}${i < u.length - 1 ? SEP.trimEnd() : ''}</span>`).join(' '); } // the separator's "\u00A0·" stays with the credit before it: a line never opens with "·"
// final-review 8: the credit line of several providers - each credit once, in the providers' order: providers that share one attribution
// (the OpenStreetMap ones) are named once, and a credit already said inside another provider's credit (OpenFreeMap's names the
// OpenStreetMap contributors) is not repeated
function svcCredits(provs, o) { const ts = [...new Set(provs.map(p => PROVIDERS[p].attr.t))], seen = new Set();
  return provs.filter(p => { const t = PROVIDERS[p].attr.t; if (seen.has(t) || ts.some(x => x !== t && x.includes(t))) return false; seen.add(t); return true; }).map(p => svcCredit(p, o)).join(SEP); }
// the credit as plain text, for what has no link - a picture, a print, a PNG or PDF: o.print adds the copyright address the row asks to
// print (OpenStreetMap's, C3: "the URL to openstreetmap.org/copyright must be printed out"); o.as as in svcCredit
function svcCreditText(prov, o) { const A = PROVIDERS[prov].attr; o = o || {}; const t = o.as ? A[o.as] : A.t; return o.print && A.print && !o.as ? `${t} (${A.print})` : t; }
// several providers' credits as one plain line, each said once (as svcCredits), for a picture or a print
function svcCreditsText(provs, o) { const ts = [...new Set(provs.map(p => PROVIDERS[p].attr.t))], seen = new Set();
  return provs.filter(p => { const t = PROVIDERS[p].attr.t; if (seen.has(t) || ts.some(x => x !== t && x.includes(t))) return false; seen.add(t); return true; }).map(p => svcCreditText(p, o)).join(SEP); }
// legal-credits (S12): a provider that publishes several hosts by letter ({abc} in its tile address) - the host of a tile, the same every time
function svcTileHost(d) { return 'abc'[Math.abs((+d.x || 0) + (+d.y || 0)) % 3]; }
// ---- tile addresses (screen maps, the trip picture's topographic/satellite, the live map inside files) come from the rows ----
function svcTileUrl(prov) { return PROVIDERS[prov].tiles; }
// legal-credits (S10; decisions 2026-11-21 · Review of the legal-review report, Q13 item 3): the live map inside a file sent to friends draws
// OpenFreeMap's vector tiles itself (fmapVecLayer). The page has none of the app's queues, so this is its one small loader, packed into it
// by fmapPack: the row's TileJSON address, then each tile, at most the row's number at once, no query parameters, a tile kept for the visit
const SVC_PAGE = sessionState('SVC_PAGE', () => ({ q: [], n: 0, tpl: null, got: new Map() }));
function svcPageGet(url) { return new Promise(res => { const go = () => { SVC_PAGE.n++;
    fetch(url, { credentials: 'omit' }).then(r => r.ok ? r.arrayBuffer() : null).then(b => b ? new Uint8Array(b) : null, () => null).then(v => { SVC_PAGE.n--; res(v); const nx = SVC_PAGE.q.shift(); if (nx) nx(); }); };
  if (SVC_PAGE.n < PROVIDERS.openfreemap.conc) go(); else SVC_PAGE.q.push(go); }); }
async function svcPageVecTile(z, x, y) {
  if (!SVC_PAGE.tpl) SVC_PAGE.tpl = svcPageGet(VT_SRC).then(b => { try { const j = JSON.parse(VT_TD.decode(b)); return { t: j.tiles[0], max: Math.min(j.maxzoom || 14, 14) }; } catch (e) { SVC_PAGE.tpl = null; return null; } });
  const T = await SVC_PAGE.tpl; if (!T) return null; const zt = Math.min(z, T.max), sc = 2 ** (z - zt), tx = Math.floor(x / sc), ty = Math.floor(y / sc), u = T.t.replace('{z}', zt).replace('{x}', tx).replace('{y}', ty);
  if (!SVC_PAGE.got.has(u)) { if (SVC_PAGE.got.size > 300) SVC_PAGE.got.clear(); SVC_PAGE.got.set(u, svcPageGet(u).then(async b => b ? mvtLayers(await vtUnzip(b), OFF_LAYERS) : null).catch(() => null)); }
  const L = await SVC_PAGE.got.get(u); return L ? { z: zt, x: tx, y: ty, L } : null; }
function svcProvOfUrl(u) { const h = (String(u).match(/^https?:\/\/([^/]+)/) || [])[1] || ''; return Object.keys(PROVIDERS).find(p => PROVIDERS[p].hosts.includes(h)) || ''; }
// the 🩺 service health window (svcHealthHTML, its report and its actions) continues in js/service-health.js (split at this seam in legal-credits-2, when this part reached its size light)
sysOn(window, 'load', () => setTimeout(() => { try { rateDaily(); } catch (e) {} }, 5000)); // the rate, once a day in the background (ש8)
// 11.29.0 (task launch-fast; decisions 2026-11-19 · The launch screen, Q6 (a)): a library the page loads after its first screen (the map
// library, js/map-library.js) - its style and its script added to the page; not a service (no provider, no quota): the service worker's
// library cache answers both (cache-first). done(ok) once both are in or failed; ok = the script loaded
// 11.38.2 (privacy-server): sri { js, css } - each file's integrity hash, fetched with crossorigin="anonymous" (a CDN file that is not
// exactly the one hashed is refused by the browser: the library then counts as not loaded, as when the network fails)
function svcLibrary(js, css, done, sri) {
  let left = 2, okJs = false; const one = () => { if (--left === 0) done(okJs); }, pin = (el, h) => { if (h) { el.integrity = h; el.crossOrigin = 'anonymous'; } };
  if (css && !document.querySelector('link[data-lib="' + css + '"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; pin(l, sri && sri.css); l.href = css; l.dataset.lib = css; l.onload = one; l.onerror = () => { l.remove(); one(); }; document.head.appendChild(l); } else one();
  const s = document.createElement('script'); pin(s, sri && sri.js); s.src = js; s.async = true; s.onload = () => { okJs = true; one(); }; s.onerror = () => { s.remove(); one(); }; document.head.appendChild(s);
}
// countries-visited: a data file of the app's own site (same origin, no provider, no quota; the worker keeps it in the shell) - parsed JSON or null
const SVC_SITE = new Map();
function svcSiteFile(f) { if (!SVC_SITE.has(f)) SVC_SITE.set(f, fetch(f, { credentials: 'same-origin' }).then(r => r.ok ? r.json() : null).catch(() => null).then(j => { if (!j) SVC_SITE.delete(f); return j; })); return SVC_SITE.get(f); }
// page-look: a library's text for a page the app builds (Leaflet inside a page for people), its integrity hash checked by the browser; null when it cannot be read
function svcLibText(u, sri) { return fetch(u, { integrity: sri, mode: 'cors', credentials: 'omit' }).then(r => r.ok ? r.text() : null).catch(() => null); }
// the one "in progress" indicator (waitOn, waitLineHTML) continues in js/wait-on.js (split at this seam in map-3d, when this part reached its size light)
