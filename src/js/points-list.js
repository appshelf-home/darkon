// ================= THE ONE LIST OF PLACES NOT ON THE MAP (points-mark; decisions 2026-12-02 · Points that find themselves, Q5 d) =================
// The AI group (loaded on demand: its actions - every door's pm.list / pts.list - bring it; the closing and the services' window reach pmOpen
// through viaGroup): the list's rows by scope, the sheet, the fixes ("לאשר", search, pick on the map), "העתקה" and "לתקן עם AI". The marks it
// lists are the main script's (js/not-on-map.js: pmRows, pmHere, pmN, pmText).
// the one list's rows by its scope: 'trip:<id>' (a trip's or a memory's places, by days), '*' (every trip, destination and memory - the ring,
// settings), a destination's id (its "N בלי מיקום" line), 'p:<id>' (one place - its tag), 'draft' (the draft's places); fix - fixed here
function pmList(sc) { const ro = !inTrip() || !!activeTripObj().archived, here = p => !ro && POINTS.some(q => q === p), m = /^(trip|p|close):(.+)$/.exec(sc || ''), off = rs => rs.map(x => ({ p: x.p, m: { k: x.fix ? 'miss' : 'wait', why: x.why }, d: x.g, fix: here(x.p) }));
  if (sc === 'draft') return { t: 'הטיוטה', rows: (DRAFT ? draftOffMap(DRAFT) : []).map(x => ({ p: x.p, key: x.key, m: { k: x.fix ? 'miss' : 'wait', why: x.why } })).concat(DRAFT ? draftDoubt(DRAFT).map(x => ({ p: x.p, key: x.key, m: { k: 'doubt', why: geoFarWhy(x.p) || 'נמצא רחוק מהנקודה שבקובץ' } })) : []) };
  if (m && m[1] === 'p') { const p = POINTS.find(q => String(q.id) === m[2]), x = p && pmHere().get(p.id); return { t: p ? placeLabel(p) : '', rows: x ? [{ p, m: x, fix: here(p) }] : [] }; }
  if (m && m[1] === 'close') return { t: String((STATE.trips[m[2]] || {}).name || '').split(' · ')[0], rows: off(DIAG.rows ? DIAG.rows('trip:' + m[2]) : []) }; // the closing's "לתקן עכשיו": the places its memory keeps
  if (m) { const t = STATE.trips[m[2]], mem = pmSnap(m[2]) && !OLD_COPY ? m[2] : ''; // points-memory-fix: a memory's places are fixed here too, into its snapshot
    return { t: t ? String(t.name).split(' · ')[0] : '', mem, rows: pmRows(m[2]).map(x => ({ ...x, fix: !!mem || (m[2] === STATE.activeTrip && here(x.p)) })) }; }
  if (sc === '*') return { t: 'בכל הטיולים, היעדים והזיכרונות', rows: off(DIAG.rows ? DIAG.rows('*') : []) };
  return { t: (DESTS[sc] || { meta: {} }).meta.name || '', rows: off([].concat(...Object.values(placesOffMap(sc)))) }; }
