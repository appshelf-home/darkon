#!/usr/bin/env python3
"""A split source: an app's readable source kept as parts, joined by the build into the one page it always was.

The parts are listed in SRC/order.json, in build order (the format: README.md beside this file). The page (page.html) is the
head and the markup skeleton; it holds one marker line per slot (e.g. `/* @slot style */` inside <style>, `// @slot script`
inside the main <script>), and the join puts the slot's parts there, one after another, as they are - one shared scope, no
modules, nothing added between them. So the joined page is exactly the single file the app had before it was split.

  python3 split.py join SRC OUT [--plain]   join into OUT (+ OUT.map.json, the line map); OUT starts with a "do not edit" line
                                            unless --plain (the build joins plain, in memory, through join())
  python3 split.py check SRC                the split guards: every part listed and every entry present, the slot markers,
                                            no hand edit in generated/, a part above the size light carries "whole" (and its
                                            "ceiling", not passed), no top-level name declared in two script parts, every loader
                                            call's group and function match; it warns (no failure) on a part above NEAR
  python3 split.py roundtrip SRC            join, then split the joined text back by the line map: every part comes back the same
  python3 split.py where MAP LINE...        a line of the joined page -> part:line (MAP = OUT.map.json, or OUT itself)
  python3 split.py where MAP < log          as a filter: every "index.html:LINE" (and "line LINE" after the page's name) in the
                                            text gets " [part:line]" after it, so a failing test names the part and its line
  python3 split.py record SRC PATH...       a generator records the files it wrote under generated/ (their hashes), so check
                                            can tell its writing from a hand edit
Library: join(src) -> (text, linemap); where(linemap, n) -> (part, line); check(src) -> [errors]; warnings(src) -> [warnings];
         top_names(text) -> [(name, line, kind)]; views(text) -> (code, nc); loader_calls(text) -> [call]; record(src, path).
"""
import fnmatch, hashlib, json, os, re, sys

MARKER = re.compile(r'^[ \t]*(?:/\*|//|<!--)[ \t]*@slot[ \t]+([\w-]+)[ \t]*(?:\*/|-->)?[ \t]*$')
LIGHT = 60 * 1024          # a part above this is checked for a natural seam; with none it stays whole and says why ("whole")
NEAR = 55 * 1024           # a part above this gets a warning (no failure): plan its seam before the light fails mid-task
HASHES = 'hashes.json'     # inside the generated folder: what each generator wrote (sha256), written only through record()


def load_order(src):
    with open(os.path.join(src, 'order.json'), encoding='utf-8') as f:
        return json.load(f)


def _read(src, rel):
    with open(os.path.join(src, rel), encoding='utf-8', newline='') as f:
        return f.read()


def header_line(src, page_path):
    name = os.path.basename(os.path.abspath(os.path.join(src, '..'))) + '/' + os.path.basename(os.path.abspath(src))
    text = f'JOINED SOURCE - DO NOT EDIT. Built from {name}/order.json by shared/split; edit the parts there and join again.'
    return (f'<!-- {text} -->' if page_path.endswith('.html') else f'// {text}') + '\n'


def join(src, header=False):
    """the joined text and its line map: segments [joined_first_line, count, part, part_first_line] (lines from 1)"""
    order = load_order(src); page_path = order['page']['path']; page = _read(src, page_path)
    out, segs, n = [], [], 1
    if header:
        out.append(header_line(src, page_path)); segs.append([1, 1, '(join header)', 1]); n = 2

    def add(text, part, first):
        nonlocal n
        if not text: return
        lines = text.count('\n') + (0 if text.endswith('\n') else 1)
        out.append(text); segs.append([n, lines, part, first]); n += lines

    plines = page.splitlines(keepends=True); buf, buf_first = [], 1
    for i, line in enumerate(plines, 1):
        m = MARKER.match(line.rstrip('\r\n'))
        if not m:
            if not buf: buf_first = i
            buf.append(line); continue
        add(''.join(buf), page_path, buf_first); buf = []
        for e in order['slots'][m.group(1)]:
            add(_read(src, e['path']), e['path'], 1)
    add(''.join(buf), page_path, buf_first)
    return ''.join(out), {'src': os.path.abspath(src), 'segments': segs}


def strip_header(text):
    """the joined page without the work folder's "do not edit" line (the build reads either)"""
    first = text.split('\n', 1)[0]
    return text.split('\n', 1)[1] if 'JOINED SOURCE - DO NOT EDIT' in first else text


def where(linemap, n):
    for first, count, part, pfirst in linemap['segments']:
        if first <= n < first + count:
            return part, pfirst + n - first
    return None, None


