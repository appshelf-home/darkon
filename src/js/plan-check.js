// ================= THE PLAN'S CHECK (11.83.0, task plan-check; decisions 2026-12-01 · A check of a trip's plan, Q1-Q9) =================
// One quiet check of a saved trip from what it holds (no network, no bookings, no opening hours - Q1, Q3), in four kinds:
//   (1) dates outside the trip - a hotel night, a travel or a group program line outside the trip's days: the draft's one rule,
//       datesOutside (trip-states.js), on the saved trip's days (by day numbers in a trip with no dates);
//   (2) nights - a night of the trip with no hotel, or two hotels on one night; a night spent on a travel the trip holds (leaving
//       before the night and arriving after it) is never a night with no hotel (Q5 (2)); a trip with no hotels at all has no such finding;
//   (3) the sequence of places - the last travel of a day arriving at a destination other than that night's hotel's; a day whose plan
//       holds a place of a destination the trip is not in that day;
//   (4) a day's load, only from known times (Q7) - between two items that both have a time, the day's leg between them is longer than
//       the gap; the day's legs over PC_HEAVY_MIN, on a day with no travel between destinations.
// It runs when the plan is drawn (after the day's legs, LEGS, are built - every change redraws the screen), never writes, and shows
// only as a count on the plan's door (planCheckDoorHTML) - no pop-up, no marks on other screens (Q2). A memory, a read-only view and
// the destination view are not checked. "לאשר" keeps a finding as approved with the trip - the registry's row planCheck
// (td.planOk = { key: signature }); it comes back by itself when its thing changes, since the signature no longer matches (Q5-Q6).
// The list, its taps and "לאשר" are the proposal group's (js/plan-check-list.js; parts-on-demand.md); the hidden screen's group
// "ממצאים שאישרתי" and its "להחזיר לבדיקה" are here (hidden.js draws them). Keys and signatures name days by date, travels and hotels
// by their ids and places by their names - never a place id, which differs between phones - so an approval travels in a trip file.
const PC_HEAVY_MIN = 240; // Q7 (2): 4 hours of legs in one day - the starting threshold, to change after the phone check
const PC_ORDER = ['out', 'night', 'two', 'arr', 'dest', 'gap', 'heavy'];
const PC_IC = { out: 'event_busy', night: 'hotel', two: 'hotel', arr: 'wrong_location', dest: 'wrong_location', gap: 'timer_off', heavy: 'timer_off' }; // the kind's icon (Q8)
const PC_TITLE = { out: 'מחוץ לימי הטיול', night: 'לילה בלי מלון', two: 'שני מלונות באותו לילה', arr: 'הנסיעה מגיעה ליעד אחר מהמלון', dest: 'התוכנית ביעד אחר', gap: 'אין מספיק זמן להגיע', heavy: 'יותר מדי דרך ביום אחד' };
const PC_OUT_KIND = { travel: 'נסיעה', lodging: 'מלון', schedule: 'ב' + TX.group }; // the draft's words for the same rule
const PC = { gen: -1, trip: null, st: null, ms: 0 }; // the last run (a cache of what was found, never stored): its data generation, trip, result and time
function pcHash(s) { let h = 5381; s = String(s); for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
// a saved trip that can change: not a draft, a memory, the archive view or the destination view
function planCheckOn() { if (DEST_VIEW || ARCHIVE_VIEW || !hasTrip()) return false; const t = activeTripObj(); return !!t && !t.__draft && !t.archived && tripWritable(STATE.activeTrip); }
// a day as the plan names it: its number and, with dates, its date ("יום 3 · 16.3"; Q8)
function pcDayName(d) { const i = TRIP_DAYS.indexOf(d) + 1; return activeTripObj().start ? `יום ${i}${SEP}${tmFmt('dayN', d.date)}` : `יום ${i}`; }
// a destination of a point: the trip's destination whose centre is nearest (only where the trip has two or more - else there is nothing to tell apart)
function pcDestNear(c, t) { const ids = tripDests(t); if (!c || !isFinite(c.lat) || ids.length < 2) return null; let best = null, bd = Infinity;
  ids.forEach(id => { const m = (DESTS[id] || {}).meta || {}; if (!Array.isArray(m.center)) return; const k = distanceKm(c, { lat: +m.center[0], lng: +m.center[1] }); if (k < bd) { bd = k; best = id; } });
  return best; }
function pcPointDest(p, t) { if (!p) return null; return p.dest && tripDests(t).includes(p.dest) ? p.dest : pcDestNear(routeCoordOf(p), t); }
function pcLodDest(l, t) { return l && l.placeId != null ? pcPointDest(tripPointOf(t, l.placeId), t) : null; }
function pcTvDest(f, side, t) { const e = travelEnd(f, side, t); if (e.home || !e.loc) return null; // only a confirmed end (travels.md Q5)
  return e.loc.pid != null ? pcPointDest(tripPointOf(t, e.loc.pid), t) : pcDestNear(e.coord, t); }
const pcLodgings = t => (t.lodging || []).filter(l => l && isIso(l.checkIn) && isIso(l.checkOut) && l.checkOut > l.checkIn);
const pcNightOf = (L, n) => L.filter(l => l.checkIn <= n && n < l.checkOut);
// (1) dates outside the trip - the draft's rule, on the trip's own days and its effective program (my changes to the group's lines)
function pcOut(t, out) { if (!TRIP_DAYS.length) return; const S = TRIP_DAYS[0].date, E = TRIP_DAYS[TRIP_DAYS.length - 1].date;
  datesOutside(t, { S, E, sched: rawSchedule().filter(s => !(schedEd(s.id) || {}).hidden).map(schedEff) }).forEach(x =>
    out.push({ k: 'out', key: `out|${x.kind}|${x.id}`, sig: pcHash(x.a + '|' + (x.b || '')), day: null, x })); }
// (2) the nights: every night but the trip's last day's; a night on a travel (left by it, landed after it) has no finding
function pcNights(t, out) { const L = pcLodgings(t); if (!L.length) return; const tv = travelsOf(t).filter(f => isIso(f.date));
  TRIP_DAYS.slice(0, -1).forEach(d => { const n = d.date, hs = pcNightOf(L, n);
    if (!hs.length) { if (!tv.some(f => f.date <= n && travelLandDate(f) > n)) out.push({ k: 'night', key: 'night|' + n, sig: '', day: d, prev: L.filter(l => l.checkOut <= n).sort((a, b) => b.checkOut.localeCompare(a.checkOut))[0] || null }); return; }
    if (hs.length > 1) out.push({ k: 'two', key: 'two|' + n, sig: pcHash(hs.map(l => l.id).sort().join('|')), day: d, ls: hs.slice().sort((a, b) => a.checkIn.localeCompare(b.checkIn)) }); }); }
// (3a) the day's last travel lands in a destination other than that night's hotel's (a travel the day goes on from - a connection - is passed)
function pcArrivals(t, out) { if (tripDests(t).length < 2) return; const tv = travelsOf(t).filter(f => isIso(f.date)), L = pcLodgings(t);
  tv.forEach(f => { const n = travelLandDate(f), d = TRIP_DAYS.find(x => x.date === n); if (!d) return;
    if (tv.some(g => g !== f && g.date === n && String(g.depart || '') >= String(f.arrive || ''))) return;
    const l = pcNightOf(L, n)[0]; if (!l) return; const a = pcTvDest(f, 'to', t), b = pcLodDest(l, t); if (!a || !b || a === b) return;
    out.push({ k: 'arr', key: 'arr|' + f.id, sig: pcHash([n, f.to || '', JSON.stringify(f.toLoc || null), l.id].join('|')), day: d, f, l, a, b }); }); }
// (3b) a day's plan in a destination the trip is not in that day (a day that moves also counts where it starts)
function pcPlanDest(t, out) { const ids = tripDests(t); if (ids.length < 2) return;
  TRIP_DAYS.forEach(d => { const on = new Set(segsOn(t, d.date).map(s => s.dest)); if (!on.size) return;
    if (travelsOf(t).some(f => f.date === d.date)) segsOn(t, isoAdd(d.date, -1)).forEach(s => on.add(s.dest));
    const off = mergedIds(d.key).map(id => planItem(id)).filter(p => p && !isNote(p) && !isTravelItem(p) && p.dest && ids.includes(p.dest) && !on.has(p.dest));
    if (off.length) out.push({ k: 'dest', key: 'dest|' + d.date, sig: pcHash(off.map(p => p.name).sort().join('|') + '#' + [...on].sort().join('|')), day: d, ps: off }); }); }
// (4) a day's load from its legs (the plan's own, with the way it shows - legValue and its fallback when there is no line)
function pcLegMin(L) { let m = legMode(L), v = legValue(L, m); if (v.none) { m = legNoTransit(L); v = legValue(L, m); } return v.min; }
function pcMoveDay(t, d) { if (segsOn(t, d.date).length > 1) return true;
  return travelsOf(t).some(f => (f.date === d.date || travelLandDate(f) === d.date) && ((f.mode || 'flight') === 'flight' || (a => !!a && !!pcTvDest(f, 'to', t) && a !== pcTvDest(f, 'to', t))(pcTvDest(f, 'from', t)))); }
function pcDaySig(d) { return pcHash(mergedIds(d.key).map(id => { const p = planItem(id), tm = getTime(d.key, id); return (p ? p.name || '' : '') + (tm ? '@' + (tm.start || '') + '-' + (tm.end || '') : ''); }).join('|') + '#' + scheduleOf(d.date).map(s => (s.title || '') + '@' + (s.start || '')).join('|')); }
function pcLoad(t, out) { if (!WALK_SPEED[prefs().walk]) return; // the legs are off in settings: nothing is known
  TRIP_DAYS.forEach(d => { const ls = Object.values(LEGS).filter(L => L.day === d.key && L.date === d.date); if (!ls.length) return; let sum = 0;
    ls.forEach(L => { const min = pcLegMin(L); sum += min; const a = _hm2m(L.tA && (L.tA.end || L.tA.start)), b = _hm2m(L.tB && L.tB.start);
      if (a == null || b == null || b < a || min <= b - a) return;
      out.push({ k: 'gap', key: `gap|${d.date}|${pcHash(L.an + '|' + L.bn)}`, sig: pcHash([L.tA.start || '', L.tA.end || '', L.tB.start || ''].join('|')), day: d, an: L.an, bn: L.bn, need: min, have: b - a }); });
    if (sum > PC_HEAVY_MIN && !pcMoveDay(t, d)) out.push({ k: 'heavy', key: 'heavy|' + d.date, sig: pcDaySig(d), day: d, min: sum }); }); }
// the run: every finding, ordered by days - the whole trip's first (Q8)
function planCheckRun() { if (!planCheckOn()) return []; const t = activeTripObj(), out = [];
  [pcOut, pcNights, pcArrivals, pcPlanDest, pcLoad].forEach(f => { try { f(t, out); } catch (e) { errNote('בדיקת התכנון', e); } }); // one kind failing never hides the others or the plan
  const di = f => f.day ? TRIP_DAYS.indexOf(f.day) : -1; return out.sort((a, b) => di(a) - di(b) || PC_ORDER.indexOf(a.k) - PC_ORDER.indexOf(b.k)); }
function pcOkMap() { return (STATE.tripData[STATE.activeTrip] || {}).planOk || {}; }
// { open, ok }: the findings still open and those approved; o.fresh - the legs were just built (the plan's draw); else the last run while
// nothing was saved since, or a run that builds every day's legs first (as the before-the-trip card counts them, legsPendingAll)
function planCheckState(o) { o = o || {}; const id = STATE.activeTrip;
  if (!o.fresh && PC.st && PC.gen === _dataGen && PC.trip === id) return PC.st;
  const t0 = performance.now(); if (!o.fresh && planCheckOn()) { try { TRIP_DAYS.forEach(d => dayTimelineHTML(d)); } catch (e) {} }
  const all = planCheckRun(), ok = pcOkMap(), isOk = f => Object.prototype.hasOwnProperty.call(ok, f.key) && ok[f.key] === f.sig;
  PC.st = { open: all.filter(f => !isOk(f)), ok: all.filter(isOk) }; PC.gen = _dataGen; PC.trip = id; PC.ms = performance.now() - t0; return PC.st; }
// the approved findings for the hidden list's count: none to compute while the trip holds no approval
function planCheckOkCount() { return planCheckOn() && Object.keys(pcOkMap()).length ? planCheckState().ok.length : 0; }
// a finding's row: its icon, title and the line of what it concerns (names, times, the leg's length) - the list's and the hidden list's
function pcLine(f) { const b = s => `<bdi>${escH(s)}</bdi>`;
  if (f.k === 'out') { const x = f.x; return `${PC_OUT_KIND[x.kind] || ''}${x.name ? ' ' + b(x.name) : ''}${SEP}${tmFmt('range', [x.a, x.b || ''])}`; }
  if (f.k === 'night') return `בין ${tmFmt('dayN', f.day.date)} ל${isVirt(f.day.date) ? '' : '-'}${tmFmt('dayN', isoAdd(f.day.date, 1))}${f.prev ? `${SEP}אחרי ${b(lodgingLabel(f.prev))}` : ''}`;
  if (f.k === 'two') return f.ls.map(l => b(lodgingLabel(l))).join(SEP);
  if (f.k === 'arr') return `${b(travelTitle(f.f))} מגיעה ל${b(destName(f.a))}${SEP}${b(lodgingLabel(f.l))} ב${b(destName(f.b))}`;
  if (f.k === 'dest') return `${f.ps.slice(0, 3).map(p => b(placeLabel(p))).join(', ')}${f.ps.length > 3 ? ` ועוד ${f.ps.length - 3}` : ''}${SEP}ב${b(destName(f.ps[0].dest))}`;
  if (f.k === 'gap') return `${b(f.an)} ← ${b(f.bn)}${SEP}צריך ${fmtLegMin(f.need)}, יש ${fmtLegMin(f.have)}`;
  if (f.k === 'heavy') return `בדרכים כ-${fmtLegMin(f.min)}`;
  return ''; }
function pcWhen(f) { return f.day ? pcDayName(f.day) : 'כל הטיול'; }
// the door on the plan's top, beside the summary line (Q3): "בדיקת התכנון" with a small count when there are findings, quiet at zero
function planCheckDoorHTML(n) { return `<button type="button" class="chip pc-door" id="pcDoor" data-act="pcheck.open" data-n="${escH(String(n))}"${n ? ` aria-label="בדיקת התכנון: ${n === 1 ? 'ממצא אחד' : n + ' ממצאים'}"` : ''}>${msi('checklist', { size: 18 })}<span>בדיקת התכנון</span>${n ? `<span class="pc-n">${n}</span>` : ''}</button>`; }
// the count follows a route that came in (routeTick: the legs' minutes changed in place, nothing was saved)
function planCheckTick() { const el = document.getElementById('pcDoor'); if (!el) return; const n = planCheckState({ fresh: true }).open.length;
  if (String(n) !== el.dataset.n) { const x = document.createElement('div'); x.innerHTML = planCheckDoorHTML(n); el.replaceWith(x.firstElementChild); } }
// the hidden list's group "ממצאים שאישרתי" (Q6): each with "להחזיר לבדיקה"
function planCheckHiddenHTML() { const ok = planCheckOn() ? planCheckState().ok : []; if (!ok.length) return '';
  return `<h3 class="lyr-h" id="pcHid">${msi('checklist', { cls: 'msi-in' })} ממצאים שאישרתי</h3>${ok.map(f => `<div class="card hid-card"><div class="card-top"><div><h3>${msi(PC_IC[f.k], { size: 18, cls: 'msi-in' })} ${PC_TITLE[f.k]}</h3><div class="sub">${escH(pcWhen(f))}${SEP}${pcLine(f)}</div></div></div>
    <div class="brow card-actions"><button class="btn-nav" data-act="pcheck.back" data-v="${escH(f.key)}">${msi('undo', { size: 18 })} להחזיר לבדיקה</button></div></div>`).join('')}`; }
act('pcheck.back', c => { const id = STATE.activeTrip, f = planCheckState().ok.find(x => x.key === c.v); if (!f || !planCheckOn()) return 'quiet';
  const td = tdOf(id), ok = { ...(td.planOk || {}) }; delete ok[f.key]; if (Object.keys(ok).length) td.planOk = ok; else delete td.planOk;
  tdSave(id); showUndoToast(`הוחזר לבדיקה: ${PC_TITLE[f.k]}${SEP}${pcWhen(f)}`); });
