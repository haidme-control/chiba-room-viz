#!/usr/bin/env python3
"""Build one room into dist/<room>/index.html (+ assets/).

  python build.py gravity-step            -> dist/gravity-step/index.html
  python build.py gravity-step --take-textures   -> first copy missing textures already waiting in AI_Videos/Textures
  Every build also writes check/<room>/textures.md (used / missing / no maps) and, if anything is to be made,
  check/<room>/texture_request.txt to paste into ChatGPT (FRAMEWORK 10, point 7).

The page is ONE ES module: engine parts and the room file are concatenated in this
order, so everything shares one scope (engine code may call ROOM.*, room code may
call any engine helper). Room code runs after engine parts 01-06c and before 07-10.
rooms/<room>/layout.json (optional) becomes `const LAYOUT=...` (null without the file).
"""
import json, os, re, shutil, sys
TEXDIR = os.path.join(HERE := os.path.dirname(os.path.abspath(__file__)), 'textures')
SNDDIR = os.path.join(HERE, 'sounds')
TEX_MAX = 1024          # longest side shipped to the page (sources stay untouched in textures/)

def ship_textures(room_js, out):
    """Copy the textures this room names (as '<name>' string literals) from Framework/textures into dist/<room>/assets/tex,
    plus their _normal / _roughness maps when present. Resized to TEX_MAX and saved as JPG when Pillow is available.
    Returns {name: 'assets/tex/<file>'} for the page (TEX_AVAIL)."""
    avail = {}
    if not os.path.isdir(TEXDIR): return avail
    stems = {os.path.splitext(f)[0]: f for f in os.listdir(TEXDIR) if f.lower().endswith(('.png', '.jpg', '.jpeg'))}
    want = [n for n in stems if not n.endswith(('_normal', '_roughness')) and (("'%s'" % n) in room_js or ('"%s"' % n) in room_js)]
    want += [n + sfx for n in list(want) for sfx in ('_normal', '_roughness') if n + sfx in stems]
    if not want: return avail
    td = os.path.join(out, 'assets', 'tex'); os.makedirs(td, exist_ok=True)
    try:
        from PIL import Image
    except ImportError:
        Image = None
    for n in sorted(want):
        src = os.path.join(TEXDIR, stems[n])
        if Image:
            im = Image.open(src); im = im.convert('L' if n.endswith('_roughness') else 'RGB')
            k = TEX_MAX / max(im.size)
            if k < 1: im = im.resize((round(im.size[0] * k), round(im.size[1] * k)), Image.LANCZOS)
            fn = n + '.jpg'; im.save(os.path.join(td, fn), quality=92 if n.endswith('_normal') else 85)
        else:
            fn = stems[n]; shutil.copy2(src, os.path.join(td, fn))
        avail[n] = 'assets/tex/' + fn
    return avail
def ship_sounds(room_js, out):
    """Copy the sound files this room names (as '<name>' string literals, e.g. in SFX.use({...})) from Framework/sounds
    (any subfolder) into dist/<room>/assets/snd. Returns {name: 'assets/snd/<file>'} for the page (SND_AVAIL)."""
    avail = {}
    if not os.path.isdir(SNDDIR): return avail
    for root, dirs, files in os.walk(SNDDIR):
        dirs.sort()
        for f in sorted(files):
            n, ext = os.path.splitext(f)
            if ext.lower() in ('.wav', '.ogg', '.mp3') and ("'%s'" % n) in room_js and n not in avail:
                sd = os.path.join(out, 'assets', 'snd'); os.makedirs(sd, exist_ok=True)
                shutil.copy2(os.path.join(root, f), os.path.join(sd, f)); avail[n] = 'assets/snd/' + f
    return avail
EFFECT_TEX = ('laser_beam', 'spark_')   # engine effect textures: colour only, no _normal / _roughness wanted
INBOX = os.path.join(os.path.dirname(HERE), 'Textures')   # where ChatGPT ("Rooms Textures" project) saves new textures