const PML = { sc: '', mem: '' }; // the open list's scope (its redraw after a fix, its bar's actions); mem - the memory whose snapshot it fixes
function pmOpen(sc) { layerNote(pmOpen, arguments); PML.sc = sc; const L = pmList(sc); PML.mem = L.mem || ''; const tx = pmText(pmN(L.rows), sc === 'draft'), all = pmClear(L.rows); let g = null;
  const rows = L.rows.map(x => { const B = `<button type="button" class="btn-outline pm-b" data-act="pm.do" data-v="${escH(String(x.p.id))}"`, cs = x.fix ? pmCands(x.p) : [];
    return `${(x.d || '') !== g ? `<h4 class="pm-g">${escH((g = x.d || '') || 'לא בתכנון')}</h4>` : ''}<div class="pm-row"><span class="pm-tx"${pmGoable(x) ? ` data-act="pm.go" data-v="${escH(String(x.p.id))}" role="button" tabindex="0"` : ''}><b>${escH(placeLabel(x.p) || x.p.name || '')}</b><small>${escH(pmWhy(x))}</small></span>${x.fix ? `<span class="brow tight">${x.m.k === 'doubt' ? `${B} data-do="ok">לאשר</button>` : ''}${B} data-do="find">חיפוש</button>${B} data-do="pick">על המפה</button>${B} data-do="link">${msi('link', { size: 18 })} הדבקה מגוגל מפות</button></span>${pmLinkHTML(x.p)}` : ''}${cs.length ? pmCandsHTML(x.p, cs) : ''}</div>`; }).join('');
  document.getElementById('sheet').innerHTML = `${fmHead(TX.offMapT + ' ' + tipI('pm.doubt'))}${(DIAG.line && DIAG.line()) || ''}<p class="sh-hint">${L.t ? escH(L.t) + SEP : ''}${L.rows.length ? tx : 'כל המקומות על המפה ✓'}</p><div class="pm-list">${rows}</div>
    ${L.rows.length ? `<div class="brow sheet-actions sheet-save-bar"><button type="button" class="btn-sec" data-act="pm.copy">${msi('content_copy', { size: 18 })} העתקה</button>${all.length ? `<button type="button" class="btn-sec" data-act="pm.all">${msi('done_all', { size: 18 })} אישור כולם (${all.length})</button>` : ''}<button type="button" class="btn-nav" data-act="pm.ai">${TX.claude.fix}</button></div>` : ''}`;
  showSheetBackdrop('pmOpen'); pmMaps(); }
// ---- the row's tap (marks-fixes, item 5; decisions 2026-12-05 · The row's tap in the one list, Q1) ----
// a tap on a row's own words (not its buttons, not a candidate's "זה המקום") goes to the place: with a point (a "לבדיקה") the list steps away
// and the map opens on it with its card, as a pin's tap; with no point its card on the places screen, on its day (a destination's place: all
// the days). A draft's row: the draft's own map or list, the same way; a memory's: the memory's map. The step is a layer of its own ('pmGo'):
// "חזרה" brings the list back as it was - its scope and its scroll; another screen chosen meanwhile (every layer closed) leaves it closed.
function pmGoable(x) { const m = /^trip:(.+)$/.exec(PML.sc); return !!(PML.mem || PML.sc === 'draft' || (m && STATE.trips[m[1]]) || POINTS.some(q => String(q.id) === String(x.p.id))); }
act('pm.go', c => { const sc = PML.sc, mem = PML.mem, x = pmList(sc).rows.find(r => String(r.p.id) === c.v); if (!x || !pmGoable(x)) return 'quiet';
  const box = document.getElementById('sheet'), y = box ? box.scrollTop : 0, tab = activeTab, m = /^trip:(.+)$/.exec(sc), tid = mem || (m ? m[1] : STATE.activeTrip);
  closeSheet(); showToast(null);
  if (sc === 'draft') pmGoDraft(x); else if (mem) pmGoMem(mem, x.p); else pmGoTrip(tid, x);
  layerPush('pmGo', 'mode', fp => { const mine = WIN_STACK.some(e => e.key === 'pmGo'); layerDone('pmGo', fp); if (!mine) return; // closed with every layer (another screen): stays closed
    if (activeTab !== tab && !SCREEN_TABS.has(tab) && !SCREEN_TABS.has(activeTab)) goTab(tab); // the screen it was opened on
    pmOpen(sc); const b = document.getElementById('sheet'); if (b) requestAnimationFrame(() => { b.scrollTop = y; }); });
  return 'quiet'; });