def write_joined(src, out, header=True):
    text, lmap = join(src, header)
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    if os.path.lexists(out) and os.path.islink(out): os.remove(out)
    with open(out, 'w', encoding='utf-8', newline='') as f: f.write(text)
    with open(out + '.map.json', 'w', encoding='utf-8') as f: json.dump(lmap, f, ensure_ascii=False)
    return text, lmap


def _sha(text):
    return hashlib.sha256(text.encode('utf-8')).hexdigest()


def record(src, *paths):
    """called by a generator after it writes a file under generated/: its hash, so a later hand edit shows"""
    order = load_order(src); gdir = order.get('generated', 'generated'); hp = os.path.join(src, gdir, HASHES)
    hs = json.load(open(hp, encoding='utf-8')) if os.path.exists(hp) else {}
    for p in paths:
        rel = os.path.relpath(os.path.abspath(p), os.path.abspath(src)).replace(os.sep, '/')
        assert rel.startswith(gdir + '/'), f'{rel} is not under {gdir}/'
        hs[rel] = _sha(_read(src, rel))
    with open(hp, 'w', encoding='utf-8') as f: json.dump(dict(sorted(hs.items())), f, indent=1); f.write('\n')


PROP_DEF = re.compile(r'(--[A-Za-z0-9_-]+)\s*:')                             # a declaration, in a style part or an inline style
PROP_SET = re.compile(r"""setProperty\(\s*['"`](--[A-Za-z0-9_-]+)""")        # a property the script sets
PROP_USE = re.compile(r'var\(\s*(--[A-Za-z0-9_-]+)\s*\)')                   # a use with no fallback


def unknown_props(src, paths):
    """A CSS custom property that is used (var(--x), no fallback) but defined nowhere in the source: the browser drops the whole
    declaration quietly, so it fails here, at the join. The defined list is read from the source itself - every `--x:` declaration
    in the page and the parts, and every `setProperty('--x', ...)` of the script. A use with a fallback, `var(--x, value)`, and a
    name built at run time are not checked."""
    texts = {p: _read(src, p) for p in paths}
    defined = set()
    for t in texts.values(): defined |= set(PROP_DEF.findall(t)) | set(PROP_SET.findall(t))
    errs = []
    for p, t in texts.items():
        for m in PROP_USE.finditer(t):
            if m.group(1) not in defined:
                errs.append(f"{p}:{t.count(chr(10), 0, m.start()) + 1}: var({m.group(1)}) - a custom property that is defined nowhere in the source")
    return errs


KEYWORDS_BEFORE_REGEX = {'return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else', 'yield', 'await'}
DECL = {'function', 'var', 'let', 'const', 'class'}


def top_names(text, words=None):
    """The names a script part declares at its top level - `function NAME`, `async function NAME`, `class NAME`, and every name
    of a `var` / `let` / `const` statement (simple names; a destructuring pattern is skipped) - as [(name, line, kind)].
    A small lexer: strings, template literals (with nested ${...}), comments and regex literals are skipped, so a declaration
    inside a string (a page's host script in a template) is not one. Top level = outside every (), [] and {}."""
    out, i, n, line, depth = [], 0, len(text), 1, 0
    stack = []                    # template literal nesting: the brace depth at which each ${ opened
    prev = ''                     # the previous significant token (to tell a regex from a division)
    decl = None                   # the declaration being read at top level: [kind, expecting a name]
    while i < n:
        c = text[i]
        if c == '\n':
            if depth == 0 and decl and not decl[1] and (prev in ('str', 'num', ')', ']', '}') or prev[:1].isalnum() or prev[:1] in '_$'):
                decl = None       # the line ends the statement (no semicolon)
            line += 1; i += 1; continue
        if c in ' \t\r\f\v﻿': i += 1; continue
        if text.startswith('//', i):
            j = text.find('\n', i); i = n if j < 0 else j; continue
        if text.startswith('/*', i):
            j = text.find('*/', i + 2); j = n if j < 0 else j + 2; line += text.count('\n', i, j); i = j; continue
        if c in '\'"':
            j = i + 1
            while j < n and text[j] != c:
                if text[j] == '\\': j += 1
                elif text[j] == '\n': break
                j += 1
            i = j + 1; prev = 'str'; continue
        if c == '`' or (c == '}' and stack and stack[-1] == depth):
            if c == '}': stack.pop()
            j = i + 1
            while j < n:
                if text[j] == '\\': j += 2; continue
                if text[j] == '`': j += 1; break
                if text.startswith('${', j): stack.append(depth); j += 2; break
                if text[j] == '\n': line += 1
                j += 1
            else: j = n
            i = j; prev = 'str' if text[j - 1] == '`' else '('; continue
        if c == '/' and (prev == '' or prev in KEYWORDS_BEFORE_REGEX or (len(prev) == 1 and prev in '(,=:[!&|?{};+-*%<>~^')):
            j, cls = i + 1, False
            while j < n and text[j] != '\n':
                if text[j] == '\\': j += 2; continue
                if text[j] == '[': cls = True
                elif text[j] == ']': cls = False
                elif text[j] == '/' and not cls: break
                j += 1
            j += 1
            while j < n and (text[j].isalnum() or text[j] in '_$'): j += 1
            i = j; prev = 'str'; continue
        if c.isalpha() or c in '_$' or ord(c) > 127:
            j = i
            while j < n and (text[j].isalnum() or text[j] in '_$' or ord(text[j]) > 127): j += 1
            w = text[i:j]
            if words is not None and (prev != '.' or text[max(0, i - 3):i] == '...') and w not in JS_WORDS and not _is_key(text, j, prev): words.append((w, line))
            if depth == 0 and prev != '.':
                if decl and decl[1]:
                    if w != 'async' or decl[0] != 'function':
                        out.append((w, line, decl[0])); decl[1] = False
                        if decl[0] in ('function', 'class'): decl = None
                elif w in DECL and (w != 'function' or prev in ('', ';', '}', 'async', ')')):
                    decl = [w, True]
            i = j; prev = w; continue
        if c.isdigit():
            j = i
            while j < n and (text[j].isalnum() or text[j] in '._'): j += 1
            i = j; prev = 'num'; continue
        if c in '([{': depth += 1
        elif c in ')]}': depth -= 1
        if depth == 0 and decl:
            if c == ',' and decl[0] in ('var', 'let', 'const'): decl[1] = True
            elif c == ';': decl = None
        elif depth == 1 and c in '([{' and decl and decl[1]: decl[1] = False   # a destructuring pattern - not a simple name
        prev = c; i += 1
    return out


