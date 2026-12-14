#!/usr/bin/env python3
"""New plate revision → change table to approve, BEFORE any code changes (FRAMEWORK.md section 10, point 5).

  python tools/plate_diff.py ceiling-run rooms/ceiling-run/layout.rev13.json            write check/<room>/plate_diff.md (nothing else changes)
  python tools/plate_diff.py ceiling-run rooms/ceiling-run/layout.rev13.json --apply    after approval: back up layout.json to ../Backup,
                                                                                         put the new one in place, build, run check_room.py

The candidate is a full layout.json for the new revision (same format; written from the new plate / brief).
The table lists, per named object, what was added, removed or changed (with how far and which way its centre moved),
then which route points and robots that touches, and which beats use them (read from room.js), so it is clear what to re-check.
"""
import json, os, re, shutil, subprocess, sys, datetime

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
POS_KEYS = ('x', 'y', 'yN', 'cyN', 'w', 'd', 'h', 'x0', 'x1', 'y0', 'y1', 'at', 'wall', 'on', 'barrel', 'shutter', 'rim', 'len', 'pit', 'wave', 'skin', 'label', 'title', 'what', 'tile')

def load(p): return json.load(open(p, encoding='utf-8'))

def flat(L):
    """layout → {('group', 'name'): dict} for everything that has a name in the brief."""
    out = {}
    out[('room', 'room')] = L.get('room', {})
    for k in ('plate', 'rev', 'source'):
        if k in L: out[('plate', k)] = {'value': L[k]}
    for grp in ('doors', 'covers', 'panels', 'fields', 'textures'):
        for n, o in (L.get(grp) or {}).items():
            if not n.startswith('_'): out[(grp, n)] = o
    for n in ('S', 'F', 'E', 'ramp'):   # single named objects at the top level (any room may add more: see OBJ below)
        if isinstance(L.get(n), dict): out[('objects', n)] = L[n]
    for k, v in L.items():               # other top-level named objects (dicts with x/y or at), e.g. a room's "BTN"
        if isinstance(v, dict) and k not in ('room', 'doors', 'covers', 'panels', 'fields', 'textures', 'route', 'decor') and not k.startswith('_') and ('objects', k) not in out \
                and any(q in v for q in ('x', 'at', 'x0')): out[('objects', k)] = v
    for n, z in (L.get('zones') or {}).items():
        if not n.startswith('_'): out[('zones', n)] = z
    for r in L.get('robots') or []: out[('robots', r['id'])] = r
    for n, sp in (L.get('route') or {}).items(): out[('route', n)] = {'spec': sp}
    if 'waveBudget' in L: out[('waves', 'waveBudget')] = {'value': L['waveBudget']}
    for k, v in (L.get('decor') or {}).items():
        if not k.startswith('_'): out[('decor', k)] = {'value': v}
    return out

def centre(o, L):
    """approximate plate-frame centre (x, y) of an object, for 'moved how far'; None if it is relative ('at') or has no position."""
    if not isinstance(o, dict): return None
    W = (L.get('room') or {}).get('width')
    if W is not None and 'yN' in o and 'y' not in o: o = dict(o, y=W - o['yN'] - o.get('d', 0))   # given from the north wall
    if W is not None and 'cyN' in o and 'cy' not in o: o = dict(o, cy=W - o['cyN'])
    if 'cx' in o and 'cy' in o and 'x' not in o: return (o['cx'], o['cy'])
    if 'x' in o and 'y' in o and 'w' in o and 'd' in o: return (o['x'] + o['w'] / 2, o['y'] + o['d'] / 2)
    if 'x0' in o and 'y0' in o: return ((o['x0'] + o['x1']) / 2, (o['y0'] + o['y1']) / 2)
    if 'x' in o and 'y' in o: return (o['x'], o['y'])
    if 'x' in o and 'w' in o: return (o['x'] + o['w'] / 2, None)
    if 'y' in o and 'w' in o and o.get('wall') in ('W', 'E'): return (None, o['y'] + o['w'] / 2)
    if 'x0' in o: return ((o['x0'] + o['x1']) / 2, None)
    if 'x' in o: return (o['x'], None)
    return None

def move_text(a, b):
    if not a or not b: return ''
    parts = []
    if a[0] is not None and b[0] is not None and abs(b[0] - a[0]) > 1e-6: parts.append('%.2f m %s' % (abs(b[0] - a[0]), 'east' if b[0] > a[0] else 'west'))
    if len(a) > 1 and a[1] is not None and b[1] is not None and abs(b[1] - a[1]) > 1e-6: parts.append('%.2f m %s' % (abs(b[1] - a[1]), 'north' if b[1] > a[1] else 'south'))
    return ', '.join(parts)

def show(v):
    if isinstance(v, dict):
        v = {k: x for k, x in v.items() if not k.startswith('_')}
        if set(v) == {'value'}: v = v['value']
        elif set(v) == {'spec'}: return v['spec']
    s = json.dumps(v, ensure_ascii=False)
    return s if len(s) < 90 else s[:87] + '…'

