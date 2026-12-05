// ================= WHERE THE TRAVELLERS ARE (11.67.0, task big-dest-search; decisions 2026-11-26 · Finding places in a large destination, Q1-Q5) =================
// One chain of clues for every search for a place that has a context (it belongs to a trip or a destination), nearest first; a search takes
// the first clue that exists, and the nearer clue biases it, never walls it in: (1) that night's lodging with a point - a trip place
// scheduled on a day, a travel's end on its date; (2) the place's region centre - the region's own `center` from the file, else the centre
// of the region's places already found; (3) the destination's centre; (4) the whole country (the destination's `country`), only with a
// result whose name and city fit. Read by the background lookup (geocodeAddress_), every typed search with a context (psRun: the place
// editor's location field and its full-screen pick, a travel's ends and their proposal, the closing's other places, the trip picture's point
// in place mode) and a Google link's fallback area (psFindByText). Searches with no context keep their own rule: the destination editor's
// "מרכז המפה", the picture's "עיר שעברנו בה", "לחפש בכל מקום".
const WH_KM = { lodging: 60, region: 150 }; // a clue's box, half its side in km (a region is a city or the surroundings one visits - Q5's 150 km)
const WH_WIDE = { dest: 'נמצא בכל היעד', country: 'נמצא בכל המדינה' }; // the typed search's quiet line when it widened (Q3)
function whLL(c) { return c && isFinite(c.lat) && isFinite(c.lng) ? [+c.lat, +c.lng] : Array.isArray(c) && c.length === 2 && c.every(isFinite) ? [+c[0], +c[1]] : null; }
function whDestOf(x) { return x.d || DESTS[x.dest] || (x.layer != null && DESTS[layerDef(x.layer).dest]) || null; }
// every place of a destination known on the phone: the destination's own, the open trip's view, every trip's own places
function whPlaces(did) { const m = new Map(), add = p => { if (p && (p.dest || (p.layer != null && layerDef(p.layer).dest)) === did && !m.has(p.address || p.id)) m.set(p.address || p.id, p); }; // by address: a destination's own ids are local (idBase)
  ((DESTS[did] && DESTS[did].places) || []).forEach(p => add({ ...p, dest: did })); POINTS.forEach(add); Object.values(STATE.trips || {}).forEach(t => (t.places || []).forEach(add));
  return [...m.values()]; }
// a region's centre: its own `center` ({lat, lng}, kit 3.12.0), else the middle (the median, so one wrong point does not move it) of its places found
function whRegionCenter(d, rid) { const r = d && rid ? destRegions(d).find(x => x.id === rid) : null; if (!r) return null; const own = whLL(r.center); if (own) return own;
  const cs = whPlaces(d.id).filter(p => p.region === rid).map(routeCoordOf).filter(Boolean); if (!cs.length) return null;
  const med = a => { a = a.slice().sort((x, y) => x - y); const h = a.length >> 1; return a.length % 2 ? a[h] : (a[h - 1] + a[h]) / 2; };
  return [med(cs.map(c => c.lat)), med(cs.map(c => c.lng))]; }
// that night's lodging with a point (a night: checkIn <= date < checkOut)
function whNight(t, iso) { const l = iso && (t.lodging || []).find(x => x && x.checkIn && x.checkOut && x.checkIn <= iso && iso < x.checkOut); if (!l || l.placeId == null) return null;
  const p = (t.places || []).find(x => x.id === l.placeId) || POINTS.find(x => x.id === l.placeId); return p ? whLL(routeCoordOf(p)) : null; }
// the days a trip place is scheduled on: the organized schedule, and in the open trip my plan too
function whDays(t, id) { if (id == null || !t) return []; const ds = (t.schedule || []).filter(s => s && s.placeId === id && s.date).map(s => s.date);
  if (t === activeTripObj()) TRIP_DAYS.forEach(d => { if (d.date && isInDay(d.key, id)) ds.push(d.date); }); return [...new Set(ds)].sort(); }
// placeWhere(x) - x: { id, dest | d | layer, region, date, t } (a place, or a travel's end with its date). -> { clues: [{ k, c }], cc, dc, did } or null
function placeWhere(x) { x = x || {}; const d = whDestOf(x); if (!d || !d.meta) return null; const t = 't' in x ? x.t : hasTrip() ? activeTripObj() : null, out = []; // a draft's place: t null - no night of mine
  const add = (k, c) => { if (c && !out.some(o => distanceKm({ lat: o.c[0], lng: o.c[1] }, { lat: c[0], lng: c[1] }) < 20)) out.push({ k, c }); };
  if (t && !(t.segments || []).length || t && (t.segments || []).some(g => g.dest === d.id)) { const date = x.date || whDays(t, x.id)[0]; add('lodging', whNight(t, date)); }
  add('region', whRegionCenter(d, x.region)); add('dest', whLL(d.meta.center));
  return { clues: out, cc: String(d.meta.country || '').toUpperCase(), dc: whLL(d.meta.center), did: d.id, ...(t ? whDayPts(t, x) : {}) }; }
