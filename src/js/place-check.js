// ================= THE LOOKUP'S POINT CHECKED BY ITS CONTEXT (points-gate; decisions 2026-12-05 · Review of `place-review`, Q1-Q3; F2, F3 task 1) =================
// A second judge after geoFit: every candidate the lookup's queries already returned (no query of its own) is scored by the features of the
// review's frozen prototype (notes/place-review/proto/pick.py, c1012254) - the name over all its names, the kind group, the distance to the
// place's context (its day's sure points and nights; with no day, the address's city or region as an area - an area among the answers, else
// the places already found there -, else the destination's centre, wide and weak) and the agreement of queries and services. geoFit's point is
// placed when the score's best is the same object (within GATE_SAME_KM) or the scorer has nothing; "לבדיקה" (gate: the reason, cand: both
// points) when they disagree or only the scorer has one; none otherwise. The vetoes stay; the address-as-text test is a feature (geoFit's
// o.soft): a point it alone would refuse is placed only when the scorer agrees, else it is "לבדיקה".
const GATE_W = { name: 3, kind: 1, dist: 1.5, agree: 0.6, imp: 0.3 }, GATE_T = { place: 5, mark: 4.2, margin: 0.6, dist: 0.7 }, GATE_SAME_KM = 1;
const GATE_WHY = { two: 'יש שני מקומות אפשריים בשם הזה', city: 'נמצא מחוץ לעיר שבכתובת', only: 'נמצא בשם דומה, לא בטוח', out: 'נמצא מחוץ לאזור היעד', own: 'נמצא רחוק מהמקום שבכתובת', kept: 'מיקום קודם' };
const GATE_WEAK_MARKS = false; // a context of the destination's centre alone (no day, no area) only confirms, never marks: with every day removed the fresh set's "לבדיקה" share rose (13 → 18 of 168)
const GATE_GEN = new Set('railway station train bahnhof gare estacion stazione the of de del la le los las el di da do dos das a an and y e et und hotel hotels resort spa inn lodge suites camp ger guest house hostel museum museo musee muzeum temple pura vihara church iglesia cathedral catedral chapel monastery mosque masjid shrine jinja palace palacio castle castillo castelo fortress fort fortaleza tower torre park parque parc national nacional state provincial regional lake lago laguna loch mount mountain monte cerro gunung peak hill beach praia playa pantai river rio bridge puente ponte square plaza praca piazza street calle rua via old new great grand big small little upper lower north south east west centre center central city town village island isla ilha falls waterfall cascada salto bay valley gorge canyon pass viewpoint mirador miradouro market mercado bazaar site archaeological ruins ancient memorial monument statue garden gardens jardin jardim station port harbour harbor airport'.split(' '));
const GATE_TR = {}; [['абвгдеёжзийклмнопрстуфхцчшщъыьэюяөүңқғәіұһ', 'a b v g d e e zh z i y k l m n o p r s t u f kh ts ch sh shch _ y _ e yu ya o u n k g a i u h'],
  ['αβγδεζηθικλμνξοπρσςτυφχψωάέήίόύώϊϋΐΰ', 'a v g d e z i th i k l m n x o p r s s t y f ch ps o a e i i o y o i y i y']].forEach(([a, b]) => { b = b.split(' '); [...a].forEach((ch, i) => { GATE_TR[ch] = b[i] === '_' ? '' : b[i]; }); });
function gateLatin(s) { let o = ''; for (const ch of String(s || '').toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '')) o += ch in GATE_TR ? GATE_TR[ch] : ch; return o.replace(/[^\p{L}\p{N} ]+/gu, ' ').replace(/\s+/g, ' ').trim(); }
function gateWords(s) { return gateLatin(s).split(' ').filter(w => w.length > 1).map(w => w.length > 4 && w.endsWith('s') ? w.slice(0, -1) : w); }
// the letters' likeness: Python's difflib ratio (2 × the matched letters / both lengths; the longest common run first, then each side of it)
function gateRatio(a, b) { const m = (al, ah, bl, bh) => { let bi = al, bj = bl, bk = 0, prev = new Array(bh - bl + 1).fill(0);
    for (let i = al; i < ah; i++) { const cur = new Array(bh - bl + 1).fill(0); for (let j = bl; j < bh; j++) if (a[i] === b[j]) { const k = cur[j - bl + 1] = prev[j - bl] + 1; if (k > bk) { bk = k; bi = i - k + 1; bj = j - k + 1; } } prev = cur; }
    return bk ? bk + (al < bi && bl < bj ? m(al, bi, bl, bj) : 0) + (bi + bk < ah && bj + bk < bh ? m(bi + bk, ah, bj + bk, bh) : 0) : 0; };
  return a.length + b.length ? 2 * m(0, a.length, 0, b.length) / (a.length + b.length) : 1; }