def _is_key(text, j, prev):
    """an object literal's key - a name after `{` or `,` followed by `:` (not `::`) - names no binding (diet-groups: the services' registry
    names a service as a key, `discWiki: {…}`, the same word as a function of a group)"""
    if prev not in ('{', ','): return False
    k = j
    while k < len(text) and text[k] in ' \t': k += 1
    return k < len(text) and text[k] == ':' and text[k + 1:k + 2] != ':'


JS_WORDS = {'break', 'case', 'catch', 'class', 'const', 'continue', 'debugger', 'default', 'delete', 'do', 'else', 'export', 'extends',
            'false', 'finally', 'for', 'function', 'if', 'import', 'in', 'instanceof', 'new', 'null', 'return', 'super', 'switch', 'this',
            'throw', 'true', 'try', 'typeof', 'var', 'void', 'while', 'with', 'let', 'static', 'yield', 'await', 'async', 'of', 'undefined'}


def idents(text):
    """every identifier the code of a script part names (not a property after `.`; a spread `...x` counts), as [(name, line)] - the
    same lexer as top_names, so strings, comments and regex literals are skipped and the code inside a template's ${...} is read"""
    out = []; top_names(text, out); return out


def sides(order):
    """the parts loaded on demand (diet-mechanism, Darkon 11.61.0): when order.json names "groups" ({name: about}), every slot entry says
    its "side" - "main" (the main script, or the page's one style) or one of the groups; a group's part not moved yet carries
    "notMoved" (the task that moves it) and is still joined into the main script. -> (errors, {group: [paths moved]}, {main paths})"""
    groups = order.get('groups')
    if groups is None: return [], {}, None
    errs, moved, main = [], {g: [] for g in groups}, set()
    for slot, es in order.get('slots', {}).items():
        for e in es:
            p, sd = e.get('path', '?'), e.get('side')
            if not sd: errs.append(f'{p}: has no "side" in order.json - "main" or a group ({", ".join(groups)}); a task that adds a part decides where it goes'); continue
            if sd != 'main' and sd not in groups: errs.append(f'{p}: "side" {sd!r} is neither "main" nor a group of order.json "groups"'); continue
            if slot != 'script' and sd != 'main': errs.append(f'{p}: a {slot} part loads with the page - its side is "main"'); continue
            if e.get('notMoved') is not None and (sd == 'main' or not str(e['notMoved']).strip()): errs.append(f'{p}: "notMoved" belongs to a part of a group and names the task that moves it'); continue
            if sd == 'main' or e.get('notMoved'): main.add(p)
            else: moved[sd].append(p)
    return errs, moved, main


