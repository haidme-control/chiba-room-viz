#!/usr/bin/env python3
"""Seeded headless trace of a built room, to prove a refactor changes nothing (FRAMEWORK.md 10a, "Proof that the room did not change").

  python tools/trace_room.py dist/gravity-step trace_new.json            every beat jumped to from its own start state + the failure case
  python tools/trace_room.py old_dist/gravity-step trace_old.json
  python tools/trace_room.py --diff trace_old.json trace_new.json [--tol 0.002]

Math.random is seeded and reset before every run. Per run, every frame (30 fps): sim time, beat, hero position / yaw / clip, camera position, every robot (position, state, visible),
caption, flash text, gravity HUD. Also a scene dump at load (every mesh: world position, geometry type + size, material colour).
Same requirements as check_room.py (SOFTWARE_GL=1 THREE_LOCAL=<node_modules/three> offline).
"""
import argparse, asyncio, functools, http.server, json, os, re, sys, threading

ap = argparse.ArgumentParser()
ap.add_argument('a'); ap.add_argument('b', nargs='?'); ap.add_argument('--diff', action='store_true'); ap.add_argument('--tol', type=float, default=.002)
ap.add_argument('--max-run', type=float, default=120); ap.add_argument('--no-scene', action='store_true')
A = ap.parse_args()

SEED = "(()=>{let a=12345;window.__reseed=()=>{a=12345};Math.random=function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}})();"
SCENE = r"""()=>{const out=[],T=__dbg.THREE,v=new T.Vector3(),r=x=>Math.round(x*1000)/1000;
 __dbg.scene.traverse(o=>{if(!(o.isMesh||o.isPoints||o.isLineSegments))return;if(o.isSkinnedMesh)return;let p=o;while(p){if(p.userData&&p.userData.__char)return;p=p.parent}
  o.getWorldPosition(v);const g=o.geometry,pa=g.parameters?Object.values(g.parameters).filter(x=>typeof x==='number').map(r).join(','):'';
  const m=Array.isArray(o.material)?o.material[0]:o.material;out.push([g.type,pa,r(v.x),r(v.y),r(v.z),m&&m.color?m.color.getHexString():''])});
 return out}"""
FRAME = r"""()=>{const g=__dbg.girl,c=__dbg.camera.position,r=x=>Math.round(x*1000)/1000,$=id=>{const e=document.getElementById(id);return e?e.textContent:''};
 const clip=g.cur?g.cur.getClip().name:'';return [r(__dbg.t()),__run.cur(),r(g.pos.x),r(g.pos.y),r(g.pos.z),r(g.yaw),clip,r(c.x),r(c.y),r(c.z),
  __dbg.robots.map(q=>[r(q.root.position.x),r(q.root.position.y),r(q.root.position.z),q.state,q.root.visible?1:0]),$('cap'),$('fb'),$('gv')]}"""

def serve(d):
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *x): pass
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=d))
    threading.Thread(target=s.serve_forever, daemon=True).start(); return s.server_address[1]

