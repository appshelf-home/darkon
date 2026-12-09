// test-address (decisions 2026-11-16 · A test address through the repository, Q3): the same page on the real site and on the test address;
// only on the test address (its host) a thin fixed band at the top, "גרסת בדיקה <version>" - never on the real site or inside Claude
const IS_TEST_SITE = location.hostname.startsWith(APP.testHost);
(function testBand() {
  if (!IS_TEST_SITE) return;
  document.documentElement.classList.add('test-site');
  const b = document.createElement('div'); b.className = 'test-band'; b.id = 'testBand'; b.setAttribute('role', 'note');
  b.textContent = 'גרסת בדיקה ' + APP_VERSION; document.body.prepend(b);
})();
// 3.2.0: a badge in the top bar only while there is no network (the app has no sync, so no permanent dot)
(function netBadge() {
  const b = document.getElementById('netBadge'); b.innerHTML = msi('cloud_off', { size: 22 }); // 10.1.0 (design-1): a small warm icon, its name on a long press
  const upd = () => { b.hidden = svcOnline(); };
  svcOnBack(upd); sysOn(window, 'offline', upd); upd();
})();
act('net.info', () => showToast('בלי רשת: המפה, התחזית, שער המטבע וחיפוש כתובות מחכים לחיבור. כל השאר עובד ונשמר.'));
// 3.2.0: weekday next to every date field (standard), for fields that don't show one already
// arch-guard (3; decisions 2026-11-20 · Review of the `quality-review` report, Q8): the first real screen - performance.mark('first-screen')
// at the first draw that has the stored data in: the draw after the IndexedDB read when that read brought destinations (startupRedraw),
// else the first draw itself (the mark at that draw's time). t1103 measures it: the demo trip, CPU x4, opened from the service worker.
// Its state lives on the function (hoisted: render may call it before this line runs).
function firstScreen(ev) { const F = firstScreen; if (F.done) return;
  if (ev === 'drawn') { F.at = performance.now(); if (!F.data) return; } // every draw (render) until the mark
  else { F.data = true; if (ev === 'redraw' || !F.at) return; } // the stores answered: 'redraw' - the draw that follows marks
  F.done = true; try { performance.mark('first-screen', { startTime: F.at }); } catch (e) {} }
const REG_READY = regStartup(loadDestsFromDB().then(r => { firstScreen(r ? 'redraw' : 'data'); return r; }, e => { firstScreen('data'); throw e; })); // 11.20.0: a share waits for the stored data (psShareIn)
updateHeader();
// 4.3.0: the title is a button (no text selection, no flash): it opens the trips screen, and does nothing more when already there
act('title.trips', () => { if (activeTab === 'trips') { appScroll(0, true); return; } openMenuScreen('trips'); });
document.title = PACK.appTitle;
// 2.0.0: offline + update bar. The installed app (Netlify) gets a service worker that keeps the app,
// its libraries and map tiles you already viewed; a new version waits until you tap "רענון".
// 10.1.0 (design-1): the new-version banner, first under the top bar. urgent = the old copy no longer saves: the same banner in its
// error form instead (never both; an urgent one is not turned back into the plain one). urgent 'window' (two-windows): another window of the
// app saved - the same urgent bar in its own words
function showUpdateBar(urgent) {
  let bar = document.getElementById('updateBar'); if (bar && (!urgent || bar.dataset.urgent)) return;
  if (!bar) { const w = document.createElement('div'); w.className = 'top-inner upd-wrap'; bar = document.createElement('div'); bar.id = 'updateBar'; w.appendChild(bar); document.querySelector('header.top').appendChild(w); }
  bar.className = 'update-bar banner ' + (urgent ? 'bn-urgent' : 'bn-new'); bar.setAttribute('role', 'status'); if (urgent) bar.dataset.urgent = '1';
  bar.innerHTML = urgent ? `${msi('warning')}<span class="bn-t"><b>יש גרסה חדשה</b>${SEP}שינויים לא נשמרים עד שמרעננים</span><button type="button" class="bn-btn" data-act="sw.refresh">רענון</button>`
    : `${msi('system_update')}<span class="bn-t"><b>יש גרסה חדשה</b></span><button type="button" class="bn-btn" data-act="sw.refresh">רענון</button>`;
  if (urgent === 'window') { const t = bar.querySelector('.bn-t'); t.firstChild.textContent = 'האפליקציה עודכנה בחלון אחר'; t.lastChild.textContent = SEP + 'מרעננים כדי להמשיך'; } // its own words, the same bar
}
// two-windows (decisions 2026-11-25 · Deleted trips came back: two windows of the app, Q3): this window is stale - another window of the app
// saved (staleBy, data-registry.js; it already writes nothing). When it is safe - nothing open above the screen, no field being typed in,
// not the draft's screen - it reloads by itself: at once when it is seen, otherwise when it comes back to view; after the reload one short
// message (regReloadMark). Until then the urgent bar in its own words, every action but its refresh only says so, and it looks again.
function staleSafe() { const a = document.activeElement; return !WIN_STACK.length && activeTab !== 'draft' && !(a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))); }
function staleTry() { if (STALE.why !== 'window' || STALE.going) return;
  if (staleSafe()) { if (document.hidden) return; STALE.going = true; regReloadMark(true); location.reload(); return; } // hidden: visibilitychange comes back here
  showUpdateBar('window'); if (!document.hidden) setTimeout(staleTry, 700); }
