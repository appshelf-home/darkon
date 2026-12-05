// ================= THE PLAN'S CHECK: ITS LIST (11.83.0, task plan-check; decisions 2026-12-01 · A check of a trip's plan, Q3-Q8) =================
// The proposal group's part (the plan's windows loaded on demand - parts-on-demand.md); the check itself, its door and the hidden list's
// group are in the main script (js/plan-check.js). The door's sheet: the findings by days - the whole trip's first, then each day named
// as the plan names it (Q8); each row the kind's icon, its title, the line of what it concerns, an arrow to the fix (Q4) and "לאשר"
// (Q5-Q6); at the end "ממצאים שאישרתי: N" opens the hidden list over it. With no findings, one line. No bottom button (plan-check-fixes,
// G196): the list saves nothing, so it closes like any bottom sheet - pull down, back, a tap outside.
function openPlanCheck() { layerNote(openPlanCheck, arguments); const sheet = document.getElementById('sheet'), st = planCheckState(), L = st.open, G = [];
  L.forEach(f => { const k = f.day ? f.day.key : ''; let g = G[G.length - 1]; if (!g || g.k !== k) G.push(g = { k, name: pcWhen(f), list: [] }); g.list.push(f); });
  const row = f => `<div class="pc-row" data-pc="${escH(f.key)}"><button type="button" class="pc-go" data-act="pcheck.go" data-v="${escH(f.key)}">${msi(PC_IC[f.k])}<span class="pc-t"><b>${PC_TITLE[f.k]}</b><small>${pcLine(f)}</small></span>${entGo({ size: 20 })}</button><button type="button" class="chip pc-ok" data-act="pcheck.ok" data-v="${escH(f.key)}">לאשר</button></div>`;
  sheet.innerHTML = `${fmHead(`${msi('checklist', { cls: 'msi-in' })} בדיקת התכנון`)}<p class="sh-hint">${tipText('plan.check')}</p>`
    + (L.length ? `<div class="pc-list">${G.map(g => `<h3 class="pc-day">${escH(g.name)}</h3>${g.list.map(row).join('')}`).join('')}</div>` : `<div class="callout pc-none">${msi('task_alt', { cls: 'msi-in' })} לא נמצא מה לתקן בתכנון.</div>`)
    + (st.ok.length ? `<button type="button" class="sh-secondary pc-hid" data-act="pcheck.hidden">${msi('visibility_off', { size: 18 })} ממצאים שאישרתי: ${st.ok.length}</button>` : '')
;
  showSheetBackdrop('openPlanCheck'); }
const pcFind = k => planCheckOn() ? planCheckState().open.find(f => f.key === k) || null : null;
// the day in the plan under the list: opened and brought into view
function pcShowDay(d) { openDays.add(d.key); redrawSoon(true); revealLater(`#main [data-day-item="${escH(d.key)}"]`, false); }
// a tap on a finding (Q4): to where it is fixed, each a window that already exists - over the list, so back returns to it
function pcGo(f) { const d = f.day;
  if (f.k === 'out') { const x = f.x; openItemWin(x.kind === 'travel' ? 'tv:' + x.id : x.kind === 'lodging' ? 'l:' + x.id : 's:' + x.id, {}); return; } // the item's own window
  if (f.k === 'arr') { openItemWin('tv:' + f.f.id, { day: d.key }); return; } // the travel's window
  if (f.k === 'two') { openItemWin('l:' + f.ls[f.ls.length - 1].id, {}); return; } // the hotel that starts later - the likelier to fix
  if (f.k === 'night') { pcShowDay(d); openTripItemEditor('lodging', null, { checkIn: d.date, checkOut: isoAdd(d.date, 1) }); return; } // that day, and adding a hotel for its night
  // a heavy day, a time gap, a plan in another destination: that day's list - the list steps aside (a mode over it), back brings it again
  pcShowDay(d); layerPush('pcDay', 'mode', fp => { layerDone('pcDay', fp); const t = layerTop(); if (t && t.key === 'openPlanCheck') winRedraw(); }); }
act('pcheck.open', () => { if (planCheckOn()) openPlanCheck(); return 'quiet'; });
act('pcheck.go', c => { const f = pcFind(c.v); if (f) pcGo(f); return 'quiet'; });
// "לאשר" (Q5-Q6): out of the count and the list at once, kept with the trip by its key and signature, with the one undo
act('pcheck.ok', c => { const f = pcFind(c.v); if (!f) return 'quiet'; const id = STATE.activeTrip, td = tdOf(id);
  td.planOk = { ...(td.planOk || {}), [f.key]: f.sig }; tdSave(id); showUndoToast(`אושר: ${PC_TITLE[f.k]}${SEP}${pcWhen(f)}`); });
act('pcheck.hidden', () => { openScreen('hidden', true); return 'quiet'; });
