// ---- the one frame (decision 7): every window gets the same head; bottom sheets a handle (swipe down closes) ----
function sheetFrame(sheet, e) {
  const head = sheet.querySelector(':scope > .sheet-head, :scope > .iw > .sheet-head'); // 10.2.0: the details window's head is the expanded card's (inside .iw)
  if (head && head.parentElement === sheet && head !== sheet.firstElementChild) sheet.prepend(head);
  const full = !!(e && SHEET_FULL.has(e.key));
  if (head && head.parentElement === sheet) winHeadFrame(sheet, head, full);
  sheet.querySelectorAll('.ta-item:not([data-framed])').forEach(menuRowFrame);
  sheet.querySelectorAll(':scope > .sheet-save-bar > button:not([data-framed]), :scope > .sheet-save-bar > .card-acts button:not([data-framed]), :scope > .sheet-head > .head-save:not([data-framed])').forEach(btnIconFrame); // card-actions: a file window's actions sit in the component
  let h = sheet.querySelector('.sheet-handle'); // a bottom sheet: a small handle at the top of its head
  if (!full && !h) { h = document.createElement('div'); h.className = 'sheet-handle'; h.setAttribute('aria-hidden', 'true'); (head || sheet).prepend(h); }
  if (full && h) h.remove();
  sheetBackFrame(sheet, head, e);
  if (h) { if (e && SHEET_PEEK.has(e.key)) { h.dataset.act = 'sheet.grow'; h.setAttribute('role', 'button'); h.setAttribute('aria-hidden', 'false'); h.setAttribute('aria-label', 'הגדלה'); } else if (h.dataset.act) { delete h.dataset.act; h.removeAttribute('role'); h.removeAttribute('aria-label'); h.setAttribute('aria-hidden', 'true'); } }
  // the end group of actions (fmEndActs) sits at the end of the content, not floating
  const del = sheet.querySelector(':scope > .fm-acts'), bar = sheet.querySelector(':scope > .sheet-save-bar');
  if (del && bar && del.nextElementSibling !== bar) { const err = bar.previousElementSibling && bar.previousElementSibling.classList.contains('sh-error') ? bar.previousElementSibling : null; (err || bar).before(del); }
  ellFitSoon();
}
// windows-inner-steps (Q2): an inner step's head starts with a back arrow (one step back); the first step has none
function sheetBackFrame(sheet, head, e) {
  const on = !!(e && e.step && e.shape === 'sheet'), b = head ? head.querySelector(':scope > .sheet-back') : null;
  if (!on) { if (b) b.remove(); return; }
  if (!head) { head = document.createElement('div'); head.className = 'sheet-head sheet-head-bare'; const hh = sheet.querySelector(':scope > .sheet-handle'); sheet.prepend(head); if (hh) head.prepend(hh); } // a window with no head of its own gets one for the arrow
  if (b) return;
  head.insertAdjacentHTML('afterbegin', `<button type="button" class="top-ic sheet-back" data-act="win.back" aria-label="חזרה" title="חזרה">${msi('arrow_back')}</button>`);
}
// 10.4.0 (design-4, look.md "Windows and forms"): the two window shapes share one head, shaped here once for every window.
// A bottom sheet: the handle, the title with the window's leading icon (its leading emoji becomes a line icon) and ⓘ, no ✕
// (pull down, back, a tap outside); its actions in a pinned footer. A full-screen dialog (SHEET_FULL): ✕ at the start, the title
// in words, and the form's "שמירה" (#fmSave) as a filled button at the end of the top bar - the form scrolls under it.
const HEAD_MS = { '✏️': 'edit', '✏': 'edit', '＋': 'add', '+': 'add', '🎨': 'palette', '🧭': 'route', '🕐': 'schedule', '📝': 'edit_note', '↩️': 'undo', '↺': 'restart_alt', '📚': 'auto_stories',
  '📤': 'ios_share', '🗄️': 'inventory_2', '🧳': 'luggage', '📲': 'install_mobile', '💬': 'chat', '✋': 'back_hand', 'ℹ️': 'info', [SY.days]: 'calendar_month', [SY.hide]: 'visibility_off',
  [SY.group]: 'groups', '📋': 'content_paste', '⧉': 'content_copy', '🏙️': 'location_city', '🏨': 'hotel', '📄': 'description', [SY.map]: 'map', '📥': 'download', '🖼️': 'image',
  '✂️': 'crop', '🔗': 'link', '💾': 'save', '📷': 'photo_camera', [SY.fav]: 'star', [SY.del]: 'delete', [SY.all]: 'public', [SY.place]: 'location_on', '♻️': 'restore', '🎁': 'redeem',
  '🏁': 'sports_score', '🔄': 'refresh', '📜': 'history', '⚙️': 'settings', '🧹': 'delete_sweep', [SY.book]: 'event_available' }; // 10.8.0 (design-icons): more leading symbols as line icons; 📦 "מחוץ לטיול" is the chair (Q16)