def group_refs(src, order):
    """a part in the main script never names a top-level name of a moved group's part: the group is loaded on demand, so a direct call
    from the main script would find nothing. The main script reaches a group only through the app's loader (an action of the group, a
    function named as a string). The same holds between groups (Darkon diet-groups): a group's part never names another group's top-level
    name - the other group may not be in; it reaches it through the loader too (needGroup / viaGroup / groupFn). -> [errors]"""
    errs, moved, main = sides(order)
    if errs or main is None: return []
    owner = {}
    for g, ps in moved.items():
        for p in ps:
            if p.endswith('.js'):
                for name, ln, kind in _tops(_read(src, p)): owner[name] = (g, p)
    side_of = {p: g for g, ps in moved.items() for p in ps}
    out = []
    for e in order.get('slots', {}).get('script', []):
        p = e.get('path')
        if (p not in main and p not in side_of) or not os.path.isfile(os.path.join(src, p)): continue
        mine, seen = side_of.get(p), set()
        for name, ln in idents(_read(src, p)):
            if name in owner and owner[name][0] != mine and (name, ln) not in seen:
                seen.add((name, ln)); g, gp = owner[name]
                who = 'the main script' if mine is None else f'the group "{mine}"'
                out.append(f'{p}:{ln}: names {name} of the group "{g}" ({gp}) - {who} reaches a group only through its loader (needGroup / viaGroup / groupFn, or an action of the group)')
    return out


def views(text):
    """(code, nc): the part with strings, templates' literal text, comments and regex literals blanked (code), and with only comments and
    regex literals blanked (nc: a string's words stay) - the same lexer as top_names; newlines kept, so offsets are the part's own."""
    n = len(text); kind = bytearray(n)  # 0 code, 1 string, 2 comment / regex
    i, depth, stack, prev = 0, 0, [], ''
    def mark(a, b, k): kind[a:b] = bytes([k]) * (b - a)
    while i < n:
        c = text[i]
        if c in ' \t\r\n\f\v﻿': i += 1; continue
        if text.startswith('//', i):
            j = text.find('\n', i); j = n if j < 0 else j; mark(i, j, 2); i = j; continue
        if text.startswith('/*', i):
            j = text.find('*/', i + 2); j = n if j < 0 else j + 2; mark(i, j, 2); i = j; continue
        if c in '\'"':
            j = i + 1
            while j < n and text[j] != c:
                if text[j] == '\\': j += 1
                elif text[j] == '\n': break
                j += 1
            mark(i, min(n, j + 1), 1); i = j + 1; prev = 'str'; continue
        if c == '`' or (c == '}' and stack and stack[-1] == depth):
            if c == '}': stack.pop()
            j = i + 1
            while j < n:
                if text[j] == '\\': j += 2; continue
                if text[j] == '`': j += 1; break
                if text.startswith('${', j): stack.append(depth); j += 2; break
                j += 1
            else: j = n
            mark(i, min(n, j), 1); i = j; prev = 'str' if text[j - 1] == '`' else '('; continue
        if c == '/' and (prev == '' or prev in KEYWORDS_BEFORE_REGEX or (len(prev) == 1 and prev in '(,=:[!&|?{};+-*%<>~^')):
            j, cls = i + 1, False
            while j < n and text[j] != '\n':
                if text[j] == '\\': j += 2; continue
                if text[j] == '[': cls = True
                elif text[j] == ']': cls = False
                elif text[j] == '/' and not cls: break
                j += 1
            j += 1
            while j < n and (text[j].isalnum() or text[j] in '_$'): j += 1
            mark(i, min(n, j), 2); i = j; prev = 'str'; continue
        if c.isalpha() or c in '_$' or ord(c) > 127:
            j = i
            while j < n and (text[j].isalnum() or text[j] in '_$' or ord(text[j]) > 127): j += 1
            prev = text[i:j]; i = j; continue
        if c.isdigit():
            j = i
            while j < n and (text[j].isalnum() or text[j] in '._'): j += 1
            i = j; prev = 'num'; continue
        if c in '([{': depth += 1
        elif c in ')]}': depth -= 1
        prev = c; i += 1
    code = ''.join(ch if k == 0 or ch == '\n' else ' ' for ch, k in zip(text, kind))
    nc = ''.join(' ' if k == 2 and ch != '\n' else ch for ch, k in zip(text, kind))
    return code, nc


# quality-tools (decisions/2026-12-02-review-quality-review-2.md#Q8, the second quality review's A6-A7): the app's loader (Darkon's
# js/groups.js) reaches a group's function by its name as a string; each call names a group first, and the first three a function second
LOADER = ('viaGroup', 'groupFn', 'groupScreen', 'needGroup', 'groupWait')
LOADER_NAMED = ('viaGroup', 'groupFn', 'groupScreen')
_LCALL = re.compile(r'(?<![\w$.])(' + '|'.join(LOADER) + r')\s*\(')
_LIT = re.compile(r"""\s*(['"`])([^'"`\n$]*)\1\s*(?=[,)])""")