// a trip's place: the trip opened first when the list was another trip's (its line on the trips screen)
function pmGoTrip(tid, x) { if (STATE.trips[tid] && tid !== STATE.activeTrip && !STATE.trips[tid].archived) switchTrip(tid, true, () => 'all');
  const p = POINTS.find(q => String(q.id) === String(x.p.id)); if (!p) return; const c = routeCoordOf(p);
  if (c) { resetFilter(); goTab('map'); setTimeout(() => { const id = Object.keys(MAPS).find(k => /^mapView/.test(k)), M = id && MAPS[id]; if (!M) return;
    try { M.map.setView([c.lat, c.lng], Math.max(M.map.getZoom(), 16), { animate: false }); } catch (e) {} showMapCard(id, null, p); }, 350); return; }
  const r = x.i != null ? x : pmRows(STATE.activeTrip).find(q => String(q.p.id) === String(p.id)) || {}, di = isFinite(r.i) && r.i < 1e9 ? TRIP_DAYS[r.i] : null; resetFilter(); FP.days = di ? { from: di.key, to: di.key } : null; goTab('all');
  setTimeout(() => { const el = [...document.querySelectorAll('#main [data-ref]')].find(e => { const r = refOf(e), o = r && r.obj, q = o && (o.place || o.p || o); return q && String(q.id) === String(p.id); });
    if (el) pmFlash(el); }, 350); }
function pmFlash(el) { reveal(el); el.classList.add('arr-flash'); setTimeout(() => el.classList.remove('arr-flash'), 1300); } // the card it found, as a plan's arrival
// a draft's place: its map on the point with its card, else its list on its card
function pmGoDraft(x) { if (!DRAFT) return; const it = draftItems(DRAFT).find(i => i.key === x.key) || draftItems(DRAFT).find(i => String(i.p.id) === String(x.p.id)); if (!it) return;
  const c = it.p.manualCoord && llOk(it.p.manualCoord) ? it.p.manualCoord : null; setViewMode('draft', c ? 'map' : 'list');
  if (c) { draftView.sel = it.key; draftView.view = { key: DRAFT.at, c: [c.lat, c.lng], z: 16 }; } render();
  if (!c) setTimeout(() => { const el = document.querySelector(`[data-drinfo="${CSS.escape(it.key)}"]`), card = el && el.closest('.mc-card'); if (card) pmFlash(card); }, 350); }
// a memory's place: the memory's map on its point, with its card (a place with no point: the map as it is)
function pmGoMem(id, p) { if (activeTab === 'memory' && memoryTrip === id) render(); else switchTrip(id, true); /* a memory's trip: its screen, switchTrip's own way */ setTimeout(() => viaGroup('memories', 'memFocus', id, p.id), 450); }
act('pm.list', c => { showToast(null); pmOpen(c.v || '*'); return 'quiet'; });
act('pts.list', () => { showToast(null); pmOpen('*'); return 'quiet'; }); // the pass's ring and its end message's "›" (js/points-pass.js): every trip, destination and memory
// a fix: "לאשר" (the point becomes mine - sure), "חיפוש" (the place's editor: the one place search), "על המפה" (the full-screen picker)
// a memory's place (points-memory-fix): "חיפוש" is the picker's own search, opened on the place's name (a snapshot has no editor)
// points-link-row: "הדבקה מגוגל מפות" opens the row's own paste field; "על המפה" opens on the place's day (pmAt)
act('pm.do', c => { const p = pmPlace(c.v), d = c.el.dataset.do; if (!p) return 'quiet'; const at = PML.mem ? snapCoord(p) : routeCoordOf(p);
  if (d === 'ok') pmSet(p, at, 'אושר: ');
  else if (d === 'link') { const b = document.querySelector(`#sheet .pm-link[data-v="${CSS.escape(c.v)}"]`); if (b) { b.hidden = !b.hidden; if (!b.hidden) reveal(b); } }
  else if (d === 'find' && !PML.mem) openPlaceEd({ id: p.id });
  else { const A = pmAt(p, at); leafThen(() => { openPick({ how: 'btn', has: !!at, start: A.start, zoom: A.zoom, ret: null /* no form to keep across Google Maps */, q: d === 'find' ? p.foreign || p.name || '' : '', onPick: r => pmSet(p, r.coord, 'המיקום נקבע: ') }); pmPickDay(A); }); }
  return 'quiet'; });