def anchors_of(spec): m = re.match(r'\s*([A-Za-z0-9_]+)', spec or ''); return m.group(1) if m else None

def beats_using(room_js, robot_ids):
    """[(beat label, set of route names, set of robot ids)] read from room.js (BEATS + failure case)."""
    out = []
    i = room_js.find('const BEATS=[')
    if i < 0: return out
    body = room_js[i:]
    starts = [(m.start(), m.group(1), m.group(2)) for m in re.finditer(r"\{t:'((?:[^'\\]|\\.)*)',s:'((?:[^'\\]|\\.)*)'", body)]
    fail_at = body.find('FAIL_ST')
    chunks = []
    for k, (p, t, s) in enumerate(starts):
        end = starts[k + 1][0] if k + 1 < len(starts) else (fail_at if fail_at > p else len(body))
        chunks.append(('Beat %d · %s' % (k + 1, s), body[p:end]))
    if fail_at > 0:
        j = body.find('const ROOM', fail_at); chunks.append(('Failure case', body[fail_at:j if j > 0 else len(body)]))
    for label, txt in chunks:
        routes = set(re.findall(r"(?:WP|pose|LY\.route)\('([A-Za-z0-9_]+)'", txt))
        act = re.sub(r"st:\{[^{}]*\}", '', txt)   # robots that act in the beat (not the start-state lists dead / wait / gone)
        rob = {r for r in re.findall(r"'([A-Za-z]+\d+)'", act) if r in robot_ids}
        named = robot_names(txt)                    # every robot name or range written anywhere in the beat
        objs = set(re.findall(r"LY\.pt\('([A-Za-z0-9_]+)", txt)) | set(re.findall(r"barrelPt\('([A-Za-z0-9_]+)'", txt)) | set(re.findall(r"(?:blowPanel|sealPanel)\('([A-Za-z0-9_]+)'", txt))
        out.append((label, routes, rob, objs, named))
    return out

def robot_names(txt):
    """robot ids a piece of room.js names, ranges expanded ('R13-R20' → R13 … R20), whether they exist or not."""
    out = set()
    for p, a, b in re.findall(r"'([A-Za-z]+)(\d+)-[A-Za-z]*(\d+)'", txt): out |= {p + str(i) for i in range(int(a), int(b) + 1)}
    out |= set(re.findall(r"(?:rb|ids|spawn|setTele|emerge)\([^)]*?'([A-Za-z]+\d+)'", txt)) | set(re.findall(r"'([Rr]\d+)'", txt))
    return out