// points-context (decisions 2026-12-03 · A place known by its context, Q1 (2)): the points of a place's day - the other places of its
// days in the program (not a travel's line) that have a point, and the hotels of that night and of the night before - read by geoLook.
// dayFar: the day may refuse a far candidate only when its ends are known - the hotel of the night before and of that night both have a
// point (a day's drive from one to the other is its spread), no travel on it (a flight or a transfer moves the day), and the place is not
// a hotel (a night's hotel is looked up first, often on the day of a travel)
function whDayPts(t, x) { const ds = x.date ? [x.date] : whDays(t, x.id), out = [], me = String(x.address || ''), add = c => { if (c && !out.some(o => distanceKm({ lat: o[0], lng: o[1] }, { lat: c[0], lng: c[1] }) < 1)) out.push(c); };
  const go = ds.some(dt => (t.travels || []).some(v => v && v.date === dt) || (t.schedule || []).some(s => s && s.date === dt && (s.mode || s.kind === 'flight' || s.kind === 'transfer')));
  let ends = !!ds.length; ds.forEach(dt => { if (!whNight(t, dt) || !whNight(t, isoAdd(dt, -1))) ends = false; });
  ds.forEach(dt => { (t.schedule || []).forEach(s => { if (!s || s.date !== dt || s.placeId == null || s.placeId === x.id || s.mode || s.kind === 'flight' || s.kind === 'transfer') return;
      const q = (t.places || []).find(y => y.id === s.placeId) || POINTS.find(y => y.id === s.placeId); if (q && String(q.address || '') !== me) add(whLL(routeCoordOf(q))); });
    add(whNight(t, dt)); add(whNight(t, isoAdd(dt, -1))); });
  return { day: out, dayFar: ends && out.length > 1 && !go && x.icon !== 'lodging' && !(t.lodging || []).some(l => l && l.placeId === x.id) }; }
// the background pass's chain for a place (points-pass.js; the memories' check, snapAgain): a memory's place reads its snapshot's destination when the destination left the phone
function ptWhere(c) { const p = c.p, t = c.t;
  if (c.w === 'snap') { const sd = (((t.archived || {}).snap || {}).dests || {})[p.dest], d = DESTS[p.dest] || (sd ? { id: p.dest, meta: sd } : null); return d ? placeWhere({ ...p, d, t }) : null; }
  return placeWhere({ ...p, t }); }
// a where, a function that gives one (read when its turn comes), or a bare centre (the chain of one destination, no country)
function whOf(x) { if (typeof x === 'function') { try { x = x(); } catch (e) { x = null; } } if (!x) return null; if (x.clues) return x; const c = whLL(x); return c ? { clues: [{ k: 'dest', c }], cc: '', dc: c, did: null } : null; }
// a draft's place: the draft's destination (not on the phone yet) - its regions' centres from the file, its centre, its country
function draftWhereOf(x) { const dp = x.dp || draftDestById(DRAFT, x.p.dest); return dp && dp.meta ? placeWhere({ ...x.p, d: dp, t: null }) : null; }
function whFirst(W) { return W && W.clues && W.clues[0] || null; }
// a clue's box: the lodging's and the region's around their point; the destination's is the destination's own box (psBox)
function whBox(cl) { if (!cl) return null; if (cl.k === 'dest') return psBox(cl.c); const km = WH_KM[cl.k] || 150, dl = km / 111, dg = km / (111 * Math.max(0.2, Math.cos(cl.c[0] * Math.PI / 180)));
  return { s: cl.c[0] - dl, n: cl.c[0] + dl, w: cl.c[1] - dg, e: cl.c[1] + dg, c: cl.c }; }