// final-review-fixes (family B): a head's title is one line that shortens with "…" and never loses a letter without it. The title
// box is a flex row (icon, words, ⓘ), and "…" does not work on a flex row's bare text - so every run of bare text gets its own box
// (.head-f). The variable part of a title is isolated (<bdi class="nm">, nameB) and shrinks first, in its own direction: a Latin name
// in a Hebrew title is cut at its end, not at its start. A bare "fixed words · name" is split at its first " · " by the same rule,
// so a title needs no markup of its own for it. A tap on a cut title shows it whole (txt.full).
function headFit(b) { if (!b) return; const isNm = n => n.nodeType === 1 && n.classList.contains('nm'), isTx = n => n.nodeType === 3;
  const runs = []; let run = null;
  [...b.childNodes].forEach(n => { if (isTx(n) || isNm(n)) { if (!run) runs.push(run = []); run.push(n); } else run = null; });
  runs.forEach(r => { if (!r.some(n => isTx(n) && n.data.trim())) return;
    let parts = []; r.forEach(n => { const z = parts[parts.length - 1]; if (isTx(n)) { if (z && z.t != null) z.t += n.data; else parts.push({ t: n.data }); } else parts.push({ el: n }); });
    parts.forEach(x => { if (x.t != null) x.t = x.t.replace(/\s+/g, ' '); }); parts = parts.filter(x => x.el || x.t);
    if (parts.length === 1) { const t = parts[0].t.trim(), i = t.indexOf(' · '); // "fixed · name": the name is the variable part
      if (i > 0 && /[\u0590-\u05FFA-Za-z0-9]/.test(t.slice(i + 3))) { const nm = document.createElement('bdi'); nm.className = 'nm t-ell'; nm.textContent = t.slice(i + 3); nm.dir = txtDir(nm.textContent); parts = [{ t: t.slice(0, i + 3) }, { el: nm }]; }
      else parts = [{ t }]; }
    if (parts[0].t) parts[0].t = parts[0].t.replace(/^ /, ''); const z = parts[parts.length - 1]; if (z.t) z.t = z.t.replace(/ $/, '');
    const mk = t => { const s = document.createElement('span'); s.className = 'head-f'; s.textContent = t; return s; };
    const els = parts.filter(x => x.el || x.t).map(x => x.el || mk(x.t)); let box = els[0];
    if (els.length > 1) { box = document.createElement('span'); box.className = 'head-t'; }
    r[0].before(box); r.forEach(n => { if (n !== box) n.remove(); }); if (els.length > 1) els.forEach(e => box.appendChild(e)); });
  if (!b.dataset.act && b.querySelector('.head-f, .nm')) b.dataset.act = 'txt.full'; ellFitSoon(); }