sysOn(document, 'visibilitychange', () => { if (!document.hidden) staleTry(); });
if (regReloadMark()) setTimeout(() => showToast('עודכן מחלון אחר'), 400);
// round12-fixes item 1 (G90): one tap of "רענון" always ends in the new version. Proven on the built app (t1272): the tap went to a worker
// that no longer waited (a newer one installed while the bar stood, and _swWaiting kept the old one), or the new worker's activation was
// held by the open worker's work in flight (a background refresh, a tile on a weak network: Chrome activates after skipWaiting only when the
// old worker is idle), and the page waited for a controllerchange that never came. Now the button shows it is working, 'skip' goes to the
// registration's waiting worker of now (and an installing one), the open worker is asked to drop its work in flight ('yield', sw.js), and
// the page reloads by itself when no controllerchange came within SW_WAIT_MS. The urgent bar with nothing waiting reloads at once, as before.
const SW_WAIT_MS = 5000, SW_TAP = { asked: false, reloading: false }; // the tap was made; the one reload under way
function swReload() { if (SW_TAP.reloading) return; SW_TAP.reloading = true; location.reload(); }
async function swRefresh(btn) {
  const sw = navigator.serviceWorker, reg = await sw.getRegistration().catch(() => null);
  const ws = [reg && reg.waiting, reg && reg.installing].filter(Boolean);
  if (!ws.length && window._swWaiting && window._swWaiting.state !== 'redundant') ws.push(window._swWaiting);
  if (!ws.length) { swReload(); return; }
  if (btn) { btnBusy(btn, 'מרעננים…'); btn.disabled = true; }
  ws.forEach(w => { try { w.postMessage('skip'); } catch (e) {} });
  try { if (sw.controller) sw.controller.postMessage('yield'); } catch (e) {}
  setTimeout(swReload, SW_WAIT_MS);
}
act('sw.refresh', c => { QUIET_SWAP = false; /* 11.30.0 (review of 11.29.1, Q2): a quiet swap that never took control cannot swallow this reload */
  if (SW_TAP.asked) return 'quiet'; SW_TAP.asked = true;
  if (!('serviceWorker' in navigator) || !navigator.serviceWorker.controller) { swReload(); return 'quiet'; } // 10.1.1: an old copy with no worker reloads
  swRefresh(c.el).catch(swReload); return 'quiet'; }); // 7.2.0: through the action wiring