// the row's place: the open trip's (POINTS), or the memory's snapshot place the list shows
function pmPlace(v) { return PML.mem ? ((pmSnap(PML.mem) || {}).places || []).find(q => q && String(q.id) === v) : POINTS.find(q => String(q.id) === v); }
const pmSnap = id => { const t = STATE.trips[id]; return t && t.archived && t.archived.snap; };
// where the picker opens for a place with no point: its destination's centre, else (a memory) the first point of its snapshot
function pmStart(p) { const d = DESTS[p.dest] || (!PML.mem && curDest()), s = PML.mem && pmSnap(PML.mem), q = s && [].concat(s.places || [], s.all || []).map(x => x && snapCoord(x)).find(Boolean);
  return (d && d.meta.center) || q || (curDest() || { meta: {} }).meta.center || [31.78, 35.22]; }
// the point set by hand on the place's own home (a trip's place, a place I added, my edit of a destination's place): a fix anywhere clears the mark everywhere
// (many: "אישור כולם" - every point set first, then one save, one undo row and one message)
// (lk, points-link-row: a Google link read in the row - { url, gid } kept on the place, with its point or without one)
function pmSet(p, c, w, many, lk) { const ll = llOk(c) && { lat: +c.lat.toFixed(6), lng: +c.lng.toFixed(6) }; if (!ll && !lk) return;
  if (PML.mem) pmSnapSet(PML.mem, p.id, ll, lk); else { const e = STATE.edits.places[p.id], r = { kind: p.tripOnly ? 'trip' : e && e.op === 'add' ? 'add' : 'dest', id: p.id, tid: STATE.activeTrip };
    if (ll) { sgSetMine(r, 'manualCoord', ll); if (r.kind !== 'trip') sgSetMine(r, 'coordSource', 'תיקון ידני'); } if (lk) { sgSetMine(r, 'mapsUrl', lk.url); if (lk.gid) sgSetMine(r, 'gid', lk.gid); } } if (many) return;
  if (!PML.mem) { saveDests(); refreshLayers(); } persist(); showUndoToast(w + placeLabel(p)); pmAgain(); redrawSoon(); }
// after a fix, the open list drawn again - or closed when the fix left it empty, its toast staying (marks-fixes, G203)
function pmAgain() { const t = layerTop(); if (!t || t.key !== 'pmOpen') return; if (pmList(PML.sc).rows.length) pmOpen(PML.sc); else closeSheet(); }
// points-memory-fix (decisions 2026-12-05 · Review of `place-review`, Q3; E3.3): a memory's place fixed by hand - its point written into the
// snapshot (its places and key places by the place's id, and its copy of the destinations' places, snap.all, when the place is there too),
// final: "תיקון ידני" (manualCoord) - the background pass, the memories' recheck and the gate never ask for it again; nothing else changes
function pmSnapSet(id, pid, ll, lk) { const s = pmSnap(id), me = q => q && String(q.id) === String(pid); if (!s) return;
  if (lk) pmSnapLink(s, me, lk); if (!ll) return;
  [].concat(s.places || [], s.keys || []).filter(me).forEach(q => { q.coord = { ...ll }; q.manualCoord = { ...ll }; q.coordSource = 'תיקון ידני'; q.how = 'hand'; delete q.doubt; delete q.cand; });
  (s.all || []).filter(me).forEach(q => { q.coord = { ...ll }; }); }
// ---- a Google link and the map from the row (points-link-row; decisions 2026-12-05 · Review of `place-review`, Q3; F3 task 5, E3.4-5) ----
// "הדבקה מגוגל מפות" in the row: the link read as the editor reads it (the short link opened by the server function, the place's name and
// address found in the open map - psFindByText, by the place's own context): a found place is set by hand (final); a place the open map lacks
// takes the point the link writes (!3d…!4d…, @…), set by hand as the editor has since 11.20.0 (marks-fixes, item 6; decisions 2026-12-05 ·
// Review of `points-link-row`, Q1); a link that writes none keeps the link and Google's id on the place, which stays without a point -
// "מקושר לגוגל · בלי נקודה" - and "על המפה" opens on the link's street or city. Bare coordinates typed are the user's own.
function pmLinkHTML(p) { // the field by the form building blocks (fmArea - t820)
  return `<div class="pm-link" data-v="${escH(String(p.id))}" hidden>${fmArea({ rows: 2, placeholder: 'הדביקו כאן קישור למקום מגוגל מפות', dir: 'auto' })}<button type="button" class="btn-nav" data-act="pm.link" data-v="${escH(String(p.id))}">קריאת הקישור</button><small class="ps-line"></small></div>`; }