// ================= A PLACE'S POINT IS RIGHT OR NONE (points-lookup; decisions 2026-12-02 · Points that find themselves, Q3, Q4, Q8) =================
// The background lookup of a place with no point of its own passes three sources in order, each result checked before it is taken:
// (a) the point the file gives (manualCoord - read by routeCoordOf, never looked up; checked against the search by geoCheckFile),
// (b) the full address anywhere in the destination's country, (c) the name with the address's city and the country, then the name alone
// in the country. A result is taken only when it fits the place (geoFit): its name fits one of the place's names, or the address was
// found to its house number; it lies in the destination's country and, when the address names a city, in that city, its district or
// state; and it is never a city, a state, a region or a country in the place's stead (a road only by its very name) - only a place whose own kind is a town
// may be the town. The chain's clues order the fitting results (the nearest to the first clue first),
// never make a result fit. What fails all three is "not found": a wrong point is worse than none (Q3). Measured on the father's three
// trips: tests/ptmeasure.py.
const GEO_TOWN_ICONS = new Set(['neighborhood', 'city', 'town', 'village']); // a place whose own kind is a town (כרמל, סן סמיון) may be the town
// a result that is an area - a settlement, an administrative unit, a country - or a road: never a place's point in the place's stead
const GEO_AREA_CLS = /^(place:(city|town|village|hamlet|suburb|neighbourhood|quarter|borough|city_block|country|state|province|county|district|municipality|region|locality|area|isolated_dwelling|plot)|boundary:(administrative|political|census|postal_code|statistical)|landuse:residential)$/;
// points-strict: and a ticket office or a company's office - the company the address names ("Itaipu Binacional") is not the dam
const GEO_SIGN_CLS = /^(information:|tourism:information$|amenity:(shelter|bench|parking|parking_entrance|toilets)$|shop:ticket$|office:company$)/; // a board, a sign, a shelter: beside the place, not it
const GEO_ROAD_CLS = /^highway:(?!(services|rest_area|trailhead|viewpoint)$)/; // a road or a stop of the road network - not a rest area or a trailhead
// points-strict 2c (decisions 2026-12-03 · Review of t477-setup, Q1): a road (a promenade, a street, a scenic route) is a place's point only by
// its very name - the result's name or one of its other names is the place's own; never because the place's address lies on it
// the very name taken past the address's city only this near the chain's first clue (the night's lodging, the region, the destination): a
// waterfall of the same name 1,600 km off in the same country is another one (t1246); Rinca Island lies 500 km from the Bali night that
// precedes its day (measured, ptmeasure: 300 km lost it)
const GEO_ONE_KM = 800, GEO_OUT_KM = 100;
// how far a place of each kind may be from another point of the same place (a file's point against the search, the old point): a building
// is small, a park, a lake or a mountain is large (Q4: "far" is beyond the place's kind's distance)
const GEO_KIND_KM = { park: 40, lake: 30, mountain: 20, beach: 4, viewpoint: 8, neighborhood: 6, city: 10, town: 6, village: 4, island: 15 };
function geoKindKm(p) { return Math.max(GEO_KIND_KM[(p && p.icon) || ''] || 2, GEO_LONG_W.test([p && p.foreign, p && p.name].join(' ')) ? GEO_LONG_KM : 0); }
// points-context 3b: a place whose own name says it is kilometres long (a pass, a valley, a canyon, a gorge, a battlefield) - at least GEO_LONG_KM
const GEO_LONG_W = /\b(pass|paso|col|valley|valle|vall[eé]e|canyon|ca[nñ]on|gorge|gorges|garganta|battlefield|schlachtfeld)\b|מעבר הרים|עמק|קניון|ערוץ|שדה הקרב/i, GEO_LONG_KM = 5;
// ---- how a place's point was found, and when it is doubtful (read by the marks, task points-mark) ----
// geoHow(p): 'hand' (picked by hand - "תיקון ידני", a place I added, a point I moved), 'file' (the file's point), 'address' / 'name' (the lookup's
// checked sources), 'old' (the lookup before the checked rules - looked up again once by pointsAgain), '' (no point)
function geoHow(p) { if (!p) return ''; const e = STATE.edits.places[p.id];
  if (p.manualCoord) return p.coordSource === 'תיקון ידני' || p.userAdded || (e && e.data && e.data.manualCoord) ? 'hand' : 'file';
  const v = p.address && GEOCODE_CACHE[p.address]; return v ? v.how || 'old' : ''; }
// geoDoubt(p, all) -> why the point is doubtful, or '': a file's point the search found far from it ("נמצא רחוק מהנקודה שבקובץ"), a looked-up
// point shared by other places with other addresses in the same list ("אותה נקודה כמו N מקומות")
// a file's point the search found beyond the place's kind's distance from it (the search's answer kept under GEO_CHECK + address)
// points-strict 2d (Review of points-kit): also one of two places of the very name (the search found two, apart - San Simeon's two nodes),
// and a point from the open map (its source names OpenStreetMap) whose place the search does not find under its names and address (a guess)
function geoFar(p) { return !!geoFarWhy(p); }
function geoFarWhy(p) { if (p && p.manualCoord && /^\s*doubtful\b/i.test(p.coordSource || '')) return 'ה-\u2068AI\u2069 לא בטוח במקום'; // points-context: the AI's own doubt ("Locations")
  const k = p && p.manualCoord && p.address && GEO_CHECK + p.address; if (!k || !(k in GEOCODE_CACHE)) return ''; const v = GEOCODE_CACHE[k];
  if (!v) return /openstreetmap|\bosm\b/i.test(p.coordSource || '') ? 'לא נמצא בחיפוש' : '';
  return distanceKm(p.manualCoord, v) > Math.max(geoKindKm(p), v.ex || 0) ? 'נמצא רחוק מהנקודה שבקובץ' : v.two ? 'יש שני מקומות בשם הזה' : ''; }
function geoDoubt(p, all) { if (p && p.doubt && !p.manualCoord) return String(p.doubt); // a memory's old point the recheck did not confirm (snapAgain)
  const how = geoHow(p); if (!how || how === 'hand') return '';
  if (how === 'file') return geoFarWhy(p);
  const c = routeCoordOf(p), same = (all || []).filter(q => q !== p && q.address !== p.address && !q.manualCoord && (q => q && distanceKm(c, q) < 0.05)(routeCoordOf(q))).length;
  return same ? `אותה נקודה כמו ${same === 1 ? 'מקום אחד' : same + ' מקומות'}` : ''; }