let QUIET_SWAP = false; // 11.29.1: the next controllerchange is a quiet swap to a worker of the page's own version - no reload
(function registerSW() {
  if (!('serviceWorker' in navigator) || !(location.protocol === 'https:' || location.hostname === 'localhost') || location.hostname.includes('claude')) return;
  // 11.29.1 (sw-bar-quiet): a waiting worker is asked its version (about 2 s); the same as the open page - activated quietly, no bar and
  // no reload (QUIET_SWAP skips the controllerchange reload once); another version or no answer - the bar. The first install as before.
  const asked = new WeakSet();
  const askVersion = w => new Promise(res => { const t = setTimeout(() => res(null), 2000);
    try { const ch = new MessageChannel(); ch.port1.onmessage = e => { clearTimeout(t); res(e.data); }; w.postMessage('version', [ch.port2]); } catch (e) { clearTimeout(t); res(null); } });
  navigator.serviceWorker.register('sw.js').then(reg => {
    const offer = w => { if (!w || !navigator.serviceWorker.controller || asked.has(w)) return;
      if (document.getElementById('updateBar')) { window._swWaiting = w; return; } asked.add(w); // G90: the newest waiting worker, also while the bar stands
      askVersion(w).then(v => {
        if (v === APP_VERSION) { QUIET_SWAP = true; w.postMessage('skip'); return; }
        if (document.getElementById('updateBar')) return; window._swWaiting = w; showUpdateBar(); });
    };
    if (reg.waiting) offer(reg.waiting);
    sysOn(reg, 'updatefound', () => { const w = reg.installing; if (w) sysOn(w, 'statechange', () => { if (w.state === 'installed') offer(w); }); });
    setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
  }).catch(() => {});
  const hadController = !!navigator.serviceWorker.controller; // 4.2.0: no reload on the very first install - unless "רענון" was tapped (G90)
  sysOn(navigator.serviceWorker, 'controllerchange', () => { if (QUIET_SWAP) { QUIET_SWAP = false; return; } if (!hadController && !SW_TAP.asked) return; swReload(); });
})();
// diet-mechanism (decisions 2026-11-23 · A diet for the main script, Q4): an opening decided by what is stored or by its address waits for its
// groups before the first screen is drawn (Android's launch screen stays meanwhile): a start from a shared file or app text (?shared=files,
// a JSON text - its draft, round or proposal: ai and management, here), a stored map type that lives in a group (special-maps) and a new
// user's opening tour (management) - both below, before startDraw; every other opening awaits nothing (each group already in resolves at
// once, the page inside Claude too). A file opened with the installed app on a desktop (launchQueue, below) is exempt: its consumer is called
// after the start, so the first screen may draw before its group comes - a short flash on a desktop, no fault (zigzag-whatsnew, A11)
const START_GROUPS = new Set();
(function handleShareTarget() { // 2.0.0: "share to app" from Google Maps (Android, installed app) opens a new place
  const q = new URLSearchParams(location.search); if (q.get('shared') || q.get('title') || q.get('text') || q.get('url')) SHARE_START = true; // place-find (G68): its windows' history waits for a touch (layer-manager.js)
  // 4.2.0: files (and app files shared as text) arrive through the service worker (share_target POST) -> ?shared=files
  if (q.get('shared') === 'files') { START_GROUPS.add('ai'); START_GROUPS.add('management'); } // diet-groups: the files' route in (management)
  if (q.get('shared')) { try { history.replaceState(null, '', location.pathname); } catch (e) {}
    if (q.get('shared') === 'error') setTimeout(() => showToast('השיתוף לא נקלט. אפשר לנסות שוב, או "ייבוא קובץ" במסך הטיולים'), 300); else setTimeout(() => viaGroup('management', 'receiveSharedFiles'), 300); return; }
  const shared = [q.get('title'), q.get('text'), q.get('url')].filter(Boolean).join('\n');
  if (!shared) return;
  try { history.replaceState(null, '', location.pathname); } catch (e) {}
  if (/^\s*\{/.test(q.get('text') || '')) { START_GROUPS.add('ai'); START_GROUPS.add('management'); }
  if (/^\s*\{/.test(q.get('text') || '')) { setTimeout(() => viaGroup('management', 'sharedTextIn', q.get('text')), 300); return; }
  setTimeout(() => psShareIn(shared), 300); // 11.20.0 (place-search-upgrade, Q9): the open search, or a new place at the trip's nearest destination
})();
if ('launchQueue' in window) { // 4.2.0: opening a .json file with the installed app (desktop Chrome: file_handlers) - exempt from START_GROUPS (above)
  try { window.launchQueue.setConsumer(params => { if ((params.files || []).length) viaGroup('management', 'launchFilesIn', params.files); }); } catch (e) {} // diet-groups: the files' route in (management)
}
act('nav.section', c => {
  const sec = c.el.dataset.sec, from = sectionOf(activeTab); // 4.4.0: the filter (search included) is shared by points and map
  if (!((from === 'points' || from === 'map') && (sec === 'points' || sec === 'map'))) { FP.q = ''; document.getElementById('search').value = ''; }
  goTab(sectionOf(activeTab) === sec ? (SECTIONS[sec].items[0] ? SECTIONS[sec].items[0].id : sec) : lastTabOf[sec]);
});
(function () { // bottom nav hides on scroll down, returns on scroll up - and whenever the page cannot scroll or is at its top (nav-short-page, G135)
  let lastY = window.scrollY; const nav = document.getElementById('bottomNav'), main = document.getElementById('main');
  const navHide = h => { nav.classList.toggle('hide', h); document.body.classList.toggle('nav-hidden', h); };
  { const fab = document.getElementById('addFab'); if (fab) sysOn(fab, 'transitionend', floatClear); } // round15-fixes item 8e: ＋ came to rest after the bar moved
  // the one rule: hidden only below the page's first 120 px, so a page that cannot scroll (a fold, a filter or a delete made it shorter than the screen) or at its top shows the bar - checked on every scroll and whenever the page's height changes
  const navFit = () => { if (nav.classList.contains('hide') && !document.documentElement.classList.contains('sheet-open') && window.scrollY <= 120) navHide(false); };
  sysOn(window, 'scroll', () => { const y = window.scrollY; navFit(); floatClear(); if (Math.abs(y - lastY) < 6) return; if (Date.now() - _revealAt < 900) { lastY = y; return; } /* 10.6.0: a scroll by reveal() is not the person's - the navigation stays */ navHide(y > lastY && y > 120); lastY = y; }, { passive: true });
  if (window.ResizeObserver && main) new ResizeObserver(() => { navFit(); floatClear(); lastY = window.scrollY; }).observe(main); // the page's height changed: a page shorter than the screen fires no scroll up
})();
act('theme.next', () => {
  const order = ['auto','light','dark'];
  const cur = order.indexOf(STATE.theme || 'auto');
  STATE.theme = order[(cur+1) % order.length];
  persist(); applyTheme(); mapThemeChanged(); // hebrew-map: the maps drawn in the app's colours follow
  showToast(plainMsg(document.getElementById('themeToggle').textContent)); // toast-swipe (Q3): a view choice - a plain line naming the mode (automatic looks like one of the two), no undo, no row
});
applyTheme();

// points-background (Q7): the open trip's lookup at the opening is the one background pass's now - it starts itself (js/points-pass.js)

act('search.toggle', () => {
  const wrap = document.getElementById('searchWrap');
  const showing = wrap.style.display !== 'none';
  wrap.style.display = showing ? 'none' : 'block';
  if (!showing) { if (activeTab !== 'all' && activeTab !== 'map') goTab('all'); document.getElementById('search').focus(); } // 5.15.0 (ס6): 🔍 leads to the places (on the map it stays)
  else { document.getElementById('search').value = ''; FP.q=''; document.getElementById('searchClear').hidden = true; }
  return 'redraw';
});

const scrollBtn = document.getElementById('scrollTopBtn');
sysOn(window, 'scroll', () => {
  scrollBtn.classList.toggle('show', window.scrollY > 400);
}, {passive:true});
act('page.top', () => appScroll(0, true));

renderLegend();

// review-fixes-11471 (4; decisions 2026-11-23 · Review of the `test-dedupe` and `one-way` summaries, Q2): an ordinary step of the startup, not a
// one-time migration - the open trip's flights go into its plan when it was not seeded yet (flightsSeeded is the trip's own)
function seedFlights() {
  if (STATE.flightsSeeded) return;
  const add = (fid, day, name, start, end) => {
    if (!STATE.planItems[fid]) STATE.planItems[fid] = { name, address: '', icon: 'airport' };
    if (!findSlot(day, fid)) ensureDay(day).unassigned.push(fid);
    if (!STATE.times[timeKey(day, fid)]) STATE.times[timeKey(day, fid)] = { start, end };
    placeTimed(day, fid);
  };
  tripFlights().forEach(f => { const dk = travelDay(f); if (dk) add(f.id, dk, flightPlanName(f), f.depart, !(Number(f.arriveDay) || 0) && f.arrive > f.depart ? f.arrive : f.depart); });
  STATE.flightsSeeded = true; persist();
}
seedFlights();

FP.regions = defaultRegions();
if (STATE._tripUpdated) { const n = STATE._tripUpdated; delete STATE._tripUpdated; logEvent('הטיול עודכן מהאתר: ' + n, true, { b: 1 }); setTimeout(() => showToast('פרטי הטיול עודכנו (' + n + '). הסימונים והתוכנית נשמרו'), 800); }
function landingTab() { // 4.6.0: the opening screen, during a trip and outside it (⚙️ הגדרות ← 🚪 מסך הפתיחה) - its tab, with today's days filter and open day
  const day = TRIP_DAYS.find(d => d.date === todayStr()), L = landingSettings(), v = day ? L.trip : L.away;
  const go = { points: 'all', map: 'map', plan: 'itinerary', info: 'info', trips: 'trips' };
  const [scr, today] = v.split('-');
  if (day && today === 'today') FP.days = { from: day.key, to: day.key };
  if (day && scr === 'plan') openDays = new Set([day.key]);
  return go[scr] || 'info'; }
if (hasTrip()) activeTab = landingTab(); // applyLanding
const tripLanding = () => { const v = landingTab(); return v === 'trips' ? 'info' : v; }; // trip-cards (Q5): a trip card's tap lands by the same rule; "טיולים" there would leave the tap on the screen it came from - "מידע" instead

applyPrefs(); // 4.12.0
FP.sort = prefs().sort;
if (FP.sort === 'near') requestUserLocation().then(() => { if (!userPos) FP.sort = 'fav'; render(); });
function startDraw() {
  render();
  maybeStartTour();
  exitGuardSync(); // 11.46.0 (phone-round-4c-fixes P1): the bare page's close watcher from the first screen, before any touch (the history guard still waits for one)
  requestAnimationFrame(() => setTimeout(leafLoad, 0)); // 11.29.0 (launch-fast, Q6 (a)): the map library once the first screen is drawn (a map as the opening screen asked for it already)
  gidLookSoon(GID_START_MS); // 11.23.0 (place-gid-2, Q4): the pass over stored places, in the background after the first screen
  try { propExpire(); } catch (e) { errNote('proposal', e); } // 11.5.0 (schedule-proposal, Q6): a trip that ended drops its unapplied proposal quietly
}
if (DEV.baseMap === 'he' || DEV.baseMap === 'relief') START_GROUPS.add('special-maps'); // diet-groups (Q4): a stored map type that lives in a group - "מפה בעברית" (diet-room: and "מפה עם תבליט") before the first screen
if (tourOwed()) START_GROUPS.add('management'); // diet-groups (Q4): the first opening of a new user - the opening tour's group before the first screen
if (START_GROUPS.size) { render.held = true; const go = () => { render.held = false; startDraw(); }; Promise.all([...START_GROUPS].map(needGroup)).then(go, go); } else startDraw();