// 0..1: how much two names name the same thing - own words shared (a generic word weighs 0.25), else the letters' likeness; loc: the address's
// place words - not the place's own words unless nothing else is left
function gateName(a, b, loc) { let wa = gateWords(a), wb = gateWords(b);
  if (loc && loc.size) { const xa = wa.filter(w => !loc.has(w)), xb = wb.filter(w => !loc.has(w)); if (xa.some(w => !GATE_GEN.has(w)) && xb.some(w => !GATE_GEN.has(w))) { wa = xa; wb = xb; } }
  if (!wa.length || !wb.length) return 0; const ja = wa.join(''), jb = wb.join(''); if (ja === jb) return 1;
  const wt = w => GATE_GEN.has(w) ? 0.25 : 1, sa = [...new Set(wa)], sb = [...new Set(wb)], oa = sa.filter(w => !GATE_GEN.has(w)), ob = sb.filter(w => !GATE_GEN.has(w));
  const has = (w, ws) => ws.some(x => w === x || (w.length >= 5 && x.length >= 5 && gateRatio(w, x) >= 0.8)), sum = ws => ws.reduce((s, w) => s + wt(w), 0);
  const den = Math.max(sum(sa), sum(sb)); let tok = den ? sa.filter(w => has(w, sb)).reduce((s, w) => s + wt(w), 0) / den : 0;
  if (oa.length && ob.length && !oa.some(w => has(w, ob))) tok = Math.min(tok, 0.3); const ch = gateRatio(ja, jb); return Math.max(tok, ch >= 0.85 ? ch : 0); }