function geoNotArea(c, a) { return c && (GEO_AREA_CLS.test(c.cls || '') || GEO_ROAD_CLS.test(c.cls || '') && !geoSameName(c.name, String(a || '').split(',')[0])) ? null : c; }
// the place's names: its foreign name, its name, and the address's first part when it names the place (not a house number and its street:
// a number at its start or end; "17-Mile Drive Pacific Grove Gate" names the place)
// a name with another in brackets is both ("Heavenly Lake (Tianchi)": "Heavenly Lake" and "Tianchi")
// points-names: and the place's other names the file gives (altNames - its local name, other spellings; the field of points-kit)
// a name that joins two ("Exploratorium & Wave Organ") whose address names one of them ("Exploratorium, Pier 15, ...") is that one: the
// address says which of the two the point is - never the other one's, 3.8 km away (points-names; measured by the lookup alone, ptmeasure --nofile)
function geoNames(p) { const a0 = String(p.address || '').split(',')[0].trim(), two = x => { const m = String(x || '').match(/^(.+?)\s*\((.+)\)\s*$/); return m ? [x, m[1], m[2]] : [x]; };
  const which = x => { const ps = String(x || '').split(/\s+(?:&|and)\s+/i); return ps.length > 1 && ps.find(y => geoSameName(y, a0)) || x; };
  return [which(p.foreign), which(p.name), /^\d|\b\d+[a-z]?$/i.test(a0) ? '' : a0, ...geoAlt(p)].flatMap(two).map(x => String(x || '').trim()).filter((x, i, a) => x.length >= 3 && a.indexOf(x) === i); }
// the address's parts after its first, without numbers, post codes and the country: the city, the district, the state ("Arizona/Utah" both)
function geoAddrParts(address, ctry) { return String(address || '').split(',').slice(1).flatMap(s => s.split('/')).map(s => psNorm(s)).filter(s => s.length >= 3 && !/^\d/.test(s) && !/\d{4,}/.test(s) && s !== ctry); }
const GEO_GENERIC = new Set(['hotel', 'the', 'and', 'resort', 'spa', 'inn', 'suites', 'lodge', 'temple', 'pura', 'park', 'national', 'state', 'museum', 'lake', 'mount', 'mountain', 'gunung', 'by', 'de', 'of', 'regional', 'provincial']);
// a result of the place's own kind (a hotel for a lodging, a beach for a beach): the name fit allows it one word fewer (below), and it goes
// before a result of another kind ("Kochkor" the village before "Kochkor" the river); a lodging, a lake and a beach are only of their kind
// (not "Issyk-Kul Lake, Kyrgyzstan" the drinking-water tap, not the café "Song-Kol" in Bishkek)
const GEO_KIND_ONLY = new Set(['lodging', 'lake', 'beach']);
const GEO_TOWN_CLS = /^place:(city|town|village|hamlet|suburb|neighbourhood|quarter|locality)$/;
const GEO_KIND_CLS = { neighborhood: GEO_TOWN_CLS, city: GEO_TOWN_CLS, town: GEO_TOWN_CLS, village: GEO_TOWN_CLS, lodging: /^(tourism:(hotel|motel|guest_house|hostel|apartment|chalet|camp_site|alpine_hut)|building:hotel)$/, beach: /^natural:beach$/,
  lake: /^(natural:water|water:lake)$/, mountain: /^natural:(peak|volcano|ridge)$/, park: /^(boundary:(national_park|protected_area)|leisure:(park|nature_reserve))$/ };
// the name fit (Q3): the same name, or the shorter name's own words (not a generic word: hotel, park...) all in the longer one, in any
// order - and more than half of the longer one's own words ("Kuta Beach" is not "Hotel Tribe Bali Kuta Beach"); exactly half when the
// result is of the place's own kind ("Hotel Meruorah" is the lodging "Hotel Meruorah Komodo"; "CF Komodo Hotel" is not: "cf" is not in it).
// The address's city and region are not the place's own words ("Hotel Dunhuang" is not "Metropark Hotel Dunhuang") - skip - unless the
// two names have the very same own words ("Jiuzhaigou National Park" is "Jiuzhaigou"); a word's plural is the word ("Terraces")
function geoNameFit(n, m, same, skip) { const x = psNorm(n), y = psNorm(m); if (x.length < 3 || y.length < 3) return false; if (geoSameName(x, y)) return true;
  const [s, l] = x.length <= y.length ? [x, y] : [y, x], own = geoOwn;
  const a = own(s), b = own(l); if (a.length && a.length === b.length && a.every(w => b.includes(w))) return true;
  const ws = own(s, skip), wl = own(l, skip);
  if (!ws.length || !(` ${l} `.includes(` ${s} `) || ws.every(w => wl.includes(w)))) return false;
  return ws.length * 2 > wl.length || (!!same && ws.length * 2 === wl.length); }
