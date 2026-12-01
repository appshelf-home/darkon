// מחתימים דרכון · the install pages' wiring (task brochure-page, 11.77.0; decisions 2026-11-28 · Clear install instructions, Q3, Q9): the one
// wiring of the site's pages that show the install instructions - the install page (install.html, /install) and the brochure (about.html,
// /about). It is not a part of the app (order.json "outside"): the build (tests/build.py site_page) puts it into each page at its marker
// <!--INSTALL-PAGE-->, after the one source (generated/install-qr.js + js/install-help.js, <!--INSTALL-SCRIPT-->). The source draws; here
// only where it goes (#ih), the actions (data-act), the bar's mark (the same key as the app's), the dialog after the install (#ihAfter).
// Before brochure-page this wiring was the install page's own script; it moved here so the brochure carries no copy of it.
// IHPAGE: what a page may ask of it - det (where the user is), oneTap() (the browser kept its one-tap install), go() (that install, as
// "התקנה" in #ih does), onDraw (called after every draw; the brochure redraws its own buttons there), installed() (brochure-page-2, G174:
// the page learned from the browser that the app is installed - the one source's installed form from then on).
var IHPAGE = (function () {
  var det = INSTALL.detect(INSTALL.env()), evt = null, pick = null, has = false, installs = 0, taps = 0, box = document.getElementById('ih'), bar = document.getElementById('ihBar');
  var self = { det: det, onDraw: null, oneTap: function () { return !!evt; }, go: go, installed: function () { has = true; draw(); } };
  function draw(none) { box.innerHTML = INSTALL.html({ det: det, pick: pick, none: none, oneTap: !!evt, has: has, host: location.hostname, page: true }); if (self.onDraw) self.onDraw(); }
  function mark(set) {
    try { var o = JSON.parse(localStorage.getItem(INSTALL.barKey) || '{}') || {}; if (set) { o[INSTALL.barField] = true; localStorage.setItem(INSTALL.barKey, JSON.stringify(o)); } return !!o[INSTALL.barField]; }
    catch (e) { return !!set; }
  }
  function barSync(gone) {
    var on = INSTALL.barWanted(det) && !gone;
    if (on && !bar.firstChild) { bar.innerHTML = INSTALL.barHTML(); bar.setAttribute('aria-label', INSTALL.T.bar); }
    bar.hidden = !on; document.documentElement.classList.toggle('ih-on', on);
  }
  function after() {
    var d = document.getElementById('ihAfter');
    document.getElementById('ihAfterT').textContent = INSTALL.T.afterTitle; document.getElementById('ihAfterB').innerHTML = INSTALL.afterHTML();
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  }
  function go() { // the browser's own install window (G151: never a silent redraw; round12-fixes-2: a late answer redraws too)
    if (!evt) return false;
    var ev = evt, n0 = installs, tap = ++taps; evt = null;
    var drawn = function (got) { if (tap !== taps) return; draw(got !== 'accepted'); // round13-fixes item 2: 'accepted' with no appinstalled within INSTALL.INSTALLED_WAIT - the line and the steps; only the latest tap draws
      if (got === 'accepted') INSTALL.waitInstalled(function () { return installs > n0; }).then(function (ok) { if (!ok && tap === taps) draw(true); }); };
    INSTALL.oneTap(ev, null, drawn).then(drawn);
    return true;
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-act]'); if (!t) return;
    var a = t.getAttribute('data-act');
    if (a === 'install.case') { pick = t.getAttribute('data-v'); draw(); }
    else if (a === 'install.prompt') go();
    else if (a === 'install.barX') barSync(mark(true));
    else if (a === 'install.open') {
      pick = null; draw();
      if (det.os === 'android') { window.ihNav(INSTALL.intentURL(location.href)); setTimeout(function () { if (!document.hidden) box.scrollIntoView(); }, 1500); }
      else box.scrollIntoView();
    }
  });
  window.ihNav = window.ihNav || function (u) { location.href = u; }; // the one leave toward the browser (t1270 puts a recorder in its place)
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); evt = e; draw(); });
  addEventListener('appinstalled', function () { installs++; evt = null; draw(); after(); });
  draw(); barSync(mark(false));
  return self;
})();
