// ================= THE ONE LIST OF PLACES NOT ON THE MAP (points-mark; decisions 2026-12-02 · Points that find themselves, Q5 d) =================
// The AI group (loaded on demand: its actions - every door's pm.list / pts.list - bring it; the closing and the services' window reach pmOpen
// through viaGroup): the list's rows by scope, the sheet, the fixes ("לאשר", search, pick on the map), "העתקה" and "לתקן עם AI". The marks it
// lists are the main script's (js/not-on-map.js: pmRows, pmHere, pmN, pmText).
// the one list's rows by its scope: 'trip:<id>' (a trip's or a memory's places, by days), '*' (every trip, destination and memory - the ring,
// settings), a destination's id (its "N בלי מיקום" line), 'p:<id>' (one place - its tag), 'draft' (the draft's places); fix - fixed here
function pmList(sc) { const ro = !inTrip() || !!activeTripObj().archived, here = p => !ro && POINTS.some(q => q === p), m = /^(trip|p|close):(.+)$/.exec(sc || ''), off = rs => rs.map(x => ({ p: x.p, m: { k: x.fix ? 'miss' : 'wait', why: x.why }, d: x.g, fix: here(x.p) }));
  if (sc === 'draft') return { t: 'הטיוטה', rows: (DRAFT ? draftOffMap(DRAFT) : []).map(x => ({ p: x.p, m: { k: x.fix ? 'miss' : 'wait', why: x.why } })).concat(DRAFT ? draftDoubt(DRAFT).map(x => ({ p: x.p, m: { k: 'doubt', why: 'נמצא רחוק מהנקודה שבקובץ' } })) : []) };
  if (m && m[1] === 'p') { const p = POINTS.find(q => String(q.id) === m[2]), x = p && pmHere().get(p.id); return { t: p ? placeLabel(p) : '', rows: x ? [{ p, m: x, fix: here(p) }] : [] }; }
  if (m && m[1] === 'close') return { t: String((STATE.trips[m[2]] || {}).name || '').split(' · ')[0], rows: off(DIAG.rows ? DIAG.rows('trip:' + m[2]) : []) }; // the closing's "לתקן עכשיו": the places its memory keeps
  if (m) { const t = STATE.trips[m[2]]; return { t: t ? String(t.name).split(' · ')[0] : '', rows: pmRows(m[2]).map(x => ({ ...x, fix: m[2] === STATE.activeTrip && here(x.p) })) }; }
  if (sc === '*') return { t: 'בכל הטיולים, היעדים והזיכרונות', rows: off(DIAG.rows ? DIAG.rows('*') : []) };
  return { t: (DESTS[sc] || { meta: {} }).meta.name || '', rows: off([].concat(...Object.values(placesOffMap(sc)))) }; }
const PML = { sc: '' }; // the open list's scope (its redraw after a fix, its bar's actions)
function pmOpen(sc) { layerNote(pmOpen, arguments); PML.sc = sc; const L = pmList(sc), tx = pmText(pmN(L.rows)); let g = null;
  const rows = L.rows.map(x => { const B = `<button type="button" class="btn-outline pm-b" data-act="pm.do" data-v="${escH(String(x.p.id))}"`;
    return `${(x.d || '') !== g ? `<h4 class="pm-g">${escH((g = x.d || '') || 'לא בתכנון')}</h4>` : ''}<div class="pm-row"><span class="pm-tx"><b>${escH(placeLabel(x.p) || x.p.name || '')}</b><small>${escH(x.m.why)}</small></span>${x.fix ? `<span class="brow tight">${x.m.k === 'doubt' ? `${B} data-do="ok">לאשר</button>` : ''}${B} data-do="find">חיפוש</button>${B} data-do="pick">על המפה</button></span>` : ''}</div>`; }).join('');
  document.getElementById('sheet').innerHTML = `${fmHead(TX.offMapT + ' ' + tipI('pm.doubt'))}${(DIAG.line && DIAG.line()) || ''}<p class="sh-hint">${L.t ? escH(L.t) + SEP : ''}${L.rows.length ? tx : 'כל המקומות על המפה ✓'}</p><div class="pm-list">${rows}</div>
    ${L.rows.length ? `<div class="brow sheet-actions sheet-save-bar"><button type="button" class="btn-sec" data-act="pm.copy">${msi('content_copy', { size: 18 })} העתקה</button><button type="button" class="btn-nav" data-act="pm.ai">${TX.claude.fix}</button></div>` : ''}`;
  showSheetBackdrop('pmOpen'); }
act('pm.list', c => { showToast(null); pmOpen(c.v || '*'); return 'quiet'; });
act('pts.list', () => { showToast(null); pmOpen('*'); return 'quiet'; }); // the pass's ring and its end message's "›" (js/points-pass.js): every trip, destination and memory
// a fix: "לאשר" (the point becomes mine - sure), "חיפוש" (the place's editor: the one place search), "על המפה" (the full-screen picker)
act('pm.do', c => { const p = POINTS.find(q => String(q.id) === c.v), d = c.el.dataset.do; if (!p) return 'quiet'; const at = routeCoordOf(p);
  if (d === 'ok') pmSet(p, at, 'אושר: ');
  else if (d === 'find') openPlaceEd({ id: p.id });
  else openPick({ how: 'btn', has: !!at, start: at || (DESTS[p.dest] || curDest()).meta.center, zoom: at ? 16 : 12, ret: null /* no form to keep across Google Maps */, onPick: r => pmSet(p, r.coord, 'המיקום נקבע: ') });
  return 'quiet'; });
// the point set by hand on the place's own home (a trip's place, a place I added, my edit of a destination's place): a fix anywhere clears the mark everywhere
function pmSet(p, c, w) { if (!llOk(c)) return; const e = STATE.edits.places[p.id], r = { kind: p.tripOnly ? 'trip' : e && e.op === 'add' ? 'add' : 'dest', id: p.id, tid: STATE.activeTrip };
  sgSetMine(r, 'manualCoord', { lat: +c.lat.toFixed(6), lng: +c.lng.toFixed(6) }); if (r.kind !== 'trip') sgSetMine(r, 'coordSource', 'תיקון ידני');
  saveDests(); refreshLayers(); persist(); showUndoToast(w + placeLabel(p)); const t = layerTop(); if (t && t.key === 'pmOpen') pmOpen(PML.sc); redrawSoon(); }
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
        if (r !== undefined) { GEOCODE_CACHE[a] = r ? { lat: r.lat, lng: r.lng, at: Date.now(), how: r.how || 'address' } : null; if (r) delete GEO_NONE_AT[a]; else GEO_NONE_AT[a] = Date.now(); } }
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
