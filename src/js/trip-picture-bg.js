// ---- the picture's background, for its whole map box ----
function picBgPre(id) { return [id, 'picbg', baseMapId(), ''].join('|'); }
// a stored background that covers this frame at a similar scale (sharp enough, not wastefully coarse)
function picBgFind(id, fit) { if (!fit) return null; const pre = picBgPre(id), x0 = fit.cx + (-fit.ox - fit.w / 2) / fit.A, x1 = fit.cx + (-fit.ox + fit.bw - fit.w / 2) / fit.A, y0 = fit.cy + (-fit.oy - fit.h / 2) / fit.A, y1 = fit.cy + (-fit.oy + fit.bh - fit.h / 2) / fit.A;
  let best = null; MEMO_BG.forEach((r, k) => { if (!k.startsWith(pre) || !r.geo) return; const g = r.geo, q = fit.A / g.A;
    if (q < 0.75 || q > 1.45 || x0 < g.x0 || x1 > g.x1 || y0 < g.y0 || y1 > g.y1) return; if (!best || Math.abs(Math.log(q)) < Math.abs(Math.log(fit.A / best.geo.A))) best = r; }); return best; }
function picBgKey(id, fit) { return [id, 'pic', fit.A.toFixed(2), fit.cx.toFixed(7), fit.cy.toFixed(7), fit.bw, fit.bh, baseMapId()].join('|'); }
const PIC_GEO_LOADED = new Set();
async function picLoadGeo(id) { if (PIC_GEO_LOADED.has(id)) return; PIC_GEO_LOADED.add(id);
  const keys = await GEO_DB.keys();
  for (const k of keys) if (String(k).startsWith('schem:' + id + ':')) await GEO_DB.get(k); }
// the picture's whole map box on the globe [south, west, north, east] - not only its points: the box is wider than the points
// along one side (a landscape picture of a city spread north-south), and the background must fill it (phone-round-1-fixes P8, 11.14.0)
// t1102-steady: cut to the globe - a frame wider than the world lost a corner (llOk) and its background was never found
function picFrameBB(fit) { const la = v => Math.max(-90, Math.min(90, v)), ln = v => Math.max(-180, Math.min(180, v));
  return [la(fit.latAt(fit.bh - fit.oy)), ln(fit.lngAt(-fit.ox)), la(fit.latAt(-fit.oy)), ln(fit.lngAt(fit.bw - fit.ox))]; }
const PIC_SCHEM_PAD = 0.1; // the schematic data is asked for the map box and a margin, so a small change of the frame reuses it
// schematic data that covers the picture's map box: any loaded piece for the trip whose area holds the box and is not much coarser
function picSchemNow(id, fit) { if (!fit) return null; const kind = fit.kind, need = picFrameBB(fit), nw = need[3] - need[1], nh = need[2] - need[0];
  let best = null, bestA = Infinity; const pre = `schem:${id}:${kind}:`;
  GEO_MEM.forEach((v, k) => { if (!String(k).startsWith(pre) || !v) return; const bb = String(k).slice(pre.length).split(',').map(Number);
    if (bb.length !== 4 || bb[0] > need[0] || bb[1] > need[1] || bb[2] < need[2] || bb[3] < need[3]) return;
    if (v.kind && v.kind !== schemKindFor(kind, bb)) return; // round23-freeze: a wide frame kept as a city's (empty) is not this picture's background
    const w = bb[3] - bb[1], h = bb[2] - bb[0]; if (w > Math.max(nw, 0.02) * 5 && h > Math.max(nh, 0.02) * 5) return; // too coarse for these points
    if (w * h < bestA) { bestA = w * h; best = v; } });
  return best; }