const pmLinked = p => !!(p && (gidOf(p) || (p.mapsUrl && !/\/maps\/search\//.test(p.mapsUrl)))); // a search link (an AI's "query=") names no place
// the row's words: a place kept with its Google link and no point says so
function pmWhy(x) { return !pmLinked(x.p) ? x.m.why : x.m.k === 'miss' ? 'מקושר לגוגל' + SEP + 'בלי נקודה' : x.m.why + SEP + 'מקושר לגוגל'; }
function pmSnapLink(s, me, lk) { [].concat(s.places || [], s.keys || []).filter(me).forEach(q => { q.mapsUrl = lk.url; if (lk.gid) q.gid = lk.gid; }); }
function pmWhere(p) { try { return PML.mem ? ptWhere({ w: 'snap', t: STATE.trips[PML.mem], p }) : placeWhere({ ...p, t: activeTripObj() }); } catch (e) { return null; } }
// -> null (no link), { own } (coordinates typed), else { name, lk: { url, gid }, found (a place of the open map) | view (where to look) }
async function pmReadLink(text, W, stage) { const r = parseMapsLink(text); if (!r) return null; if (!r.url) return r.coord ? { own: r.coord } : null;
  let u = r.url, un = false; if (r.short) { const l = await psExpand(u); if (l) u = l; else un = true; } // a short link not opened: no address known - no search by the name alone (never another branch)
  const tx = un ? null : psLinkText(u), name = (tx && tx.name) || r.name || ''; if (tx && stage) stage();
  const f = tx ? await psFindByText(tx, W) : null;
  const at = !(f && f.coord) && ((un ? null : parseMapsLink(u)) || r).coord; // marks-fixes (6): the point the link itself writes, when the open map lacks the place - as the editor takes it
  return { name, lk: { url: psKeepUrl({ gid: psGid(u), name, url: un ? r.url : u }), gid: gidNew(gidFromUrl(u), 'user') }, found: f && f.coord ? f : null, at: at || null, view: (f && f.view) || null }; }
const PM_VIEW = {}; // a linked place's street or city, where "על המפה" opens (this session)
act('pm.link', async c => { const p = pmPlace(c.v), box = document.querySelector(`#sheet .pm-link[data-v="${CSS.escape(c.v)}"]`); if (!p || !box) return 'quiet';
  const t = box.querySelector('textarea').value, ln = box.querySelector('.ps-line'), mem = PML.mem; ln.innerHTML = waitLineHTML('קוראים את הקישור');
  const r = await pmReadLink(t, pmWhere(p), () => { ln.innerHTML = waitLineHTML('מחפשים את המקום'); });
  if (PML.mem !== mem) return 'quiet'; ln.textContent = ''; // another list opened meanwhile: its rows are another snapshot's
  if (!r) { showToast('לא זיהיתי קישור'); return 'quiet'; }
  if (r.own) pmSet(p, r.own, 'המיקום נקבע: ');
  else if (r.found) pmSet(p, r.found.coord, 'נמצא לפי הקישור: ', 0, r.lk);
  else if (r.at) pmSet(p, r.at, 'המיקום נקבע לפי הקישור: ', 0, r.lk);
  else { if (r.view) PM_VIEW[p.id] = r.view; pmSet(p, null, 'הקישור נשמר, בלי נקודה: ', 0, r.lk); }
  return 'quiet'; });
// where the picker opens: the place's point; else the link's street or city; else its day's places (the context its lookup used - the other
// places of its days with a sure point and that night's hotels), fitted; else its area (the night's hotel, its region), else the destination
function pmAt(p, at) { if (at) return { start: at, zoom: 16, day: pmDay(p) }; const v = PM_VIEW[p.id]; if (v) return { start: [v.lat, v.lng], zoom: v.z || 15, day: pmDay(p) };
  const day = pmDay(p); if (day.length) return { start: day[0], zoom: 15, day, fit: 1 };
  const cl = PML.mem ? null : whFirst(pmWhere(p)); if (cl && cl.k !== 'dest') return { start: cl.c, zoom: cl.k === 'lodging' ? 14 : 11, day };
  return { start: pmStart(p), zoom: 12, day }; }
function pmDay(p) { try { return PML.mem ? [] : whDayPts(activeTripObj(), p).day || []; } catch (e) { return []; } } // a memory's snapshot keeps no days
// the day's places on the picker - grey dots under its pin, the map fitted on them when the place has no point
function pmPickDay(A) { const m = FS_PICK && FS_PICK.map; if (!m || !A.day.length) return;
  A.day.forEach(d => L.circleMarker(d, { radius: 6, weight: 2, color: '#fff', fillColor: '#757575', fillOpacity: 1, interactive: false }).addTo(m));
  if (A.fit && A.day.length > 1) m.fitBounds(A.day, { padding: [56, 56], maxZoom: 15, animate: false }); }
// ---- the candidates in the row (points-candidates; decisions 2026-12-05 · Review of `place-review`, Q3; F3 task 3, E3.1-2) ----
// A "לבדיקה" or "בלי מיקום" row that can be fixed here shows up to three candidates its lookup scored (the gate's - js/place-where.js gateCand -
// kept with the point, or with its "not found" in GEO_NONE_CAND): name, kind, distance from its day (or its area, or the destination), on a
// small map with the day's places; "זה המקום" places one as a hand fix (final - never looked up again). A row with no candidate shows none.
function pmCands(p) { const a = p && p.address, v = a && GEOCODE_CACHE[a], c = !a || p.manualCoord ? null : (v ? v.gate && v.cand : a in GEOCODE_CACHE ? GEO_NONE_CAND[a] : null) || p.cand; // p.cand: a memory's, kept in its snapshot (ptSnapSync)
  return (Array.isArray(c) ? c : []).filter(llOk).slice(0, 3); }
// "אישור כולם": the marked rows (fixable here) whose one candidate is clear - the scorer alone places it and there is no rival (gateJoin's clear)
function pmClear(rows) { return rows.filter(x => x.fix && x.m.k === 'doubt' && (v => v && v.gate && v.clear && pmCands(x.p).length === 1)(x.p.address && GEOCODE_CACHE[x.p.address])); }
const PM_KIND = [[/museum|gallery/, 'מוזיאון'], [/restaurant|fast_food|food_court/, 'מסעדה'], [/cafe|bakery|ice_cream/, 'בית קפה'], [/:bar|pub|nightclub|biergarten/, 'בר'],
  [/hotel|hostel|guest_house|motel|apartment|chalet|camp_site|alpine_hut|resort/, 'לינה'], [/place_of_worship|church|cathedral|chapel|mosque|temple|shrine|monastery/, 'מקום תפילה'],
  [/castle|fort|palace/, 'ארמון או מבצר'], [/ruins|archaeological/, 'אתר עתיק'], [/memorial|monument|artwork|statue/, 'פסל או אנדרטה'], [/historic/, 'אתר היסטורי'], [/viewpoint/, 'תצפית'],
  [/peak|volcano|hill|ridge|mountain/, 'הר'], [/zoo|aquarium|theme_park/, 'אטרקציה'], [/park|garden|nature_reserve|protected_area/, 'פארק'], [/beach/, 'חוף'], [/waterfall/, 'מפל'], [/river|canal|stream/, 'נהר'], [/water|lake|reservoir/, 'מים'],
  [/marketplace|mall|shop:|retail/, 'קניות'], [/station|railway|halt/, 'תחנה'], [/aerodrome/, 'שדה תעופה'], [/theatre|arts_centre|cinema/, 'תרבות'],
  [/highway:|square/, 'רחוב'], [/attraction|tourism:/, 'אטרקציה']];
function pmKind(k) { k = String(k || ''); return psAreaKind(k, k.split(':')[1]) || (PM_KIND.find(([re]) => re.test(k)) || [])[1] || ''; }
const PM_FROM = { day: 'מהיום', area: 'מהאזור', dest: 'ממרכז היעד' };
function pmCandsHTML(p, cs) {
  return `<div class="pm-cands"><div class="pm-map" data-v="${escH(String(p.id))}" aria-hidden="true"></div>${cs.map((c, i) => `<div class="pm-cand"><span class="pm-n">${i + 1}</span><span class="pm-tx"><b class="t-wrap">${escH(c.n || 'מקום במפה')}</b><small>${escH([pmKind(c.k), isFinite(c.d) && c.w ? fmtKm(c.d) + ' ' + (PM_FROM[c.w] || '') : ''].filter(Boolean).join(SEP))}</small></span><button type="button" class="btn-outline pm-b" data-act="pm.pick" data-v="${escH(String(p.id))}" data-i="${i.toFixed(0)}">זה המקום</button></div>`).join('')}</div>`; }
// the small maps: each drawn when its row comes into view (a long list draws only what is seen); the candidates numbered, the day's places as dots
function pmMaps() { const box = document.getElementById('sheet'), io = window.IntersectionObserver && new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); pmMap(e.target); } }), { root: null });
  box.querySelectorAll('.pm-map').forEach(el => io ? io.observe(el) : pmMap(el)); }