// the kinds: a veto list (signs, stops, parking, offices...), areas, roads, lodgings; the place's icon -> the classes that fit it and its size in km
const GATE_VETO = /^(highway:(bus_stop|platform|traffic_signals|crossing|street_lamp|elevator|steps)|amenity:(parking|parking_entrance|parking_space|charging_station|bench|shelter|toilets|atm|bank|bicycle_parking|fuel|waste_basket|drinking_water|vending_machine|post_box|taxi|bus_station)|information:|tourism:information|shop:ticket|office:|building:(yes|house|residential|apartments|garage|roof)|public_transport:|railway:(stop|halt|platform|tram_stop|subway_entrance|level_crossing|switch|signal)|entrance:|barrier:|power:|man_made:(mast|tower|pipeline|antenna)|place:(house|plot))/;
const GATE_AREA = /^(place:(city|town|village|hamlet|suburb|neighbourhood|quarter|borough|locality|isolated_dwelling|county|state|region|province|district|municipality)|boundary:administrative)$/;
const GATE_INN = /^(tourism:(hotel|motel|guest_house|hostel|apartment|chalet|camp_site|alpine_hut|resort)|leisure:resort|building:hotel)$/, GATE_INN_W = /\b(hotel|lodge|inn|resort|hostel|camp|guest ?house|ryokan|posada|pousada)\b/;
const GATE_LONG = /^(natural:(valley|gorge|canyon|beach|glacier|ridge|cliff|mountain_range)|mountain_pass:|waterway:(river|canal)|historic:battlefield|place:locality)/;
const GATE_STREET = new Set(['street', 'shopping_street', 'promenade', 'square']);
const GATE_KIND = (() => { const R = s => new RegExp('^(' + s + ')'), town = R('place:|boundary:administrative'), art = R('tourism:artwork|historic:(memorial|monument)|memorial:|artwork_type:'),
  poi = R('tourism:(attraction|museum|gallery|zoo|theme_park|artwork|viewpoint)|historic:|amenity:(place_of_worship|theatre|arts_centre|marketplace|fountain)|building:(church|cathedral|temple|mosque|chapel|castle)|leisure:(park|garden)|man_made:(bridge|lighthouse|tower)|waterway:(waterfall|dam)|natural:|bridge:'),
  food = R('amenity:(restaurant|cafe|bar|pub|fast_food|food_court|ice_cream|biergarten|nightclub)|shop:(bakery|wine|confectionery|deli)'), K = {
  lodging: [GATE_INN, 0.3], lake: [R('natural:water|water:|place:sea|natural:bay'), 30], beach: [R('natural:(beach|bay|coastline)'), 4], mountain: [R('natural:(peak|volcano|ridge|mountain_range|hill)'), 20],
  park: [R('boundary:(national_park|protected_area)|leisure:(park|nature_reserve)|natural:'), 40], city: [town, 10], town: [town, 6], village: [town, 4], neighborhood: [town, 4],
  viewpoint: [R('tourism:viewpoint|natural:(peak|cliff)'), 8], restaurant: [R('amenity:(restaurant|cafe|bar|pub|fast_food|food_court|ice_cream)'), 0.3], cafe: [R('amenity:(cafe|restaurant|bar)'), 0.3],
  shopping: [R('shop:|amenity:marketplace|building:retail'), 1], museum: [R('tourism:(museum|gallery)|amenity:arts_centre'), 1], market: [R('amenity:marketplace|shop:|building:retail|tourism:attraction'), 0.5],
  shopping_street: [R('highway:|place:'), 1], promenade: [R('highway:|leisure:'), 2], shopping_mall: [R('shop:(mall|department_store)'), 0.5], spa: [R('leisure:(spa|sauna)|amenity:public_bath|shop:massage|natural:hot_spring'), 0.5],
  train_station: [R('railway:station|public_transport:station|building:train_station'), 1], airport: [R('aeroway:aerodrome'), 5], port: [R('amenity:ferry_terminal|landuse:port|harbour:|leisure:marina'), 2],
  square: [R('place:square|highway:pedestrian|leisure:park'), 0.4], street: [R('highway:'), 1] };
  'cartoon_character historical_figure local_legend political_satire pop_culture invention_object animal statue monument'.split(' ').forEach(k => { K[k] = [art, 0.15]; });
  'landmark tourist_attraction church castle experience zoo theatre'.split(' ').forEach(k => { K[k] = [poi, 1.5]; });
  'bar cafe restaurant italian asian burger bakery vintage street_food international steakhouse french ice_cream middle_eastern wine night_club hungarian'.split(' ').forEach(k => { if (!K[k]) K[k] = [food, 0.3]; });
  return K; })();
function gateKind(p) { const k = GATE_KIND[(p && p.icon) || '']; return k ? { re: k[0], km: k[1] } : { re: null, km: 1.5 }; }
function gateHalf(x) { const e = x && x.ext; return e && [e.s, e.w, e.n, e.e].every(isFinite) ? distanceKm({ lat: e.s, lng: e.w }, { lat: e.n, lng: e.e }) / 2 : 0; }
// the place's own names: its foreign name, its name, the address's first part when it names the place, its other names; a name in brackets is both; never a Hebrew one
function gateNames(p) { const a0 = String(p.address || '').split(',')[0].trim(), out = [];
  [p.foreign, p.name, /^\d|\b\d+[a-z]?$/.test(a0) ? '' : a0, ...geoAlt(p)].forEach(n => { n = String(n || '').trim(); const m = n.match(/^(.+?)\s*\((.+)\)\s*$/);
    (m ? [n, m[1], m[2]] : [n]).forEach(x => { if (x.length >= 2 && !out.includes(x) && !HEB_CH.test(x)) out.push(x); }); }); return out; }
