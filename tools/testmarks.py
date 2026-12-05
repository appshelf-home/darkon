"""The test marks of a standalone app's test address (decisions: darkon 2026-11-16 "A test address through the repository", Q3;
darkon 2026-12-03 "The test marks kept", Q1).

The test address serves the same index.html as the real site; only the files the phone reads on its own differ, so the installed
test app cannot be mistaken for the real one:
  - manifest.json: name and short name "<short name> בדיקה" (the same id and scope - the origin differs anyway)
  - every icon the manifest lists, and the iPhone's apple-touch-icon.png when the source has one: the app's icon with an orange strip
    reading "בדיקה" across its lower part; an "any" icon keeps its own shape (the strip is cut to the icon's outline), a "maskable"
    one keeps the word inside the safe zone (the centre circle of radius 40%), so no launcher's mask cuts it.

Kept, never made at build time (task testmarks-kept): Pillow's PNG bytes depend on its version and zlib's, and the word's pixels on the
system font, so a build that drew them gave another install ZIP in another environment (darkon 11.83.3's release). The marks are made
once and kept in the app's source, `<src>/site-test/` (each icon in its source's form: `x.png.b64` stays base64, `x.png` a PNG), with
`stamp.json`: the sha256 of what they were made from - the source manifest.json, each source icon, this file - and of each kept file.
The build only copies them (`kept(src)`, no Pillow); a stamp that does not match the current sources stops it, and the checker
(shared/docs/check.py check 9) fails a push, both naming the command that writes them again.

  python3 testmarks.py write <app>          makes the marks with Pillow and writes <src>/site-test/ with its stamp (<src>: app.json
                                            zipBuild.src, else <app>/src); run it when the app's icon or manifest changes
  python3 testmarks.py check [<app> ...]    exits 1 when an app with a test address (app.json siteBranches) has stale or missing marks
  python3 testmarks.py SRC_DIR OUT_DIR      writes the test manifest and icons from SRC_DIR's manifest.json and icons (to look at them)
"""
import base64, hashlib, io, json, os, sys

LABEL = 'בדיקה'
STRIP = (230, 81, 0, 255)      # orange (#E65100): white text on it passes 4.5:1
INK = (255, 255, 255, 255)
FONTS = ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf']


def _font(px):
    from PIL import ImageFont, features
    for p in FONTS:
        if os.path.exists(p):
            kw = {'layout_engine': ImageFont.Layout.RAQM} if features.check('raqm') else {}
            return ImageFont.truetype(p, px, **kw), bool(kw)
    raise SystemExit('testmarks: no Hebrew-capable font found (' + ', '.join(FONTS) + ')')


def mark_icon(png_bytes, maskable=False):
    """the icon with the orange strip and the word; PNG bytes in, PNG bytes out (deterministic)"""
    from PIL import Image, ImageDraw, ImageChops
    im = Image.open(io.BytesIO(png_bytes)).convert('RGBA')
    w, h = im.size
    # the strip: the lower part; for a maskable icon, high enough that the word stays inside the safe circle
    top, bot = (0.64, 0.80) if maskable else (0.70, 0.90)
    y0, y1 = round(h * top), round(h * bot)
    strip = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(strip).rectangle([0, y0, w, y1 - 1], fill=STRIP)
    if not maskable:  # follow the icon's own outline (rounded corners stay transparent)
        a = ImageChops.multiply(strip.getchannel('A'), im.getchannel('A'))
        strip.putalpha(a)
    out = Image.alpha_composite(im, strip)
    font, shaped = _font(round((y1 - y0) * 0.66))
    text = LABEL if shaped else LABEL[::-1]   # without a shaping engine, Hebrew is drawn left to right: reverse it
    d = ImageDraw.Draw(out)
    l, t, r, b = d.textbbox((0, 0), text, font=font, **({'direction': 'rtl'} if shaped else {}))
    x = (w - (r - l)) / 2 - l
    y = (y0 + y1) / 2 - (t + b) / 2
    d.text((x, y), text, font=font, fill=INK, **({'direction': 'rtl'} if shaped else {}))
    if maskable:  # the word must sit inside the safe zone: every corner of its box within the 40% circle
        cx, cy, R = w / 2, h / 2, 0.4 * min(w, h)
        for px, py in [(x + l, y + t), (x + r, y + t), (x + l, y + b), (x + r, y + b)]:
            assert (px - cx) ** 2 + (py - cy) ** 2 <= R * R, 'testmarks: the word leaves the maskable safe zone'
    buf = io.BytesIO()
    out.save(buf, 'PNG', optimize=True)
    return buf.getvalue()