function pmMap(el) { if (!el.isConnected || el._map) return; const p = pmPlace(el.dataset.v), cs = p ? pmCands(p) : []; if (!cs.length || !leafGate(el, () => pmMap(el))) return;
  let day = []; try { if (!PML.mem) day = whDayPts(activeTripObj(), p).day || []; } catch (e) {} // a memory's snapshot keeps no days
  const m = el._map = mapTool(el, { leaflet: { dragging: false, touchZoom: false, scrollWheelZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false, tap: false } }), pts = cs.map(c => [c.lat, c.lng]).concat(day);
  day.forEach(d => L.circleMarker(d, { radius: 4, weight: 1, color: '#fff', fillColor: '#757575', fillOpacity: 1, interactive: false }).addTo(m));
  cs.forEach((c, i) => L.marker([c.lat, c.lng], { interactive: false, icon: L.divIcon({ className: 'pm-pin', html: String(i + 1), iconSize: [22, 22] }) }).addTo(m));
  if (pts.length > 1) m.fitBounds(pts, { paddingTopLeft: [18, 18], paddingBottomRight: [18, 34], maxZoom: 16 }); else m.setView(pts[0], 15); }
act('pm.pick', c => { const p = pmPlace(c.v), x = p && pmCands(p)[+c.el.dataset.i]; if (x) pmSet(p, x, 'המיקום נקבע: '); return 'quiet'; });
act('pm.all', () => { const xs = pmClear(pmList(PML.sc).rows); if (!xs.length) return 'quiet';
  return askSure({ ic: 'done_all', title: xs.length === 1 ? 'לקבוע את המקום?' : `לקבוע ${xs.length} מקומות?`, fill: true, ok: 'אישור כולם',
    text: `כל אחד במקום היחיד שנמצא לו:<br>${xs.map(x => `${escH(placeLabel(x.p) || x.p.name || '')} ← ${escH(pmCands(x.p)[0].n || 'מקום במפה')}`).join('<br>')}` }, () => {
    xs.forEach(x => pmSet(x.p, pmCands(x.p)[0], '', 1)); saveDests(); refreshLayers(); persist();
    showUndoToast(xs.length === 1 ? 'המיקום נקבע: ' + placeLabel(xs[0].p) : `נקבעו ${xs.length} מקומות`); pmAgain(); redrawSoon(); }); });
