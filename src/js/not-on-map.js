// 7.1.0 (ש11): "🩺 מקומות שלא על המפה" in settings - since points-mark a door to the one list (pmOpen), never a second list
function geocodeDiagnosticHTML() {
  if (!MAP_AVAILABLE) return '';
  return `<div><p>מקומות שלא על המפה, או שהמיקום שלהם לבדיקה, ולמה - ברשימה אחת עם התיקונים.</p><div class="brow"><button type="button" class="btn-nav" id="diagBtn" data-act="pm.list" data-v="*">${msi('monitor_heart', { size: 18 })} לרשימה</button></div></div>`;
}
// 7.1.0 (cl-services-impl-plan, ה8): the one list of places that are not on the map - per destination, each with its reason and
// an id relative to its package (portableRef: "@dest:localId", a trip's own place keeps its id). "🩺 מקומות שלא על המפה" reads
// it here; the files for Claude (stage 10) read the same function. fix: a content matter (not found by the address / no address
// and no location); otherwise it only waits for the service (not checked yet, the server did not answer, busy).
function placesOffMap(destId) { const t = activeTripObj() || {}, out = {};
  POINTS.filter(p => !p.planOnly && !p.travel && !(destId && p.dest !== destId)).forEach(p => { const w = offMapWhy(p); if (w) (out[p.dest || ''] = out[p.dest || ''] || []).push({ p, ref: portableRef(p.id, t), ...w }); });
  return out; }
// the judgment for one place (one rule for 🩺, the files and the round)
function offMapWhy(p) { if (p.manualCoord && isFinite(p.manualCoord.lat)) return null;
  if (!p.address) return { why: 'בלי כתובת ובלי מיקום', fix: true };
  if (!(p.address in GEOCODE_CACHE)) return { why: (SVC.gaveUp.geocode || new Set()).has(p.address) ? 'השרת לא ענה, ננסה בפתיחה הבאה' : svcSuffix('geocode', 0) || 'עוד לא נבדק', fix: false };
  if (!GEOCODE_CACHE[p.address]) return { why: 'לא נמצא לפי הכתובת', fix: true };
  return null; }
// 11.14.0 (phone-round-1-fixes P4, decisions 2026-11-14 G3): what a place's window says of a location it does not have yet - by the
// same reasons as offMapWhy: while its lookup waits or runs, a muted "מחפשים מיקום…" with no offer to fix; without network the
// service's own "ממתין לרשת"; the server gave up this time - its reason, muted; only after the lookup really found nothing (or
// there is nothing to look up) the warning with the edit. k: 'search' | 'net' | 'gave' | 'miss' | 'none' | '' (has a location)
function geoLocState(p, has) { if (has) return { k: '' };
  if (!p.address) return { k: 'none', html: warnIc() + ' בלי כתובת ובלי מיקום (עריכה לתיקון)' };
  if (p.address in GEOCODE_CACHE) return GEOCODE_CACHE[p.address] ? { k: '' } : { k: 'miss', html: warnIc() + ' לא נמצא (עריכה לתיקון)' };
  const wait = t => `<span class="net-wait geo-wait">${t}</span>`, sfx = svcSuffix('geocode', 0);
  if (sfx === SVC_WAIT_NET) return { k: 'net', html: wait(msiT('cloud_off', SVC_WAIT_NET, { size: 16 })) };
  if ((SVC.gaveUp.geocode || new Set()).has(p.address) || sfx === 'לא זמין היום') return { k: 'gave', html: wait(sfx === 'לא זמין היום' ? 'השירות לא זמין היום, ננסה מחר' : 'השרת לא ענה, ננסה בפתיחה הבאה') };
  return { k: 'search', html: wait('מחפשים מיקום…') }; }
// the window redraws once the lookup it waits for answers (one hook per window at a time; a lookup that answers at once - no network,
// given up - leaves a state that asks for no hook, so it never loops)
function geoLocHook(c, p) { if (c._geoHook || !p.address) return; c._geoHook = true;
  queueGeocode(p.address, () => { c._geoHook = false; const t = layerTop(); if (t && t.cand === c) winRedraw(); }, c.geoCenter || undefined, p); }
// 10 (ה8): the same list for a trip that is not open (its places as they are in the file) and for a draft
function placesOffMapIn(t) { if (STATE.activeTrip === t.id) return [].concat(...Object.values(placesOffMap()));
  const out = [], add = (p, ref, dest) => { const w = offMapWhy(p); if (w) out.push({ p, ref, dest, ...w }); };
  tripDests(t).forEach(did => { const d = DESTS[did]; (d ? d.places : []).forEach(p => add(p, '@' + did + ':' + p.id, did)); });
  (t.places || []).concat(t.archived ? snapGonePlaces(t) : []).forEach(p => add(p, p.id, p.dest)); return out; } // ai-update-door: a memory's places gone from their destination too (its file carries them)