def _arg_end(code, k):
    """from k (the start of an argument): the offset of the ',' or ')' that ends it"""
    d = 0
    while k < len(code) and not (d == 0 and code[k] in ',)'):
        d += code[k] in '([{'; d -= code[k] in ')]}'; k += 1
    return k


def loader_calls(text, cv=None):
    """The loader calls of a script part -> [dict(call, group, fn, line, at)]: group / fn the literal argument, or None when it is not a
    literal (fn is also None for needGroup / groupWait, which name no function). An alias `M = n => groupFn('g', n)` is one entry
    (fn '(alias)', alias 'M'), and every later `M('name')` up to the end of the block that holds it one more (call 'alias:M', fn the
    literal name or None). A definition (`function viaGroup(`) is not a call. cv: views(text), when the caller has it."""
    code, nc = cv or views(text); out = []
    line = lambda i: text.count('\n', 0, i) + 1
    for m in _LCALL.finditer(code):
        if re.search(r'function\s*$', code[max(0, m.start() - 12):m.start()]): continue
        g = _LIT.match(nc, m.end()); k = g.end() if g else _arg_end(code, m.end()); fn = None
        if m.group(1) in LOADER_NAMED and code[k:k + 1] == ',':
            f = _LIT.match(nc, k + 1); fn = f.group(2) if f else None
            al = re.search(r'([A-Za-z_$][\w$]*)\s*=\s*\(?\s*([A-Za-z_$][\w$]*)\s*\)?\s*=>\s*$', code[max(0, m.start() - 80):m.start()])
            if f is None and g and m.group(1) == 'groupFn' and al and re.match(r',\s*' + re.escape(al.group(2)) + r'\s*\)', code[k:k + 60]):
                out.append(dict(call='groupFn', group=g.group(2), fn='(alias)', line=line(m.start()), at=m.start(), alias=al.group(1)))
                d, j = 0, m.start()  # the alias' calls: up to the end of the block that holds it
                while j < len(code):
                    d += code[j] in '([{'; d -= code[j] in ')]}'
                    if d < 0: break
                    j += 1
                for c in re.finditer(r'(?<![\w$.])' + re.escape(al.group(1)) + r'\s*\(', code[:j]):
                    if c.start() <= m.start(): continue
                    a = _LIT.match(nc, c.end())
                    out.append(dict(call='alias:' + al.group(1), group=g.group(2), fn=a.group(2) if a else None, line=line(c.start()), at=c.start()))
                continue
        out.append(dict(call=m.group(1), group=g.group(2) if g else None, fn=fn, line=line(m.start()), at=m.start()))
    return out


_ACT = re.compile(r'(?<![\w$.])(act|ctlActs)\s*\(')
_LWORD = re.compile(r'(?<![\w$.])(?:' + '|'.join(LOADER) + r')\s*\(')
_TOPS = {}


def _tops(text):
    """top_names, kept per text (the guards read the same parts more than once in one run)"""
    if text not in _TOPS: _TOPS[text] = top_names(text)
    return _TOPS[text]