def test_manifest(text):
    """the test manifest: the same, with name and short name "<short name> בדיקה" """
    m = json.loads(text)
    m['name'] = m['short_name'] = (m.get('short_name') or m.get('name')) + ' ' + LABEL
    return json.dumps(m, ensure_ascii=False, indent=2) + '\n'


def marks(manifest_text, icons):
    """icons: {file name: PNG bytes} for the icons the manifest lists -> {file name: bytes} of the test manifest and icons"""
    m = json.loads(manifest_text)
    out = {'manifest.json': test_manifest(manifest_text).encode('utf-8')}
    for ic in m.get('icons', []):
        src = ic['src'].lstrip('./')
        assert src in icons, 'testmarks: the manifest lists ' + src + ', which is not among the icons'
        out[src] = mark_icon(icons[src], maskable='maskable' in ic.get('purpose', ''))
    return out


KEPT = 'site-test'        # <src>/site-test/: the kept marks
STAMP = 'stamp.json'
TOUCH = 'apple-touch-icon.png'  # the iPhone's icon, outside the manifest: marked too when the source has it
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.realpath(__file__)), '..', '..'))
STALE = 'the test marks are stale: run python3 shared/site/testmarks.py write {app}'


def _sha(b): return hashlib.sha256(b).hexdigest()


def tool_sha():
    """this file's own bytes (the public repository's tools/testmarks.py is a copy, so it stamps the same)"""
    return _sha(open(os.path.realpath(__file__), 'rb').read())


def sources(src):
    """-> (manifest text, {served icon name: source file name}) - the manifest's icons and the touch icon, each as the source keeps it
    (`x.png` or `x.png.b64`)"""
    man = open(os.path.join(src, 'manifest.json'), encoding='utf-8').read()
    names = [ic['src'].lstrip('./') for ic in json.loads(man).get('icons', [])]
    out = {}
    for n in names + [TOUCH]:
        for f in (n, n + '.b64'):
            if os.path.isfile(os.path.join(src, f)):
                out[n] = f; break
        else:
            assert n == TOUCH, f'testmarks: the manifest lists {n}, which is not in the source ({n} or {n}.b64)'
    return man, out


def made_from(src):
    """the stamp's "from": the sha256 of the source manifest, of each source icon file (as kept) and of this file"""
    man, icons = sources(src)
    return {'manifest.json': _sha(man.encode('utf-8')),
            'icons': {f: _sha(open(os.path.join(src, f), 'rb').read()) for f in sorted(icons.values())},
            'testmarks.py': tool_sha()}


def make(src):
    """{kept file name: bytes} - drawn with Pillow (only `write` calls it)"""
    man, icons = sources(src)
    raw = {n: (base64.b64decode(open(os.path.join(src, f)).read()) if f.endswith('.b64') else open(os.path.join(src, f), 'rb').read())
           for n, f in icons.items()}
    made = marks(man, raw)  # the manifest and its icons
    if TOUCH in icons and TOUCH not in made: made[TOUCH] = mark_icon(raw[TOUCH])
    out = {}
    for n, b in made.items():  # each icon kept in its source's form
        f = 'manifest.json' if n == 'manifest.json' else icons[n]
        out[f] = base64.b64encode(b) + b'\n' if f.endswith('.b64') else b
    return out


def app_src(app, root=ROOT):
    meta = json.load(open(os.path.join(root, app, 'app.json'), encoding='utf-8'))
    return os.path.join(root, (meta.get('zipBuild') or {}).get('src') or f'{app}/src')


def test_apps(root=ROOT):
    """the apps with a test address (app.json siteBranches.test)"""
    out = []
    for d in sorted(os.listdir(root)):
        p = os.path.join(root, d, 'app.json')
        if os.path.isfile(p) and (json.load(open(p, encoding='utf-8')).get('siteBranches') or {}).get('test'): out.append(d)
    return out