def texture_manifest(room, room_js, layout, lay_txt, eng_all, take=False):
    """FRAMEWORK 10 point 7: which textures this room uses, which are missing, which lack _normal / _roughness.
    Writes check/<room>/textures.md, plus texture_request.txt (English, paste into ChatGPT) when something is to be made.
    Missing = named in texMat('x') / TEX('x') / decalOff(texMat('x')) in room.js or the engine, or listed in layout.json "textures", with no file in textures/.
    take=True first copies missing files (and their maps) that are already waiting in AI_Videos/Textures into Framework/textures."""
    stems = lambda d: {os.path.splitext(f)[0]: f for f in os.listdir(d) if f.lower().endswith(('.png', '.jpg', '.jpeg'))} if os.path.isdir(d) else {}
    want_desc = dict((layout or {}).get('textures') or {})
    named = {}   # name -> set of places
    for src, txt in (('room.js', room_js), ('engine', eng_all)):
        for n in re.findall(r"(?:texMat|TEX)\(\s*'([A-Za-z0-9_]+)'", txt): named.setdefault(n, set()).add(src)
    have = stems(TEXDIR)
    for n in have:   # any other quoted mention of an existing texture (e.g. a name in a list or in layout.json)
        if n.endswith(('_normal', '_roughness')): continue
        if ("'%s'" % n) in room_js: named.setdefault(n, set()).add('room.js')
        if ('"%s"' % n) in lay_txt: named.setdefault(n, set()).add('layout.json')
    for n in want_desc: named.setdefault(n, set()).add('layout.json textures')
    inbox = stems(INBOX)
    took = []
    if take:
        for n in sorted(named):
            for k in (n, n + '_normal', n + '_roughness'):
                if k not in have and k in inbox:
                    shutil.copy2(os.path.join(INBOX, inbox[k]), os.path.join(TEXDIR, inbox[k])); took.append(inbox[k])
        have = stems(TEXDIR)
    def px(f):
        try:
            from PIL import Image
            return '%d × %d' % Image.open(os.path.join(TEXDIR, f)).size
        except Exception: return ''
    ok, missing, partial = [], [], []
    for n in sorted(named):
        eff = n.startswith(EFFECT_TEX)
        maps = [m for m in ('_normal', '_roughness') if n + m in have]
        where = ', '.join(sorted(named[n]))
        if n not in have: missing.append((n, where, n in inbox))
        elif not eff and len(maps) < 2: partial.append((n, where, [m for m in ('_normal', '_roughness') if m not in maps]))
        ok.append((n, where, px(have[n]), 'effect (colour only)' if eff else ' + '.join(['colour'] + [m[1:] for m in maps]))) if n in have else None
    out = os.path.join(HERE, 'check', room); os.makedirs(out, exist_ok=True)
    L = ['# Textures · %s' % room, '', 'Written by build.py on every build (FRAMEWORK 10, point 7). Source folder: Framework/textures; new textures arrive in AI_Videos/Textures.', '']
    if took: L += ['Copied from AI_Videos/Textures this build: ' + ', '.join(took), '']
    L += ['**%d used · %d missing · %d without normal / roughness maps.**' % (len(ok), len(missing), len(partial)), '']
    if missing:
        L += ['## Missing (the room runs on its procedural fallback until the file exists)', '', '| texture | named in | what it must show | ready in AI_Videos/Textures |', '|---|---|---|---|']
        for n, w, inb in missing:
            d = want_desc.get(n) or {}
            L.append('| %s | %s | %s | %s |' % (n, w, (d.get('what', '') + (' · ' + d['tile'] if d.get('tile') else '')) or '(add a description in layout.json "textures")', 'yes: build with --take-textures' if inb else 'no'))
        L.append('')
    if partial:
        L += ['## Without normal / roughness maps', '', '| texture | named in | missing maps |', '|---|---|---|'] + ['| %s | %s | %s |' % (n, w, ', '.join(m[1:] for m in mm)) for n, w, mm in partial] + ['']
    L += ['## In use', '', '| texture | named in | source size (px) | maps |', '|---|---|---|---|'] + ['| %s | %s | %s | %s |' % r for r in ok] + ['']
    req = os.path.join(out, 'texture_request.txt')
    todo = [(n, None) for n, _, inb in missing if not inb] + [(n, mm) for n, _, mm in partial]
    if todo:
        R = ['Textures needed for CHIBA R1 · %s (visualization, Framework/textures).' % room,
             'Same style as the existing set: worn sci-fi industrial, realistic PBR, no text or logos, even lighting, no baked shadows.',
             'For each item deliver PNG files named exactly as below: <name>.png (colour, square, 2048 px, seamlessly tileable unless stated), <name>_normal.png (OpenGL / +Y normal map, RGB) and <name>_roughness.png (greyscale, white = rough).', '']
        for i, (n, mm) in enumerate(todo, 1):
            d = want_desc.get(n) or {}
            if mm is None:
                R.append('%d. %s — %s%s' % (i, n, d.get('what') or '(describe what it must show)', ('; tile: ' + d['tile']) if d.get('tile') else ''))
            else:
                R.append('%d. %s — the colour map already exists (attach %s.png); make only %s, matching it exactly.' % (i, n, n, ' and '.join(n + m + '.png' for m in mm)))
        open(req, 'w', encoding='utf-8').write('\n'.join(R) + '\n')
        L += ['Request for ChatGPT (project "Rooms Textures", chat "Създай текстури за сцената"): texture_request.txt in this folder.', '']
    elif os.path.exists(req): os.remove(req)
    open(os.path.join(out, 'textures.md'), 'w', encoding='utf-8').write('\n'.join(L))
    print('textures: %d used, %d missing, %d without maps -> check/%s/textures.md%s' % (len(ok), len(missing), len(partial), room, ' + texture_request.txt' if todo else ''))

BEFORE = ['01_core.js', '02_fx.js', '03_characters.js', '04_sfx.js', '05_director.js', '06_camera.js', '06b_atmos.js', '06c_layout.js']
AFTER = ['07_runner.js', '08_edit.js', '09_minimap.js', '10_loop_boot.js']