def loader_refs(src, order, texts=None):
    """quality-tools (decisions/2026-12-02-review-quality-review-2.md#Q8, the second quality review's A7): a call of the app's loader
    (LOADER) names a group of order.json "groups" as a literal; viaGroup / groupFn / groupScreen name, as a literal, a top-level name
    declared in a part of that group (its "side"; an alias `M = n => groupFn('g', n)` and its `M('name')` calls the same); a name that is
    not a literal is the loader's own (the part that declares viaGroup) - anywhere else it fails. A group that is not a literal is allowed
    outside the loader only in a part named in order.json "loaderNotLiteral" ({part: why} - a list that only shrinks: an entry whose part
    has no such call fails), and that part's literal `group: '…'` values are groups too. A group's part registers its actions by literal
    names - `act(` / `ctlActs(` with a name that is not a literal fails (the build reads the names to give each a stand-in).
    An app with no groups, or no loader, has nothing to check. texts: {path: text} (the planted cases). -> [errors]"""
    groups = order.get('groups')
    if not groups: return []
    side = {e.get('path'): e.get('side') for e in order.get('slots', {}).get('script', []) if e.get('path')}
    read = lambda p: texts[p] if texts is not None and p in texts else _read(src, p) if os.path.isfile(os.path.join(src, p)) else None
    js = [p for p in side if p.endswith('.js') and read(p) is not None]
    names, loader = {g: set() for g in groups}, set()
    for p in js:  # the lexer only where it can find something: a group's part (its names), the part that may declare the loader
        if side[p] in names or re.search(r'function\s+viaGroup\s*\(', read(p)):
            for name, _ln, _k in _tops(read(p)):
                if side[p] in names: names[side[p]].add(name)
                if name == 'viaGroup': loader.add(p)
    if not loader: return []
    dyn = order.get('loaderNotLiteral', {}) or {}
    errs, dyn_seen = [], set()
    for p in js:
        text = read(p)
        if not (_LWORD.search(text) or (side[p] in groups and _ACT.search(text))): continue
        cv = views(text)
        for c in loader_calls(text, cv):
            where_ = f"{p}:{c['line']}: {c['call']}"
            if c['group'] is None:
                if p in loader: continue
                if p in dyn and str(dyn[p]).strip(): dyn_seen.add(p); continue
                errs.append(f'{where_} names its group by a value, not a literal - a group of order.json "groups" ({", ".join(groups)}) as a string, or the part in order.json "loaderNotLiteral" with the reason'); continue
            if c['group'] not in groups:
                errs.append(f"{where_}('{c['group']}', …): \"{c['group']}\" is not a group of order.json \"groups\" ({', '.join(groups)}) - the loader would load nothing and call at once"); continue
            if c['fn'] == '(alias)' or not (c['call'] in LOADER_NAMED or c['call'].startswith('alias:')): continue
            if c['fn'] is None:
                if p not in loader: errs.append(f"{where_}('{c['group']}', …) names its function by a value, not a literal - only the loader ({', '.join(sorted(loader))}) does")
            elif c['fn'] not in names[c['group']]:
                at = sorted(g for g, ns in names.items() if c['fn'] in ns)
                errs.append(f"{where_}('{c['group']}', '{c['fn']}'): {c['fn']} is not declared in a part of the group \"{c['group']}\"" + (f' - it is in the group "{at[0]}"' if at else ' - in no group') + ' (on the site the loader would load the wrong group and call nothing)')
        if p in dyn:
            for m in re.finditer(r"""(?<![\w$.])group\s*:\s*(['"`])([^'"`\n]*)\1""", cv[1]):
                if cv[0][m.start()] != ' ' and m.group(2) not in groups:
                    errs.append(f"{p}:{text.count(chr(10), 0, m.start()) + 1}: group: '{m.group(2)}' is not a group of order.json \"groups\" (the part's loader calls take their group from it)")
        if side[p] in groups:
            for m in _ACT.finditer(cv[0]):
                if re.search(r'function\s*$', cv[0][max(0, m.start() - 12):m.start()]): continue
                if not _LIT.match(cv[1], m.end()):
                    errs.append(f'{p}:{text.count(chr(10), 0, m.start()) + 1}: {m.group(1)}( with a name that is not a literal in a part of the group "{side[p]}" - the build gives each of a group\'s actions a stand-in by its literal name; with none, its button does nothing on the site')
    for p in sorted(dyn):
        if not str(dyn[p]).strip(): errs.append(f'order.json "loaderNotLiteral": {p} needs its reason')
        elif p not in dyn_seen: errs.append(f'order.json "loaderNotLiteral": {p} no longer names a group by a value - take it off the list (it only shrinks)')
    return errs


def same_names(src, order, paths):
    """A name declared at the top level of two script parts (or twice in one): one shared scope, so a second `function` silently
    replaces the first and a second `var` silently shares it; a second `let` / `const` / `class` would stop the page. A known case
    stays only with its reason in order.json "sameName" ({name: why}) - a list that only shrinks: a listed name that is no longer
    declared twice fails until it is taken off."""
    seen, errs = {}, []
    for p in paths:
        if not p.endswith('.js'): continue
        for name, ln, kind in _tops(_read(src, p)):
            seen.setdefault(name, []).append((p, ln, kind))
    known = order.get('sameName', {}) or {}
    for name, where_ in sorted(seen.items()):
        if len(where_) < 2: continue
        if name in known and str(known[name]).strip(): continue
        errs.append(f"{name}: declared at the top level more than once - " + ', '.join(f'{p}:{ln} ({k})' for p, ln, k in where_)
                    + ' - rename one, or list it in order.json "sameName" with the reason')
    for name in sorted(known):
        if len(seen.get(name, [])) < 2: errs.append(f'order.json "sameName": {name} is no longer declared twice - take it off the list (it only shrinks)')
        elif not str(known[name]).strip(): errs.append(f'order.json "sameName": {name} needs its reason')
    return errs