// a candidate's score, or null when it is vetoed
function gateScore(c, p, ctx) { const g = gateKind(p), icon = (p && p.icon) || '', cls = c.cls || '', ns = gateNames(p);
  const best = Math.max(0, ...ns.flatMap(a => c.names.map(b => gateName(a, b, ctx.loc)))); if (best < 0.45 || GATE_VETO.test(cls) || ctx.cc && c.cc && c.cc !== ctx.cc) return null;
  if (GATE_AREA.test(cls) && !GEO_TOWN_ICONS.has(icon)) return null; // a town or a region is never a sight's point
  if (GATE_INN.test(cls) && icon !== 'lodging' && !GATE_INN_W.test(gateLatin(ns.join(' ')))) return null;
  if (/^highway:/.test(cls) && (best < 0.95 || !GATE_STREET.has(icon))) return null; // a road only for a street, by its very name
  if (icon === 'lodging' && !GATE_INN.test(cls) && best < 0.95) return null;
  const k = g.re ? (g.re.test(cls) ? 1 : 0) : 0.4, anc = ctx.day.length ? ctx.day : ctx.near, d = anc.length ? Math.min(...anc.map(a => distanceKm({ lat: a[0], lng: a[1] }, c))) : 0;
  const reach = Math.max(ctx.spread, g.km * 3, GATE_LONG.test(cls) ? gateHalf(c) : 0), dist = d <= reach ? 1 : Math.max(0, 1 - Math.log(d / reach) / Math.log(20)), agree = Math.min(1, (c.seen - 1) / 3);
  return { s: GATE_W.name * best + GATE_W.kind * k + GATE_W.dist * dist + GATE_W.agree * agree + GATE_W.imp * Math.min(1, (c.imp || 0) * 2), name: best, dist, agree: c.seen }; }
// every answer of every query asked, one candidate per map object: its names joined, how many answers named it (seen: an answer of both services counts twice)
function gateCands(lists) { const m = new Map(); lists.flat().forEach(x => { if (!x || !x.coord) return; const k = x.key || psNorm(x.name) + '@' + x.coord.lat.toFixed(4) + ',' + x.coord.lng.toFixed(4), u = m.get(k), ns = geoResNames(x, true);
  if (!u) m.set(k, { k, lat: x.coord.lat, lng: x.coord.lng, cls: x.cls || '', cc: x.cc || '', names: ns, imp: x.imp || 0, ext: x.ext || null, n: x.name || ns[0] || '', seen: x.n || 1 });
  else { u.names = [...new Set(u.names.concat(ns))]; u.imp = Math.max(u.imp, x.imp || 0); u.ext = u.ext || x.ext || null; u.seen += x.n || 1; } }); return [...m.values()]; }
// the place's context: its day's sure points (the trip's day, never the calendar's - placeWhere's day), else the address's city or region as an
// area (an area of that name among the answers, nearest the destination; else the places already found with that part in their address), else
// the destination's centre (weak)
function gateCtx(p, address, W, cs) { const loc = new Set(String(address || '').split(',').slice(1).flatMap(gateWords)), day = (W && W.day) || [], dc = (W && W.dc) || null;
  const ctx = { cc: (W && W.cc) || '', loc, day, near: dc ? [dc] : [], spread: 150, weak: !day.length };
  if (day.length) { let m = 0; day.forEach((a, i) => day.slice(i + 1).forEach(b => { m = Math.max(m, distanceKm({ lat: a[0], lng: a[1] }, { lat: b[0], lng: b[1] })); })); ctx.spread = Math.max(m * 0.6, 25); return ctx; }
  const ctry = String(address || '').split(',').pop().trim(), parts = String(address || '').split(',').slice(1).map(s => s.trim()).filter(s => s.length >= 3 && !/\d/.test(s) && s !== ctry);
  const own = gateOwn(p, address, cs); if (own) return { ...ctx, near: [[own.lat, own.lng]], spread: Math.max(1, own.r), weak: false, out: own }; // points-dest-area 3
  for (const part of parts) { const a = gateArea(part, cs, W, address); if (a) { ctx.near = [[a.lat, a.lng]]; ctx.spread = Math.min(150, Math.max(10, a.r)); ctx.weak = false; return ctx; } }
  const da = W && W.area && W.area.r <= GATE_AREA_KM ? W.area : null; if (da) { ctx.near = [[da.lat, da.lng]]; ctx.spread = Math.max(10, da.r); ctx.weak = !GATE_AREA_MARKS; ctx.out = GATE_AREA_MARKS ? da : null; ctx.area = 1; } // points-dest-area 2
  return ctx; }