// "לתקן עם AI": the door that fits - the draft's round, a trip's own update, a destination's, else the open trip's or the destination on screen;
// the places not found go in its file by themselves (unlocated)
act('pm.ai', () => { const sc = PML.sc, m = /^(?:trip|close):(.+)$/.exec(sc), did = !m && !/^(p:|\*|draft)/.test(sc) && sc;
  if (sc === 'draft') viaGroup('ai', 'openRoundSheet'); else if (m) viaGroup('management', 'openTripFile', m[1], 'improve'); else if (did) viaGroup('management', 'openDestFile', did, 'improve');
  else if (inTrip()) viaGroup('management', 'openTripFile', STATE.activeTrip, 'improve'); else if (curDest()) viaGroup('management', 'openDestFile', curDest().id, 'improve'); return 'quiet'; });
act('pm.copy', () => { const L = pmList(PML.sc), dn = p => (DESTS[p.dest] && DESTS[p.dest].meta.name) || '';
  copyWithFallback('שם | כתובת | יעד | סיבה\n' + L.rows.map(x => [x.p.name, x.p.address || '', dn(x.p), x.m.why].join(' | ')).join('\n'), 'הועתק'); });
// ---- the memories' old points checked once (points-names; decisions 2026-12-03 · Review of points-background, Q2) - the check of the register's
// row snapAgain, which points-pass.js starts (its rule and snapOld there); here for the main script's room ----
const SNAP_SAME_KM = 0.05; // the same point: within 50 m; any other sure answer is a different one and replaces the old lookup's
function snapAgainRun() { snapAgain().catch(e => errNote('snapAgain', e)); }
async function snapAgain() { const u = regRead('upkeep'); if (u.snapAgain || !MAP_AVAILABLE || OLD_COPY) return; const todo = [], asked = {};
  Object.values(STATE.trips || {}).forEach(t => { const s = t && t.archived && t.archived.snap; if (s) [].concat(s.places || [], s.keys || []).forEach(p => { if (snapOld(p)) todo.push({ t, p }); }); });
  const n = { of: todo.length, fixed: 0, doubt: 0, kept: 0, left: 0 }, row = new Set(), quiet = new Set();
  for (const x of todo) { const a = x.p.address; let c = GEOCODE_CACHE[a];
    if (!(a in GEOCODE_CACHE) || (c && !c.how)) {
      if (!(a in asked)) { let w = null; try { w = ptWhere({ w: 'snap', t: x.t, p: x.p }); } catch (e) {} const r = asked[a] = await geocodeAddress(a, w, x.p);
        if (r !== undefined) { GEOCODE_CACHE[a] = geoKeep(r); if (r) delete GEO_NONE_AT[a]; else GEO_NONE_AT[a] = Date.now(); } }
      if (asked[a] === undefined) { n.left++; continue; } c = GEOCODE_CACHE[a]; }
    const p = x.p, k = hKey(['t', x.t.id]);
    if (!c) { p.how = 'old'; p.doubt = 'לא אומת בבדיקה החוזרת'; n.doubt++; row.add(k); }
    else if (distanceKm(c, p.coord) > SNAP_SAME_KM) { p.coord = { lat: c.lat, lng: c.lng }; p.how = c.how; n.fixed++; row.add(k); }
    else { p.how = c.how; n.kept++; quiet.add(k); } }
  saveGeocodeCache(GEOCODE_CACHE); const u2 = regRead('upkeep');
  regWrite('upkeep', { ...u2, snapAgain: n.left ? '' : APP_VERSION, snapAgainOf: (u2.snapAgainOf || 0) + n.of - n.left, snapAgainFixed: (u2.snapAgainFixed || 0) + n.fixed, snapAgainDoubt: (u2.snapAgainDoubt || 0) + n.doubt });
  if (!row.size && !quiet.size) return n;
  persist(true); try { hAbsorb([...quiet].filter(k => !row.has(k))); } catch (e) {} // a point only confirmed: the app's own finding, no row
  if (row.size) showUndoToast(snapAgainText(n)); redrawSoon(); return n; }
function snapAgainText(n) { return 'בדקנו שוב את המיקומים בזיכרונות: ' + [n.fixed && `${n.fixed} תוקנו`, n.doubt && `${n.doubt} לבדיקה`].filter(Boolean).join(SEP); }