async function picEnsureBg(id, force) {
  const m = picModel(id); if (!m) return null; await picLoadGeo(id); const style = force || mementoStyleOf(id); if (style !== 'map' && style !== 'schem') return null;
  const L = picLayout(m); if (!L.fit) return null;
  if (style === 'schem') { const have = picSchemNow(id, L.fit); if (have) return have; const bb = picFrameBB(L.fit); // P8: the box, not the points (their bbox left the box's sides blank)
    return ensureSchemData(id, L.fit.kind, [{ c: { lat: bb[0], lng: bb[1] } }, { c: { lat: bb[2], lng: bb[3] } }], PIC_SCHEM_PAD); }
  { const have = picBgFind(id, L.fit); if (have) return have; } const key = picBgKey(id, L.fit);
  if (svcNetDown()) { memBgStatus({ svc: 'picTiles', n: 0, of: 1, what: 'מפה לתמונה' }); return null; } if (geoFailed(key)) return null; if (GEO_BUSY.has(key)) return GEO_BUSY.get(key);
  // 4.46.5: drawn with a margin around the frame, and kept with its place on the globe: a change that moves or resizes the
  // frame a little (a point in or out, a new name) reuses it instead of loading the whole map again
  const fit = L.fit, px = Math.round(fit.bw * 0.25), py = Math.round(fit.bh * 0.25), p = (async () => { const r = await renderTileImage(fit, -fit.ox - px, -fit.oy - py, fit.bw + 2 * px, fit.bh + 2 * py, 2.4, baseMapId(), (a, b) => memBgStatus({ svc: 'picTiles', n: a, of: b }), { svc: 'picTiles', trip: id });
    GEO_BUSY.delete(key);
    if (r) { const w = x => fit.cx + (x - fit.w / 2) / fit.A, h = y => fit.cy + (y - fit.h / 2) / fit.A;
      r.geo = { x0: w(-fit.ox - px), x1: w(-fit.ox + fit.bw + px), y0: h(-fit.oy - py), y1: h(-fit.oy + fit.bh + py), A: fit.A };
      MEMO_BG.set(picBgPre(id) + Date.now().toString(36), r); { const ks = [...MEMO_BG.keys()].filter(k => k.startsWith(picBgPre(id))); ks.slice(0, Math.max(0, ks.length - 3)).forEach(k => MEMO_BG.delete(k)); } memBgStatus(null); } else { SCHEM_FAILED.set(key, 'tiles'); memBgStatus({ svc: 'picTiles', n: 0, of: 1, what: 'מפה לתמונה', fail: 1 }); svcTrouble(baseMapId() === 'topo' ? 'opentopomap' : baseMapId() === 'hybrid' ? 'esri' : 'openfreemap', 'picTiles', 'מפה לתמונת הטיול לא נבנתה'); }
    return r; })();
  GEO_BUSY.set(key, p); return p;
}
function picBgReady(id) { const style = mementoStyleOf(id); if (style !== 'map' && style !== 'schem') return true; const m = picModel(id); if (!m) return true; const L = picLayout(m); if (!L.fit) return true;
  return style === 'map' ? !!picBgFind(id, L.fit) : !!picSchemNow(id, L.fit); }
// the picture as it is now (the illustrated version gets my point images in place of its "pimg:" placeholders)
// 11.8.1 (timeline-import step 0b, miss a): the placeholders are found by parsing the (already cleaned) picture and set as attributes - a
// stored value is never written into the markup's text, and nothing is read with regular expressions
function picResolveArt(id, svg, art) {
  let doc; try { doc = new DOMParser().parseFromString(String(svg), 'image/svg+xml'); } catch (e) { return ''; }
  const root = doc && doc.documentElement; if (!root || doc.getElementsByTagName('parsererror').length) return ''; photoPageArt(id, root);
  root.querySelectorAll('*').forEach(el => [...el.attributes].forEach(a => { if (!/(^|:)href$/.test(a.name) || !a.value.startsWith('pimg:')) return;
    const v = MEMO.get(`pimg:${id}:${a.value.slice(5)}`); a.value = v && /^data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=]+$/.test(v) ? v : ''; }));
  picArtCredits(id, root, art || {});
  return new XMLSerializer().serializeToString(root);
}
// trip-picture-credits (C15; decisions 2026-11-24 · Review of the legal-review-2 report, Q7): an illustrated picture's credits come from the app,
// never from what the AI returned - every credit text it left (the base's own group, its strip, any text naming a source or a licence) is
// removed, and the app stamps its own block from the same data as its own picture (the photos as they are now, the base's map credit - live,
// or the one kept when the picture came in - and Open-Meteo's with the heights), on a light strip at the map box's bottom (the picture's bottom
// when its size is no longer the arrangement's). Every way out goes through here: the memory screen, PNG, PDF, print, the summary page
const PIC_CREDIT_RE = /©|\(c\)\s|wikimedia|creativecommons|openstreetmap|openfreemap|openmaptiles|open-meteo|copernicus|mapterhorn|natural earth|world-atlas|esri|overpass|(^|\s)(photos?|תמונות|צילומים)\s*:|(licen[cs]es?|רישיונות|רישיון)\s*:/i;
function picArtCredits(id, root, art) {
  root.querySelectorAll('[data-credit], .pic-credits').forEach(el => el.remove());
  root.querySelectorAll('text').forEach(el => { if (!el.closest('[data-pt]') && PIC_CREDIT_RE.test(el.textContent || '')) el.remove(); }); // a point's own name is locked
  const m = picModel(id); if (!m) return; const L = picLayout(m), vb = String(root.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
  const same = vb.length === 4 && vb[2] === L.B.W && vb[3] === L.B.H, box = same ? L.B.map : vb.length === 4 && vb[2] > 0 && vb[3] > 0 ? { x: vb[0], y: vb[1], w: vb[2], h: vb[3] } : { x: 0, y: 0, w: L.B.W, h: L.B.H };
  const g = picCreditsSVG(box, picCreditLines(m, L, picBaseCredit(id, L) || String(art.cr || '').slice(0, 400), (art.look || m.look) === 'drawn', box.w), true); if (!g) return;
  const d = new DOMParser().parseFromString(g.replace('<g ', '<g xmlns="http://www.w3.org/2000/svg" '), 'image/svg+xml'), el = d.getElementsByTagName('parsererror').length ? null : d.documentElement;
  if (el) root.appendChild(root.ownerDocument.importNode(el, true)); }
