// 7.1.0 (ש8): stored as {lat, lng, at} or {none: 1, at}; the screens read a clean view - a place, or null for "not found";
// a "not found" older than 30 days leaves the view, so the address is asked again (once a month, within Nominatim's terms)
const GEO_NONE_AT = {};
const GEO_NONE_CAND = {}; // points-candidates: an address not found - the candidates its lookup scored, kept with its "not found" ({none, at, cand})
function loadGeocodeCache() {
  const c = regRead('geocode'), v = {};
  Object.keys(c).forEach(k => { const e = c[k]; if (!e || typeof e !== 'object') return;
    if (e.none) { if (svcFresh('geocode', e)) { v[k] = null; GEO_NONE_AT[k] = e.at; if (Array.isArray(e.cand)) GEO_NONE_CAND[k] = e.cand; } }
    else if (isFinite(e.lat) && isFinite(e.lng)) v[k] = e; });
  return v;
}
const GEO_EP = { n: 0 }; // points-mark: every write of the address cache counts, so the marks read again (pmRows)
function saveGeocodeCache(cache) { GEO_EP.n++;
  const out = {}; Object.keys(cache).forEach(k => { const e = cache[k];
    if (e == null) out[k] = { none: 1, at: GEO_NONE_AT[k] || (GEO_NONE_AT[k] = Date.now()), ...(GEO_NONE_CAND[k] ? { cand: GEO_NONE_CAND[k] } : {}) };
    else if (isFinite(e.lat) && isFinite(e.lng)) out[k] = e.at ? e : { lat: +e.lat, lng: +e.lng, at: Date.now(), ...(e.how ? { how: e.how } : {}) }; }); // points-lookup: how it was found
  regWrite('geocode', out);
}
let GEOCODE_CACHE = MAP_AVAILABLE ? loadGeocodeCache() : {};
function geocodeForget() { GEOCODE_CACHE = {}; [GEO_NONE_AT, GEO_NONE_CAND].forEach(o => Object.keys(o).forEach(k => { delete o[k]; })); regDrop('geocode'); } // storage (Q5 🌐): the addresses found are cleared - looked up again when needed
// a service that did not answer (no network, busy, an error) - nothing is kept then, the address is asked again later
const GEO_NO = new Error('geocode: no answer');
async function geocodeAddress(address, center, name) { try { return await geocodeAddress_(address, center, name); } catch (e) { if (e === GEO_NO) return undefined; throw e; } }
// name: the place itself (points-lookup: its foreign name, kind and address are read) or, from an older caller, its name
async function geocodeAddress_(address, center, name) { // undefined (above): no answer this time - nothing is kept, asked again later
  // points-one-path (decisions 2026-12-04 · Review of points-context, Q2): every address, whatever its country, through the one lookup and
  // its context gate - no path, rule or constant for one country or city (spec finding-a-place.md "One lookup for every country"; t1291 (O))
  return geoLook(address, whOf(center), name && typeof name === 'object' ? name : { name: name || '', address });
}

// how far from a destination's center a found address may be: a city 150 km, a destination with regions (a country) 700
function geoLimitKm(c) { if (!c) return Infinity; const d = Object.values(DESTS).find(x => x.meta && Array.isArray(x.meta.center) && Math.abs(x.meta.center[0] - c[0]) < 1e-6 && Math.abs(x.meta.center[1] - c[1]) < 1e-6);
  return d && ((d.regions || d.meta.regions || []).length) ? 3000 : 250; } // a city: day trips reach ~200 km; a country with regions can be long (Chile) - only another continent is dropped
function geoCentersNow() { const out = []; const add = d => { const c = d && d.meta && d.meta.center; if (Array.isArray(c) && !out.some(k => k[0] === c[0] && k[1] === c[1])) out.push(c); };
  try { add(curDest()); } catch (e) {} try { const t = activeTripObj(); (t && t.segments || []).forEach(g => add(DESTS[g.dest])); } catch (e) {}
  try { if (DRAFT && DRAFT.data) (draftNewDests(DRAFT).concat(draftOldDests(DRAFT))).forEach(add); } catch (e) {} return out; }
