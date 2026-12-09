// ================= "מה חדש" - THE SCREEN (whatsnew-group; decisions 2026-12-05 · Review of `fold-choice`, Q1 (3)) =================
// The screen of "מה חדש" and its list, with the text (content/whatsnew.js) in a group of their own, loaded only when the screen opens
// (render-menu.js: groupScreen('whatsnew', ...)) - every version's lines no longer grow the management group. Moved from tour.js.
function renderWhatsNewScreen() {
  document.getElementById('main').innerHTML = `<div class="section-head gd-head"><h2>מה חדש</h2></div><div class="gd-hero"><h3>מה חדש בדרכון</h3><p>${CHANGELOG.length ? ('כל גרסה נפתחת בנגיעה' + SEP) : ''}גרסה ${APP_VERSION}</p></div><div class="info-block wn-list" id="changelogWidget"></div>`; // 10.3.0 (design-3)
  renderChangelog();
}
function renderChangelog() {
  const el = document.getElementById('changelogWidget');
  if (!el) return;
  const vnum = v => v.split('.').reduce((a, x) => a * 1000 + Number(x), 0); // 4.26.0: by version number, not by place in the list
  const sorted = [...CHANGELOG].sort((a, b) => vnum(b.version) - vnum(a.version)); // newest first
  if (!sorted.length) { el.innerHTML = emptyHTML(msi('new_releases'), 'כאן יופיע מה שתרגישו בכל עדכון.', 'empty-note', 'עוד אין כאן עדכונים'); return; } // 10.14.0 (guide diet Q5)
  el.innerHTML = sorted.map((v, i) => `
    <div class="sub-accordion-item${i === 0 ? ' wn-new' : ''}" data-open="${i===0}">
      <button class="sub-accordion-header t-wrap" data-act="acc.toggle"><span class="wn-v">${i === 0 ? msi('new_releases', { size: 18, fill: true }) : ''}<b>גרסה ${v.version}</b>${i === 0 ? '<span class="wn-badge">חדש</span>' : ''}</span><small>${v.date}</small> <span class="accordion-arrow">${msi('expand_more')}</span></button>
      <div class="sub-accordion-body"><ul style="margin:0;padding-inline-start:18px;">${v.items.map(it => `<li style="margin-bottom:4px;font-size:var(--fs-body);">${it}</li>`).join('')}</ul></div>
    </div>`).join('');
;
}