function gateArea(part, cs, W, address) { const dc = W && W.dc, by = a => dc ? distanceKm({ lat: dc[0], lng: dc[1] }, a) : 0;
  const ar = cs.filter(c => GATE_AREA.test(c.cls) && c.names.some(n => gateName(part, n) >= 0.9)).sort((a, b) => by(a) - by(b))[0]; if (ar) return { lat: ar.lat, lng: ar.lng, r: gateHalf(ar) };
  const w = psNorm(part), pts = W && W.did ? whPlaces(W.did).filter(q => q.address && q.address !== address && String(q.address).split(',').slice(1).some(s => psNorm(s) === w)).map(geoSureLL).filter(Boolean) : [];
  if (!pts.length) return null; const med = a => { a = a.slice().sort((x, y) => x - y); const h = a.length >> 1; return a.length % 2 ? a[h] : (a[h - 1] + a[h]) / 2; };
  const c = { lat: med(pts.map(x => x[0])), lng: med(pts.map(x => x[1])) }; return { ...c, r: Math.max(0, ...pts.map(x => distanceKm(c, { lat: x[0], lng: x[1] }))) }; }
// a place's point the gate may lean on: its own, or the lookup's that is not "לבדיקה"
function geoSureLL(q) { const v = q && !q.manualCoord && q.address && GEOCODE_CACHE[q.address]; return v && v.gate ? null : whLL(routeCoordOf(q)); }
// the scorer's own answer: { st: 'placed' | 'marked' | 'none', c, n }
function gatePick(p, address, W, lists) { const cs = gateCands(lists), ctx = gateCtx(p, address, W, cs), size = Math.max(gateKind(p).km, 0.5);
  const sc = cs.map(c => ({ c, r: gateScore(c, p, ctx) })).filter(x => x.r).sort((a, b) => b.r.s - a.r.s); if (!sc.length) return { st: 'none', ctx, sc };
  const b = sc[0], rival = sc.slice(1).find(x => distanceKm(x.c, b.c) > size + gateHalf(b.c)), gap = b.r.s - (rival ? rival.r.s : 0), T = GATE_T;
  const st = b.r.s >= T.place && gap >= T.margin && (b.r.dist >= T.dist || b.r.agree >= 4 && gap >= 2) && !(ctx.weak && b.r.agree < 3) ? 'placed' : b.r.s >= T.mark ? 'marked' : 'none';
  return { st, c: st === 'none' ? null : { lat: b.c.lat, lng: b.c.lng }, n: b.c.n, ctx, sc }; }
// the two judges joined: hit - geoFit's point (with soft: the address-as-text test alone would have refused it), or null
// a soft fit (the text test refused it) is placed only when the scorer places the same object too
// points-candidates: a place left with no point keeps its candidates apart (GEO_NONE_CAND, by its address) for its row in the one list
// points-none-kept: a place the AI's file wrote "none: <why>" for (gateNone) - whatever the two judges found is "לבדיקה" with the AI's reason, never placed
function geoGate(p, address, W, lists, hit) { const g = gatePick(p, address, W, lists), r = gateNoneOut(g, p, gateOut(g, gateJoin(g, hit, g.ctx.weak && !GATE_WEAK_MARKS))), c = r ? [] : gateCand(g, hit, 1);
  if (c.length) GEO_NONE_CAND[address] = c; else delete GEO_NONE_CAND[address]; return r; }
function gateJoin(g, hit, weak) {
  if (hit) { const { soft, ...h } = hit, same = !!g.c && distanceKm(g.c, h) <= GATE_SAME_KM; if (same && (!soft || g.st === 'placed')) return h; if (weak) return soft ? null : h; if (!g.c && !soft) return h;
    return { ...h, gate: g.c && !same ? GATE_WHY.two : GATE_WHY.city, cand: gateCand(g, hit) }; }
  const c = g.c && !weak && gateCand(g); return c ? { ...g.c, how: 'gate', gate: GATE_WHY.only, cand: c, ...(g.st === 'placed' && c.length === 1 ? { clear: 1 } : {}) } : null; } // clear: the scorer alone places it, no rival