def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if len(args) < 2: print(__doc__); sys.exit(2)
    room, cand = args[0], args[1]
    cur_p = os.path.join(HERE, 'rooms', room, 'layout.json')
    A, B = load(cur_p), load(cand)
    fa, fb = flat(A), flat(B)
    rev_a = ' · '.join(str(x) for x in (A.get('plate'), A.get('rev')) if x) or 'current'
    rev_b = ' · '.join(str(x) for x in (B.get('plate'), B.get('rev')) if x) or os.path.basename(cand)
    added = [k for k in fb if k not in fa]; removed = [k for k in fa if k not in fb]
    changed = [k for k in fa if k in fb and show(fa[k]) != show(fb[k])]
    # route points whose anchor object changed / disappeared, or whose own spec changed
    touched_obj = {k[1] for k in changed + removed + added if k[0] in ('doors', 'covers', 'panels', 'objects', 'fields')}
    route_hit = {}
    for (g, n), v in fb.items():
        if g != 'route': continue
        an = anchors_of(v['spec'])
        if ('route', n) in added: route_hit[n] = 'new route point'
        elif ('route', n) in changed: route_hit[n] = 'spec changed'
        elif an in touched_obj: route_hit[n] = 'follows %s (moved / changed)' % an
        if an and an not in {k[1] for k in fb if k[0] in ('doors', 'covers', 'panels', 'objects')} and an not in ('F', 'E', 'ramp', 'S'):
            route_hit[n] = 'BROKEN: names %s, which the new layout does not have' % an
    for (g, n) in removed:
        if g == 'route': route_hit[n] = 'BROKEN: removed, but beats may still use it'
    robots_hit = {k[1] for k in added + removed + changed if k[0] == 'robots'}
    # zone robots move by themselves when their zone changes or an object their zone or aim names changes
    zone_hit = {}
    for (g, n), z in fb.items():
        if g != 'zones': continue
        names = set(z.get('between') or []) | ({anchors_of(z['at'])} if z.get('at') else set()) | {anchors_of(fb.get(('route', a), {}).get('spec', a)) for a in ([z['aim']] if isinstance(z.get('aim'), str) else z.get('aim') or [])}
        why = 'zone changed' if ('zones', n) in changed + added else ('follows ' + ', '.join(sorted(names & touched_obj)) if names & touched_obj else '')
        if why: zone_hit[n] = why
    zone_robots = {k[1]: v.get('zone') for k, v in fb.items() if k[0] == 'robots' and v.get('zone') in zone_hit}
    robots_hit |= set(zone_robots)
    if zone_hit:
        L_zone = ['## Robots that will pick new spots (zones)', '', '| zone | why | robots |', '|---|---|---|'] + ['| %s | %s | %s |' % (z, w, ', '.join(sorted(r for r, zz in zone_robots.items() if zz == z)) or '–') for z, w in zone_hit.items()] + ['', 'Their new spots are listed in check_room.py\'s report after `--apply`.', '']
    else: L_zone = []
    rjs = open(os.path.join(HERE, 'rooms', room, 'room.js'), encoding='utf-8').read()
    ids = {k[1] for k in fa if k[0] == 'robots'} | {k[1] for k in fb if k[0] == 'robots'}
    beats = beats_using(rjs, ids)
    L = ['# Plate revision · %s' % room, '', '%s → **%s** · candidate: `%s` · %s' % (rev_a, rev_b, os.path.relpath(cand, HERE), datetime.date.today().isoformat()), '',
         '**%d changed · %d added · %d removed.** Nothing in the room has changed yet: approve this table, then run with `--apply`.' % (len(changed), len(added), len(removed)), '']
    if changed:
        L += ['## Changed', '', '| group | name | was | now | centre moved |', '|---|---|---|---|---|']
        for k in changed: L.append('| %s | %s | `%s` | `%s` | %s |' % (k[0], k[1], show(fa[k]), show(fb[k]), move_text(centre(fa[k], A), centre(fb[k], B))))
        L.append('')
    if added: L += ['## Added', '', '| group | name | data |', '|---|---|---|'] + ['| %s | %s | `%s` |' % (k[0], k[1], show(fb[k])) for k in added] + ['']
    if removed: L += ['## Removed', '', '| group | name | was |', '|---|---|---|'] + ['| %s | %s | `%s` |' % (k[0], k[1], show(fa[k])) for k in removed] + ['']
    L += L_zone
    if route_hit:
        L += ['## Route points affected', '', '| route point | spec (new) | why |', '|---|---|---|']
        for n in sorted(route_hit): L.append('| %s | `%s` | %s |' % (n, fb.get(('route', n), fa.get(('route', n), {})).get('spec', ''), route_hit[n]))
        L.append('')
    # robots that beats name but the new layout does not have: the page would stop with "unknown robot"
    new_ids = {k[1] for k in fb if k[0] == 'robots'}
    broken = [(label, sorted(named - new_ids, key=lambda r: int(re.sub(r'\D', '', r) or 0))) for label, _, _, _, named in beats if named - new_ids]
    unused = sorted((new_ids - set().union(*[b[4] for b in beats])) if beats else set())
    if broken:
        L += ['## BROKEN: beats name robots the new layout does not have', '', 'Fix these in room.js (or keep the robot) before `--apply`; the page would stop with "unknown robot".', '',
              '| beat | robots |', '|---|---|'] + ['| %s | %s |' % (l, ', '.join(r)) for l, r in broken] + ['']
    if unused: L += ['New robots no beat uses yet: %s (they stay waiting at their spawn).' % ', '.join(unused), '']
    rows = []
    for label, routes, rob, objs, _ in beats:
        why = sorted(routes & set(route_hit)), sorted(rob & robots_hit), sorted(objs & touched_obj)
        if any(why): rows.append('| %s | %s | %s | %s |' % (label, ', '.join(why[0]) or '–', ', '.join(why[1]) or '–', ', '.join(why[2]) or '–'))
    if rows: L += ['## Beats to re-check', '', '| beat | route points | robots acting in it | objects named directly |', '|---|---|---|---|'] + rows + ['']
    if any(k[0] == 'room' for k in changed): L += ['Room size changed: walls, lights, mist, fields and wall-mounted items follow it; check the minimap and Edit-layout bounds.', '']
    L += ['After `--apply`: python build.py %s → python tools/check_room.py %s; anything the check reports goes back into the table above as a decision.' % (room, room), '']
    out = os.path.join(HERE, 'check', room); os.makedirs(out, exist_ok=True)
    open(os.path.join(out, 'plate_diff.md'), 'w', encoding='utf-8').write('\n'.join(L))
    print('\n'.join(L)); print('wrote', os.path.join('check', room, 'plate_diff.md'))
    if '--apply' in sys.argv:
        bk = os.path.join(os.path.dirname(HERE), 'Backup'); os.makedirs(bk, exist_ok=True)
        tag = re.sub(r'[^A-Za-z0-9]+', '_', str(A.get('rev') or 'before')).strip('_')
        dst = os.path.join(bk, '%s_layout_%s.json' % (room, tag)); shutil.copy2(cur_p, dst)
        shutil.copy2(cand, cur_p); print('applied: old layout saved as', dst)
        subprocess.run([sys.executable, os.path.join(HERE, 'build.py'), room], check=True)
        if '--no-check' not in sys.argv:
            sys.exit(subprocess.run([sys.executable, os.path.join(HERE, 'tools', 'check_room.py'), room, '--no-build']).returncode)

if __name__ == '__main__':
    main()