function geoOwn(t, k) { return [...new Set(psNorm(t).split(' ').filter(w => w.length >= 2 && !GEO_GENERIC.has(w) && !(k && k.has(w))).map(w => w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w))]; }
const geoAlt = p => Array.isArray(p && p.altNames) ? p.altNames.filter(n => typeof n === 'string') : [];
// a result's names, each its own part ("Pura Luhur Uluwatu, Pecatu, Bali"), a map's several names apart ("Astana-Karakhoja Tombs;Astana Graveyard");
// all (points-names): with every other name the map gives it (alt: name:*, alt_name, old_name, official_name, int_name, short_name - psAltNames)
function geoResNames(x, all) { return (x.names || []).concat(x.name, all ? x.alt || [] : []).filter(Boolean).flatMap(n => String(n).split(';')).map(n => n.split(',')[0].trim()).filter(Boolean); }
// the very name of the place - written apart or together ("Weijin Tombs" is "Wei-Jin Tombs")
function geoSameName(n, m) { const x = psNorm(n), y = psNorm(m); return x.length >= 3 && (x === y || x.replace(/ /g, '') === y.replace(/ /g, '')); }
function geoSame(x, o, all) { return geoResNames(x, all).some(n => o.names.some(m => geoSameName(n, m))); }
// a result's fit to a place (geoFit): o - { names, own (the place's own names, for a town), town, kind (the place's kind's classes),
// cc, parts, near (no country: the destination's centre and limit), box (the first clue's box), km (the place's kind's distance), list (the results of the search) }
function geoFit(x, o) { if (!x || !x.coord) return '';
  if (o.cc && x.cc !== o.cc) return ''; // the destination's country (a result with no country is not taken)
  if (!o.cc && o.near && distanceKm({ lat: o.near[0], lng: o.near[1] }, x.coord) > o.lim) return ''; // no country known: near the destination only
  const nm = geoResNames(x), area = GEO_AREA_CLS.test(x.cls || ''); // a name's own part ("Pura Luhur Uluwatu, Pecatu, Bali")
  if (GEO_SIGN_CLS.test(x.cls || '')) return ''; // never a sign, a shelter, a ticket office by the place
  // a place of a kind that is never a road (a lake, a mountain, a park, a beach, a lodging, a town) never takes one: a street named for the lake
  const road = GEO_ROAD_CLS.test(x.cls || ''); if (road && (o.kind || o.nr || !geoResNames(x, true).some(n => o.own.some(m => geoSameName(n, m))))) return ''; // a road by its very name only (2c), never by the address on it
  if (area && !(o.town && nm.some(n => o.own.some(m => geoNameFit(n, m))))) return ''; // a town only for a place whose own kind is a town
  const inBox = !!o.box && x.coord.lat >= o.box.s && x.coord.lat <= o.box.n && x.coord.lng >= o.box.w && x.coord.lng <= o.box.e;
  const same = geoSame(x, o), one = same && !(o.list || []).some(y => y !== x && y.coord && geoSame(y, o) && distanceKm(y.coord, x.coord) > o.km)
    && (!o.c || distanceKm({ lat: o.c[0], lng: o.c[1] }, x.coord) <= GEO_ONE_KM); // the very name, no other of it far away, near the chain's first clue
  // the city: when the address names one, the result's city, district or state is it; names in two scripts - within the first clue's box;
  // the very name of the place passes too when no other result of that name lies beyond the place's kind's distance (a temple on the
  // region's border - Prambanan, in Central Java; an island in a park - "Rinca Island, Komodo National Park"; two "Pink Beach" - neither)
  // a result in the address's region alone, while the address names a city it is not in, needs the full name fit - not one word fewer
  // ("International Hotel" in Lanzhou, Gansu, is not the hotel of "..., Zhangye, Gansu"; "Toraja Misiliana" is "Toraja Misiliana Hotel")
  let wide = false, inC = !o.parts.length;
  if (o.parts.length) { const near = psNorm([x.city, x.district, x.sub].filter(Boolean).join(' ')), where = psNorm([near, x.state].filter(Boolean).join(' '));
    const two = HEB_CH.test(where) !== o.parts.some(t => HEB_CH.test(t));
    const city = psNorm(x.city), has = (a, b) => ` ${a} `.includes(` ${b} `); // whole words: "Zhangyelu" is not Zhangye
    // points-strict: an address of several parts (its place, its city, its region) whose last part the result is not in holds it only as
    // its very city or district - a word inside another district is not the address's (the statue "Cristo Redentor" of Jardim Corcovado,
    // São Paulo, is not "..., Corcovado, Rio de Janeiro"), and the very name past all of them (one) only within GEO_OUT_KM of the first
    // clue (a bridge across two prefectures; the statue 366 km off is not)
    const out = (o.last || []).length && o.parts.length > 1 && !!near && !o.last.some(s => has(where, s)), whole = s => s === city || s === psNorm(x.district);
    const inCity = o.parts.some(s => out ? whole(s) : has(near, s) || (city.length >= 3 && has(s, city))), inRegion = !out && o.parts.some(s => has(where, s));
    if (two ? !inBox : !(inCity || inRegion) && !(one && (!out || !!o.c && distanceKm({ lat: o.c[0], lng: o.c[1] }, x.coord) <= GEO_OUT_KM))) return '';
    wide = !two && !inCity && o.parts.length > 1; inC = inCity; }
  if (road) return inC ? 'road' : 'way'; // a road outside the address's city: its middle is taken (geoLook)
  const kind = !!o.kind && o.kind.test(x.cls || '');
  if (!o.only && GEO_KIND_CLS.lodging.test(x.cls || '') && !(same && o.inn)) return ''; // a hotel is a lodging's point only ("Hoover Dam Lodge" is not the dam)
  // points-strict: nor by the very name, unless the place's own name names a lodging (a guest house "Isla Magdalena" is not the island)
  // the name fit reads every name of the result (points-names, Q2 (3): "Song-Kul" is int_name "Soŋ-Köl", "Hoover Dam" old_name "Boulder Dam");
  // its main names alone decide all the rest - the town, the very name past the address's city (one), a hotel - so another name never takes
  // a result outside the address's city or region, and never makes a road, a board, a shelter, a hotel or a town the place's point
  // points-strict: a name that fits by fewer words is not the place when each side has an own word the other lacks (a namesake of another
  // kind: the park "Plaza Salvador Allende" is not the monument "Monumento a Salvador Allende"), nor a hotel that lacks a word the
  // place's branch is named by (GEO_BRANCH - another branch of the chain: "Daiwa Roynet Hotel Hiroshima" is not "... Hiroshima-ekimae"); the result's own place words aside
  const loc = new Set(psNorm([x.city, x.district, x.sub, x.state].join(' ')).split(' ')), inn = GEO_KIND_CLS.lodging.test(x.cls || '');
  const fit = (n, m) => { if (!geoNameFit(n, m, kind && !wide, o.skip)) return false; if (geoSameName(n, m)) return true;
    const a = geoOwn(m, new Set([...(o.skip || []), ...loc])), b = geoOwn(n, loc), miss = a.filter(w => !b.includes(w)); return !(miss.length && (inn && miss.some(w => GEO_BRANCH.has(w)) || b.some(w => !a.includes(w)))); };
  if (!(o.only && !kind) && (same || geoResNames(x, true).some(n => o.names.some(m => fit(n, m))))) return 'name'; // a lodging, a lake, a beach: by its name only of its kind
  // the address found to its house number: the same number on a street the address names
  if (x.hn && x.street && o.hn.includes(psNorm(x.hn)) && ` ${o.addr} `.includes(` ${geoAbbr(x.street)} `)) return 'house';
  return ''; }