def build(room, take=False):
    rdir = os.path.join(HERE, 'rooms', room)
    cfg = json.load(open(os.path.join(rdir, 'room.json'), encoding='utf-8'))
    rd = lambda p: open(p, encoding='utf-8').read()
    eng = lambda n: rd(os.path.join(HERE, 'engine', n))
    room_js = rd(os.path.join(rdir, 'room.js'))
    lay_p = os.path.join(rdir, 'layout.json')   # layout as data (FRAMEWORK.md section 10): every plate number, named as in the brief
    layout = json.load(open(lay_p, encoding='utf-8')) if os.path.exists(lay_p) else None
    lay_txt = open(lay_p, encoding='utf-8').read() if layout else ''
    out = os.path.join(HERE, 'dist', room)
    eng_all = ''.join(eng(n) for n in BEFORE + AFTER)
    texture_manifest(room, room_js, layout, lay_txt, eng_all, take)   # check/<room>/textures.md (+ texture_request.txt)
    tex = ship_textures(room_js + lay_txt + eng_all, out)   # engine-wide textures (laser_beam, spark streak) ship with every room
    snd = ship_sounds(room_js, out)
    js = 'const TEX_AVAIL=' + json.dumps(tex) + ';\nconst SND_AVAIL=' + json.dumps(snd) + ';\nconst LAYOUT=' + json.dumps(layout, ensure_ascii=False) + ';\n' + '\n'.join(eng(n) for n in BEFORE) + '\n' + room_js + '\n' + '\n'.join(eng(n) for n in AFTER)
    js = '{\n' + js.replace('\nimport ', '\n//IMPORT ') + '\n}'       # block scope; imports hoisted below
    imports = [l[2:].replace('IMPORT ', 'import ', 1) for l in js.split('\n') if l.startswith('//IMPORT ')]
    js = '\n'.join(l for l in js.split('\n') if not l.startswith('//IMPORT '))
    if layout:   # plate revision shown in the page comes from layout.json (FRAMEWORK 10 point 5): {{PLATE}} = "Plate 04 · Rev 12", {{PLATE_NO}}, {{REV}}, {{SOURCE}}, {{SIZE}}
        rm = layout['room']; num = lambda v: ('%g' % v)
        tok = {'PLATE': ' · '.join(x for x in (layout.get('plate'), layout.get('rev')) if x), 'PLATE_NO': layout.get('plate', ''), 'REV': layout.get('rev', ''),
               'SOURCE': layout.get('source', ''), 'SIZE': '%s × %s × %s m' % (num(rm['length']), num(rm['width']), num(rm['height']))}
        cfg = {k: re.sub(r'\{\{(PLATE|PLATE_NO|REV|SOURCE|SIZE)\}\}', lambda m: tok[m.group(1)], v) for k, v in cfg.items()}
    html = eng('shell.html')
    for k, v in cfg.items():
        html = html.replace('{{%s}}' % k, v)
    html = html.replace('/*{{SCRIPT}}*/', '\n'.join(imports) + '\n' + js)
    assert '{{' not in html, 'unfilled placeholder in shell.html'
    os.makedirs(os.path.join(out, 'assets'), exist_ok=True)
    open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(html)
    for src in (os.path.join(HERE, 'assets'), os.path.join(rdir, 'assets')):
        if os.path.isdir(src):
            for f in os.listdir(src):
                if f.endswith('.b64.txt'):
                    shutil.copy2(os.path.join(src, f), os.path.join(out, 'assets', f))
    print('built', os.path.relpath(os.path.join(out, 'index.html'), HERE), len(html), 'bytes;', len(tex), 'textures,', len(snd), 'sounds')
    # standalone copy: the three assets embedded, so it opens by double-click (file:// blocks fetch of assets/*.b64.txt)
    emb = {'assets/' + f: open(os.path.join(out, 'assets', f), encoding='ascii').read().strip() for f in sorted(os.listdir(os.path.join(out, 'assets'))) if f.endswith('.b64.txt')}
    import base64, mimetypes
    for n, rel in tex.items():
        mt = mimetypes.guess_type(rel)[0] or 'image/jpeg'
        emb[rel] = 'data:%s;base64,' % mt + base64.b64encode(open(os.path.join(out, rel), 'rb').read()).decode()
    for n, rel in snd.items():
        mt = mimetypes.guess_type(rel)[0] or 'audio/wav'
        emb[rel] = 'data:%s;base64,' % mt + base64.b64encode(open(os.path.join(out, rel), 'rb').read()).decode()
    tag = '<script>window.__ASSETS=' + json.dumps(emb) + ';</script>\n'
    i = html.rindex('</body>')
    sa = os.path.join(out, room + '_standalone.html')
    open(sa, 'w', encoding='utf-8').write(html[:i] + tag + html[i:])
    print('built', os.path.relpath(sa, HERE), round(os.path.getsize(sa) / 1048576, 1), 'MB (double-click, no server)')

if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    build(a[0] if a else 'gravity-step', take='--take-textures' in sys.argv)
