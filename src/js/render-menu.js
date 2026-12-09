function revealSideways(el) {
  let row = el.parentElement;
  while (row && row !== document.body && !(row.scrollWidth > row.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(row).overflowX))) row = row.parentElement;
  if (!row || row === document.body) return;
  const r = row.getBoundingClientRect(), e = el.getBoundingClientRect();
  if (e.left < r.left) row.scrollLeft -= (r.left - e.left) + 8;
  else if (e.right > r.right) row.scrollLeft += (e.right - r.right) + 8;
}
function updateAddFab() { // 4.13.0
  const b = document.getElementById('addFab'); if (!b) return;
  b.hidden = !(hasTrip() && !ARCHIVE_VIEW && (activeTab === 'all' || (activeTab === 'map' && MAP_AVAILABLE))); document.body.classList.toggle('has-add', !b.hidden);
  floatClear();
}
// round15-fixes item 8e (G168; phone round 15: the map screen's ＋ covered the map's credit line): the page's floating buttons (＋ and ↑ to
// the top - fixed to the screen) never stand over a live map's credit line. Where one would, all of them rise together above it by one
// lift (--float-lift on the root, a translate - not their `bottom`, whose transition follows the bottom bar). Measured over every line in
// view: the buttons' resting place is where they are now plus the lift they carry. Called after every draw (updateAddFab), on a scroll and
// when the page's height changes (the bottom bar's watcher, startup.js) and when a button's own move ends (its transition, below).
const FLOATS = '#addFab, .scroll-top-btn.show';
function floatClear() { const R = document.documentElement, was = parseFloat(R.style.getPropertyValue('--float-lift')) || 0; let lift = 0;
  const shown = e => { const st = getComputedStyle(e); return st.display !== 'none' && st.visibility !== 'hidden' && !e.hidden; };
  const lines = [...document.querySelectorAll('.leaflet-container > .map-cr')].filter(l => !l.hidden && shown(l)).map(l => l.getBoundingClientRect()).filter(r => r.height && r.bottom > 0 && r.top < innerHeight);
  if (lines.length) for (const f of document.querySelectorAll(FLOATS)) { if (!shown(f)) continue; const r = f.getBoundingClientRect(), top = r.top + was, bot = r.bottom + was;
    for (const l of lines) if (r.left < l.right && r.right > l.left && bot > l.top && top < l.bottom) lift = Math.max(lift, Math.ceil(bot - l.top + 8)); }
  if (lift !== was) { if (lift) R.style.setProperty('--float-lift', lift + 'px'); else R.style.removeProperty('--float-lift'); } }