// geoLook(address, W, p) -> { lat, lng, how: 'address' | 'name' } or null ("not found"); throws GEO_NO when a service did not answer
async function geoLook(address, W, p) { p = p || {}; const cc = W && W.cc || '', first = whFirst(W), c = (first || {}).c || (W && W.dc) || (curDest() && curDest().meta.center) || null;
  const names = geoNames({ ...p, address }), own = [p.foreign, p.name, ...geoAlt(p)].filter(Boolean), ctry = String(address || '').split(',').pop().trim(), parts = geoAddrParts(address, psNorm(ctry)),
    last = String(address || '').split(',').slice(1).map(t => geoAddrParts(', ' + t, psNorm(ctry))).filter(t => t.length).pop() || [];
  const near = !cc ? (W && W.dc) || (geoCentersNow()[0]) || null : null;
  const o = { ck: p.check && p.manualCoord, nr: !!p.noRoad, last, names, own: own.length ? own : names.slice(0, 1), town: GEO_TOWN_ICONS.has(p.icon), kind: GEO_KIND_CLS[p.icon] || null, only: GEO_KIND_ONLY.has(p.icon), cc, parts, near, c, lim: near ? geoLimitKm(near) : Infinity, box: first ? whBox(first) : null, km: geoKindKm(p),
    skip: new Set(parts.flatMap(t => t.split(' '))), hn: (String(address || '').match(/\b\d+[a-z]?\b/gi) || []).map(psNorm), addr: geoAbbr(address),
    inn: own.some(n => GEO_INN.test(psNorm(n))), day: (W && W.day) || [], dayFar: !!(W && W.dayFar) };
  const ask = async q => { const r = await placeSearch(q, c, { explicit: true, limit: 10, prio: 'bg', skipBusy: true, anywhere: true, cc: cc || undefined, noHe: true, from: c || undefined, byKm: !!c });
    if (r === null) throw GEO_NO; return r; };
  // the fitting results in the search's order (the nearest to the first clue first); one with the very name of the place before the others
  // ("Hoover Dam" before "Home of Hoover Dam"), and of the place's own kind before another kind
  // points-strict: a house found by the full address's number before a result that fits by fewer words of the name (the Meiji shrine
  // at its address, not "Meiji Jingu Garden" the sports ground); a road after a place of the very name; a road outside the address's city
  // (or with no city): the middle of its parts found
  const rank = ([x, f]) => (geoSame(x, o) ? 4 : 0) + (f === 'house' ? 2 : 0) + (o.kind && o.kind.test(x.cls || '') ? 1 : 0) - (f === 'road' || f === 'way' ? 1 : 0);
  // points-context (Q1 (2)): of the fitting results, the one nearest the day's own points (its other places, its nights) goes first among
  // those of one rank; one farther from all of the day than the day's own spread (at least GEO_DAY_KM, a region's size) and the place's
  // kind's distance is doubtful - not taken (a namesake elsewhere in the country); never a looser fit (a check of a file's point: the order only)
  const dd = c => Math.min(...o.day.map(q => distanceKm({ lat: q[0], lng: q[1] }, c))), dl = o.day.length ? geoSpread(o.day) + o.km : 0;
  const take = r => { o.list = r; let fs = r.map(x => [x, geoFit(x, o)]).filter(y => y[1]); if (o.dayFar && !o.ck) fs = fs.filter(y => dd(y[0].coord) <= dl);
    let b = fs.reduce((b, y) => !b || rank(y) > rank(b) || o.day.length && rank(y) === rank(b) && dd(y[0].coord) < dd(b[0].coord) ? y : b, null); if (!b) return null;
    if (b[1] === 'way') { const w = fs.filter(y => y[1] === 'way').map(y => y[0].coord), m = { lat: w.reduce((s, c) => s + c.lat, 0) / w.length, lng: w.reduce((s, c) => s + c.lng, 0) / w.length };
      b = [w.reduce((b, c) => distanceKm(c, m) < distanceKm(b, m) ? c : b)]; return { lat: b[0].lat, lng: b[0].lng }; }
    // 2d: a check of a file's point (o.ck - the point) tells when the search found two places of the very name and of one kind, apart, and the
    // file's point is not by the one it took (beyond half the place's kind's distance) - one of two namesakes (San Simeon's two nodes)
    const sm = fs.filter(y => y[1] !== 'road' && y[1] !== 'way' && geoSame(y[0], o)), h = o.km / 2;
    const two = o.ck && o.ck.lat != null && distanceKm(o.ck, b[0].coord) > h && sm.some(y => sm.some(z => z !== y && z[0].cls === y[0].cls && distanceKm(y[0].coord, z[0].coord) > h));
    const ex = GEO_LONG_CLS.test(b[0].cls || '') && b[0].ext ? distanceKm({ lat: b[0].ext.s, lng: b[0].ext.w }, { lat: b[0].ext.n, lng: b[0].ext.e }) / 2 : 0; // 3b: a place kilometres long
    return { lat: b[0].coord.lat, lng: b[0].coord.lng, ...(two ? { two: 1 } : {}), ...(ex > geoKindKm(p) ? { ex: Math.round(ex * 10) / 10 } : {}) }; };
  // (b) the full address, anywhere in the country
  let hit = address ? take(await ask(address)) : null; if (hit) return { ...hit, how: 'address' };
  // (c) the name with the address's city and the country, then the name alone (in the country)
  const nm = names[0] || '', city = String(address || '').split(',').slice(1).map(s => s.trim()).find(s => s.length >= 3 && !/\d/.test(s) && s !== ctry) || '';
  // points-kit (1a): then each of the place's other names the file gives (altNames - its local name in its own script, other spellings), alone
  // in the country (the search keeps to it and ranks by the first clue); the first GEO_ALT_ASK of them
  const alt = geoAlt(p).map(x => x.trim()).filter(x => x.length >= 2 && x !== nm).slice(0, GEO_ALT_ASK);
  for (const q of [[nm, city, cc ? ctry : ''].filter(Boolean).join(', '), cc ? nm : '', ...alt].filter((q, i, a) => q && q !== address && a.indexOf(q) === i)) {
    hit = take(await ask(q)); if (hit) return { ...hit, how: 'name' }; }
  return null; }