def warnings(src):
    """Parts near the light (above NEAR, generated parts and parts marked "whole" exempt): no failure, a warning to plan the seam."""
    try: order = load_order(src)
    except Exception: return []
    gdir = order.get('generated', 'generated'); out = []
    for e in [e for es in order.get('slots', {}).values() for e in es]:
        p = e.get('path', '')
        if p.startswith(gdir + '/') or str(e.get('whole', '')).strip() or not os.path.isfile(os.path.join(src, p)): continue
        size = len(_read(src, p).encode('utf-8'))
        if NEAR < size <= LIGHT:
            out.append(f'{p}: {size:,} bytes, above the {NEAR // 1024} KB warning - {LIGHT - size:,} bytes left to the {LIGHT // 1024} KB light; plan its natural seam')
    return out


WHY_DECISION = re.compile(r'(?:^|\s)decisions/\d{4}-\d\d-\d\d-[\w.-]+\.md(?:#[\w.-]+)?')


def whole_ceiling(p, e, size):
    """quality-tools (decisions/2026-12-02-review-quality-review-2.md#Q8, the second quality review's D2): a part marked "whole" is exempt
    from the light and the warning, so it carries its own ceiling - "ceiling" (bytes: its size when marked plus a margin, about 10%) and
    "ceilingWhy" (the decision that set or raised it, decisions/<date>-<slug>.md). Above the ceiling fails, as does a "whole" with none.
    -> [errors]"""
    c, why = e.get('ceiling'), str(e.get('ceilingWhy', ''))
    if not isinstance(c, int) or isinstance(c, bool) or c <= 0:
        return [f'{p}: marked "whole" with no "ceiling" in order.json - a whole part carries its ceiling (bytes: its size now, {size:,}, plus about 10%) and "ceilingWhy" naming the decision']
    if not WHY_DECISION.search(why):
        return [f'{p}: its "ceilingWhy" in order.json names no decision (decisions/<date>-<slug>.md) - a whole part\'s ceiling is set and raised only by one']
    if size > c:
        return [f'{p}: {size:,} bytes, above its "whole" ceiling of {c:,} ({why.split()[0]}) - cut it at a seam, or raise the ceiling with a decision']
    return []


def check(src):
    errs = []
    try: order = load_order(src)
    except Exception as e: return [f'order.json: {e}']
    page_path = order.get('page', {}).get('path')
    if not page_path or not os.path.exists(os.path.join(src, page_path)): return [f'the page {page_path} is missing']
    gdir = order.get('generated', 'generated')
    entries = [e for es in order.get('slots', {}).values() for e in es]
    paths = [e.get('path') for e in entries]
    for p in sorted({p for p in paths if paths.count(p) > 1}): errs.append(f'{p}: listed twice in order.json')
    # the slot markers: one per slot in the page, none anywhere else
    found = [MARKER.match(l.rstrip('\r')).group(1) for l in _read(src, page_path).split('\n') if MARKER.match(l.rstrip('\r'))]
    for s in order.get('slots', {}):
        if found.count(s) != 1: errs.append(f'{page_path}: the marker of slot "{s}" appears {found.count(s)} times (must be once)')
    for s in sorted(set(found) - set(order.get('slots', {}))): errs.append(f'{page_path}: a marker of slot "{s}" that order.json does not have')
    # every entry: present, described, ends with a line break, no marker inside, the size light
    for e in entries:
        p = e.get('path', '?')
        if not os.path.isfile(os.path.join(src, p)): errs.append(f'{p}: listed in order.json but missing (a part with no file)'); continue
        t = _read(src, p)
        if not str(e.get('about', '')).strip() or '\n' in e.get('about', ''): errs.append(f'{p}: needs a one-line "about" in order.json')
        if not t: errs.append(f'{p}: empty')
        elif not t.endswith('\n'): errs.append(f'{p}: must end with a line break (parts are joined as they are)')
        if any(MARKER.match(l.rstrip('\r')) for l in t.split('\n')): errs.append(f'{p}: holds a slot marker (only the page does)')
        if len(t.encode('utf-8')) > LIGHT and not p.startswith(gdir + '/') and not str(e.get('whole', '')).strip():
            errs.append(f'{p}: {len(t.encode()):,} bytes, above the ~{LIGHT // 1024} KB light - split it at a natural seam, or mark it "whole" with the reason')
        if str(e.get('whole', '')).strip():  # quality-tools (D2): a "whole" part carries its ceiling, raised only by a decision
            errs += whole_ceiling(p, e, len(t.encode('utf-8')))
    errs += unknown_props(src, [page_path] + [p for p in paths if p and os.path.isfile(os.path.join(src, p))])
    errs += same_names(src, order, [e.get('path') for e in order.get('slots', {}).get('script', []) if e.get('path') and os.path.isfile(os.path.join(src, e['path']))])
    errs += sides(order)[0] + group_refs(src, order)  # diet-mechanism: every part's side, and no direct call from the main script into a group
    errs += loader_refs(src, order)  # quality-tools (A7): a loader call's group and function match; a group's actions by literal names
    # orphans: every file is the page, a part, order.json, the generated hashes, or outside the join on purpose ("outside")
    known = set(paths) | {page_path, 'order.json', f'{gdir}/{HASHES}'}
    for root, dirs, names in os.walk(src):
        dirs[:] = [d for d in dirs if not d.startswith('.') and d != '__pycache__']
        for nm in names:
            rel = os.path.relpath(os.path.join(root, nm), src).replace(os.sep, '/')
            if rel in known or nm.startswith('.') or any(fnmatch.fnmatch(rel, g) for g in order.get('outside', [])): continue
            errs.append(f'{rel}: a file in the source that order.json does not list (an unlisted part)')
    # generated: written only by its tool (recorded hash); a hand edit, or a file no tool recorded, fails
    hp = os.path.join(src, gdir, HASHES)
    hs = json.load(open(hp, encoding='utf-8')) if os.path.exists(hp) else {}
    for p in [p for p in paths if p.startswith(gdir + '/')]:
        if p not in hs: errs.append(f'{p}: in {gdir}/ but no tool recorded writing it')
        elif os.path.isfile(os.path.join(src, p)) and _sha(_read(src, p)) != hs[p]:
            errs.append(f'{p}: edited by hand - {gdir}/ is written only by its tool ({order.get("generators", {}).get(p, "see order.json")}); run the tool instead')
    for p in hs:
        if p not in paths: errs.append(f'{gdir}/{HASHES}: lists {p}, which is not a part')
    return errs