// main-room (11.89.2): the trip and place editors are the editors group's - every door opens them through these (the group waits, then the editor)
function openPlaceEd(o) { return viaGroup('editors', 'openPlaceEditor', o); }
function openTripEd(id, o) { return viaGroup('editors', 'openTripEditor', id, o); }
act('place.add', () => {
  if (activeTab === 'map' && MAPS.mapView_screen) { const c = MAPS.mapView_screen.map.getCenter(); openPlaceEd({ coord: { lat: c.lat, lng: c.lng } }); }
  else openPlaceEd({});
});
let _navShown = ''; // 11.34.0 (phone-round-3-fixes P12, G81): the screen and trip the bottom bar was last shown for
function render() {
  if (render.held) return; // diet-mechanism: a start that waits for its group draws nothing before it is in (startup.js START_GROUPS)
  _pastRateCache = null; // 4.29.0: past ratings follow archiving and reopening
  { const k = (STATE.activeTrip || '') + '|' + activeTab; if (k !== _navShown) { _navShown = k; navShow(); } } // a trip switch or a screen change shows the bar, on every path that draws (opening a trip from a file, the draft's approval, a menu screen) - it hides only on a scroll down in the screen shown
  if (!screenTop()) delete document.getElementById('main').dataset.stale; // archive-redraw: the base drawn again - no screen's close owes it a draw
  _render(); document.body.classList.toggle('arr-mode', !!ARRANGE_DAYS && activeTab === 'itinerary'); mapSweep(); if (_clockTimer && !document.getElementById('destClock')) { clearInterval(_clockTimer); _clockTimer = null; } mapCardSync(); updateAddFab(); fsAfterRender(); measAfterRender(); lifeSoon(); firstScreen('drawn'); // arch-guard (3): the first real screen's mark
  if (FP.q && (activeTab === 'all' || activeTab === 'map')) markSearch(document.getElementById('main'), FP.q); // 5.15.0: what was found is marked
  explainSync(); // 10.15.0 (design-review): the close rule - a bubble of another screen, layer or trip goes
  ellFitSoon(); // final-review-fixes (family B): the one-line "…" boxes of what was just drawn
  if (screenTop() && screenTop().tab === activeTab) { screenSync(); introMaybe(); return; } // 5.6.0: a menu screen - no banners inside it
  const nag = backupNagHTML();
  if (nag && activeTab !== 'sync') document.getElementById('main').insertAdjacentHTML('afterbegin', nag);
  const db = draftBannerHTML(); // 4.2.0: a draft waiting for approval shows on top of every screen
  if (db) document.getElementById('main').insertAdjacentHTML('afterbegin', db);
  const ab = archiveBarHTML() || destViewBarHTML(); if (ab) document.getElementById('main').insertAdjacentHTML('afterbegin', ab); // 4.28.0; destination-view (Q5): its own strip
  if (activeTab === 'itinerary' || activeTab === 'all') visSwipeHint(); // 9.2.0 (ס5)
  introMaybe(); // 9.6.0 (12ו)
}
const NO_TRIP_TABS = ['memory', 'memories', 'countries', 'closing', 'trips', 'guide', 'whatsnew', 'settings', 'sync', 'log', 'trash', 'draft', 'claude'];
function _render() {
  touchReset(); document.body.classList.remove('on-entrance');
  if (activeTab === 'passport') { renderTabs(); groupScreen('memories', 'renderPassportScreen'); return; } // passport-book: the book, with or without an open trip
  if (!hasTrip() && !NO_TRIP_TABS.includes(activeTab)) { renderTabs(); renderTripsScreen(!!Object.keys(STATE.trips).length); return; } // 4.45.0: one trips screen, also when no trip is open
  if (isLayerTab(activeTab)) { const t = translateTab(activeTab); FP.layers = t != null ? new Set([t]) : new Set(); activeTab = 'all'; }
  if (DEST_VIEW && sectionOf(activeTab) === 'plan') activeTab = 'all'; // destination-view (Q5): a destination has no days - no plan
  document.body.classList.remove('map-card-open');
  renderTabs();
  if (activeTab === 'must' || activeTab === 'resv' || activeTab === 'clusters') activeTab = 'all'; // 4.9.0 shortcuts; their screens left in 5.14.0
  if (activeTab === 'info') { renderInfoTab(); return; }
  if (activeTab === 'sync') { groupScreen('management', 'renderSyncTab'); return; }
  if (activeTab === 'log') { groupScreen('management', 'renderLogScreen'); return; }
  if (activeTab === 'settings') { groupScreen('management', 'renderSettingsScreen'); return; }
  if (activeTab === 'map') { renderMapScreen(); return; }
  if (activeTab === 'guide') { groupScreen('management', 'renderGuideScreen'); return; }
  if (activeTab === 'whatsnew') { groupScreen('whatsnew', 'renderWhatsNewScreen'); return; }
  if (activeTab === 'trash') { renderTrashScreen(); return; }
  if (activeTab === 'memories') { groupScreen('memories', 'renderMemoriesScreen'); return; } // 11.24.0 (memories-grid): every memory in the trips screen's grid
  if (activeTab === 'countries') { groupScreen('memories', 'renderCountriesScreen'); return; } // countries-visited: "מדינות שביקרנו" (js/memory-screen.js)
  if (activeTab === 'hidden') { renderHiddenScreen(); return; }
  if (activeTab === 'draft') { groupScreen('ai', 'renderDraftScreen'); return; }
  if (activeTab === 'claude') { groupScreen('ai', 'renderClaudeScreen'); return; }
  if (activeTab === 'layers') { groupScreen('editors', 'renderLayersScreen'); return; }
  if (activeTab === 'trips') { renderTripsScreen(); return; }
  if (activeTab === 'closing') { groupScreen('memories', 'renderClosingScreen'); return; } // 4.29.0
  if (activeTab === 'proposal') { groupScreen('proposal', 'renderProposalScreen'); return; } // 11.5.0 (schedule-proposal): the preview
  if (activeTab === 'memory') { groupScreen('memories', 'renderMemoryScreen'); return; } // 4.28.0; archive-redraw: the draw never ends an archive view (goTab does, when the screen is chosen)
  if (activeTab === 'itinerary') { renderItineraryTab(); return; }
  if (activeTab === 'all') { renderAllTab(); return; }
  renderLayerTab(activeTab);
}