const GEO_ALT_ASK = 5;
const GEO_DAY_KM = 150; // points-context: a day's own spread at least a region's size (WH_KM.region) - a namesake beyond it is not the place
function geoSpread(cs) { let m = 0; cs.forEach((a, i) => cs.slice(i + 1).forEach(b => { m = Math.max(m, distanceKm({ lat: a[0], lng: a[1] }, { lat: b[0], lng: b[1] })); })); return Math.max(m, GEO_DAY_KM); }
// points-context 3b (decisions 2026-12-04 · Review of points-strict and picture-freeze, Q1): a place kilometres long - a pass, a valley, a
// canyon or a gorge, a beach, a battlefield, a glacier, a river - is as far from another point of it as half its map object's extent
const GEO_LONG_CLS = /^(natural:(valley|gorge|canyon|beach|glacier|ridge|cliff|strait)|mountain_pass:yes|historic:battlefield|waterway:(river|canal)|natural:mountain_range)$/;
// the words a chain names a branch by - where in its city it stands ("Daiwa Roynet Hotel Hiroshima-ekimae": in front of the station)
const GEO_BRANCH = new Set(['ekimae', 'eki', 'station', 'airport', 'downtown', 'central', 'center', 'centre', 'city', 'midtown', 'uptown', 'north', 'south', 'east', 'west', 'old', 'harbour', 'harbor', 'port', 'riverside', 'seaside', 'beachfront', 'terminal', 'expo', 'convention']);
// a lodging's own name (a place of another kind named a hotel may be the hotel of its very name - points-strict)
const GEO_INN = /\b(hotel|motel|hostel|hostal|lodge|inn|resort|ryokan|guest ?house|posada|pousada|albergue|auberge|riad|camp)\b/;
// points-strict 2b: a street's common abbreviations and its full words are one (Av. / Avenida / Avenue, St / Street, Rd / Road, Blvd / Boulevard,
// Jl. / Jalan ...), so a house the map has is found by its number - a closed list, whole words only ("st" never Saint: only the street word is written out)
const GEO_ABBR = { avenida: 'av', avenue: 'av', ave: 'av', avda: 'av', street: 'st', road: 'rd', boulevard: 'blvd', bd: 'blvd', drive: 'dr', lane: 'ln', place: 'pl', square: 'sq', highway: 'hwy', jalan: 'jl', jln: 'jl', calle: 'c', rua: 'r', strasse: 'str', piazza: 'p', via: 'v' };
function geoAbbr(t) { return psNorm(t).split(' ').map(w => GEO_ABBR[w] || w).join(' '); }
// ---- Q3: stored points checked again (a row of the migration register: pointsAgain; it took in big-dest-search's geoAgain) ----
// Once: every place on the phone whose point came from the app's lookup before the checked rules (an answer with no `how`) or that it did
// not find - in every trip (a closed one too: its places), every destination - is looked up again, one at a time through the services' own
// queues, each with its own chain; its old answer stays until the new one comes. A point that fails the rules is dropped to "not found" (a wrong point is worse than none);
// one message with the counts; upkeep.pointsAgain and its counts. With the mark set it asks nothing again.
async function pointsAgain() { const u = regRead('upkeep'); if (u.pointsAgain || !MAP_AVAILABLE) return; const todo = [], seen = new Set();
  const take = (p, w) => { if (!p || !p.address || p.manualCoord || p.quiet || seen.has(p.address) || !(p.address in GEOCODE_CACHE)) return; const v = GEOCODE_CACHE[p.address];
    if (v && v.how) return; seen.add(p.address); todo.push({ p, w, old: v }); }; // an answer of the checked rules (how) stays
  Object.values(STATE.trips || {}).forEach(t => (t.places || []).forEach(p => take(p, () => placeWhere({ ...p, t }))));
  Object.values(DESTS).forEach(d => (d.places || []).forEach(p => take(p, () => placeWhere({ ...p, d }))));
  // one at a time, the old answer left in place until the new one comes (the map never loses a point while it waits); no answer - kept as it was
  const n = { of: todo.length, found: 0, fixed: 0, dropped: 0, left: 0 };
  for (const x of todo) { let w = x.w; try { w = w(); } catch (e) { w = null; } const c = await geocodeAddress(x.p.address, w, x.p); if (c === undefined) { n.left++; continue; }
    const o = x.old; GEOCODE_CACHE[x.p.address] = c ? { lat: c.lat, lng: c.lng, at: Date.now(), how: c.how || 'address' } : null; if (c) delete GEO_NONE_AT[x.p.address]; else GEO_NONE_AT[x.p.address] = Date.now();
    if (c && !o) n.found++; else if (c && o && distanceKm(o, c) > geoKindKm(x.p)) n.fixed++; else if (!c && o) n.dropped++; }
  saveGeocodeCache(GEOCODE_CACHE);
  // a place with no answer this time (no network, busy) is asked at the next opening: the mark waits until every one answered
  const u2 = regRead('upkeep'); regWrite('upkeep', { ...u2, pointsAgain: n.left ? '' : APP_VERSION, pointsAgainOf: (u2.pointsAgainOf || 0) + n.of - n.left, pointsAgainFound: (u2.pointsAgainFound || 0) + n.found, pointsAgainFixed: (u2.pointsAgainFixed || 0) + n.fixed, pointsAgainDropped: (u2.pointsAgainDropped || 0) + n.dropped });
  const msg = pointsAgainText(n); if (msg) { showToast(msg); redrawSoon(); } return n; }
function pointsAgainText(n) { const t = [n.fixed && `${n.fixed} תוקנו`, n.found && `${n.found} נמצאו`, n.dropped && `${n.dropped} הוסרו כי לא אומתו`].filter(Boolean); return t.length ? 'בדקנו שוב את המיקומים: ' + t.join(SEP) : ''; }
migRun('pointsAgain', () => { setTimeout(() => { pointsAgain().catch(e => errNote('pointsAgain', e)); }, 4000); }); // after the opening's own lookups have started
