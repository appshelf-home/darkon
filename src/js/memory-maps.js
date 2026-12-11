// ================= 4.36.0: MEMORY MAPS =================
// diet-groups (11.62.0): the vector tiles' reader, simplifyLine, Overpass's addresses and SCHEM_FAILED moved to js/vector-tiles.js (main)
// Spec 24.10.2026 (cl-memento-maps): every map of a memory is a real map, picked by its purpose.
// - Remembering (the memory screen, the trip summary file): a live map. Visited places in their rating's colour, highlights
//   named, 🏨 as anchors, and in the memory screen a switch for what we didn't reach.
// - Showing (the trip picture, PNG/PDF): a choice of 🗺️ map (real tiles, ~200dpi) or ✏️ schematic (vector, in the trip's
//   colours, no street-level detail: water, parks, main roads, rails, neighbourhood names / coasts, borders, cities, relief).
// - Visiting (recommendations page): a live map, places in their layer's colour with numbers that match the list.
// Frames: a city trip is framed by its main cluster (a far place doesn't stretch it: in a static picture it becomes an arrow on
// the edge with its name and distance); a route trip is framed by the whole route. HTML files carry a picture of the same map
// for whoever opens them without a network. Map data and the relief picture are fetched once per trip and kept on the device
// (not in backups: they can be rebuilt); tile pictures are made on demand.
const RATE_COLOR = { love: '#E03131', like: '#2F9E44', dislike: '#495057' }, UNRATED_COLOR = '#ADB5BD';
// round22-fixes (phone round 22, G211): a place not visited (mem-all-places) - a light grey dot in a dark grey ring, both opaque: seen on every base
// map (the ring on a light map, the dot on a dark one, at least 3:1 - t1330) and still quieter than a visited place (no colour, a smaller dot, no
// name, a grey ring where visited places have a white one); the legend's dot is the same
const UNVISITED_COLOR = '#CED4DA', UNVISITED_RING = '#495057', UNVISITED_MARK = { radius: 5, color: UNVISITED_RING, weight: 2, opacity: 1, fillColor: UNVISITED_COLOR, fillOpacity: 1 };
function rateColor(r) { return RATE_COLOR[r] || UNRATED_COLOR; }
// the projection: MERC, the one Web Mercator (js/map-types.js; zigzag-whatsnew, A2)
// a Web-Mercator fit of points into a w×h box (x(lng) / y(lat)); minKm (11.24.0, pic-frame-fit): the box's shorter side spans at least that
// bad-coords (Q2, B1): only points that pass llOk count (a point of the wrong shape never makes the fit NaN); none - the fit stands on 0, 0
function mercFit(cs, w, h, pad, maxZoom, minKm) {
  cs = cs.filter(llOk); if (!cs.length) cs = [{ lat: 0, lng: 0 }];
  const xs = cs.map(c => MERC.x(c.lng)), ys = cs.map(c => MERC.y(c.lat));
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const Amax = 256 * Math.pow(2, maxZoom == null ? 16 : maxZoom);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  let A = Math.min(Amax, (w - 2 * pad) / Math.max(x1 - x0, 1e-12), (h - 2 * pad) / Math.max(y1 - y0, 1e-12));
  if (minKm) A = Math.min(A, 40075 * Math.cos(MERC.lat(cy) * Math.PI / 180) * Math.min(w, h) / minKm);
  return { A, cx, cy, w, h, x: lng => w / 2 + (MERC.x(lng) - cx) * A, y: lat => h / 2 + (MERC.y(lat) - cy) * A,
    lngAt: px => MERC.lng(cx + (px - w / 2) / A), latAt: py => MERC.lat(cy + (py - h / 2) / A), kmPerPx: 40075 * Math.cos(MERC.lat(cy) * Math.PI / 180) / A };
}
function fitOk(f) { return !!f && [f.A, f.cx, f.cy].every(Number.isFinite); }
function median(a) { const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
// the main concentration of a city trip; points far from it don't stretch the frame
function mainCluster(items) {
  if (items.length < 4) return { core: items, far: [], center: items.length ? { lat: median(items.map(x => x.c.lat)), lng: median(items.map(x => x.c.lng)) } : null };
  const center = { lat: median(items.map(x => x.c.lat)), lng: median(items.map(x => x.c.lng)) };
  const d = items.map(x => distanceKm(center, x.c)), lim = Math.max(6, median(d) * 5); // 4.36.1: day trips and the airport don't stretch the frame; the city's own edges stay in it
  return { core: items.filter((x, i) => d[i] <= lim), far: items.filter((x, i) => d[i] > lim), center };
}
// kind: 'city' frames the main cluster, anything else frames everything
function memFrame(items, kind) {
  if (kind === 'city') return mainCluster(items);
  return { core: items, far: [], center: items.length ? { lat: median(items.map(x => x.c.lat)), lng: median(items.map(x => x.c.lng)) } : null };
}
function memKind(D) { return D && D.auto === 'city' ? 'city' : 'route'; }
// what a memory map shows: visited places in their rating's colour, highlights larger and named, hotels as anchors
function memItems(M, withUnvisited) {
  const rate = M.td.rating || {}, hi = new Set((M.td.highlights || []).map(h => h.placeId).filter(x => x != null)), vis = new Set(M.visited.map(p => p.id));
  const name = p => (typeof p === 'string' ? p : placeLabel(p, M.t)).replace(/\s*\(.*$/, ''); // name-lead: the lead name
  const out = M.visited.filter(snapCoord).map(p => { const r = (rate[p.id] || {}).r || ''; return { p, c: snapCoord(p), r, color: rateColor(r), hi: hi.has(p.id), key: !!p.key, name: name(p), w: (rate[p.id] || {}).w || '', kind: 'place' }; });
  const hotels = M.stops.map(s => ({ p: s.p, c: snapCoord(s.p), name: name(lodgingLabel(s.l, s.p, M.t)), kind: 'hotel', nights: nightsBetween(s.l.checkIn, s.l.checkOut) || 1 }));
  const seen = new Set(hotels.map(h => h.p.id));
  const places = out.filter(x => !seen.has(x.p.id));
  // mem-all-places (Q4): with "גם מקומות שלא היינו בהם" every place not visited - the snapshot's and its copy's (snap.all) - grey, no name; the card
  // tells "לא הגענו" (in the plan or marked so) from "לא היה בתוכנית" (every other)
  const plan = withUnvisited ? memPlanned(M) : null, why = p => plan.has(p.id) ? 'לא הגענו' : 'לא היה בתוכנית';
  const extra = withUnvisited ? (M.places || []).filter(p => !vis.has(p.id) && !seen.has(p.id) && snapCoord(p)).map(p => ({ p, c: snapCoord(p), r: '', color: UNRATED_COLOR, name: name(p), kind: 'missed', why: why(p) })) : [];
  if (withUnvisited) { const had = new Set(M.places.map(p => p.id)), L = new Map((M.layers || []).map(l => [l.id, l]));
    memAllOf(M).forEach(q => { const c = snapCoord(q); if (!c || had.has(q.id) || seen.has(q.id)) return; const l = L.get(q.layer) || {};
      extra.push({ p: { ...q, layer_name: l.name || '', color: l.color || UNRATED_COLOR, icon: q.icon || l.icon }, c, r: '', color: UNRATED_COLOR, name: String(q.name || ''), kind: 'missed', why: 'לא היה בתוכנית', all: true }); }); }
  return { places, hotels, extra };
}
// the places a memory's plan held (its days, its program's lines) and those marked "לא הגענו"
function memPlanned(M) { const s = new Set(M.td.notReached || []);
  Object.values(M.td.itinerary || {}).forEach(d => Object.values(d || {}).forEach(a => (a || []).forEach(x => { if (typeof x === 'number') s.add(x); })));
  (M.t.schedule || []).forEach(x => { if (x && x.placeId != null) s.add(x.placeId); }); return s; }
// the copy of a memory (snap.all); a trip not closed yet reads its destinations now, by the same rule
function memAllOf(M) { if (!M.all) M.all = M.snap ? (M.snap.all || []) : withTrip(M.t.id, () => snapAllList(new Set(M.places.map(p => p.id)))); return M.all; }
// arrows on the edge of a static picture for places outside its frame: name and distance from the frame's centre
function edgeArrowsSVG(fit, box, far, center, color, fs) {
  if (!far.length || !center) return '';
  const cx = box.w / 2, cy = box.h / 2, m = fs * 1.6, used = []; let s = '';
  const groups = []; far.forEach(f => { const g = groups.find(x => distanceKm(x.c, f.c) < 3); if (g) g.n++; else groups.push({ ...f, n: 1 }); });
  groups.sort((a, b) => distanceKm(center, a.c) - distanceKm(center, b.c)).slice(0, 5).forEach(f => {
    const dx = fit.x(f.c.lng) - cx, dy = fit.y(f.c.lat) - cy; if (!dx && !dy) return;
    const tx = dx ? ((dx > 0 ? box.w - m : m) - cx) / dx : Infinity, ty = dy ? ((dy > 0 ? box.h - m : m) - cy) / dy : Infinity, t = Math.min(tx, ty);
    const ex = cx + dx * t, ey = cy + dy * t; if (used.some(([a, b]) => Math.hypot(a - ex, b - ey) < fs * 2.4)) return; used.push([ex, ey]);
    const ang = Math.atan2(dy, dx) * 180 / Math.PI, onSide = tx <= ty, right = dx > 0;
    const label = `${f.name.slice(0, 28)}${f.n > 1 ? ` +${f.n - 1}` : ''}${SEP}${fmtKm(distanceKm(center, f.c))}`;
    const lx = onSide ? ex + (right ? -fs * 1.2 : fs * 1.2) : ex, ly = onSide ? ey + fs * .35 : ey + (dy > 0 ? -fs * 1.1 : fs * 1.6), anchor = onSide ? (right ? 'end' : 'start') : 'middle';
    s += `<g class="edge-arrow"><path transform="translate(${(box.x + ex).toFixed(1)} ${(box.y + ey).toFixed(1)}) rotate(${ang.toFixed(1)}) scale(${(fs / 18).toFixed(2)})" d="M16 0 L-8 -11 L-3 0 L-8 11 Z" fill="${color}" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/>
      <text x="${(box.x + lx).toFixed(1)}" y="${(box.y + ly).toFixed(1)}" text-anchor="${anchor}" font-size="${fs}" font-weight="700" fill="${color}" stroke="#fff" stroke-width="${(fs / 3.5).toFixed(1)}" paint-order="stroke">${escH(label)}</text></g>`;
  });
  return s;
}

// ---- map tiles drawn into a picture (the "map" style, and the picture inside HTML files) ----
const TILE_LIMIT = 200; // a picture never asks for more tiles than a few minutes of scrolling a map would
function tileLayersFor(typeId) {
  const k = esriKey(); // legal-server (11.41.0): the person's key or the app's
  const id = BASE_MAPS[typeId] ? typeId : 'osm';
  return BASE_MAPS[id].layers(k).filter(([u]) => u !== RELIEF_LYR && u !== OFM_VEC).map(([u, o]) => ({ u, multiply: o.className === 'hs-layer', max: Math.min(o.maxNativeZoom || o.maxZoom || 19, 19), attr: o.cr || '' })); } // legal-credits: a picture's credit is the row's plain text with the address to print (o.cr), never the screen's links
// 7.1.0: no {s} - exact addresses (ש6); legal-credits (S12): a provider's own letter hosts ({abc}) by the tile, as on the screen (svcTileHost)
function tileUrlOf(u, z, x, y) { return u.replace('{abc}', svcTileHost({ x, y })).replace('{z}', z).replace('{x}', x).replace('{y}', y); }
// a raster tile for a picture, through the client (the provider is the one whose host serves it); null when it didn't load
async function loadTileImg(url, svc) { const prov = svcProvOfUrl(url); if (!prov) return null;
  const r = await svcAsk(svc || 'picTiles', { key: url, build: p => p === prov ? { url, as: 'img' } : null, parse: d => d }); return r.kind === 'ok' ? r.value : null; }
// 7.1.0 (ש7): "🗺️ מפה" and "🏔️ תבליט" pictures are drawn from OpenFreeMap's vector tiles (OSM's terms forbid fetching tiles nobody
// looks at), in the colors of the screen map, with every street, buildings close in and names (Hebrew when there is); the relief adds
// the relief drawn on the phone on top, like the screen (relief-phone: reliefInto, from Mapterhorn's heights). Topographic and satellite stay the provider's own tiles. Counted in the trip's budget.
// 9.1.1 (12ג-6): the tile grid of a drawn map picture, once - which tiles cover the box at a zoom that fits the limit, and
// where each tile lands; the vector tiles (vtRenderInto) and the image tiles (renderTileImage) use it
// bad-coords (Q2, B1): a fit or a zoom that is not finite gives no grid - the loop below never runs for ever (a NaN zoom never reaches z <= 1)
function tileGrid(fit, x0, y0, w, h, z, per, limit) {
  if (!fitOk(fit) || !Number.isFinite(z)) return { z: 0, N: 1, cells: [], px: () => 0, py: () => 0 };
  z = Math.min(z, 30); const wx0 = fit.cx + (x0 - fit.w / 2) / fit.A, wx1 = fit.cx + (x0 + w - fit.w / 2) / fit.A, wy0 = fit.cy + (y0 - fit.h / 2) / fit.A, wy1 = fit.cy + (y0 + h - fit.h / 2) / fit.A;
  let N, tx0, tx1, ty0, ty1;
  for (;;) { N = 2 ** z; tx0 = Math.floor(wx0 * N); tx1 = Math.floor(wx1 * N); ty0 = Math.max(0, Math.floor(wy0 * N)); ty1 = Math.min(N - 1, Math.floor(wy1 * N));
    if ((tx1 - tx0 + 1) * (ty1 - ty0 + 1) * per <= limit || z <= 1) break; z--; }
  const cells = []; for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) cells.push({ tx, ty });
  return { z, N, cells, px: tx => ((tx / N - fit.cx) * fit.A + fit.w / 2 - x0), py: ty => ((ty / N - fit.cy) * fit.A + fit.h / 2 - y0) };
}
async function vtRenderInto(ctx, fit, x0, y0, w, h, scale, svc, onProg, opts) {
  const tpl = await vtTemplate().catch(() => null); if (!tpl) return null;
  const zDisp = Math.max(0, Math.log2(fit.A * scale / 256));
  const G = tileGrid(fit, x0, y0, w, h, Math.max(0, Math.min(tpl.max, Math.round(zDisp))), 1, (opts && opts.limit) || TILE_LIMIT), zt = G.z, N = G.N, jobs = G.cells;
  let done = 0, bad = 0; const ds = fit.A / N * scale;
  const tiles = await Promise.all(jobs.map(async j => { const u = tpl.t.replace('{z}', zt).replace('{x}', ((j.tx % N) + N) % N).replace('{y}', j.ty), r = await vtTile(svc, u);
    let L = null; if (r.kind === 'ok') { if (opts && opts.trip) svcBudget(opts.trip, r.value.byteLength); try { L = mvtLayers(r.value, OFF_LAYERS); } catch (e) {} } else if (r.kind === 'empty') L = {}; if (!L) bad++;
    done++; if (onProg) onProg(done, jobs.length); return L; }));
  if (bad > jobs.length * 0.3) return null;
  const at = j => ({ px: G.px(j.tx) * scale, py: G.py(j.ty) * scale });
  ['areas', 'lines', 'labels'].forEach(pass => jobs.forEach((j, i) => { if (tiles[i]) { const q = at(j); offDrawLayers(ctx, tiles[i], q.px, q.py, ds + 0.6, Math.min(18, zDisp + 0.5), scale, pass); } }));
  return { z: zt, tiles: jobs.length };
}
// region [x0, x0+w] × [y0, y0+h] in the fit's own pixels, drawn at `scale` (2.4 ≈ 200dpi on A3 for a 1000-wide picture)
async function renderTileImage(fit, x0, y0, w, h, scale, typeId, onProg, opts) {
  if (!fitOk(fit)) return null; // bad-coords (B1): no picture for a fit that is not finite
  opts = opts || {}; const svc = opts.svc || 'picTiles', vec = typeId === 'osm' || typeId === 'relief' || typeId === 'he', relief = typeId === 'relief' || typeId === '__hs'; // hebrew-map: its picture is the same vector drawing; '__hs': the relief alone (a route background's)
  const cv = document.createElement('canvas'); cv.width = Math.round(w * scale); cv.height = Math.round(h * scale);
  const ctx = cv.getContext('2d'); ctx.fillStyle = '#F2EFE9'; ctx.fillRect(0, 0, cv.width, cv.height);
  let credit = '', z = 0, nTiles = 0;
  if (vec) { const v = await vtRenderInto(ctx, fit, x0, y0, w, h, scale, svc, onProg, opts); if (!v) return null; credit = svcCreditText('openfreemap', { print: true }); z = v.z; nTiles = v.tiles; }
  // relief-phone: the relief drawn by the same core as the screen (reliefInto), light, over the map; its credit from Mapterhorn's row
  if (relief) { const zr = Math.max(1, Math.min(vec ? 15 : 13, Math.ceil(Math.log2(fit.A * scale / 256) - 0.2))), G = tileGrid(fit, x0, y0, w, h, zr, 1, opts.limit || TILE_LIMIT);
    const okR = (await needGroup('special-maps')) && await groupFn('special-maps', 'reliefInto')(ctx, G, scale, fit.A / G.N * scale, vec ? null : onProg); // diet-room: the relief's drawing is in the special-maps group if (!okR && !vec) return null;
    if (okR) { credit = [credit, svcCreditText('mapterhorn', { print: true })].filter(Boolean).join(SEP); nTiles += G.cells.length; if (!vec) z = G.z; } }
  const layers = vec || relief ? [] : tileLayersFor(typeId);
  if (layers.length) {
    const maxZ = Math.min(...layers.map(l => l.max));
    const G = tileGrid(fit, x0, y0, w, h, Math.max(0, Math.min(maxZ, Math.ceil(Math.log2(fit.A * scale / 256) - 0.2))), layers.length, opts.limit || TILE_LIMIT), zr = G.z, N = G.N;
    const jobs = []; layers.forEach(l => G.cells.forEach(c => jobs.push({ l, tx: c.tx, ty: c.ty })));
    let done = 0, bad = 0;
    const imgs = await Promise.all(jobs.map(async j => { const im = await loadTileImg(tileUrlOf(j.l.u, zr, ((j.tx % N) + N) % N, j.ty), svc); if (!im) bad++; done++; if (onProg && !vec) onProg(done, jobs.length); return im; }));
    if (bad > jobs.length * 0.3 && !vec) return null;
    const ds = fit.A / N * scale;
    jobs.forEach((j, i) => { const im = imgs[i]; if (!im) return; ctx.globalCompositeOperation = j.l.multiply || vec ? 'multiply' : 'source-over';
      ctx.drawImage(im, G.px(j.tx) * scale, G.py(j.ty) * scale, ds + 0.6, ds + 0.6); });
    ctx.globalCompositeOperation = 'source-over'; if (!vec) z = zr; nTiles += jobs.length;
    credit = [credit, ...new Set(layers.map(l => l.attr).filter(Boolean))].filter(Boolean).join(SEP);
  }
  if (opts.fade) { ctx.fillStyle = `rgba(255,255,255,${opts.fade})`; ctx.fillRect(0, 0, cv.width, cv.height); }
  try { return { url: cv.toDataURL('image/jpeg', opts.q || 0.86), z, tiles: nTiles, credit }; } catch (e) { return null; } // a host without CORS taints the canvas
}

// ---- map data for the schematic style, kept per trip frame on the device ----
// 4.36.1: three public Overpass servers, tried in turn (the main one is often busy), each with its own time limit
// 4.36.1: three public Overpass servers, tried in turn (the main one is often busy) - 7.1.0: three providers of the client, in order
async function overpassQuery(q, ms) { // the schematic background's fallback: through the client (service "רקע סכמטי", its Overpass providers)
  const r = await svcAsk('schem', { build: prov => OVERPASS_URL[prov] ? { url: OVERPASS_URL[prov], init: { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }, ms: ms || 45000 } : null, parse: overpassParse });
  if (r.kind === 'ok') return r.value; throw new Error(r.kind + (r.why ? ' ' + r.why : ''));
}
// outer ways of a multipolygon joined into rings
function joinRings(ways) {
  const rings = [], left = ways.map(w => w.slice()).filter(w => w.length > 1), same = (a, b) => a[0] === b[0] && a[1] === b[1];
  while (left.length) { let r = left.shift(); let grew = true;
    while (!same(r[0], r[r.length - 1]) && grew) { grew = false;
      for (let i = 0; i < left.length; i++) { const w = left[i];
        if (same(r[r.length - 1], w[0])) r = r.concat(w.slice(1)); else if (same(r[r.length - 1], w[w.length - 1])) r = r.concat(w.slice().reverse().slice(1));
        else if (same(r[0], w[w.length - 1])) r = w.concat(r.slice(1)); else if (same(r[0], w[0])) r = w.slice().reverse().concat(r.slice(1)); else continue;
        left.splice(i, 1); grew = true; break; } }
    rings.push(r); }
  return rings;
}
function bboxOfItems(items, padFrac) { items = items.filter(x => llOk(x.c)); if (!items.length) items = [{ c: { lat: 0, lng: 0 } }]; // bad-coords (B1): only points of the right shape
  const la = items.map(x => x.c.lat), ln = items.map(x => x.c.lng); let s = Math.min(...la), n = Math.max(...la), w = Math.min(...ln), e = Math.max(...ln);
  const p = padFrac || 0.25, dy = Math.max(n - s, 0.01) * p, dx = Math.max(e - w, 0.01) * p; return [s - dy, w - dx, n + dy, e + dx]; }
function heName(t) { return (t && (t['name:he'] || t.name || t['name:en'])) || ''; }
// the same features fetchSchemData's Overpass path makes (water, park, river, road1-3, rail, metro, area / land is separate, country, city, np)
const VT_SCHEM_KEYS = new Set(['class', 'subclass', 'brunnel', 'ramp', 'rank', 'iso_a2', 'name:he', 'name', 'name:en', 'name_en']); // round23-freeze: what vtSchemFeats and vtName read (mvtLayers' keep)
// tiles-fail-picture (decisions 2026-12-10 · Review of round23-freeze, Q1): a tile that never answers within the client's own time (busy) ends
// the tiles' way at once (noWait), and the rest still queued are dropped (alive) - the fallback below draws the picture (Natural Earth's land
// in a wide frame). Before, four timeouts at once paused OpenFreeMap for 30 minutes and the background waited there, with no status at all
async function vtSchemFeats(bb, kind, spanKm, push, feats, onProg, of) {
  let gone = false, quit; const stop = new Promise(r => { quit = r; }), more = { noWait: true, alive: () => !gone };
  if (onProg && !VT_TPL) onProg(0, 1); // svc-busy-burst: the wait shows while the tile list (TileJSON) is asked too - up to its 15 s when it does not answer
  const tpl = await vtTemplate(more); let city = kind === 'city';
  let z = city ? vtZoomFor(bb, Math.min(13, tpl.max), 10, 36) : vtZoomFor(bb, Math.min(8, tpl.max), 2, 16);
  // round22-fixes (phone round 22, G209-G210): a city's frame that a far point widened (a city on another continent in the trip picture) does not
  // fit a city's zooms - it is drawn as a wide frame (its countries and cities, zoom 8 down to 2, at most 16 tiles), never asked tile by tile at
  // zoom 10 (70,470 tiles queued on round 20's memory: the page stopped answering and the picture's background never came)
  if (city && vtTileCount(bb, z) > 36) { city = false; z = vtZoomFor(bb, Math.min(8, tpl.max), 2, 16); }
  const tiles = vtTilesFor(bb, z), detail = city || spanKm < 700, want = city ? ['water', 'waterway', 'park', 'landcover', 'landuse', 'transportation', 'place'] : detail ? ['water', 'waterway', 'park', 'transportation', 'place'] : ['place'];
  const seen = new Set(), errs = []; let done = 0, ok = 0;
  const one = async ([tz, tx, ty]) => { const u = tpl.t.replace('{z}', tz).replace('{x}', tx).replace('{y}', ty); let L = null;
    const r = await vtTile('schem', u, 0, more); if (gone) return; if (r.kind === 'busy') { gone = true; quit(); return; } if (r.kind === 'empty') L = {}; else if (r.kind === 'ok') { svcBudget(STATE.activeTrip, r.value.byteLength); try { L = mvtLayers(r.value, want, VT_SCHEM_KEYS); } catch (e) { errs.push(`${tz}/${tx}/${ty} pbf`); } } else errs.push(`${tz}/${tx}/${ty} ${r.kind}`);
    if (onProg) onProg(++done, tiles.length); if (!L) return; ok++;
    const n2 = 2 ** tz, ll = (ext) => q => { const X = (tx + q[0] / ext) / n2, Y = (ty + q[1] / ext) / n2; return [MERC.lng(X), MERC.lat(Y)]; };
    const area = r => { let a = 0; for (let i = 0; i + 1 < r.length; i++) a += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; return a; };
    const polys = (lyr, cls) => (L[lyr] ? L[lyr].feats : []).forEach(f => { if (f.type !== 3) return; const k = cls(f.props); if (!k) return; const tr = ll(L[lyr].extent);
      f.rings.forEach(r => { if (r.length > 3 && area(r) > 0) push(k, r.map(tr), { n: vtName(f.props) }); }); }); // exterior rings only, like the Overpass path
    const lines = (lyr, cls) => (L[lyr] ? L[lyr].feats : []).forEach(f => { if (f.type !== 2) return; const k = cls(f.props); if (!k) return; const tr = ll(L[lyr].extent);
      f.rings.forEach(r => push(k, r.map(tr), { n: vtName(f.props), b: f.props.brunnel === 'bridge' ? 1 : 0 })); });
    const points = (lyr, cls) => (L[lyr] ? L[lyr].feats : []).forEach(f => { if (f.type !== 1) return; const k = cls(f.props), nm = vtName(f.props); if (!k || !nm || seen.has(k + nm)) return; seen.add(k + nm);
      const q = ll(L[lyr].extent)(f.rings[0] && f.rings[0][0] || [0, 0]); feats.push({ k, p: [+q[0].toFixed(5), +q[1].toFixed(5)], n: nm, ...(k === 'city' ? { pop: 1000 - (Number(f.props.rank) || 99) } : {}), ...(k === 'country' ? { iso: f.props.iso_a2 || '' } : {}) }); });
    const road = p => /^(motorway|trunk|primary)$/.test(p.class) ? 'road1' : p.class === 'secondary' ? 'road2' : p.class === 'tertiary' ? 'road3' : (p.class === 'rail' || p.class === 'transit') ? (p.subclass === 'subway' ? 'metro' : 'rail') : '';
    if (city) {
      polys('water', p => p.class === 'swimming_pool' ? '' : 'water'); lines('waterway', p => /^(river|canal)$/.test(p.class) ? 'river' : '');
      polys('park', () => 'park'); polys('landcover', p => p.class === 'wood' ? 'park' : ''); polys('landuse', p => p.class === 'cemetery' ? 'park' : '');
      lines('transportation', p => p.ramp ? '' : road(p)); points('place', p => /^(suburb|quarter|neighbourhood|borough|island)$/.test(p.class) ? 'area' : '');
    } else {
      points('place', p => p.class === 'country' ? 'country' : p.class === 'city' ? 'city' : '');
      if (detail) { lines('transportation', p => /^(motorway|trunk)$/.test(p.class) ? 'road1' : ''); lines('waterway', p => p.class === 'river' ? 'river' : '');
        polys('water', p => p.class === 'lake' ? 'water' : ''); polys('park', p => p.class === 'national_park' ? 'np' : ''); }
    } };
  if (onProg) onProg(0, tiles.length); // the picture's wait shows from the first tile asked, not from the first answered
  await Promise.race([Promise.all(tiles.map(one)), stop]); gone = true; // the client keeps OpenFreeMap's 4 at once
  if (!ok) throw new Error('tiles: ' + (errs.slice(0, 3).join(SEP) || 'none'));
  return { z, tiles: tiles.length, failed: tiles.length - ok, errs };
}