async def trace(dist, outfn):
    from playwright.async_api import async_playwright
    port = serve(dist); errors = []
    async with async_playwright() as p:
        args = ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] if os.environ.get('SOFTWARE_GL') else []
        b = await p.chromium.launch(args=args); pg = await b.new_page(viewport={'width': 640, 'height': 360})
        pg.on('pageerror', lambda e: errors.append(str(e)))
        if os.environ.get('THREE_LOCAL'):
            async def route(r):
                m = re.match(r'https://cdn.jsdelivr.net/npm/three@0.160.0/(.*)', r.request.url)
                await (r.fulfill(path=os.path.join(os.environ['THREE_LOCAL'], m.group(1)), content_type='application/javascript') if m else r.abort())
            await pg.route('https://**/*', route)
        await pg.add_init_script(SEED + 'window.__manual=true;window.__norender=true;')
        await pg.goto(f'http://127.0.0.1:{port}/index.html?capture')
        for _ in range(600):
            if await pg.is_visible('#start'): break
            if errors: print('load error', errors); sys.exit(1)
            await asyncio.sleep(.5)
        has_scene = await pg.evaluate('!!__dbg.scene')
        if not has_scene: await pg.evaluate('__dbg.scene=__dbg.girl.root.parent')
        await pg.evaluate("__dbg.girl.root.userData.__char=1;__dbg.robots.forEach(r=>r.root.userData.__char=1)")
        scene = [] if A.no_scene else await pg.evaluate(SCENE)
        await pg.click('#start')
        beats = await pg.evaluate('__run.beats()'); has_fail = await pg.evaluate("!document.getElementById('fail').hidden")
        runs = [(f'beat {i + 1}', f"document.querySelectorAll('.chip')[{i}].click()", False) for i in range(len(beats))]
        if has_fail: runs.append(('fail', "document.getElementById('fail').click()", True))
        res = {'scene': scene, 'runs': {}, 'errors': errors}
        for label, click, is_fail in runs:
            await pg.evaluate('__reseed()')   # each run starts from the same random state, so object counts at load (three.js UUIDs) do not shift it
            await pg.evaluate(click); start = await pg.evaluate('__run.cur()'); t0 = await pg.evaluate('__dbg.t()'); fr = []
            while True:
                await pg.evaluate('window.__tick(1/30)'); await pg.evaluate('new Promise(r=>setTimeout(r,0))')
                f = await pg.evaluate(FRAME); fr.append(f)
                cap = f[11]
                if is_fail and cap.startswith('Fresh attempt'): break
                if await pg.evaluate('__run.done()') or f[1] != start: break
                if f[0] - t0 > A.max_run: break
            res['runs'][label] = fr; print(label, len(fr), 'frames', flush=True)
        await b.close()
    json.dump(res, open(outfn, 'w'))

def diff(fa, fb, tol):
    a, b = json.load(open(fa)), json.load(open(fb)); bad = 0
    if a['scene'] and b['scene']:
        sa, sb = sorted(map(tuple, a['scene'])), sorted(map(tuple, b['scene']))
        print('scene objects:', len(sa), 'vs', len(sb))
        ma, mb = [x for x in sa if x not in sb], [x for x in sb if x not in sa]
        # tolerate float noise: match leftovers by type/params/colour within tol
        left = list(mb)
        for x in ma:
            hit = next((y for y in left if y[0] == x[0] and y[5] == x[5] and all(abs(float(p) - float(q)) <= tol for p, q in zip((x[1] or '0').split(','), (y[1] or '0').split(',')) if p and q) and all(abs(x[k] - y[k]) <= tol for k in (2, 3, 4))), None)
            if hit: left.remove(hit)
            else: print('  only in A:', x); bad += 1
        for y in left: print('  only in B:', y); bad += 1
    for run in a['runs']:
        ra, rb = a['runs'][run], b['runs'].get(run)
        if rb is None: print(run, 'missing in B'); bad += 1; continue
        if len(ra) != len(rb): print(f'{run}: {len(ra)} vs {len(rb)} frames'); bad += 1
        first = {}; worst = {}
        for i, (x, y) in enumerate(zip(ra, rb)):
            def cmp(name, u, v):
                if isinstance(u, (int, float)) and isinstance(v, (int, float)):
                    if abs(u - v) > tol: first.setdefault(name, (i, u, v)); worst[name] = max(worst.get(name, 0), abs(u - v))
                elif u != v: first.setdefault(name, (i, u, v))
            for k, n in enumerate(['t', 'beat', 'hx', 'hy', 'hz', 'yaw', 'clip', 'cx', 'cy', 'cz']): cmp(n, x[k], y[k])
            for j, (p, q) in enumerate(zip(x[10], y[10])):
                for k, n in enumerate(['x', 'y', 'z', 'state', 'vis']): cmp(f'R{j + 1}.{n}', p[k], q[k])
            for k, n in ((11, 'caption'), (12, 'flash'), (13, 'gHUD')): cmp(n, x[k], y[k])
        if first:
            bad += 1; print(f'{run}: differs ({len(ra)} frames)')
            for n, (i, u, v) in sorted(first.items(), key=lambda kv: kv[1][0])[:12]: print(f'   {n}: frame {i} (t {ra[i][0]}): {str(u)[:60]} vs {str(v)[:60]}' + (f'   (max difference {worst[n]:.3f})' if n in worst else ''))
        else: print(f'{run}: identical ({len(ra)} frames)')
    print('DIFFERENCES' if bad else 'IDENTICAL'); return bad

if A.diff: sys.exit(1 if diff(A.a, A.b, A.tol) else 0)
asyncio.run(trace(A.a, A.b))