const _geocodeInFlight = {}; // address -> Promise
const _geocodeQueue = [];
let _queueRunning = false;
// bg (points-background, Q7): the one background pass's request - a screen's request (bg falsy) goes ahead of it in the queue, and a screen
// asking for an address the pass already queued lifts it to the screen's turn; one queue, one path for both
function queueGeocode(address, onDone, center, name, bg) {
  // 4.47.7: an answer kept from before that is far from this destination is looked up again
  { const v = GEOCODE_CACHE[address], w0 = whOf(center), cs = w0 && w0.dc ? [w0.dc] : geoCentersNow(); if (v && cs.length && !cs.some(k => distanceKm({ lat: k[0], lng: k[1] }, v) <= geoLimitKm(k))) delete GEOCODE_CACHE[address]; }
  if (address in GEOCODE_CACHE) { if (onDone) onDone(GEOCODE_CACHE[address]); return; }
  if (!(address in _geocodeInFlight)) {
    _geocodeInFlight[address] = new Promise((resolve) => {
      _geocodeQueue.push({ address, resolve, center, name, bg: !!bg });
      runQueue();
    });
  } else if (!bg) { const q = _geocodeQueue.find(x => x.address === address); if (q) q.bg = false; }
  if (onDone) _geocodeInFlight[address].then(onDone);
}
// an answer as the address cache keeps it: its point, when, how it was found; two (2d), ex (3b); gate and cand (points-gate: "לבדיקה" - why, and the candidates;
// points-candidates: clear - one candidate the scorer alone places, for "אישור כולם")
function geoKeep(c) { return c ? { lat: c.lat, lng: c.lng, at: Date.now(), how: c.how || 'address', ...(c.two ? { two: 1 } : {}), ...(c.ex ? { ex: c.ex } : {}), ...(c.gate ? { gate: c.gate, cand: c.cand || [], ...(c.clear ? { clear: 1 } : {}) } : {}) } : null; }
async function runQueue() {
  if (_queueRunning) return;
  _queueRunning = true;
  while (_geocodeQueue.length) {
    const fg = _geocodeQueue.findIndex(x => !x.bg), { address, resolve, center, name } = _geocodeQueue.splice(fg < 0 ? 0 : fg, 1)[0]; // a screen's request first
    if (address in GEOCODE_CACHE) { resolve(GEOCODE_CACHE[address]); delete _geocodeInFlight[address]; continue; }
    let w = center; try { if (typeof w === 'function') w = w(); } catch (e) { w = null; } // big-dest-search: the chain read when its turn comes (the hotels go first)
    const ck = address.startsWith(GEO_CHECK), coord = await geocodeAddress(ck ? address.slice(GEO_CHECK.length) : address, w, ck ? geoCheckOf(name) : name);
    if (coord !== undefined) { GEOCODE_CACHE[address] = geoKeep(coord); if (!coord) GEO_NONE_AT[address] = Date.now(); saveGeocodeCache(GEOCODE_CACHE); } // 7.1.0 (ש4, ש9): no answer is not "not found"
    resolve(coord === undefined ? null : coord);
    delete _geocodeInFlight[address];
  }
  _queueRunning = false;
}
// points-lookup (Q4): a point the file gave (the AI's, not one picked by hand) is checked once against the search - the search's own answer
// kept under GEO_CHECK + address, in the background after the places with no point; the marks read it (points-mark: the place found far from the file's point)
const GEO_CHECK = 'check:';
// points-strict 2d: the file's point is checked against its address's own place - a lake's or a beach's kind does not narrow that search (the
// address of "Lake Powell" may be the marina on it, 80 km from the lake's own point: then the file's point is doubtful, "לבדיקה")
function geoCheckOf(p) { return p && typeof p === 'object' ? { ...p, check: 1, ...(p.icon === 'lake' || p.icon === 'beach' ? { icon: '', noRoad: 1 } : {}) } : p; }
function geoCheckFile(p) { if (!p || !p.address || !p.manualCoord || p.coordSource === 'תיקון ידני' || p.quiet || !MAP_AVAILABLE || (GEO_CHECK + p.address) in GEOCODE_CACHE) return;
  setTimeout(() => queueGeocode(GEO_CHECK + p.address, null, () => placeWhere(p), p, true), 0); } // never ahead of a screen's request
async function ensureGeocoded(points, onProgress, onEach) {
  const todo = points.filter(p => !p.manualCoord && !p.quiet && !(p.address in GEOCODE_CACHE));
  let done = 0; if (onProgress && todo.length) onProgress(0, todo.length); // 7.1.0: counts answered addresses (found or a real "not found"); no answer is not counted
  const hot = new Set(tripLodging().map(l => l.placeId)); points = points.filter(p => hot.has(p.id)).concat(points.filter(p => !hot.has(p.id))); // the hotels first: the next clue of the places scheduled around them
  await Promise.all(points.map(p => new Promise((resolve) => {
    if (p.manualCoord) {
      GEOCODE_CACHE[p.address] = p.manualCoord;
      if (onEach) onEach(p, p.manualCoord);
      resolve(); geoCheckFile(p);
      return;
    }
    if (p.quiet) { if (onEach) onEach(p, null); resolve(); return; } // 11.46.0 (P4): a quiet place's address is never sent - on a trip or in a destination
    queueGeocode(p.address, (coord) => {
      if (todo.includes(p)) { if (p.address in GEOCODE_CACHE) done++; if (onProgress) onProgress(done, todo.length); }
      if (onEach) onEach(p, coord);
      resolve();
    }, () => placeWhere(p), p); // big-dest-search (Q2): where the travellers are, read when its turn comes; points-lookup: the place itself
  })));
}

let userPos = null; // {lat, lng} once granted
function requestUserLocation() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) { resolve(null); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => { userPos = { lat: pos.coords.latitude, lng: pos.coords.longitude }; resolve(userPos); },
      () => resolve(null),
      { timeout: 8000 }
    );
  });
}
// bad-coords (decisions 2026-12-02 · Review of `quality-review-2`, Q2, B1/S3): the one test of a point - an object whose lat and lng are
// finite numbers within ±90 / ±180. The door keeps only such points (fileClean, FILE_RULES 11.83.3); the pictures' fits (mercFit, picLayout,
// mementoData, the schematic's box) take only points that pass it, so a bad point that slipped through never makes a fit NaN.
function llOk(c) { return !!c && typeof c === 'object' && typeof c.lat === 'number' && typeof c.lng === 'number' && isFinite(c.lat) && isFinite(c.lng) && Math.abs(c.lat) <= 90 && Math.abs(c.lng) <= 180; }
// a destination's centre as the app keeps it ([lat, lng]) turned into a point, or null when it is not two finite numbers in range
function centerLL(c) { const p = Array.isArray(c) && c.length === 2 ? { lat: c[0], lng: c[1] } : null; return llOk(p) ? p : null; }
function distanceKm(a, b) {
  const R = 6371, dLat = (b.lat-a.lat)*Math.PI/180, dLng = (b.lng-a.lng)*Math.PI/180;
  const s = Math.sin(dLat/2)**2 + Math.cos(a.lat*Math.PI/180)*Math.cos(b.lat*Math.PI/180)*Math.sin(dLng/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1-s));
}