// points-kit (3): the draft's file points checked against the search, as an open trip's are (geoCheckFile) - in the background, after the
// places with no point; the line at the draft's top counts the doubtful ones (pmDraftHTML): an answer that makes one doubtful draws the draft
// again (once for answers close together), while it is on screen
function draftCheckFiles(all) { if (!MAP_AVAILABLE) return; all.forEach(x => { const p = x.p; if (!p.manualCoord || !p.address || p.quiet || p.coordSource === 'תיקון ידני' || (GEO_CHECK + p.address) in GEOCODE_CACHE) return;
  queueGeocode(GEO_CHECK + p.address, () => { if (!DRAFT || !geoFar(p)) return; clearTimeout(PM_C.dr);
    PM_C.dr = setTimeout(() => { if (DRAFT && document.querySelector('#main .draft-sum')) viaGroup('ai', 'renderDraftScreen'); }, 400); }, () => draftWhereOf(x), p, true); }); }
// points-kit (3): a draft's places whose file point the search found far from it - "לבדיקה", as a trip's file points (geoFar)
function draftDoubt(D) { return draftItems(D).filter(x => !D.off[x.key] && (x.scope === 'dest' || x.scope === 'trip') && x.p.coordSource !== 'תיקון ידני' && geoFar(x.p)); }
function draftOffMap(D) { return draftItems(D).filter(x => !D.off[x.key] && (x.scope === 'dest' || x.scope === 'trip')).map(x => { const w = offMapWhy(x.p); return w && { p: x.p, key: x.key, ref: x.scope === 'dest' ? '@' + x.key : x.p.id, dest: x.scope === 'dest' ? x.src : x.p.dest, ...w }; }).filter(Boolean); }
// the file's field: only the two reasons that need fixing (not found, no address) and package-relative references
function unlocatedOut(list) { return list.filter(x => x.fix).map(x => ({ ref: x.ref, name: x.p.name || '', address: x.p.address || '', dest: x.p.dest || x.dest || '', reason: x.p.address ? 'not-found' : 'no-address' })); }
// the list's wider scopes and its running line: the points' pass's (js/points-pass.js sets them), read here without naming it
const DIAG = { rows: null, line: null, run: null };
// ================= PLACES THAT STAND OUT (points-mark; decisions 2026-12-02 · Points that find themselves, Q5) =================
// One mark, one list. A trip's place (a memory's: its snapshot's places) is "בלי מיקום" (miss: not found, no address), waiting (its lookup
// still to answer - "מחפשים מיקומים…" while the pass runs, else not counted) or "לבדיקה" (doubt: geoDoubt - a file's point far from
// what the search found, a point shared with places of other addresses). Read by the line (a trip's and a memory's card, the places screen,
// the memory screen), the map's label, the doubtful pin, a place's tag and the closing; every door opens the one list (pmOpen).
const PM_C = { ep: 0 }; // the marks read, by their key; ep - every change of the data
PERSIST_AFTER.push(() => { PM_C.ep++; setTimeout(pmSync, 0); }); // a change of the data reads the marks again (the address cache: GEO_EP)
// the maps' labels follow at once (a fix anywhere clears the mark everywhere; the screens redraw by their own rule)
function pmSync() { document.querySelectorAll('.pm-flt').forEach(b => { const t = pmFltText(b.dataset.v.slice(5)); if (t) b.textContent = t; else b.remove(); }); }
const pmRun = () => !!(DIAG.run && DIAG.run()), pmKey = () => [PM_C.ep, GEO_EP.n, STATE.activeTrip, pmRun()].join('|');
function pmOf(p, all) { if (!snapCoord(p)) { const w = offMapWhy(p) || { why: 'לא נמצא', fix: true }; return { k: w.fix ? 'miss' : 'wait', why: w.why }; }
  const d = geoDoubt(p, all); return d ? { k: 'doubt', why: d } : null; }
