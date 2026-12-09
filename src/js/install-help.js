// ================= INSTALL-HELP (install-help, 11.75.0; decisions 2026-11-28 · Clear install instructions, Q3-Q7) =================
// The one source of everything about installing: where the user is (detect), the steps of each case, their texts and their drawn pictures,
// the bar inside another app's browser and the window after the install. The app joins this part (side main, right after its basics) and
// the build puts the same part, with css/install-help.css and generated/install-qr.js, into the site's install page (install.html, /install)
// and later the brochure (brochure-page) - a page carries no copy of its own (tests/t1270.py). So this part names nothing of the app: no
// global of another part, no storage, no listener, no DOM write - it returns facts and markup, and each host draws them, wires the actions
// (data-act: install.case, install.prompt, install.open, install.barX, install.send) and keeps the bar's mark (barKey / barField).
// The browsers and their order: Q6 (StatCounter, mobile, Israel, read 28.11.2026); the menu names: notes/install-help/browsers.md (dated).
const INSTALL = (() => {
  const NAME = 'דרכון';
  // ---- where the user is: one pure function over what the browser says (the host passes it; env() reads it in a browser) ----
  // Another app's built-in browser: by its user agent's own token, or an Android WebView ("; wv)"), or an iPhone WebKit view with no
  // "Safari/" token. Some (Gmail's and Telegram's on Android, Custom Tabs) look exactly like Chrome - the general line covers them.
  const APPS = [['whatsapp', /WhatsApp/i], ['facebook', /FBAN|FBAV|FB_IAB|FBIOS/], ['messenger', /Messenger/], ['instagram', /Instagram/],
    ['telegram', /Telegram/i], ['tiktok', /musical_ly|BytedanceWebview|TikTok/i], ['snapchat', /Snapchat/i], ['linkedin', /LinkedInApp/],
    ['line', /\bLine\//], ['twitter', /Twitter/i], ['pinterest', /Pinterest/i], ['google', /\bGSA\//], ['gmail', /Gmail/i]];
  function env() {
    let standalone = false, framed = false;
    try { standalone = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true; } catch (e) {}
    try { framed = window.self !== window.top; } catch (e) { framed = true; }
    // round15-fixes item 7 (G162): related - the browser can say whether the app is installed (navigator.getInstalledRelatedApps, Chrome on Android)
    return { ua: navigator.userAgent || '', touch: navigator.maxTouchPoints || 0, standalone, framed, related: typeof navigator.getInstalledRelatedApps === 'function' };
  }
  function detect(e) {
    const ua = e.ua || '', app = (APPS.find(([, re]) => re.test(ua)) || [])[0] || '';
    if (e.framed) return { id: 'framed', os: '' };
    if (e.standalone) return { id: 'installed', os: '' };
    const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && e.touch > 1), android = /Android/i.test(ua);
    if (android) {
      if (app || /; wv\)/.test(ua)) return { id: 'inapp-android', os: 'android', app: app || 'webview' };
      if (/SamsungBrowser\//.test(ua)) return { id: 'samsung', os: 'android' };
      if (/Firefox\/|OPR\/|EdgA\/|YaBrowser|UCBrowser|MiuiBrowser|HuaweiBrowser|HeyTapBrowser|Vivaldi|DuckDuckGo|Brave/.test(ua)) return { id: 'other-android', os: 'android' };
      return /Chrome\/\d/.test(ua) ? { id: 'chrome-android', os: 'android' } : { id: 'other-android', os: 'android' };
    }
    if (ios) {
      if (app) return { id: 'inapp-ios', os: 'ios', app };
      if (/CriOS\//.test(ua)) return { id: 'chrome-ios', os: 'ios' };
      if (/FxiOS|EdgiOS|OPiOS|OPT\/|DuckDuckGo|YaBrowser|Brave/.test(ua)) return { id: 'other-ios', os: 'ios' };
      return /Safari\//.test(ua) && /Version\//.test(ua) ? { id: 'safari-ios', os: 'ios' } : { id: 'inapp-ios', os: 'ios', app: 'webview' };
    }
    return /Mobi|Tablet/i.test(ua) ? { id: 'other-android', os: 'android' } : { id: 'desktop', os: 'desktop' };
  }
  // ---- the texts (Hebrew, plural; the browsers' own words in quotes, as they show - notes/install-help/browsers.md) ----
  const T = {
    title: 'התקנה כאפליקציה',
    intro: `${NAME} עובד הכי טוב כאפליקציה בטלפון: נפתח מהאייקון, בלי שורת כתובת, וגם בלי רשת.`,
    oneTap: 'התקנה', oneTapLine: 'הדפדפן יפתח חלון קטן - מאשרים בו "התקנה".',
    oneTapNone: 'לא הותקן הפעם. אפשר להתקין לפי השלבים כאן.', // round12-fixes item 3 (G151): the one tap ended with nothing installed
    locked: 'לא נוסף? בהגדרות של מסך הבית מבטלים את "נעילת פריסת מסך הבית".', // round12-fixes item 2 (G152): One UI's locked layout
    // lab-test-only item 3 (G156): Samsung's "מסך הבית" only as the last resort, with what it makes - a line of Samsung's steps wherever they
    // show (round13-fixes item 2's line under "לא הותקן הפעם" merged into it)
    samsungLast: 'אין התקנה בתפריט? "הוספת דף אל" (\u2068Add\u00a0page\u00a0to\u2069) ואז "מסך הבית" (\u2068Home\u00a0screen\u2069) יוצרים קיצור שנפתח עם שורת הכתובת - לא את האפליקציה.',
    general: 'אין כפתור התקנה בתפריט? כנראה שהקישור נפתח בתוך אפליקציה אחרת (כמו וואטסאפ) - פתחו אותו בדפדפן.',
    otherHead: 'ההוראות לדפדפן אחר', send: 'שליחת ההוראות למישהו שנתקע',
    bar: 'כדי להתקין, פתחו בדפדפן', barGo: 'פתיחה בדפדפן',
    installed: `${NAME} כבר מותקן במכשיר הזה.`, openApp: `פתיחת ${NAME}`,
    // round15-fixes item 7 (G162; decisions 2026-11-30 · Phone round 15's follow-up, Q4): where the browser cannot tell whether the app is
    // installed (no getInstalledRelatedApps: Safari, Samsung Internet, …), one line under the lead - the same in the app's window, /install and the brochure
    already: `כבר התקנתם? פותחים את ${NAME} מהמסך הראשי.`,
    afterTitle: `${NAME} הותקן`,
    afterWhere: `האייקון "${NAME}" נמצא במסך הבית או במגירת האפליקציות: מחליקים למעלה ממסך הבית ומחפשים "${NAME}".`,
    afterAdd: 'כדי להוסיף אותו למסך הבית: לחיצה ארוכה על האייקון במגירה ← "הוספה למסך הבית".',
    afterIos: `בסוף האייקון "${NAME}" נמצא במסך הבית, ונפתח כמו אפליקציה רגילה.`,
    desktopUse: `אפשר גם להשתמש ב${NAME} כאן, בדפדפן של המחשב.`,
    easyAndroid: 'הכי פשוט: פתחו את הקישור בכרום.', easyIos: 'הכי פשוט: פתחו את הקישור בספארי.',
  };
  // the last step of every set of steps that installs (Q5): where the icon is - the same text as the window after the install
  const AFTER = { pic: 'home', text: `${T.afterWhere} ${T.afterAdd}` }, AFTER_IOS = { pic: 'home-ios', text: T.afterIos };
  const CASES = {
    'chrome-android': { name: 'כרום באנדרואיד', os: 'android', steps: [
      { pic: 'chrome-dots', text: 'נוגעים ב-⋮ בפינה העליונה של כרום.' },
      { pic: 'menu-install', text: 'בוחרים "התקנת אפליקציה" (או "הוספה למסך הבית" ואז "התקנה").' }, AFTER] },
    // round13-fixes item 3 (G153, phone round 13 on iOS 26 in English): Safari's page menu ≡ sits inside the address bar at the bottom (⋯ beside
    // it in the compact layout) and holds "שיתוף" (Share); the share sheet's list holds "הוספה למסך הבית" (Add to Home Screen), sometimes
    // only after "עוד" (View More); older versions show the share button in the bar itself - one clause. The menu's words in Hebrew and English.
    'safari-ios': { name: 'ספארי באייפון', os: 'ios', steps: [
      { pic: 'safari-menu', text: 'נוגעים ב-≡ בתוך שורת הכתובת שבתחתית (או ב-⋯ לידה), ובוחרים "שיתוף" (\u2068Share\u2069). בגרסאות ישנות: כפתור השיתוף, ריבוע עם חץ, בסרגל.' },
      { pic: 'share-add', text: 'גוללים ובוחרים "הוספה למסך הבית" (\u2068Add\u00a0to\u00a0Home\u00a0Screen\u2069) - אם אינו מופיע, קודם "עוד" (\u2068View\u00a0More\u2069) - ואז "הוספה" (\u2068Add\u2069).' }, AFTER_IOS] },
    samsung: { name: 'סמסונג אינטרנט', os: 'android', steps: [
      // round12-fixes item 2 (G150, phone round 12 on a Galaxy S26): the bottom bar's menu is ⋮ (≡ in older versions); the menu's words in
      // Hebrew and in English, as the browser may run in either; the locked home screen (G152) in one line after the steps
      // lab-test-only item 3 (G156, phone round 14: Samsung installs Darkon since 11.76.4): the menu's own install, "Install as web app" (the
      // English seen on the owner's phone; the Hebrew words not seen); "מסך הבית" makes a shortcut with the address bar - the last resort, one line
      { pic: 'samsung-menu', text: 'נוגעים ב-⋮ (שלוש נקודות) בסרגל שבתחתית המסך. בגרסאות ישנות שם ≡ (שלושה קווים).' },
      { pic: 'samsung-install', text: 'בוחרים "התקנה כאפליקציית אינטרנט" (\u2068Install\u00a0as\u00a0web\u00a0app\u2069) ומאשרים. סמל של הורדה או + בשורת הכתובת עושה את אותו הדבר.' }, AFTER], notes: [{ t: T.samsungLast, cls: 'ih-short' }, { t: T.locked }] },
    'chrome-ios': { name: 'כרום באייפון', os: 'ios', steps: [
      { pic: 'chrome-ios-share', text: 'נוגעים בכפתור השיתוף - ריבוע עם חץ - בשורת הכתובת למעלה.' },
      { pic: 'share-add', text: 'בוחרים "הוספה למסך הבית", ואז "הוספה".' }, AFTER_IOS] },
    'other-android': { name: 'דפדפן אחר', os: 'android', easy: T.easyAndroid, steps: [
      { pic: 'any-menu', text: 'פותחים את התפריט של הדפדפן (⋮ או ≡).' },
      { pic: 'menu-install', text: 'מחפשים בו "התקנה" או "הוספה למסך הבית".' }, AFTER] },
    'other-ios': { name: 'דפדפן אחר', os: 'ios', easy: T.easyIos, steps: [
      { pic: 'any-menu', text: 'פותחים את התפריט של הדפדפן או את כפתור השיתוף.' },
      { pic: 'share-add', text: 'מחפשים "הוספה למסך הבית".' }, AFTER_IOS] },
    'inapp-android': { name: 'בתוך אפליקציה אחרת', os: 'android', inapp: true, steps: [
      { pic: 'inapp-dots', text: 'נוגעים ב-⋮ למעלה (בחלק מהאפליקציות ⋯).' },
      { pic: 'menu-browser', text: 'בוחרים "פתיחה בדפדפן" (או "פתיחה בכרום").' },
      { pic: 'browser', text: 'הדף נפתח בדפדפן - ושם ממשיכים להתקנה.' }] },
    'inapp-ios': { name: 'בתוך אפליקציה אחרת', os: 'ios', inapp: true, steps: [
      { pic: 'inapp-ios', text: 'נוגעים ב-⋯ או בסמל של מצפן או שיתוף - למעלה או למטה.' },
      { pic: 'menu-browser', text: 'בוחרים "פתיחה בספארי".' },
      { pic: 'browser', text: 'הדף נפתח בספארי - ושם ממשיכים להתקנה.' }] },
    desktop: { name: 'מחשב', os: 'desktop', steps: [
      { pic: 'qr', text: 'סורקים את הקוד במצלמה של הטלפון.' },
      { pic: 'phone-page', text: 'בטלפון נפתחות ההוראות שמתאימות לו.' }] },
  };
  const PICK = ['chrome-android', 'safari-ios', 'samsung', 'chrome-ios', 'other', 'desktop']; // Q6's order; "other" follows the device
  // ---- the drawn pictures (Q7): a schematic phone in the app's look, the place to tap ringed; classes from css/install-help.css ----
  // Every number reaches the markup through toFixed and every name through encodeURIComponent; the buttons' shapes are drawn at the
  // origin and moved by a transform - so nothing but a number or a literal is ever written into an attribute (t1058's sinks).
  const at = (x, y) => `transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"`;
  const box = (cls, x, y, w, h, r) => `<rect class="${encodeURIComponent(cls)}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${r.toFixed(1)}"/>`;
  const bar = (cls, x, y, w) => box(cls, x, y - 1, w, 2, 1); // a line of text, drawn as a thin rounded bar
  const SH = { // the browsers' buttons by their shape, at the origin
    dots: '<circle class="ih-ink" cy="-3" r="1.3"/><circle class="ih-ink" r="1.3"/><circle class="ih-ink" cy="3" r="1.3"/>',
    hdots: '<circle class="ih-ink" cx="-3" r="1.2"/><circle class="ih-ink" r="1.2"/><circle class="ih-ink" cx="3" r="1.2"/>',
    lines: '<path class="ih-line" d="M-4 -3h8M-4 0h8M-4 3h8"/>',
    share: '<path class="ih-line" d="M-3.5 -1.5h-1v7h9v-7h-1M0 2v-8M-2.5 -3.5l2.5-2.5 2.5 2.5"/>',
    x: '<path class="ih-line" d="M-3 -3l6 6M3 -3l-6 6"/>',
    up: '<path class="ih-line" d="M0 5v-10M-3.5 -1.5l3.5-3.5 3.5 3.5"/>',
    inst: '<path class="ih-line" d="M-1.5 -2v4h3v-4M0 -1.5v2.5"/>',
    add: '<path class="ih-line" d="M-2 -2h4v4h-4zM0 -1v2M-1 0h2"/>',
    globe: '<circle class="ih-line" r="2.5"/>',
    ring: '<circle class="ih-ring" r="6"/>', ring7: '<circle class="ih-ring" r="7"/>', wide: '<ellipse class="ih-ring" rx="21" ry="6.5"/>',
    icon: '<image href="./icon-192.png" x="-3.5" y="-3.5" width="7" height="7"/>',
  };
  const g = (x, y, ...names) => `<g ${at(x, y)}>${names.map(n => SH[n]).join('')}</g>`;
  const frame = inner => `<svg class="ih-pic" viewBox="0 0 64 100" aria-hidden="true" focusable="false"><rect class="ih-ph" x="6" y="2" width="52" height="96" rx="8"/><rect class="ih-sc" x="9" y="7" width="46" height="86" rx="4"/>${inner}</svg>`;
  const page = (y0, y1) => { let s = ''; for (let y = y0; y <= y1; y += 7) s += bar('ih-fl', 15, y, 34); return s; };
  const topBar = right => box('ih-bar', 9, 7, 46, 12, 4) + box('ih-addr', right ? 14 : 22, 10, 28, 6, 3);
  const plainTop = () => box('ih-bar', 9, 7, 46, 12, 4);
  const botBar = () => box('ih-bar', 9, 81, 46, 12, 4);
  const menu = (y, n, hi, icon) => { let s = box('ih-menu', 13, y, 38, n * 8 + 4, 3);
    for (let i = 0; i < n; i++) { const cy = y + 5.5 + i * 8;
      s += i === hi ? box('ih-hi', 15, cy - 3.5, 34, 7, 2) + (icon ? g(18, cy, icon) : '') + bar('ih-il', 22, cy, 22) : bar('ih-fl', 18, cy, 26); }
    return s + g(32, y + 5.5 + hi * 8, 'wide'); };
  const sheet = (y, hi, icon) => { let s = box('ih-menu', 10, y, 44, 46, 4);
    [6, 15, 24, 33].forEach((d, i) => { const cy = y + d; s += i === hi ? box('ih-hi', 13, cy - 3.5, 38, 7, 2) + g(18, cy, icon) + bar('ih-il', 23, cy, 24) : bar('ih-fl', 16, cy, 30); });
    return s + g(32, y + 6 + hi * 9, 'wide'); };
  const homeGrid = () => { let s = ''; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (!(r === 1 && c === 2)) s += box('ih-app', 13 + c * 10, 14 + r * 12, 7, 7, 2); return s; };
  const PICS = {
    'chrome-dots': () => frame(topBar(true) + g(13, 13, 'dots', 'ring') + page(26, 74)),
    'menu-install': () => frame(topBar(true) + g(13, 13, 'dots') + menu(18, 5, 2, 'inst')),
    // G153: iOS 26 - ≡ inside the address field at the bottom ringed, its menu above it with "שיתוף" (the share shape) lit
    'safari-menu': () => frame(page(14, 30) + box('ih-menu', 13, 38, 38, 36, 3) + [0, 1, 2, 3].map(i => i === 3 ? box('ih-hi', 15, 66, 34, 7, 2) + g(19, 69.5, 'share') + bar('ih-il', 24, 69.5, 20) : bar('ih-fl', 18, 43.5 + i * 8, 26)).join('')
      + g(32, 69.5, 'wide') + botBar() + box('ih-addr', 14, 84, 36, 6, 3) + g(19, 87, 'lines', 'ring')),
    'share-add': () => frame(page(14, 40) + sheet(46, 2, 'add')),
    'samsung-menu': () => frame(topBar(true) + page(26, 70) + botBar() + g(48, 87, 'dots', 'ring') + g(20, 87, 'hdots')), // G150: ⋮ at the bar's end
    // G156: the menu opened from ⋮ at the bar's end, above it, its install entry lit (the install shape)
    'samsung-install': () => frame(topBar(true) + page(26, 40) + menu(44, 4, 2, 'inst') + botBar() + g(48, 87, 'dots')),
    'chrome-ios-share': () => frame(topBar(false) + g(48, 13, 'share', 'ring') + page(26, 74)),
    'any-menu': () => frame(topBar(true) + g(13, 13, 'dots', 'ring') + page(26, 70) + botBar() + g(48, 87, 'lines', 'ring')),
    'inapp-dots': () => frame(plainTop() + g(50, 13, 'x') + g(13, 13, 'dots', 'ring') + page(26, 74)),
    'inapp-ios': () => frame(plainTop() + g(16, 13, 'hdots', 'ring') + page(26, 70) + botBar() + g(48, 87, 'share', 'ring7')),
    'menu-browser': () => frame(plainTop() + g(13, 13, 'dots') + menu(18, 4, 1, 'globe')),
    browser: () => frame(topBar(true) + g(13, 13, 'dots') + box('ih-hi', 14, 26, 36, 10, 3) + bar('ih-il', 22, 31, 20) + page(44, 74)),
    home: () => frame(homeGrid() + g(36.5, 29.5, 'icon', 'ring') + g(32, 81, 'up')),
    'home-ios': () => frame(homeGrid() + g(36.5, 29.5, 'icon', 'ring')),
    'phone-page': () => { let s = ''; [40, 54, 68].forEach(y => { s += `<g ${at(44, y)}><circle class="ih-num" r="3"/></g>` + bar('ih-fl', 16, y, 22); });
      return frame(topBar(true) + box('ih-hi', 14, 24, 36, 8, 3) + s); },
  };
  // the code a computer shows (generated/install-qr.js, made by tests/installqr.py - no outside service): the test address's own code there;
  // each row's dark runs as rectangles
  function qrSVG(host) {
    const q = typeof INSTALL_QR === 'undefined' ? null : (host || '').startsWith(INSTALL_QR.testHost) ? INSTALL_QR.test : INSTALL_QR.live;
    if (!q) return '';
    const n = q.rows.length, side = n + 8; let s = '';
    q.rows.forEach((row, y) => { let x = 0;
      while (x < n) { if (row[x] !== '1') { x++; continue; } let w = 0; while (x + w < n && row[x + w] === '1') w++;
        s += `<rect x="${(x + 4).toFixed(0)}" y="${(y + 4).toFixed(0)}" width="${w.toFixed(0)}" height="1"/>`; x += w; } });
    return `<svg class="ih-qr" viewBox="0 0 ${side.toFixed(0)} ${side.toFixed(0)}" role="img" aria-label="קוד לסריקה" shape-rendering="crispEdges"><rect width="${side.toFixed(0)}" height="${side.toFixed(0)}" fill="#FFFFFF"/><g fill="#000000">${s}</g></svg>`;
  }
  function pic(name, host) { return name === 'qr' ? qrSVG(host) : PICS[name](); }
  // ---- the markup each host draws (constant texts only - nothing from outside enters it) ----
  const btn = (name, v, cls, label, extra) => `<button type="button" class="${encodeURIComponent(cls)}" data-act="${encodeURIComponent(name)}"${v ? ` data-v="${encodeURIComponent(v)}"` : ''}${extra || ''}>${label}</button>`;
  function caseOf(id, os) { return id === 'other' ? (os === 'ios' ? 'other-ios' : 'other-android') : id; }
  function stepsHTML(id, opt) {
    const o = opt || {}, c = CASES[id];
    if (!c) return '';
    const steps = c.steps.map((s, i) => `<li class="ih-step"><span class="ih-n" aria-hidden="true">${i + 1}</span>${pic(s.pic, o.host)}<span class="ih-t">${s.text}</span></li>`).join('');
    return `<ol class="ih-steps" data-case="${encodeURIComponent(id)}">${steps}</ol>${(c.notes || []).map(n => `<p class="ih-easy${n.cls ? ' ' + n.cls : ''}">${n.t}</p>`).join('')}${c.easy ? `<p class="ih-easy">${c.easy}</p>` : ''}${id === 'desktop' ? `<p class="ih-easy">${T.desktopUse}</p>` : c.inapp ? '' : `<p class="ih-general">${T.general}</p>`}`;
  }
  // the whole set of instructions: the detected case first (or the one chosen), the one-tap install where the browser keeps it, the others to open
  function html(opt) {
    const o = opt || {}, det = o.det || detect(o.env || env()), os = det.os || 'android';
    if (det.id === 'installed') return `<div class="ih"><p class="ih-lead">${T.installed}</p>${o.page ? `<p><a class="ih-open" href="./">${T.openApp}</a></p>` : ''}${stepsLast(det)}</div>`;
    const id = o.pick ? caseOf(o.pick, os) : det.id === 'framed' ? 'desktop' : det.id;
    const one = o.oneTap && !o.pick && !CASES[id].inapp && !o.has;
    // round12-fixes item 2 (G150): while the one tap shows, the detected case's own steps stay reachable among the other browsers
    const pickRow = PICK.map(p => { const k = caseOf(p, os); return k === id && !one ? '' : btn('install.case', p, 'ih-pick', CASES[k].name); }).join('');
    // brochure-page-2 (G174; decisions 2026-11-30 · Review of `brochure-review`, Q9): o.has - a page's tab where the browser says the app is
    // installed (getInstalledRelatedApps): the installed form (its lead, the open link on a page), the browser's steps folded under T.otherHead
    if (o.has && det.id !== 'framed') return `<div class="ih"><p class="ih-lead">${T.installed}</p>${o.page ? `<p><a class="ih-open" href="./">${T.openApp}</a></p>` : ''}`
      + `<details class="ih-more"${o.pick ? ' open' : ''}><summary>${T.otherHead}</summary><h3 class="ih-h">${CASES[id].name}</h3>${stepsHTML(id, o)}<div class="ih-picks">${pickRow}</div></details></div>`;
    // item 3 (G151): o.none - the one tap ended with nothing installed: one line, then the detected case's steps (never a silent redraw)
    // round15-fixes item 7: on a phone whose browser cannot tell whether the app is installed (env().related false - the host may pass
    // o.related; outside a browser nothing is known - no line), T.already under the lead
    const related = o.related != null ? o.related : o.env && o.env.related != null ? o.env.related : typeof navigator === 'undefined' || typeof navigator.getInstalledRelatedApps === 'function', already = !o.pick && !related && (os === 'android' || os === 'ios') && det.id !== 'framed';
    return `<div class="ih">${o.pick ? '' : o.none ? `<p class="ih-general ih-none" role="status">${T.oneTapNone}</p>` : `<p class="ih-lead">${T.intro}</p>`}${already ? `<p class="ih-easy ih-already">${T.already}</p>` : ''}`
      + (one ? `<div class="ih-one">${btn('install.prompt', '', 'ih-go', T.oneTap)}<p class="ih-easy">${T.oneTapLine}</p></div><p class="ih-general">${T.general}</p>` : `<h3 class="ih-h">${CASES[id].name}</h3>${stepsHTML(id, o)}`)
      + `<details class="ih-more"${o.pick ? ' open' : ''}><summary>${T.otherHead}</summary><div class="ih-picks">${pickRow}</div></details>`
      + (o.send ? `<p class="ih-send-row">${btn('install.send', '', 'ih-send', T.send)}</p>` : '') + '</div>';
  }
  function stepsLast(det) { return `<p class="ih-easy">${det.os === 'ios' ? T.afterIos : T.afterWhere}</p>`; }
  function barHTML() { return `<div class="ih-bar-in"><span class="ih-bar-t">${T.bar}</span>${btn('install.open', '', 'ih-bar-go', T.barGo)}${btn('install.barX', '', 'ih-bar-x', '✕', ' aria-label="סגירה"')}</div>`; }
  function afterHTML() { return `<div class="ih ih-after">${PICS.home()}<p class="ih-lead">${T.afterWhere}</p><p>${T.afterAdd}</p></div>`; }
  // Android: the same address in the phone's main browser (an intent with no package - the system's browser), else the steps
  // security-rest (S10): built from the origin and the path only - a query or a hash of the address (a link's own "#Intent;...") never enters it
  function intentURL(href) { const u = String(href).replace(/[?#].*$/, '').replace(/^https?:\/\//, ''); return `intent://${u}#Intent;scheme=https;end`; }
  const barKey = 'budapest_dev_install', barField = 'installBarGone'; // the bar closed on this device (the app's registry row 'installBar'; the page reads the same)
  function barWanted(det) { return det.id === 'inapp-android' || det.id === 'inapp-ios'; }
  // round12-fixes item 3 (G151, phone round 12: Samsung's one tap showed nothing and installed nothing): the one tap's outcome for the app's
  // window and the install page alike - 'accepted', 'dismissed', or null when the browser threw or did not answer within ONE_TAP_WAIT while
  // the page kept the focus (a browser's own install window takes the focus, so the wait goes on while it is up). Anything but 'accepted'
  // is drawn with T.oneTapNone and the steps (html's none). round12-fixes-2 item 2 (decisions 2026-11-29 · Review of `round12-fixes`, Q2):
  // when it ended with null and the browser answers later (Chrome's sheet may leave the page the focus), late gets that answer, so the
  // window is drawn again - 'accepted' with no line, 'dismissed' with it.
  const ONE_TAP_WAIT = 8000;
  function oneTap(ev, focused, late) {
    const hasFocus = focused || (() => document.hasFocus());
    return new Promise(res => { let done = false; const end = v => { if (!done) { done = true; res(v); } };
      const answer = r => { const v = r && r.outcome === 'accepted' ? 'accepted' : 'dismissed'; if (!done) end(v); else if (late) late(v); };
      try { ev.prompt(); } catch (e) { end(null); return; }
      Promise.resolve(ev.userChoice).then(answer, () => end(null));
      const tick = () => setTimeout(() => { if (done) return; if (hasFocus()) end(null); else tick(); }, ONE_TAP_WAIT); tick(); });
  }
  // round13-fixes item 2 (G151, phone round 13: Samsung answered 'accepted', then failed to make the app and the window said nothing): after
  // 'accepted', the host waits for its own appinstalled. waitInstalled(seen) answers true as soon as seen() (the host's mark that appinstalled
  // came) is true, false when INSTALLED_WAIT passed without it - then the host draws html's none, as for any one tap that installed nothing.
  // 10 s (the task's "about 10 s"): a browser that makes the app reports appinstalled when its install is done; a slower phone that reports
  // after it still gets the window after the install (the host's listener), and the line it drew stays only until then.
  const INSTALLED_WAIT = 10000;
  function waitInstalled(seen) {
    const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()); // elapsed time: the monotonic clock
    return new Promise(res => { const t0 = now();
      const tick = () => { if (seen()) res(true); else if (now() - t0 >= INSTALLED_WAIT) res(false); else setTimeout(tick, 250); }; tick(); });
  }
  return { T, CASES, PICK, APPS, env, detect, caseOf, html, stepsHTML, barHTML, afterHTML, intentURL, barKey, barField, barWanted, pic, qrSVG, oneTap, ONE_TAP_WAIT, waitInstalled, INSTALLED_WAIT };
})();
