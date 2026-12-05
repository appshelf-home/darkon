// ================= ONE LOOKUP FOR THE WHOLE APP (points-background; decisions 2026-12-02 · Points that find themselves, Q6, Q7) =================
// One background pass over every place with no point, independent of the screen, while the app is open: the places of every trip,
// destination and memory, in the order of the Google id pass (placesInOrder: the active trip, near and future trips by their start, the
// destinations, past trips, the memories' snapshots); a place added since the pass first listed them jumps to the head. One place at a
// time through the one queue (queueGeocode, bg): a screen's own request (ensureGeocoded, a place's window) goes ahead of it - one path.
// Every answer is kept the moment it comes (runQueue → the cache row geocode), so the pass resumes at the next opening where it stopped,
// never asking again what it found. A point found for a memory's place is written into its snapshot (every snapshot of that address), so
// the memory map, the trip picture and the replay draw it (Q6); a memory's place not found is asked again when its "not found" expires.
// While it runs: a small ring in the top bar (#ptRing) with the count left, its tap the list of places not on the map; at its end one
// message "נמצאו N מיקומים · M לא נמצאו ›" (none when nothing was answered). No message on an opening with nothing to do.
const PT_START_MS = 3000, PT_STEP_MS = 300, PT_RETRY_MS = 60000, PT_TRIES = 3;
const PT = { on: MAP_AVAILABLE, busy: false, t: 0, tries: {}, wait: {}, known: null, fresh: [], run: null, checked: false };
function ptSoon(ms) { try { if (!PT.on) return; } catch (e) { return; } // persist runs at startup before this part is read
  clearTimeout(PT.t); PT.t = setTimeout(() => { ptStep().catch(e => { PT.busy = false; errNote('pts.pass', e); }); }, ms == null ? 1500 : ms); }
svcOnBack(() => ptSoon(2000));
PERSIST_AFTER.push(() => ptSoon()); // every change of the data starts it again (persist runs the hooks; it never names this part)
if (MAP_AVAILABLE) ptSoon(PT_START_MS); // the opening: 3 s, in place of the open trip's own lookup (the open trip's ensureGeocoded until 11.85.0)
// every place the pass may look up: one entry per address (the first in the order), never a file's point, a quiet place, a travel or a
// place with no address; a memory's place that already has its point (coord) is done
function ptPlaces() { const out = [], seen = new Set();
  placesInOrder((w, t, p) => { if (!p || !p.address || p.manualCoord || p.quiet || p.travel || p.planOnly || seen.has(p.address) || (w === 'snap' && llOk(p.coord))) return;
    seen.add(p.address); out.push({ k: p.address, w, t, p }); });
  return out; }
const ptLeft = c => !(c.k in GEOCODE_CACHE) && !(PT.tries[c.k] >= PT_TRIES); // still to answer in this opening
function ptNext(list) { const now = Date.now(), need = c => ptLeft(c) && !((PT.wait[c.k] || 0) > now);
  if (!PT.known) PT.known = new Set(list.map(c => c.k));
  else list.forEach(c => { if (!PT.known.has(c.k)) { PT.known.add(c.k); PT.fresh.push(c.k); } }); // a newly added place jumps to the head
  const by = new Map(list.map(c => [c.k, c])); PT.fresh = PT.fresh.filter(k => by.has(k) && ptLeft(by.get(k)));
  const f = PT.fresh.map(k => by.get(k)).find(need); return f || list.find(need) || null; }
async function ptStep() {
  if (!PT.on || PT.busy || OLD_COPY) return;
  ptSnapSync();
  if (svcNetDown()) return; // no network: svcOnBack starts it again
  const list = ptPlaces(), c = ptNext(list);
  if (!c) { const w = list.filter(ptLeft).map(x => PT.wait[x.k] || 0); if (w.length) { ptMark(list); return ptSoon(Math.max(1000, Math.min(...w) - Date.now())); } // only places waiting to retry
    ptEnd(); return; }
  if (!PT.run) PT.run = { keys: new Set() };
  list.forEach(x => { if (ptLeft(x)) PT.run.keys.add(x.k); }); ptMark(list);
  PT.busy = true; try { await new Promise(res => queueGeocode(c.k, res, () => ptWhere(c), c.p, true)); } finally { PT.busy = false; }
  if (!(c.k in GEOCODE_CACHE) && !svcNetDown()) { PT.tries[c.k] = (PT.tries[c.k] || 0) + 1; PT.wait[c.k] = Date.now() + PT_RETRY_MS * PT.tries[c.k]; } // no answer: later, three times in an opening
  ptSoon(PT_STEP_MS);
}
// the pass is done for this opening: the ring goes, one message; then once, the files' points of the open trip checked (geoCheckFile)
function ptEnd() { const r = PT.run; PT.run = null; ptMark(); ptSnapSync();
  if (!PT.checked) { PT.checked = true; POINTS.forEach(geoCheckFile); }
  if (!r) return; const ks = [...r.keys], found = ks.filter(k => GEOCODE_CACHE[k]).length, miss = ks.filter(k => k in GEOCODE_CACHE && !GEOCODE_CACHE[k]).length;
  if (!found && !miss) return;
  showToast(ptEndText(found), miss ? { act: 'pts.list', label: `${miss} לא נמצאו ›`, ms: 6000 } : { ms: 3000 });
  if (activeTab === 'memory' && !document.querySelector('.rp-bar')) redrawSoon(true); } // the memory screen shows its new points (never under a playing replay: its bar)