// points-candidates: up to three, one per object - geoFit's point, then the scorer's best (a marked place: only those it would mark; none:
// its best of every answer) - each with its name, kind (the map's class) and distance from the context (w: its day, its area, the destination)
function gateCand(g, h, all, inn) { const X = g.ctx, a = X.day.length ? X.day : X.near, w = X.day.length ? 'day' : X.weak && !X.area ? 'dest' : 'area', out = [];
  const add = (x, n, k) => { if (out.length < 3 && !out.some(y => distanceKm(y, x) <= GATE_SAME_KM)) out.push({ lat: x.lat, lng: x.lng, ...(n ? { n } : {}), ...(k ? { k } : {}),
    ...(a.length ? { d: Math.round(Math.min(...a.map(q => distanceKm({ lat: q[0], lng: q[1] }, x))) * 10) / 10, w } : {}) }); };
  if (h) add(h, h.n, h.k); if (inn) { const i = (g.sc || []).find(s => distanceKm(inn, s.c) <= gateOutKm(inn) && !(inn.k && s.c.k === inn.k)); i ? add(i.c, i.c.n, i.c.cls) : inn.own && add(inn, inn.n, inn.cls); } (g.sc || []).forEach(s => { if (all || s.r.s >= GATE_T.mark || g.c && distanceKm(g.c, s.c) <= GATE_SAME_KM) add(s.c, s.c.n, s.c.cls); }); return out; }
// ---- points-dest-area (decisions 2026-12-05 · Review of `points-one-path`, Q2): a place with no day, judged by its destination's own area ----
// 2: with no day and no area of its address, the context is the destination's own area - an area among the place's answers whose name is
// the destination's (its centre inside it, the nearest), else the destination looked up once by its name and kept (GEOCODE_CACHE under
// GATE_DEST + its id; a "not found" asked again only by the cache's own month) - a real context, not weak. GATE_AREA_MARKS: whether it marks
// too (a point beyond it by more than GATE_OUT_KM or a quarter of it: "לבדיקה" with both points); set by the fresh set with every day removed.
// 3: an address with no comma that names a place of its own ("Budapest Airport Terminal 2B") - a site among the answers whose own words are
// all in the address, or whose kind the address names (airport, terminal, station, mall, park) with a word of its name there; never the place
// itself - is the context's area, and a point beyond it is "לבדיקה" with both points (the far one, and the best inside it or the site's own)
const GATE_DEST = 'area:', GATE_AREA_MARKS = true, GATE_OUT_KM = 2, GATE_AREA_KM = 150; // an area wider than the gate's reach (a country) is no better than its centre: weak
const GATE_OWN = /^(aeroway:(aerodrome|terminal)|railway:station|public_transport:station|amenity:(bus_station|ferry_terminal|university|college|hospital|arts_centre|concert_hall|theatre|marketplace|public_bath)|shop:(mall|department_store)|leisure:(park|stadium|water_park|sports_centre)|tourism:(museum|zoo|theme_park))$/;
const GATE_OWN_W = { airport: /^aeroway:/, terminal: /^aeroway:/, station: /^(railway:|public_transport:)station$|^amenity:bus_station$/, mall: /^shop:(mall|department_store)$/, park: /^leisure:park$/ };
const gateOutKm = o => o.r + Math.max(GATE_OUT_KM, o.r / 4);
function gateOwn(p, address, cs) { if (!address || /,/.test(address)) return null; const aw = new Set(gateWords(address)), ns = gateNames(p), me = gateKind(p).re;
  const fit = c => c.names.reduce((b, n) => { const w = gateWords(n), k = w.filter(x => aw.has(x)).length; return w.length && (k === w.length || Object.keys(GATE_OWN_W).some(x => aw.has(x) && GATE_OWN_W[x].test(c.cls)) && w.some(x => aw.has(x) && !GATE_GEN.has(x))) ? Math.max(b, k) : b; }, 0);
  const o = cs.filter(c => GATE_OWN.test(c.cls) && !(me && me.test(c.cls) && ns.some(a => c.names.some(b => gateName(a, b) >= 0.6)))).map(c => ({ c, f: fit(c) })).filter(x => x.f).sort((a, b) => b.f - a.f || b.c.seen - a.c.seen)[0];
  return o ? { lat: o.c.lat, lng: o.c.lng, r: Math.max(gateHalf(o.c), 0.3), own: 1, k: o.c.k, n: o.c.n, cls: o.c.cls } : null; }