def roundtrip(src):
    """join, then cut the joined text back by the line map: every part and the page come back byte for byte"""
    text, lmap = join(src, header=True); lines = text.splitlines(keepends=True); got = {}
    for first, count, part, pfirst in lmap['segments']:
        got.setdefault(part, {})[pfirst] = ''.join(lines[first - 1:first - 1 + count])
    errs = []; order = load_order(src); page_path = order['page']['path']
    for e in [e for es in order['slots'].values() for e in es]:
        if ''.join(v for _, v in sorted(got.get(e['path'], {}).items())) != _read(src, e['path']): errs.append(f'{e["path"]}: differs after split')
    # the page: its own lines, with each slot's text back to its marker
    page = _read(src, page_path).splitlines(keepends=True); pieces = got.get(page_path, {}); rebuilt = []; i = 1
    while i <= len(page):
        if i in pieces:
            rebuilt.append(pieces[i]); i += pieces[i].count('\n') or 1
        else:
            rebuilt.append(page[i - 1]); i += 1   # a marker line (its slot's text is in the parts)
    if ''.join(rebuilt) != ''.join(page): errs.append(f'{page_path}: differs after split')
    return errs, text


def _load_map(p):
    if p.endswith('.map.json'): return json.load(open(p, encoding='utf-8'))
    return json.load(open(p + '.map.json', encoding='utf-8'))


def annotate(linemap, text, name='index.html'):
    """a test's output with every line of the joined page named as part:line"""
    def rep(m):
        part, ln = where(linemap, int(m.group(2)))
        return m.group(0) + (f' [{part}:{ln}]' if part else '')
    text = re.sub(r'(' + re.escape(name) + r'|main\.js):(\d+)(?::\d+)?', rep, text)
    return text


def main(a):
    cmd = a[0] if a else ''
    if cmd == 'join':
        text, lmap = write_joined(a[1], a[2], header='--plain' not in a)
        print(f'joined {len(lmap["segments"])} pieces, {len(text.encode()):,} bytes -> {a[2]} (+ .map.json)')
    elif cmd == 'check':
        errs = check(a[1])
        for e in errs: print('✗', e)
        for w in warnings(a[1]): print('!', w)
        n = sum(len(es) for es in load_order(a[1]).get('slots', {}).values()) if not errs or os.path.exists(os.path.join(a[1], 'order.json')) else 0
        print('SPLIT_OK' if not errs else f'SPLIT_FAILED {len(errs)}', f'({n} parts)')
        return 1 if errs else 0
    elif cmd == 'roundtrip':
        errs, text = roundtrip(a[1])
        for e in errs: print('✗', e)
        print('ROUNDTRIP_OK' if not errs else 'ROUNDTRIP_FAILED', f'({len(text.encode()):,} bytes)')
        return 1 if errs else 0
    elif cmd == 'where':
        lmap = _load_map(a[1])
        if len(a) > 2:
            for x in a[2:]:
                part, ln = where(lmap, int(x)); print(f'{x} -> {part}:{ln}')
        else:
            sys.stdout.write(annotate(lmap, sys.stdin.read()))
    elif cmd == 'record':
        record(a[1], *a[2:])
    else:
        print(__doc__); return 2
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