function ptEndText(n) { return n === 1 ? 'נמצא מיקום אחד' : n ? `נמצאו ${n} מיקומים` : 'החיפוש הסתיים'; }
// Q6: a memory keeps getting its points - an address answered with a point is written into every snapshot's place of that address that has
// none (its places and its key places); the app's own finding: saved quietly, absorbed into the undo history's base
function ptSnapSync() { const keys = [];
  Object.values(STATE.trips || {}).forEach(t => { const s = t && t.archived && t.archived.snap; if (!s) return; let ch = false;
    [].concat(s.places || [], s.keys || []).forEach(p => { if (!p || !p.address || p.manualCoord || p.quiet || llOk(p.coord)) return; const c = GEOCODE_CACHE[p.address];
      if (llOk(c)) { p.coord = { lat: c.lat, lng: c.lng }; if (c.how) p.how = c.how; if (c.gate) { p.doubt = c.gate; p.cand = c.cand; } ch = true; } }); // points-names: with how it was found; points-gate: "לבדיקה"
    if (snapAllPts(s)) ch = true;
    if (ch) keys.push(hKey(['t', t.id])); });
  if (keys.length) { persist(true); try { hAbsorb(keys); } catch (e) {} }
  return keys.length; }
// mem-all-places (Q10): a place of a memory's copy (snap.all) with no point takes one when the same place of its destination, still on the
// phone, has one (a point picked by hand or the lookup's answer to its address) - the copy never asks a lookup itself; read again only when
// the addresses found or the data changed since the last look (PT.allSig)
function snapAllPts(s) { const need = (s.all || []).filter(p => p && !llOk(p.coord)); if (!need.length) return false;
  const sig = Object.keys(GEOCODE_CACHE).length + ':' + _dataGen; if ((PT.allSig || {})[s.at] === sig) return false; (PT.allSig = PT.allSig || {})[s.at] = sig;
  const live = new Map(destPlacesRead(Object.keys(s.dests || {})).map(q => [q.id, q])); let ch = false;
  need.forEach(p => { const q = live.get(p.id), c = q && (q.manualCoord || (q.address && GEOCODE_CACHE[q.address])); if (llOk(c)) { p.coord = { lat: c.lat, lng: c.lng }; ch = true; } });
  return ch; }
// the mark in the top bar (Q7): a ring filling as the places are answered, the count left inside it; its name and the list's line say the words
function ptLeftN(list) { return (list || ptPlaces()).filter(ptLeft).length; }
function ptWords(n) { return `מחפשים מיקומים${SEP}${n} נותרו`; }
function ptMark(list) { const b = document.getElementById('ptRing'); if (!b) return; const r = PT.run;
  if (!r) { if (!b.hidden) { b.hidden = true; b.innerHTML = ''; fitTitle(); } return; }
  const n = ptLeftN(list), done = [...r.keys].filter(k => k in GEOCODE_CACHE).length, f = done + n ? done / (done + n) : 1;
  b.style.setProperty('--pt-p', f.toFixed(3)); b.innerHTML = `<span class="pt-n" aria-hidden="true">${n > 99 ? '99+' : n}</span>`; // the ring is the button's own ::before (css/screens.css)
  b.setAttribute('aria-label', ptWords(n)); b.title = ptWords(n);
  if (b.hidden) { b.hidden = false; fitTitle(); } }
const ptRunning = () => !!PT.run;
// a trip's own places with no point - the places it touched (planned, marked, visited: what its memory keeps), one rule for the closing's
// line and its list; pm: the trip's places already read (closingCtx), else read with the trip
function tripOffMap(id, pm) { const t = STATE.trips[id]; if (!t) return []; const ids = touchedIds(tdOf(id), t);
  const rows = ps => ps.filter(p => p && ids.has(p.id) && !p.planOnly && !p.travel && !p.quiet).map(p => { const w = offMapWhy(p); return w && { p, ref: p.id, ...w }; }).filter(Boolean);
  return pm ? rows([...pm.values()]) : withTrip(id, () => rows(POINTS.map(q => ({ ...q })))); }
// the list's wider scopes and its running line, handed to the one list (js/not-on-map.js reads DIAG.rows / DIAG.line)
DIAG.rows = (scope, pm) => scope === '*' ? ptOffMap() : /^trip:/.test(scope || '') ? tripOffMap(scope.slice(5), pm) : null;
DIAG.run = ptRunning;
DIAG.line = () => ptRunning() ? `<p class="sh-hint pt-line">${ptWords(ptLeftN())} ${tipI('pts.bg')}</p>` : '';
// the same list's rows: every place of the pass's order that is not on the map, one per address, with its reason (offMapWhy)
function ptOffMap() { const out = [], seen = new Set();
  placesInOrder((w, t, p) => { if (!p || p.quiet || p.travel || p.planOnly || (w === 'snap' && llOk(p.coord))) return; const k = p.address || [w, t ? t.id : '', p.id].join(':');
    if (seen.has(k)) return; seen.add(k); const why = snapCoord(p) ? null : offMapWhy(p) || { why: 'לא נמצא', fix: true };
    if (why) out.push({ p, ref: p.id, g: t ? String(t.name).split(' · ')[0] : ((DESTS[p.dest] || { meta: {} }).meta.name || ''), ...why }); }); // g: the list's group - the trip, else the destination
  return out; }
