// pulling a bottom sheet down closes it like ✕, with the question when there are changes (TOUCH 'pull', Q7): from anywhere in it,
// only when its content - and whatever scrolls under the finger - is at the top when the touch starts (not the tail of a fling)
gestureOn('pull', '#sheet', { touchOnly: true, at: TOUCH.pullAt, done: () => sheetAskCloseAll(), // Q3: the whole sheet, every inner step
  when: (sh, t) => { const top = layerTop(); if (!top || top.shape !== 'sheet' || sh.classList.contains('full') || t.closest('input, textarea, select, .leaflet-container, .g-pic')) return false;
    for (let n = t; n && n !== sh.parentElement; n = n.parentElement) if (n.scrollTop > 0) return false; return true; } });
// a sheet over a map (SHEET_PEEK): pulling up grows it to near full height; once grown, the pull above closes it
gestureOn('pull', '#sheet.peek', { touchOnly: true, at: .2, up: .12, done: (sh, dir) => { if (dir < 0) sh.classList.add('grown'); else sheetAskCloseAll(); },
  when: (sh, t) => { if (sh.classList.contains('grown') || t.closest('input, textarea, select, .leaflet-container')) return false;
    for (let n = t; n && n !== sh.parentElement; n = n.parentElement) if (n.scrollTop > 0) return false; return true; } });
act('sheet.grow', c => { const sh = c.el.closest('#sheet'); if (sh) sh.classList.toggle('grown'); return 'quiet'; });
// round6-behaviour (G117): back closes an open popup menu first and nothing else - the ⋮ menu, a map's type or tools menu (.ly-menu), a choice
// field's menu; the entry it took is made again (the guard on the bare page, the top layer's otherwise), so the next back goes on as before
function popMenuClose() { const m = [...document.querySelectorAll('.ly-menu')].pop(); if (m) { m.remove(); return true; } if (!menuDD.hidden) { closeMenu(); return true; } return false; }
// menu-scroll (decisions 2026-12-02 · Popup menus that scroll): every popup menu's one height rule, read by each of them - popFit(m) limits it from
// its top to the screen's bottom (popBottom: above the bottom navigation when it shows, else above the safe area; POP_GAP's margin); past it the
// menu scrolls within (.pop-fit; the page behind stays) and a thin shade at its bottom edge shows while rows lie below
// (.pop-more, gone at the end). It follows a resize, a scroll and its own rows while the menu is open, and lets go once it is closed or gone.
// A menu that places itself (a choice field's, above its field when there is no room below) passes its own place(), which reads popBottom.
const POP_GAP = 8, POP_MIN = 120, POP = sessionState('POP', () => ({ safe: null })); // mem-all-places: a page's map packs it
function popBottom() { const vh = window.innerHeight, nav = document.getElementById('bottomNav'), r = nav && nav.getBoundingClientRect();
  if (r && r.height && r.top < vh - 1) return r.top - POP_GAP; // the navigation shows: above it (its own padding holds the safe area)
  if (!POP.safe) { POP.safe = document.createElement('div'); POP.safe.style.cssText = 'position:fixed;left:0;bottom:0;width:0;visibility:hidden;pointer-events:none;height:env(safe-area-inset-bottom,0px)'; document.body.appendChild(POP.safe); }
  return vh - POP.safe.offsetHeight - POP_GAP; }
function popFit(m, place) { if (!m) return; if (m._popFit) { m._popFit(); return; } m.classList.add('pop-fit'); let ro = null;
  const off = () => { sysOff(window, 'resize', fit); sysOff(window, 'scroll', fit, true); if (ro) ro.disconnect(); m._popFit = null; m.classList.remove('pop-more'); };
  const fit = () => { if (!m.isConnected || m.hidden) { off(); return; }
    if (place) place(); else { const mh = Math.max(POP_MIN, Math.floor(popBottom() - m.getBoundingClientRect().top)) + 'px'; if (m.style.maxHeight !== mh) m.style.maxHeight = mh; }
    m.classList.toggle('pop-more', m.scrollHeight - m.scrollTop - m.clientHeight > 1); };
  m._popFit = fit; sysOn(window, 'resize', fit); sysOn(window, 'scroll', fit, true); // a scroll inside the menu reaches here too (capture): the shade follows it
  if (window.ResizeObserver) { ro = new ResizeObserver(fit); ro.observe(m); ro.observe(document.body); } fit(); }
// the one back handler: the top layer, whatever it is
layerOn(window, 'popstate', () => {
  const st = history.state || {}, under = _exitGuard && !st.exitGuard && !st.layer && !st.sure; if (under) _exitGuard = false; // back-exit: back went under the guard
  if (_ignorePops > 0) { _ignorePops--; if (!_ignorePops) { layerPushFlush(); exitGuardSync(); } return; }
  if (sureClose()) { if (_sureEntry) { _sureEntry = false; exitGuardSync(); return; } /* back-exit-fix (finding 3): back took the dialog's own entry - nothing under it moved */
    if (layerTop()) layerPushHistory(); return; } // 10.13.0: back closes the confirmation dialog first; the window under it stays (a dialog with no entry - opened before a touch after a share start)
  if (popMenuClose()) { if (layerTop()) layerPushHistory(); else exitGuardSync(); return; } // round6-behaviour (G117): a menu first
  if (under && !layerTop()) { if (viewOn()) { viewBack(); exitGuardSync(); return; } exitWarnShow(); return; } // back-exit: a leave press - the message; a second one within it leaves; destination-view (Q4): in a view, back ends it
  layerAskClose(true); exitGuardSync();
});
layerOn(document, 'keydown', e => { if (e.key !== 'Escape') return; if (sureDismiss() || popMenuClose() || !layerTop()) return; layerAskClose(false); });
// place-find (G68): the first touch or key after a share start makes the windows' waiting history entries (with an activation)
// back-exit: the same first touch or key arms the exit guard - at once, so it is under the entry of a window this tap opens (and under the waiting ones)
layerOn(window, 'click', () => { _exitAct = true; exitGuardSync(); if (_pushNoAct) setTimeout(layerPushActFlush, 0); }, true); // a tap (TOUCH owns pointer events - t920)
layerOn(window, 'keydown', e => { if (e.key === 'Escape') _exitEsc = Date.now(); _exitAct = true; exitGuardSync(); if (_pushNoAct) setTimeout(layerPushActFlush, 0); }, true);
// 4.12.1: lock the page under a dialog where it is (overflow:hidden on html made phones jump to the top and back)
let _lockY = 0, _unlockAt = 0;
function lockPage() { const h = document.documentElement; if (h.classList.contains('sheet-open')) return; _lockY = window.scrollY; h.classList.add('sheet-open'); } // 4.20.1: the page is left as it is
function unlockPage() { const h = document.documentElement; if (!h.classList.contains('sheet-open')) return; h.classList.remove('sheet-open'); if (Math.abs(window.scrollY - _lockY) > 2) appScroll(_lockY); _unlockAt = Date.now(); }
layerOn(document.getElementById('sheetBackdrop'), 'click', e => { if (e.target.id === 'sheetBackdrop') sheetAskCloseAll(); }); // Q3: a tap outside closes the whole sheet
