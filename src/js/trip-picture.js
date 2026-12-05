// ================= 4.43.0 + 4.44.0: THE TRIP PICTURE, ARRANGED BY ME (cl-memento-pick) =================
// Spec 26–27.10.2026: an automatic picture is only a starting point - a trip picture you want to send has to be perfect, so
// the user decides what is in it. A ready style (preset) sets only the defaults; every manual change is kept as its own layer
// on top (td.pic.ov), so switching styles never loses arranging ("✋ N שינויים שלך" lists them, each with ↺).
// - Kinds: 🗺️ route = a skeleton of cities (or stays) in arrival order with the real way between them (✈️ arc, road line),
//   plus the significant points I choose; 🏙️ city = the hotel is part of the picture, no movement route, the points matter.
// - Every point has a level: גדול / בינוני / קטן / בחוץ. Defaults: highlight or ★ = big, ❤️ = medium, 👍 = small, the rest out.
// - Candidates: every place of the trip's destinations (visited ← planned ← the rest), cities and stays, and "＋ נקודה" for
//   the picture only. Names as in the app, a "שם" switch per point, text edited for the picture only, Hebrew/English.
// - Points that would overlap are spread apart (with a thin line to the true spot), never merged by themselves: every point
//   is meant to get its picture. Merging is manual, and a merged marker shows what it is made of.
// - 4.44.0: a small image per point - of that very place (my photo, or Wikipedia when it has one), cropped in the app, one
//   look for the whole picture (real or drawn); the illustrated version with Claude keeps my arrangement locked.
// - The frame is made of blocks I switch on and off (title band, up to 4 numbers, highlights, collection, bottom line), or
//   no frame at all (the map from edge to edge).
const PIC_LV = ['L', 'M', 'S', 'out'];
const PIC_LV_HE = { L: 'גדול', M: 'בינוני', S: 'קטן', out: 'בחוץ' };
const PIC_PRESETS = {
  route: [['cities', 'ערים ומסלול', 'location_city'], ['stays', 'לינות ומסלול', 'hotel'], ['full', 'המסע המלא', 'route']], // 10.15.0 (design-review Q14): line icons
  city: [['hotel', 'הלינה והמקומות', 'hotel'], ['places', 'רק המקומות', 'location_on']],
};
const PIC_NUMS = { days: ['ימים', 'days'], dests: ['מדינות', 'countries'], cities: ['ערים', 'cities'], km: ['ק״מ', 'km'], flights: ['טיסות', 'flights'], places: ['מקומות ש' + TX.visited, 'places visited'], loved: ['❤️ אהבנו', '❤️ loved'], walk: ['ק״מ ברגל (משוער)', 'km on foot (est.)'], ride: RIDE_LABEL }; // ride-km (Q2): "(משוער)" / "(est.)" added when estimated (picNumLabel)
const PIC_NUM_MAX = 4;
// diet-groups (11.62.0): PIC_FS, the full-screen view's state, is in photos.js (main)
var PIC_ED = null;                // the editor: { id, tab, q, outOpen, all (candidates incl. every destination place) }
var PIC_CROP = null;              // the crop dialog
const PIC_SRC_SESSION = new Map(); // `${trip}|${key}` -> dataURL of my own photo, kept for re-cropping while the app is open
// a token's light value (the first :root rule - tokens.css), for drawings that leave the page (the trip picture is drawn light, in dark mode too)
const TOKEN_LIGHT = {};
function tokenLight(name, dflt) { if (name in TOKEN_LIGHT) return TOKEN_LIGHT[name] || dflt; let v = '';
  try { for (const sh of document.styleSheets) { for (const r of sh.cssRules || []) { if (r.selectorText === ':root' && r.style) { v = r.style.getPropertyValue(name).trim(); if (v) break; } } if (v) break; } } catch (e) {}
  TOKEN_LIGHT[name] = /^#[0-9a-f]{3,8}$/i.test(v) ? v : ''; return TOKEN_LIGHT[name] || dflt; }
function picOf(id) { const td = STATE.tripData[id] || {}; return td.pic || {}; }
// one change of the arrangement: copy, change, save, redraw, with undo (standard: every change gets the undo toast)
// undo-history (Q5): the quick taps of the arrangement (style, frame, a level - `quiet`) are ordinary rows; a burst of them is one
// row - its toast waits until the taps stop (the standard's grouping rule). Any other change of the picture closes the burst first.
const PIC_BURST = { t: 0, labels: [], ms: 1200 };
function picBurstEnd() { if (!PIC_BURST.t) return; clearTimeout(PIC_BURST.t); PIC_BURST.t = 0; const L = PIC_BURST.labels; PIC_BURST.labels = [];
  const u = [...new Set(L)]; showUndoToast(L.length === 1 ? L[0] : `${L.length} שינויים בתמונת הטיול: ${u.slice(-3).join(SEP)}`); }
sysOn(document, 'visibilitychange', () => { if (document.hidden) picBurstEnd(); }); undoBefore(picBurstEnd); // the app may close in the background: the row is written now
function picChange(id, label, fn, quiet) {
  const td = tdOf(id), before = JSON.stringify(td.pic || {}), p = JSON.parse(before); fn(p);
  if (JSON.stringify(p) === before) return; if (!quiet) picBurstEnd(); if (before === '{}') p.pathNew = 1; // tl-paths (Q4): a picture first arranged from 11.48.0 takes the new defaults
  td.pic = p; tdSave(id); picRedraw(id);
  if (!quiet) { showUndoToast(label); return; }
  clearTimeout(PIC_BURST.t); PIC_BURST.labels.push(label); PIC_BURST.t = setTimeout(picBurstEnd, PIC_BURST.ms);
}
function picOv(p) { p.ov = p.ov || {}; p.ov.pts = p.ov.pts || {}; p.ov.frame = p.ov.frame || {}; return p.ov; }
function picPtOv(p, key) { const o = picOv(p).pts; return (o[key] = o[key] || {}); }
function picCleanPt(p, key) { const o = picOv(p).pts; if (o[key] && !Object.keys(o[key]).filter(k => k !== 'snap').length) delete o[key]; }
const picClean = s => String(s || '').replace(/\s*\(.*$/, '').trim();
// the foreign (Latin) name: the name itself when it has no Hebrew, else the first part of the address when that is Latin
function picForeign(p) { const f = String((p && p.foreign) || '').trim(); if (f && !HEB_CH.test(f)) return f; // kit-fixes (item 4): the place's own local name first
  const n = picClean(p && p.name); if (n && !HEB_CH.test(n)) return n;
  const a = String((p && p.address) || '').split(',')[0].trim(); return a && !HEB_CH.test(a) && a.length < 48 ? a : ''; }
function picKind(id, D) { const p = picOf(id), v = MEMO_VIEW[id] || {}; return p.kind || (v.shape === 'city' ? 'city' : v.shape ? 'route' : (D.auto === 'city' ? 'city' : 'route')); }
function picPreset(id, kind) { const p = picOf(id), list = PIC_PRESETS[kind].map(x => x[0]); return list.includes((p.presets || {})[kind]) ? p.presets[kind] : list[0]; }
function picOrient(id, D, kind) { const p = picOf(id), v = MEMO_VIEW[id] || {}; return p.orient || v.orient || (kind === 'city' ? 'port' : (D.spread > 2500 ? 'land' : 'port')); }
// cities: the stays in arrival order, grouped by the region of the hotel (or by distance when there is none)
function picCities(D) {
  const M = D.M, snapD = (M.snap && M.snap.dests) || {}, regs = d => (snapD[d] && snapD[d].regions) || ((DESTS[d] || {}).meta || {}).regions || [];
  const out = [], seq = [];
  D.stops.forEach((st, i) => { const lod = M.stops[i], p = lod && lod.p, reg = p && p.region ? (regs(p.dest).find(r => r.id === p.region) || {}).name : '';
    let g = out.find(x => reg ? x.reg === reg : (!x.reg && kmBetween(x.c, st.c) < 25)); // 11.21.4 (backup-ids, Q2): the group's key is of the form (idFix - as the door and the once pass convert a stored key of a name)
    if (!g) { g = { key: idFix('c:' + (reg || picClean(st.name)).slice(0, 40), null, 'key'), reg, name: reg || '', c: st.c, nights: 0, first: i, dest: st.dest, stays: [] }; out.push(g); }
    g.nights += st.nights; g.stays.push(i); if (seq[seq.length - 1] !== g) seq.push(g); });
  // a city without a region: the destination's name when it is its only city, else the hotel's address city or name
  out.forEach(g => { if (g.name) return; const same = out.filter(x => x.dest === g.dest);
    const st = D.stops[g.first], lod = M.stops[g.first], addr = String((lod && lod.p && lod.p.address) || '').split(',').map(s => s.trim()).filter(Boolean);
    g.name = same.length === 1 ? String(st.city || '').replace(/\s*\(.*$/, '') : (addr.length > 2 ? addr[addr.length - 2] : picClean(st.name)); });
  return { cities: out, seq };
}
// every candidate of the picture. full=true adds every place of the trip's destinations (for the editor's list)
function picCands(id, D, full) {
  const M = D.M, rate = M.td.rating || {}, vis = new Set(M.td.visited || []), hi = new Set((M.td.highlights || []).map(h => h.placeId).filter(x => x != null));
  const planned = new Set(); Object.values(M.td.itinerary || {}).forEach(d => DAY_SLOTS.forEach(s => ((d || {})[s] || []).forEach(x => { if (typeof x === 'number') planned.add(x); })));
  const hotelIds = new Set(M.stops.map(s => s.p.id)), out = [], seen = new Set();
  const add = (p, src) => { if (!p || seen.has(p.id) || hotelIds.has(p.id)) return; const c = snapCoord(p); if (!c) return; seen.add(p.id);
    const rt = (rate[p.id] || {}).r || ''; out.push({ key: 'p:' + p.id, type: 'place', p, name: picClean(placeLabel(p, M.t)), foreign: picForeign(p), c, icon: p.icon, rt, hl: hi.has(p.id), star: !!p.key,
      visited: vis.has(p.id), planned: planned.has(p.id), dest: p.dest, src }); };
  (M.places || []).forEach(p => add(p, 'trip'));
  const pov = picOv(JSON.parse(JSON.stringify(picOf(id)))).pts;
  Object.entries(pov).forEach(([k, o]) => { if (k.startsWith('p:') && o.snap && !seen.has(Number(k.slice(2)))) add({ ...o.snap, id: Number(k.slice(2)) }, 'kept'); });
  if (full) destPlacesRead(M.dests).forEach(q => add(snapPlace(q), 'dest')); // A8: read, never borrowed, no hidden errors
  const { cities, seq } = picCities(D);
  cities.forEach(g => out.push({ key: g.key, type: 'city', name: g.name, foreign: '', c: g.c, icon: 'city', nights: g.nights, order: seq.indexOf(g) + 1, g }));
  D.stops.forEach((st, i) => { const lod = M.stops[i]; if (!lod) return; out.push({ key: 'h:' + (lod.l.id || lod.p.id), type: 'hotel', p: lod.p, name: picClean(st.name), foreign: picForeign(lod.p), c: st.c, icon: 'lodging', nights: st.nights, order: i + 1, from: st.from }); });
  (picOf(id).extra || []).filter(x => x && llOk({ lat: x.lat, lng: x.lng })).forEach(x => out.push({ key: x.key, type: x.city ? 'city' : 'extra', name: x.name, foreign: x.foreign || '', c: { lat: x.lat, lng: x.lng }, icon: x.city ? 'city' : 'pin', extra: true, city: !!x.city })); // bad-coords (B1): an added point of the wrong shape is not drawn
  return out;
}
// the level a preset gives a candidate (before my changes)
function picDefaultLv(x, kind, preset, D) {
  if (x.type === 'extra') return 'M';
  if (x.type === 'city') { if (x.extra) return kind === 'route' ? 'M' : 'out'; return kind === 'route' && preset !== 'stays' ? 'M' : 'out'; }
  if (x.type === 'hotel') { if (kind === 'city') return preset === 'hotel' && picInMain(x, D) ? 'M' : 'out'; return preset === 'stays' ? 'M' : preset === 'full' ? 'S' : 'out'; }
  if (x.hl) return 'L'; if (!x.visited) return 'out'; // only where we were - a ★ we didn't reach stays out until I bring it in
  if (x.star) return 'L'; if (x.rt === 'love') return 'M'; if (x.rt === 'like') return 'S';
  if (preset === 'full' && x.visited && x.rt !== 'dislike') return 'S';
  return 'out';
}
// a hotel belongs to a city picture only when it is near the visited places
function picInMain(x, D) { if (!D.visited.length) return true; return D.visited.some(p => { const c = snapCoord(p); return c && kmBetween(c, x.c) < 40; }); }
// the resolved picture: kind, preset, orientation, language, look, points with their effective level/label/text/image, frame
function picModel(id, D) {
  D = D || mementoData(id); if (!D) return null;
  const P = picOf(id), kind = picKind(id, D), preset = picPreset(id, kind), orient = picOrient(id, D, kind), lang = P.lang === 'en' ? 'en' : 'he', look = P.look === 'drawn' ? 'drawn' : 'real';
  const ov = (P.ov && P.ov.pts) || {}, imgs = P.img || {};
  const pts = picCands(id, D, false).map(x => { const o = ov[x.key] || {}, def = picDefaultLv(x, kind, preset, D), lv = PIC_LV.includes(o.lv) ? o.lv : def;
    const defLabel = lv === 'L' ? true : lv === 'M' ? 'auto' : false, label = typeof o.label === 'boolean' ? o.label : defLabel, forced = o.label === true;
    const auto = lang === 'en' ? (x.foreign || x.name) : x.name, text = o.text != null && String(o.text).trim() ? String(o.text) : auto;
    return { ...x, def, lv, label, forced, text, auto, dx: +o.dx || 0, dy: +o.dy || 0, img: picImgOf(id, x.key, imgs[x.key], x) }; });
  const merges = (P.merges || []).map(g => g.filter(k => pts.some(x => x.key === k && x.lv !== 'out'))).filter(g => g.length > 1);
  return { id, D, P, kind, preset, orient, lang, look, pts, merges, frame: picFrame(id, D, kind, P) };
}
// the image a point shows: my choice (own / wiki / none) or, by default, Wikipedia's when one was found
// legal-credits (Q8): a Wikipedia picture carries its Commons facts (cr: author, licence) from the kept row; one whose licence turned out not free
// is not shown. legal-server (11.41.0; review of legal-credits Q1, finding 1): one with no facts yet (kept before 11.40.0, no network, a failed
// ask) is "no picture" too - in the picture and so in its PNG, PDF and print - until picWikiFill brings them (picWikiKick asks), then it comes back
function picImgOf(id, key, o, x) { o = o || {}; if (o.src === 'none') return null; const v = MEMO.get(`pimg:${id}:${key}`); if (!v) return null;
  if (o.src === 'own') return { key, url: v, src: 'own', cr: null };
  const w = x ? picWikiVal(picWikiCK(x)) : undefined; if (!w || !w.cr) return null; // never a Wikipedia picture without its author and licence
  return { key, url: v, src: 'wiki', cr: w.cr }; }
// the photos' credit: "Photos: Wikimedia Commons - <author> (<licence>), cropped; …" - each picture once, in the order of the markers
// legal-server (finding 5): a file with no author's name is named by its file page's short address (<lang>.wikipedia.org/wiki/File:…), never
// "unknown author"; a picture without its facts never reaches here (picImgOf) and is never written
// trip-picture-credits (C15; decisions 2026-11-24 · Review of the legal-review-2 report, Q7): with the look that turns the photos into drawings
// (look: drawn - the app's PIC_DRAW_FILTER, or the AI's illustrated version) each photo is said to be adapted ("בעיבוד"), not only cropped
function picPhotoCredit(marks, en, adapted) { const seen = new Set(), items = [], how = adapted ? (en ? ', adapted' : ', בעיבוד') : (en ? ', cropped' : ', חתוכה');
  marks.forEach(q => { const im = q.img; if (!im || im.src !== 'wiki' || !im.cr || !im.cr.lic) return; const c = im.cr, who = c.a || picFilePage(c.fp), t = `${who} (${c.lic})`; if (!who || seen.has(t)) return; seen.add(t); items.push(t + how); });
  if (!items.length) return ''; const lics = picLicAddrs(marks); return `${en ? 'Photos' : 'תמונות'}: Wikimedia Commons - ${items.join('; ')}${lics ? `; ${en ? 'licences' : 'רישיונות'}: ${lics}` : ''}`; }
// legal-credits-2 (C16): each licence's address printed once beside its authors - a PNG or a print has no link (CC BY-SA 3.0 §4(a) asks its URI),
// the scheme dropped ("creativecommons.org/licenses/by-sa/3.0"); a licence with no known address is named only
function picLicAddrs(marks) { const seen = new Set(); marks.forEach(q => { const c = q.img && q.img.src === 'wiki' && q.img.cr; if (!c || !c.lic || !/^https?:\/\//.test(c.lu || '')) return;
  const u = c.lu.replace(/^https?:\/\//, '').replace(/\/(deed\.[\w-]+|legalcode(\.[\w-]+)?)?\/?$/, ''); if (u) seen.add(u); }); return [...seen].join(SEP); }
function picFilePage(fp) { try { const u = new URL(fp); return u.host + decodeURIComponent(u.pathname); } catch (e) { return ''; } }
// a credit too long for one line, cut at its "; " and spaces into lines of about `cap` letters
function picWrap(t, cap) { const out = []; let cur = ''; String(t).split(/(?<=\u00A0· )/).flatMap(c => c.replace(/\u00A0· $/, '').length > cap ? c.split(/(?<=; )|(?<= )/) : [c]).forEach(w => { /* nav-short-page (G136): a credit (between SEPs) stays on one line when it fits one */ if (cur && (cur + w).length > cap) { out.push(cur.trimEnd()); cur = ''; } cur += w; }); if (cur.trim()) out.push(cur.trimEnd()); return out; }
// ---- the frame: blocks I switch on and off ----
function picFrameDefaults(D, kind) {
  // ride-km (Q3): "ק״מ בנסיעות" checked by default only in a route picture - in the place of "ערים" (four numbers at most); offered, unchecked, in a city one
  const nums = kind === 'city' ? ['days', 'places', 'loved', 'walk'] : ['days', D.dests.length > 1 ? 'dests' : 'places', D.ride && D.ride.km ? 'ride' : 'cities', 'km'];
  return { none: false, small: 'small', band: true, title: '', sub: '', dates: true, flags: true, nums, hl: true, col: true, elev: true, foot: true, path: kind === 'city' };
}
// tl-paths (Q4): "המסלול שהלכנו" - on by default in a city picture, off in a route one. A picture saved before 11.48.0 (td.pic with settings and
// no pathNew) drew the path in both kinds: it keeps that look (on) until its kind or this switch is changed (both set pathNew - picChange)
function picFrame(id, D, kind, P) { P = P || picOf(id); const fo = (P.ov || {}).frame || {}, f = { ...picFrameDefaults(D, kind), ...fo };
  if (typeof fo.path !== 'boolean' && picPathOld(P)) f.path = true;
  // nav-short-page (G137): one rule for the numbers - a chosen number the picture cannot show now (not offered: picNumOffered) is not counted,
  // not drawn and takes no place of the limit; it stays chosen (numsAll, saved) and comes back with its number
  f.numsAll = (f.nums || []).filter(k => PIC_NUMS[k]); f.nums = f.numsAll.filter(k => picNumOffered(k, D, kind)).slice(0, PIC_NUM_MAX); return f; }
// the numbers a picture of this trip and kind can show: "ק״מ ברגל" in a city picture, "מדינות" with more than one, "ק״מ בנסיעות" when there is any (ride-km Q3)
function picNumOffered(k, D, kind) { return (k !== 'walk' || kind === 'city') && (k !== 'dests' || D.dests.length > 1) && (k !== 'ride' || !!(D.ride && D.ride.km > 0)); }
function picPathOld(P) { return !!P && !P.pathNew && Object.keys(P).length > 0; }
function picNumVal(k, D, M2) {
  const flights = travelsOf(D.t).filter(x => x.mode === 'flight').length, love = Object.values(D.rate).filter(r => r.r === 'love').length;
  return { days: D.days, dests: D.dests.length, cities: M2.cityCount, km: D.totalKm, flights, places: D.visited.length, loved: love, walk: D.walk, ride: D.ride ? D.ride.km : 0 }[k];
}
function picNumLabel(k, D, en) { const l = PIC_NUMS[k][en ? 1 : 0]; return k === 'ride' && D.ride && D.ride.est ? l + (en ? ' (est.)' : ' (משוער)') : l; }
// what changed by hand, for "✋ N שינויים שלך": one line per change, each with its own ↺
function picChanges(id) {
  const P = picOf(id), D = mementoData(id); if (!D) return [];
  const cands = picCands(id, D, false), nm = k => { const x = cands.find(c => c.key === k); return x ? x.name : ((((P.ov || {}).pts || {})[k] || {}).snap || {}).name || k; };
  const out = [], pts = ((P.ov || {}).pts) || {};
  Object.entries(pts).forEach(([k, o]) => {
    if (o.lv) out.push({ kind: 'pt', k, f: 'lv', text: `${nm(k)}${SEP}${PIC_LV_HE[o.lv]}` });
    if (typeof o.label === 'boolean') out.push({ kind: 'pt', k, f: 'label', text: `${nm(k)}${SEP}שם ${o.label ? 'מוצג' : 'מוסתר'}` });
    if (o.text != null && String(o.text).trim()) out.push({ kind: 'pt', k, f: 'text', text: `${nm(k)}${SEP}השם בתמונה: "${String(o.text).slice(0, 30)}"` });
    if (o.dx || o.dy) out.push({ kind: 'pt', k, f: 'move', text: `${nm(k)}${SEP}הוזז` });
  });
  Object.entries(P.img || {}).forEach(([k, o]) => { if (o && o.src) out.push({ kind: 'img', k, text: `${nm(k)}${SEP}תמונה: ${{ own: 'שלי', wiki: 'ויקיפדיה', none: 'בלי' }[o.src] || o.src}${o.crop ? ' (חיתוך)' : ''}` }); });
  (P.merges || []).forEach((g, i) => out.push({ kind: 'merge', i, text: `איחוד: ${g.map(nm).join(' + ')}` }));
  (P.extra || []).forEach(x => out.push({ kind: 'extra', k: x.key, text: `＋ ${x.city ? 'עיר' : 'מיקום'}: ${x.name}` }));
  const fr = (P.ov || {}).frame || {}, FL = { none: 'בלי מסגרת', small: 'כותרת בלי מסגרת', band: 'פס הכותרת', title: 'כותרת', sub: 'כותרת משנה', dates: 'תאריכים', flags: 'דגלים', nums: 'מספרים', hl: 'רגעי השיא', col: 'מונה האוסף', elev: 'פרופיל הגובה', foot: 'שורה תחתונה', path: 'המסלול שהלכנו' };
  Object.keys(fr).forEach(k => out.push({ kind: 'frame', k, text: `מסגרת${SEP}${FL[k] || k}` }));
  return out;
}
function picUndoOne(p, ch) {
  if (ch.kind === 'pt') { const o = picPtOv(p, ch.k); if (ch.f === 'move') { delete o.dx; delete o.dy; } else delete o[ch.f]; picCleanPt(p, ch.k); }
  if (ch.kind === 'img') { if (p.img) delete p.img[ch.k]; }
  if (ch.kind === 'merge') p.merges = (p.merges || []).filter((g, i) => i !== ch.i);
  if (ch.kind === 'extra') { p.extra = (p.extra || []).filter(x => x.key !== ch.k); if (p.ov && p.ov.pts) delete p.ov.pts[ch.k]; if (p.img) delete p.img[ch.k]; p.merges = (p.merges || []).map(g => g.filter(k => k !== ch.k)).filter(g => g.length > 1); }
  if (ch.kind === 'frame' && p.ov && p.ov.frame) delete p.ov.frame[ch.k];
}