function gateOut(g, r) { const o = g.ctx.out; return !r || r.gate || !o || distanceKm(o, r) <= gateOutKm(o) ? r : { ...r, gate: o.own ? GATE_WHY.own : GATE_WHY.out, cand: gateCand(g, r, 0, o) }; }
function gateDestPick(cs, W) { const dn = W.dn, dc = W.dc, by = a => distanceKm({ lat: dc[0], lng: dc[1] }, a);
  const a = cs.filter(c => GATE_AREA.test(c.cls) && c.names.some(n => gateName(dn, n) >= 0.9) && by(c) <= Math.max(gateHalf(c), 25)).sort((x, y) => by(x) - by(y))[0];
  return a ? { lat: a.lat, lng: a.lng, r: Math.max(gateHalf(a), 1) } : null; }
// nothing to judge (no answer of the place's own): nothing asked
async function geoDestArea(W, lists) { if (!W || !W.did || !W.dn || !W.dc || (W.day || []).length || !lists.some(l => l && l.length)) return W; const k = GATE_DEST + W.did; let v = GEOCODE_CACHE[k];
  if (v === undefined) { v = gateDestPick(gateCands(lists), W);
    if (!v) { let r = null; try { r = await placeSearch(W.dn, W.dc, { explicit: true, limit: 10, prio: 'bg', skipBusy: true, anywhere: true, cc: W.cc || undefined, from: W.dc, byKm: true }); } catch (e) { r = null; }
      if (r === null) return W; v = gateDestPick(gateCands([r]), W); } // no answer this time: asked at the next place
    GEOCODE_CACHE[k] = v ? { ...v, at: Date.now(), how: 'area' } : null; if (!v) GEO_NONE_AT[k] = Date.now(); saveGeocodeCache(GEOCODE_CACHE); }
  return v ? { ...W, area: { lat: v.lat, lng: v.lng, r: v.r } } : W; }
// ---- points-none-kept (decisions 2026-12-05 · Review of `place-review`, Q3; F3 task 6): the AI's "none:" is kept ----
// The kit's "coordSource": "none: <why>" says no single point is the place (a mountain range, a river, a whole collection, a place the program
// does not name). It is still looked up; what the lookup finds is only offered: "לבדיקה" with the AI's reason and its candidates (no "אישור
// כולם" - clear dropped), placed only on the user's tap. A file's own point (manualCoord) is never "none:" (the validator refuses both).
const GATE_NONE = /^\s*none\b\s*:?\s*/i;
function gateNone(p) { const cs = p && !p.manualCoord && typeof p.coordSource === 'string' ? p.coordSource : ''; if (!GATE_NONE.test(cs)) return '';
  const why = cs.replace(GATE_NONE, '').replace(/\s+/g, ' ').trim(); return 'לפי ה-\u2068AI\u2069 אין לו נקודה אחת' + (why ? ': ' + (why.length > 90 ? why.slice(0, 89) + '…' : why) : ''); }