const pmShown = p => p && !p.planOnly && !p.travel && !p.quiet;
// a trip's marks, each with its first day in the plan (as the places' order "לפי ימים"); a memory's - its snapshot's places, no days
// (marks-fixes, G201: the open trip's rows are its POINTS' own objects - any rebuild, a withTrip of another trip's line too, reads them again)
function pmRows(id) { const t = STATE.trips[id], k = pmKey() + (id === STATE.activeTrip ? '|' + POINTS.ep : ''), c = PM_C[id]; if (!t || !MAP_AVAILABLE) return []; if (c && c.k === k) return c.r;
  const s = t.archived && t.archived.snap, of = (ps, day) => ps.map(p => { const m = pmOf(p, ps), d = day && day.get(p.id); return m && { p, m, d: d && d.label, i: d ? d.i : 1e9 }; }).filter(Boolean).sort((a, b) => a.i - b.i);
  const r = s ? of((s.places || []).filter(pmShown)) : withTrip(id, () => { const day = new Map();
    TRIP_DAYS.forEach((d, i) => { try { dayPlaces(d.key).ids.forEach(x => { if (!day.has(x)) day.set(x, { label: 'יום ' + (i + 1) + (t.start ? SEP + d.label : ''), i }); }); } catch (e) {} });
    return of(POINTS.filter(p => pmShown(p) && !isHiddenPoint(p)), day); });
  PM_C[id] = { k, r }; return r; }
// the marks of the places shown now (the open trip, a destination's view): a place's tag and its pin
function pmHere() { const k = pmKey() + (DEST_VIEW ? '|v' : ''), c = PM_C['']; if (c && c.k === k) return c.m;
  const ps = POINTS.filter(pmShown), m = new Map(); ps.forEach(p => { const x = pmOf(p, ps); if (x) m.set(p.id, x); });
  PM_C[''] = { k, m }; return m; }
function pmN(rows) { const n = { miss: 0, doubt: 0, wait: 0 }; rows.forEach(x => n[x.m.k]++); if (!pmRun()) n.wait = 0; return n; } // a place still to answer is no "בלי מיקום": it is looked up (the list names its wait)
// points-candidates (E3.2): a draft's - a list to confirm, not a failure: "M לאישור · N בלי מיקום"
function pmText(n, dr) { return n.wait ? 'מחפשים מיקומים…' : (dr ? [n.doubt && `${n.doubt} לאישור`, n.miss && `${n.miss} ${TX.noPoint}`] : [n.miss && `${n.miss} ${TX.noPoint}`, n.doubt && `${n.doubt} ${TX.doubt}`]).filter(Boolean).join(SEP); }
// the line: "N בלי מיקום · M לבדיקה ›" in the warning look, only when there are such; its tap - the trip's list
function pmLineHTML(id, cls) { const tx = MAP_AVAILABLE ? pmText(pmN(pmRows(id))) : '';
  return tx ? `<button type="button" class="pm-line t-wrap${cls ? ' ' + cls : ''}" data-act="pm.list" data-v="trip:${escH(id)}">${warnIc()}<span>${tx} ›</span></button>` : ''; }
// (Q5 e) a draft: the same line at its top, before the approval (its places by the draft's own lookup - "מחפשים מיקומים…" while it runs)
function pmDraftHTML(D) { const r = MAP_AVAILABLE && D ? draftOffMap(D) : [], n = { miss: r.filter(x => x.fix).length, doubt: MAP_AVAILABLE && D ? draftDoubt(D).length : 0, wait: r.some(x => !x.fix) }, tx = r.length || n.doubt ? pmText(n, 1) : '';
  return tx ? `<button type="button" class="pm-line pm-top t-wrap" id="drPm" data-act="pm.list" data-v="draft">${warnIc()}<span>${tx} ›</span></button>` : ''; }
// the map's floating label at its top (a place with no point cannot be on the map - the label is its only presence; a doubtful one is its dashed pin)
// (marks-fixes, G202: the doubtful places too, in the line's words - "N בלי מיקום · M לבדיקה ›")
function pmFltText(id) { const n = id && MAP_AVAILABLE ? pmN(pmRows(id)) : 0, t = n ? pmText({ ...n, wait: 0 }) : ''; return t ? t + ' ›' : ''; }
function pmFltHTML(id) { const t = pmFltText(id); return t ? `<button type="button" class="pm-flt" data-act="pm.list" data-v="trip:${escH(id)}">${t}</button>` : ''; }
// a place's own mark on every card and its details window: "בלי מיקום" or "לבדיקה"; its tap - the list of that place, with its fixes
function pmTagHTML(p) { const m = p && MAP_AVAILABLE && !p.travel && pmHere().get(p.id); if (!m || m.k === 'wait') return '';
  return `<button type="button" class="tl-tag must pm-tag" data-act="pm.list" data-v="p:${escH(String(p.id))}">${m.k === 'miss' ? msi('wrong_location', { size: 16 }) + TX.noPoint : msi('help', { size: 16 }) + TX.doubt}</button>`; }
const pmDoubt = p => !!p && !p.travel && MAP_AVAILABLE && (pmHere().get(p.id) || {}).k === 'doubt'; // the map's dashed "?" pin
// the one list itself, its fixes and its actions: js/points-list.js (the AI group - loaded when a door is tapped)