fmOnInput(document.getElementById('search'), v => { // 5.15.0 (ס6): one search - the word is one more filter of the places
  const el = document.getElementById('search'); FP.q = v.trim();
  document.getElementById('searchClear').hidden = !v;
  if (activeTab !== 'all' && activeTab !== 'map') { goTab('all'); el.focus(); return; }
  if (activeTab === 'map') rerenderKeepingMap(); else render();
});
act('search.clearTop', () => {
  const input = document.getElementById('search');
  input.value = ''; FP.q = '';
  document.getElementById('searchClear').hidden = true;
  input.focus(); return 'redraw';
});

function renderLegend() {
  const el = document.getElementById('legend'); if (!el) return;
  el.innerHTML = POINTS_GROUP.filter(l => l.id !== 'all').map(l =>
    `<span><span class="dot" style="background:${l.color}"></span>${escH(l.label)}</span>`
  ).join('');
}

function applyTheme() {
  const t = STATE.theme || 'auto';
  if (t === 'auto') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', t);
  document.getElementById('themeToggle').innerHTML = msi(t === 'dark' ? 'dark_mode' : t === 'light' ? 'light_mode' : 'contrast') + (t === 'dark' ? 'תצוגה: כהה' : t === 'light' ? 'תצוגה: בהירה' : 'תצוגה: אוטומטית');
}
const menuDD = document.getElementById('menuDD');
function closeMenu() { if (menuDD.hidden) return; menuDD.hidden = true; explainFree(true); } // the ⋮ menu's one close: what waited for it may open (the gate)
act('menu.toggle', () => { undoMenuSync(); reportMenuSync(); kitDotSync(); document.getElementById('aboutBtn').hidden = !aboutInside(); menuDD.hidden = !menuDD.hidden; explainSync(); if (!menuDD.hidden) popFit(menuDD); }); // the gate: the menu closes an open bubble and holds the ones due
function openMenuScreen(tab, anchor) {
  closeMenu(); FP.q = ''; document.getElementById('search').value = '';
  goTab(tab);
  if (anchor) setTimeout(() => reveal(document.getElementById(anchor), false, { align: 'start', instant: true }), 50);
}
act('menu.screen', c => openMenuScreen(c.v));
// round15-fixes item 6 (G158; decisions 2026-11-30 · Phone round 15's follow-up, Q2-Q3): ⋮'s last row "על מחתימים דרכון" opens the brochure
// (/about) inside the app, as settings' link does (the site's pages: js/terms-sources.js openSitePage, its group loaded); where the app is
// not on its site (the in-Claude copy, a file) the row is not shown - settings' link opens the page in a tab there
const aboutInside = () => !inClaude() && /^https?:$/.test(location.protocol);
act('menu.about', () => { closeMenu(); if (aboutInside()) viaGroup('management', 'openSitePage', 'about'); return 'quiet'; });
act('tour.start', () => { closeMenu(); viaGroup('management', 'startTour', true); }); // 9.6.0 (12ו): the opening and intros 1-4
// 5.15.0 (ד4): installing - a main line in ⋮, only when the app is not installed yet and not inside Claude (it can't be installed there).
// install-help (11.75.0; decisions 2026-11-28 · Clear install instructions, Q3-Q7): everything the window, the bar and the window after the
// install say and draw comes from the one source, INSTALL (js/install-help.js) - the same the install page (/install) and the brochure draw;
// here only the app's side: its window and layer, its actions, the bar's place and its mark on this device (DEV.installBarGone).
let _installEvt = null;
const INSTALL_SEEN = { installed: 0, tap: 0 }; // round13-fixes item 2: how many appinstalled came (the wait after 'accepted' reads it) and the latest one tap
function appInstalled() { try { return matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true; } catch (e) { return false; } }
// 9.3.0 (ס12-4): "inside Claude" by what works, never by the site's name (the published artifact's site wasn't recognized):
// a page running inside another page (the Claude app, a published artifact) gets no file picker. Then every file door is the paste
// window. 11.34.0 (P13, G82): only the frame counts - a picker that closed at once is no longer taken for "no picker"
function inClaude() { try { return window.self !== window.top; } catch (e) { return true; } }
function syncInstallBtn() { const b = document.getElementById('installBtn'); if (b) b.hidden = appInstalled() || inClaude(); }
function installDet() { return INSTALL.detect(INSTALL.env()); }
function installOpen() { const t = layerTop(); return !!(_sheetOpen && t && t.key === 'openInstallHelp'); }
// Chrome keeps its one-tap install (beforeinstallprompt): the window's "התקנה" opens the browser's own install window; the steps show only without it (Q6)
sysOn(window, 'beforeinstallprompt', e => { e.preventDefault(); _installEvt = e; syncInstallBtn(); if (installOpen()) openInstallHelp(); });
// Q5: from our button or the browser's own menu - a window that stays until closed, naming the home screen and the app drawer (never the old toast)
sysOn(window, 'appinstalled', () => { INSTALL_SEEN.installed++; _installEvt = null; syncInstallBtn(); installBarSync(); if (installOpen()) closeAllSheets(); openInstalled(); }); // the install window is done: the window after it takes its place
act('app.install', () => { closeMenu(); openInstallHelp(); });
// 10.5.0 (design-4 part 2): the window's frame; install-help: its content is the one source's - the detected case first, another browser's steps on a tap
function openInstallHelp(pick, none) { layerNote(openInstallHelp, arguments); const sheet = document.getElementById('sheet');
  sheet.innerHTML = `${fmHead('📲 ' + INSTALL.T.title, 'ihClose')}${INSTALL.html({ det: installDet(), pick, none, oneTap: !!_installEvt, host: location.hostname, send: true })}`;
  if (!installOpen()) showSheetBackdrop('openInstallHelp'); } // another browser's steps redraw in place (the frame follows the redraw)