function gateNoneOut(g, p, r) { const n = r && gateNone(p); if (!n) return r; const { clear, ...x } = r; return { ...x, gate: n, cand: r.cand && r.cand.length ? r.cand : gateCand(g, r) }; }
// ---- Q3: stored points checked again (a row of the migration register: pointsAgain; it took in big-dest-search's geoAgain) ----
// Once: every place on the phone whose point came from the app's lookup before the checked rules (an answer with no `how`) or that it did
// not find - in every trip (a closed one too: its places), every destination - is looked up again, one at a time through the services' own
// queues, each with its own chain; its old answer stays until the new one comes. A point the new lookup does not find is no longer dropped
// (points-none-kept; decisions 2026-12-05 · Review of `points-one-path`, Q1): it is kept as "לבדיקה" with the reason "מיקום קודם" and its old
// point as its one candidate (how 'kept' - never asked again by these rows), placed only on the user's tap ("לאשר" / "זה המקום");
// one message with the counts; upkeep.pointsAgain and its counts. With the mark set it asks nothing again.
// points-one-path: the same pass once more under its own mark (pointsOnePath) for every point the app's lookup kept before 11.94.0 - the
// removed one-country path's among them, and the points found before the context gate (points-gate) - each through the one lookup now
// (old: which kept answers it asks again; a "not found" is not asked - it is asked again by its own month anyway)
const PTS_ONE = v => !!v && (!v.how || v.how === 'address' || v.how === 'name' || v.how === 'gate');
async function pointsAgain(mk, old) { mk = mk || 'pointsAgain'; old = old || (v => !v || !v.how); const u = regRead('upkeep'); if (u[mk] || !MAP_AVAILABLE) return; const todo = [], seen = new Set();
  const take = (p, w) => { if (!p || !p.address || p.manualCoord || p.quiet || seen.has(p.address) || !(p.address in GEOCODE_CACHE)) return; const v = GEOCODE_CACHE[p.address];
    if (!old(v)) return; seen.add(p.address); todo.push({ p, w, old: v }); }; // pointsAgain: an answer of the checked rules (how) stays
  Object.values(STATE.trips || {}).forEach(t => (t.places || []).forEach(p => take(p, () => placeWhere({ ...p, t }))));
  Object.values(DESTS).forEach(d => (d.places || []).forEach(p => take(p, () => placeWhere({ ...p, d }))));
  // one at a time, the old answer left in place until the new one comes (the map never loses a point while it waits); no answer - kept as it was
  const n = { of: todo.length, found: 0, fixed: 0, kept: 0, left: 0 };
  for (const x of todo) { let w = x.w; try { w = w(); } catch (e) { w = null; } const c = await geocodeAddress(x.p.address, w, x.p); if (c === undefined) { n.left++; continue; }
    const o = x.old, kp = !c && llOk(o) ? ptsKept(o) : null; GEOCODE_CACHE[x.p.address] = kp || geoKeep(c); if (c || kp) delete GEO_NONE_AT[x.p.address]; else GEO_NONE_AT[x.p.address] = Date.now();
    if (c && !o) n.found++; else if (c && o && distanceKm(o, c) > geoKindKm(x.p)) n.fixed++; else if (kp) n.kept++; }
  saveGeocodeCache(GEOCODE_CACHE);
  // a place with no answer this time (no network, busy) is asked at the next opening: the mark waits until every one answered
  const u2 = regRead('upkeep'); regWrite('upkeep', { ...u2, [mk]: n.left ? '' : APP_VERSION, [mk + 'Of']: (u2[mk + 'Of'] || 0) + n.of - n.left, [mk + 'Found']: (u2[mk + 'Found'] || 0) + n.found, [mk + 'Fixed']: (u2[mk + 'Fixed'] || 0) + n.fixed, [mk + 'Kept']: (u2[mk + 'Kept'] || 0) + n.kept });
  const msg = pointsAgainText(n); if (msg) { showToast(msg); redrawSoon(); } return n; }
function pointsAgainText(n) { const t = [n.fixed && `${n.fixed} תוקנו`, n.found && `${n.found} נמצאו`, n.kept && `${n.kept} לבדיקה במיקום הקודם`].filter(Boolean); return t.length ? 'בדקנו שוב את המיקומים: ' + t.join(SEP) : ''; }
// the old point kept as "לבדיקה": the reason "מיקום קודם", the old point its one candidate (the old marked point's other candidates after it)
function ptsKept(o) { const me = { lat: +o.lat, lng: +o.lng, n: 'המיקום הקודם' }, more = (Array.isArray(o.cand) ? o.cand : []).filter(c => llOk(c) && distanceKm(c, me) > GATE_SAME_KM);
  return { lat: me.lat, lng: me.lng, at: Date.now(), how: 'kept', gate: GATE_WHY.kept, cand: [me, ...more].slice(0, 3) }; }
const PTS_AGAIN = { p: null }; // the two rows' one pass, once per opening: pointsAgain first, then pointsOnePath (never two at once)
function pointsAgainAll() { return PTS_AGAIN.p || (PTS_AGAIN.p = new Promise(r => setTimeout(r, 4000)).then(() => pointsAgain()).then(() => regRead('upkeep').pointsAgain && pointsAgain('pointsOnePath', PTS_ONE)).catch(e => errNote('pointsAgain', e))); }
migRun('pointsAgain', pointsAgainAll); migRun('pointsOnePath', pointsAgainAll); // after the opening's own lookups have started