function winHeadFrame(sheet, head, full) {
  if (head.dataset.framed === (full ? 'f' : 's')) return; head.dataset.framed = full ? 'f' : 's';
  const b = head.querySelector(':scope > b'), n = b && b.firstChild;
  if (n && n.nodeType === 3) { const m = n.data.match(/^\s*([^\s\u0590-\u05FFA-Za-z0-9"(«'.]+)\s+/);
    if (m && !/[⁦⁧⁨]/.test(m[1])) { const ic = HEAD_MS[m[1]] || HEAD_MS[m[1].replace(/\uFE0F/g, '')];
      if (full) n.data = n.data.slice(m[0].length);
      else if (ic) { n.data = n.data.slice(m[0].length); b.insertAdjacentHTML('afterbegin', msi(ic, { cls: 'head-ic' })); } } }
  else if (full && b) { const f = b.firstElementChild; if (f && f === b.firstChild && /\b(msi|sym)\b/.test(f.className)) f.remove(); }
  if (b && sheet.querySelector(':scope > .sh-why') && !b.querySelector('[data-v="here"]')) b.insertAdjacentHTML('beforeend', ' ' + tipI('here'));
  headFit(b);
  const x = head.querySelector(':scope > .sheet-x[data-act="win.close"]');
  if (x && x.id) head.dataset.xid = x.id; // the window's name for tests (the ✕ of a bottom sheet goes)
  if (x && !full) x.remove();
  else if (x) { x.innerHTML = msi('close'); x.classList.add('top-ic'); x.title = 'סגירה'; head.prepend(x); }
  if (!full) return;
  const sv = sheet.querySelector(':scope > .sheet-save-bar > #fmSave');
  if (sv) { const bar = sv.parentElement; sv.classList.add('head-save'); head.appendChild(sv);
    if (!bar.querySelector('button, a, label, [role=button]')) bar.classList.add('bar-empty'); }
}
// a menu row (⋯ menus, short choices - look.md "Menus, choices and plan repairs"): an icon, the action, a supporting line
Object.assign(HEAD_MS, { '📌': 'push_pin', '📖': 'menu_book', '📦': 'chair', '↕️': 'swap_vert', '💌': 'favorite', '🖨️': 'print', '📱': 'smartphone', [SY.closed]: 'block', [SY.gone]: 'wrong_location' }); // 10.15.0 (design-review Q1): ⛔ and 🚫 no longer share block
function menuRowFrame(el) { el.dataset.framed = '1'; const n = el.firstChild;
  if (n && n.nodeType === 3) { const m = n.data.match(/^\s*([^\s\u0590-\u05FFA-Za-z0-9"(«'.]+)\s+/), ic = m && (HEAD_MS[m[1]] || HEAD_MS[m[1].replace(/\uFE0F/g, '')]);
    if (ic) { n.data = n.data.slice(m[0].length); el.insertAdjacentHTML('afterbegin', msi(ic, { cls: 'ta-ic' })); } }
  else if (n && n.nodeType === 1 && n.classList.contains('msi')) n.classList.add('ta-ic');
  if (!el.querySelector(':scope > .ta-ic')) el.insertAdjacentHTML('afterbegin', '<span class="ta-ic msi" aria-hidden="true"></span>');
  const kids = [...el.childNodes].filter(k => !(k.nodeType === 1 && k.classList.contains('ta-ic'))), w = document.createElement('span'); w.className = 'ta-t'; kids.forEach(k => w.appendChild(k)); el.appendChild(w); }
function btnIconFrame(el) { el.dataset.framed = '1'; const n = el.firstChild; if (!n || n.nodeType !== 3) return; // a window's button: its leading emoji becomes a line icon
  const m = n.data.match(/^\s*([^\s\u0590-\u05FFA-Za-z0-9"(«'.]+)\s+/), ic = m && (HEAD_MS[m[1]] || HEAD_MS[m[1].replace(/\uFE0F/g, '')] || (m[1] === '✓' ? 'check' : ''));
  if (ic) { n.data = n.data.slice(m[0].length); el.insertAdjacentHTML('afterbegin', msi(ic, { size: 18 })); } }