act('install.case', c => { openInstallHelp(c.v); return 'quiet'; });
// round12-fixes item 3 (G151): a one tap that ends with nothing installed redraws the window with a line and the browser's steps (INSTALL.oneTap);
// round12-fixes-2 item 2: a late answer of the browser redraws it again ('accepted' removes the line)
// round13-fixes item 2 (G151, phone round 13: Samsung answered 'accepted' and made no app): after 'accepted', no appinstalled within
// INSTALL.INSTALLED_WAIT draws the same line and steps (with Samsung's shortcut line there); a window closed meanwhile is not opened again
act('install.prompt', async () => { const ev = _installEvt; if (!ev) { openInstallHelp(); return; }
  const n0 = INSTALL_SEEN.installed, tap = ++INSTALL_SEEN.tap; // only the latest tap's answers and wait draw (a new beforeinstallprompt may bring another tap)
  const drawn = async got => { if (tap !== INSTALL_SEEN.tap) return; syncInstallBtn(); if (installOpen()) openInstallHelp(undefined, got !== 'accepted');
    if (got === 'accepted' && !(await INSTALL.waitInstalled(() => INSTALL_SEEN.installed > n0)) && tap === INSTALL_SEEN.tap && installOpen()) openInstallHelp(undefined, true); };
  _installEvt = null; drawn(await INSTALL.oneTap(ev, null, drawn)); });
act('install.send', () => { deliverText(location.origin + '/install', 'הקישור להוראות ההתקנה הועתק'); }); // Q3: the install page, to someone stuck
function openInstalled() { layerNote(openInstalled, arguments); const sheet = document.getElementById('sheet');
  sheet.innerHTML = `${fmHead(INSTALL.T.afterTitle, 'ihDoneClose')}${INSTALL.afterHTML()}`; showSheetBackdrop('openInstalled'); }
// Q4: opened inside another app's built-in browser - a bar at the very top until closed on this device; the app goes on under it
function installBarHTML() { return INSTALL.barHTML(); } // built markup of the one source (constant texts)
function installBarSync() {
  const want = !DEV.installBarGone && !appInstalled() && !inClaude() && INSTALL.barWanted(installDet());
  let b = document.getElementById('ihBar');
  if (want && !b) { b = document.createElement('div'); b.id = 'ihBar'; b.className = 'ih-topbar'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', INSTALL.T.bar);
    b.innerHTML = installBarHTML(); document.body.prepend(b); }
  if (!want && b) b.remove();
  document.documentElement.classList.toggle('ih-on', want);
}
act('install.barX', () => { devSet({ installBarGone: true }); installBarSync(); });
// Android: the same address in the phone's main browser; when nothing left this page in 1.5 s, the steps (⋮, open in the browser); iPhone: the steps only
act('install.open', () => {
  if (installDet().os !== 'android') { openInstallHelp(); return; }
  installNav(INSTALL.intentURL(location.origin + location.pathname)); // security-rest (S10): never the whole address
  setTimeout(() => { if (!document.hidden) openInstallHelp(); }, 1500);
});
function installNav(u) { location.href = u; } // the one leave toward the browser (t1270 puts a recorder in its place: a headless browser's unknown scheme stalls the page)
syncInstallBtn(); installBarSync();
document.getElementById('menuVersion').textContent = APP_VERSION;
{ const mc = document.querySelector('meta[name="copyright"]'); if (mc) mc.content = copyrightText(); } // 10.6.1: the page head's copyright, computed