def write(src):
    files = make(src)
    d = os.path.join(src, KEPT)
    os.makedirs(d, exist_ok=True)
    for f in os.listdir(d):  # only what this write makes stays
        if f not in files and f != STAMP and os.path.isfile(os.path.join(d, f)): os.remove(os.path.join(d, f))
    for n, b in sorted(files.items()):
        open(os.path.join(d, n), 'wb').write(b)
    st = {'note': 'written by shared/site/testmarks.py write - never by hand (task testmarks-kept)', 'from': made_from(src),
          'files': {n: _sha(b) for n, b in sorted(files.items())}}
    open(os.path.join(d, STAMP), 'w', encoding='utf-8').write(json.dumps(st, ensure_ascii=False, indent=1) + '\n')
    return sorted(files)


def stale(src):
    """[why the kept marks do not fit the current sources] - [] when they do (no Pillow)"""
    d = os.path.join(src, KEPT)
    p = os.path.join(d, STAMP)
    if not os.path.isfile(p): return [f'{os.path.relpath(p, ROOT)} is missing']
    try: st = json.load(open(p, encoding='utf-8'))
    except ValueError as e: return [f'{os.path.relpath(p, ROOT)}: not JSON ({e})']
    why = []
    now, was = made_from(src), st.get('from') or {}
    for k in ('manifest.json', 'testmarks.py'):
        if now[k] != was.get(k): why.append(f'{k} changed since the marks were made')
    for f in sorted(set(now['icons']) | set(was.get('icons') or {})):
        if now['icons'].get(f) != (was.get('icons') or {}).get(f): why.append(f'the source icon {f} changed (or is new or gone)')
    files = st.get('files') or {}
    have = sorted(f for f in os.listdir(d) if f != STAMP)
    if sorted(files) != have: why.append(f'{KEPT}/ holds {have}, the stamp names {sorted(files)}')
    for f, h in sorted(files.items()):
        q = os.path.join(d, f)
        if os.path.isfile(q) and _sha(open(q, 'rb').read()) != h: why.append(f'{KEPT}/{f} is not the file that was written')
    _man, icons = sources(src)
    want = sorted(['manifest.json'] + list(icons.values()))
    if sorted(files) != want: why.append(f'the stamp names {sorted(files)}, the sources make {want}')
    return why


def kept(src, app=None):
    """{served name under site-test/: bytes} - the kept marks for the build, decoded (`x.png.b64` -> `x.png`); stops when stale"""
    why = stale(src)
    if why: raise SystemExit(STALE.format(app=app or os.path.basename(os.path.dirname(os.path.abspath(src)))) + ' (' + '; '.join(why) + ')')
    d = os.path.join(src, KEPT)
    out = {}
    for f in sorted(json.load(open(os.path.join(d, STAMP), encoding='utf-8'))['files']):
        b = open(os.path.join(d, f), 'rb').read()
        out[f[:-4] if f.endswith('.b64') else f] = base64.b64decode(b) if f.endswith('.b64') else b
    return out


if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] == ['write'] and len(a) == 2:
        src = app_src(a[1])
        for n in write(src): print('wrote', os.path.relpath(os.path.join(src, KEPT, n), ROOT))
        print('wrote', os.path.relpath(os.path.join(src, KEPT, STAMP), ROOT))
        sys.exit(0)
    if a[:1] == ['check']:
        bad = 0
        for app in a[1:] or test_apps():
            why = stale(app_src(app))
            print(f'{app}: the test marks fit their sources' if not why else STALE.format(app=app) + ' (' + '; '.join(why) + ')')
            bad += bool(why)
        sys.exit(1 if bad else 0)
    if len(a) != 2: raise SystemExit(__doc__)
    src, dst = a
    man = open(os.path.join(src, 'manifest.json'), encoding='utf-8').read()
    icons = {}
    for ic in json.loads(man).get('icons', []):
        n = ic['src'].lstrip('./'); p = os.path.join(src, n)
        icons[n] = open(p, 'rb').read() if os.path.exists(p) else base64.b64decode(open(p + '.b64').read())
    os.makedirs(dst, exist_ok=True)
    for n, b in marks(man, icons).items():
        open(os.path.join(dst, n), 'wb').write(b)
        print('wrote', os.path.join(dst, n))
