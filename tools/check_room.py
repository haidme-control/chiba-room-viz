#!/usr/bin/env python3
"""One-command full check of a room (FRAMEWORK.md section 10, point 4).

  python tools/check_room.py ceiling-run                 build, then run every beat (jumped to from its own start state) + the failure case
  python tools/check_room.py ceiling-run --no-build      check the current dist/<room>/ as it is
  python tools/check_room.py ceiling-run --move C4=29.5,-3.7 --move S=22,-1.5    try a layout change first (world x, z; Edit-layout rules apply)
  options: --stills 5 (per beat on the contact sheet) · --out <dir> (default check/<room>) · --size 960x540

Reports (headless, the sim is stepped at 30 fps without drawing; only the stills are rendered):
  · shots through cover   hero rounds and robot lasers whose line crosses a cover / prop / closed door (from the room's ROOM.solids())
  · robots on cover       a floor robot's landing spot, or a standing robot, inside a cover or prop footprint
  · camera in geometry    third-person camera inside a solid, or outside every space of ROOM.spaces() (= inside a wall, floor or ceiling)
  · hero through objects  the hero's body (0.3 m radius) inside a cover, prop, barrel or closed door
  · beats that stall      a beat that has not handed over to the next one after --max-beat seconds of sim time
  · console errors        page errors and console.error, with the beat they happened in
  · layout rules          the room's own ROOM.layoutRules() → list of broken rules (e.g. Gravity Step: the service deck must reach the breach wall, jumps within reach)
Writes <out>/report.md, <out>/contact_sheet.jpg (one row per beat + the failure case) and <out>/issue_NN.jpg (first frame of each problem).
Exit code 1 if anything was found. Math.random is seeded, so two runs of the same build give the same report.

Needs (same as capture.py): pip install playwright pillow && playwright install chromium. three.js comes from the CDN;
offline / in the Claude container: SOFTWARE_GL=1 THREE_LOCAL=<path to node_modules/three>.
Rooms opt in to the geometry checks with ROOM.solids() and ROOM.spaces() (see rooms/ceiling-run/room.js); without them only
stalls, console errors and the contact sheet are checked.
"""
import argparse, asyncio, base64, functools, http.server, io, json, os, re, subprocess, sys, threading
from playwright.async_api import async_playwright

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ap = argparse.ArgumentParser()
ap.add_argument('room'); ap.add_argument('--no-build', action='store_true'); ap.add_argument('--move', action='append', default=[])
ap.add_argument('--stills', type=int, default=5); ap.add_argument('--out'); ap.add_argument('--size', default='960x540')
ap.add_argument('--max-beat', type=float, default=120); ap.add_argument('--no-fail', action='store_true')
a = ap.parse_args(); VW, VH = map(int, a.size.split('x'))
dist = os.path.join(HERE, 'dist', a.room); out = a.out or os.path.join(HERE, 'check', a.room); os.makedirs(out, exist_ok=True)
for f in os.listdir(out):
    if f.startswith('issue_') and f.endswith('.jpg'): os.remove(os.path.join(out, f))

def serve(d):
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *x): pass
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=d))
    threading.Thread(target=s.serve_forever, daemon=True).start(); return s.server_address[1]

SEED = "(()=>{let a=12345;Math.random=function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}})();"
# per-tick checker, runs inside the page (fast: no round trip per test)
PAGE = r"""
window.__CK={ev:[],beamI:0,beat:'',
 inBox(p,b,r=0,ry=0){return p.x>b[0]-r&&p.x<b[1]+r&&p.y>b[2]-ry&&p.y<b[3]+ry&&p.z>b[4]-r&&p.z<b[5]+r},
 segBox(a,b,B){let t0=0,t1=1;const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],lo=[B[0],B[2],B[4]],hi=[B[1],B[3],B[5]];
  const L=Math.hypot(...d);if(L<.31)return false;const e=.15/L;t0=e;t1=1-e;
  for(let k=0;k<3;k++){if(Math.abs(d[k])<1e-9){if(a[k]<lo[k]||a[k]>hi[k])return false;continue}let u=(lo[k]-a[k])/d[k],v=(hi[k]-a[k])/d[k];if(u>v)[u,v]=[v,u];t0=Math.max(t0,u);t1=Math.min(t1,v);if(t0>t1)return false}return true},
 add(kind,what,detail){this.ev.push([this.beat,+(__dbg.t()-(this.t0||0)).toFixed(2),kind,what,detail||''])},
 tick(){const R=window.__room;if(!R||!R.solids)return 0;const S=R.solids(),sp=R.spaces?R.spaces():null,g=__dbg.girl.pos,c=__dbg.camera.position;let n0=this.ev.length;
  // hero body (radius 0.3) inside a solid while her feet are below its top
  for(const s of S){const b=s.box;if(g.x>b[0]-.3&&g.x<b[1]+.3&&g.z>b[4]-.3&&g.z<b[5]+.3&&g.y<b[3]-.05&&g.y>b[2]-1.8)this.add('hero through object',s.name)}
  // camera inside a solid (near plane 0.1 m) or outside every space
  for(const s of S)if(this.inBox(c,s.box,.12,.12))this.add('camera in geometry',s.name);
  if(sp&&![[0,0,0],[.02,0,0],[-.02,0,0],[0,.02,0],[0,-.02,0],[0,0,.02],[0,0,-.02]].every(o=>sp.some(b=>this.inBox({x:c.x+o[0],y:c.y+o[1],z:c.z+o[2]},b))))this.add('camera in geometry','wall / floor / ceiling (outside the room)');   // spaces that touch count as one
  // robots standing in a solid
  const ids=R.robotIds||[];__dbg.robots.forEach((r,i)=>{if(!r.root.visible||(r.state!=='alive'&&r.state!=='dropping'))return;const p=r.root.position;if(p.y>.5)return;
   for(const s of S)if(s.kind!=='door'&&p.x>s.box[0]-.35&&p.x<s.box[1]+.35&&p.z>s.box[4]-.35&&p.z<s.box[5]+.35)this.add('robot on cover',(ids[i]||'R'+(i+1))+' in '+s.name)});
  // new shot lines: hero rounds 0xffd27a, robot lasers 0xff2a1a
  const L=window.__beamLog;for(;this.beamI<L.length;this.beamI++){const q=L[this.beamI],col=q[7];if(typeof col==='string'){this.add('shot through cover','robot laser '+col+' (the hero still takes the hit)');continue}if(col!==0xffd27a&&col!==0xff2a1a)continue;
   for(const s of S){if(s.kind==='target')continue;if(this.segBox([q[1],q[2],q[3]],[q[4],q[5],q[6]],s.box))this.add('shot through cover',(col===0xffd27a?'hero shot':'robot laser')+' through '+s.name)}}
  return this.ev.length-n0}};
"""
STATIC = r"""()=>{const R=window.__room,out=[];if(!R||!R.solids)return {solids:false,out};const S=R.solids(),ids=R.robotIds||[];
 __dbg.robots.forEach((r,i)=>{const h=r.home;if(h[1]>.5)return;for(const s of S)if(s.kind!=='door'&&h[0]>s.box[0]-.45&&h[0]<s.box[1]+.45&&h[2]>s.box[4]-.45&&h[2]<s.box[5]+.45)out.push([(ids[i]||'R'+(i+1)),s.name])});
 return {solids:true,out}}"""
STEP = r"""async([maxT,stillEvery,isFail])=>{const r=__run,K=__CK;
 for(;;){const t=__dbg.t();if(t>=K.next-1e-6){K.next+=stillEvery;return {pause:'still',t:+(t-K.t0).toFixed(2)}}
  window.__tick(1/30);const n=K.tick();if(n>0)return {pause:'issue',t:+(__dbg.t()-K.t0).toFixed(2),n};
  await new Promise(z=>setTimeout(z,0));
  if(isFail&&document.getElementById('cap').textContent.startsWith('Fresh attempt'))return {pause:'end',t:+(__dbg.t()-K.t0).toFixed(2)};   // capture.py's end marker
  if(r.done()||r.cur()!==K.start)return {pause:'end',t:+(__dbg.t()-K.t0).toFixed(2)};
  if(__dbg.t()-K.t0>maxT)return {pause:'stall',t:+(__dbg.t()-K.t0).toFixed(2)}}}"""

async def main():
    if not a.no_build:
        subprocess.run([sys.executable, os.path.join(HERE, 'build.py'), a.room], check=True)
    port = serve(dist); errors = []; cur_label = ['load']
    async with async_playwright() as p:
        args = ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] if os.environ.get('SOFTWARE_GL') else ['--ignore-gpu-blocklist']
        b = await p.chromium.launch(args=args); pg = await b.new_page(viewport={'width': VW, 'height': VH})
        def on_console(m):
            if m.type == 'error' and 'Failed to load resource' not in m.text: errors.append((cur_label[0], m.text))
        pg.on('console', on_console); pg.on('pageerror', lambda e: errors.append((cur_label[0], str(e))))
        if os.environ.get('THREE_LOCAL'):
            async def route(r):
                m = re.match(r'https://cdn.jsdelivr.net/npm/three@0.160.0/(.*)', r.request.url)
                await (r.fulfill(path=os.path.join(os.environ['THREE_LOCAL'], m.group(1)), content_type='application/javascript') if m else r.abort())
            await pg.route('https://**/*', route)
        await pg.add_init_script(SEED + 'window.__manual=true;window.__norender=true;window.__beamLog=[];')
        await pg.goto(f'http://127.0.0.1:{port}/index.html?capture')
        for _ in range(600):   # up to 5 min for the assets; stop at once on a script error (e.g. a SyntaxError in room.js)
            if await pg.is_visible('#start'): break
            if errors: print('page did not load (script error):', errors[:3]); await b.close(); sys.exit(1)
            await asyncio.sleep(.5)
        else: print('page did not load within 5 min'); await b.close(); sys.exit(1)
        await pg.evaluate(PAGE)
        beats = await pg.evaluate('__run.beats()'); has_fail = await pg.evaluate("!document.getElementById('fail').hidden")
        moved = []
        for mv in a.move:   # NAME=x,z : move a draggable (cover / chest …) with the Edit-layout rules (bounds, no overlap)
            name, xz = mv.split('='); x, z = map(float, xz.split(','))
            r = await pg.evaluate("""([n,x,z])=>{const g=__edit.drags().find(g=>g.userData.id===n||g.userData.name===n);if(!g)return null;__edit.moveTo(g,x,z);return [g.userData.name,+g.position.x.toFixed(2),+g.position.z.toFixed(2)]}""", [name, x, z])
            moved.append((mv, r)); print('move', mv, '->', r)
        static = await pg.evaluate(STATIC)
        rules = await pg.evaluate('window.__room&&window.__room.layoutRules?window.__room.layoutRules():[]')   # room-specific layout rules (after any --move)
        placed = await pg.evaluate('window.__LY&&window.__LY.placed||{}')   # spots chosen for zone robots (after any --move)
        await pg.click('#start')
        async def shot(fn):
            await pg.evaluate('window.__norender=false;window.__tick(0);window.__norender=true')
            await pg.screenshot(path=fn, type='jpeg', quality=82)
        runs = [(f'Beat {i + 1} · {bt["s"]}', f"document.querySelectorAll('.chip')[{i}].click()", False) for i, bt in enumerate(beats)]
        if has_fail and not a.no_fail: runs.append(('Failure case', "document.getElementById('fail').click()", True))
        rows = []; issue_shots = []; stalls = []
        tmp = os.path.join(out, '_frames'); os.makedirs(tmp, exist_ok=True)
        for k, (label, click, is_fail) in enumerate(runs):
            cur_label[0] = label; await pg.evaluate(f'__CK.beat={json.dumps(label)}')
            await pg.evaluate(click); await pg.evaluate('__CK.t0=__dbg.t();__CK.next=__CK.t0;__CK.start=__run.cur()'); frames = []; seen = set()
            while True:
                r = await pg.evaluate(STEP, [a.max_beat, 1.5, is_fail])
                if r['pause'] == 'still':
                    fn = os.path.join(tmp, f'{k:02d}_{len(frames):03d}.jpg'); await shot(fn); frames.append((r['t'], fn))
                elif r['pause'] == 'issue':
                    ev = await pg.evaluate(f'__CK.ev.slice(-{r["n"]})')
                    for e in ev:
                        key = (e[2], e[3])
                        if key not in seen and len(issue_shots) < 24:
                            seen.add(key); fn = os.path.join(out, f'issue_{len(issue_shots) + 1:02d}.jpg'); await shot(fn); issue_shots.append((fn, e))
                else:
                    fn = os.path.join(tmp, f'{k:02d}_{len(frames):03d}.jpg'); await shot(fn); frames.append((r['t'], fn))
                    if r['pause'] == 'stall': stalls.append((label, r['t']))
                    break
            rows.append((label, frames)); print(f'{label}: {frames[-1][0]:.1f} s', flush=True)
        events = await pg.evaluate('__CK.ev')
        await b.close()
    # ---------- report ----------
    groups = {}   # (beat, kind, what) -> [t0, t1, count]
    for beat, t, kind, what, _ in events:
        g = groups.setdefault((beat, kind, what), [t, t, 0]); g[1] = t; g[2] += 1
    lines = [f'# Room check · {a.room}', '', f'Build: dist/{a.room} · seeded run at 30 fps · {len(runs)} runs (every beat jumped to from its own start state' + (', + failure case)' if has_fail and not a.no_fail else ')'), '']
    if moved: lines += ['Layout changes tried: ' + '; '.join(f'{m} → {r}' for m, r in moved), '']
    if not static['solids']: lines += ['ROOM.solids() is not defined: geometry checks skipped (stalls, console errors and stills only).', '']
    n_issues = len(groups) + len(static['out']) + len(stalls) + len(errors) + len(rules)
    lines += [f'**{n_issues} finding(s).**' if n_issues else '**No findings.**', '']
    if placed:
        lines += ['## Robots placed by zone', '', '| robot | zone | spot (world x, y, z) | clear firing line to the aim points |', '|---|---|---|---|'] + \
                 ['| %s | %s | %.2f, %.2f, %.2f | %s |' % (k, v['zone'], v['x'], v['y'], v['z'], v['clearLines']) for k, v in placed.items()] + ['']
    if rules:
        lines += ['## Layout rules broken (ROOM.layoutRules)', ''] + [f'- {r}' for r in rules] + ['']
    if static['out']:
        lines += ['## Robot landing spots on cover', ''] + [f'- {r} lands inside {s}' for r, s in static['out']] + ['']
    kinds = ['shot through cover', 'robot on cover', 'camera in geometry', 'hero through object']
    for kind in kinds:
        g = [(k, v) for k, v in groups.items() if k[1] == kind]
        if not g: continue
        lines += [f'## {kind[0].upper() + kind[1:]}', '', '| run | what | sim time in the run (s) | frames / shots |', '|---|---|---|---|']
        for (beat, _, what), (t0, t1, n) in g: lines.append(f'| {beat} | {what} | {t0:.2f}' + (f'–{t1:.2f}' if t1 > t0 else '') + f' | {n} |')
        lines.append('')
    if stalls: lines += ['## Beats that did not finish', ''] + [f'- {l}: still running after {t:.0f} s' for l, t in stalls] + ['']
    if errors: lines += ['## Console errors', ''] + [f'- {l}: `{e[:300]}`' for l, e in errors] + ['']
    if issue_shots:
        lines += ['## Issue stills (first frame of each problem)', ''] + [f'- {os.path.basename(fn)}: {e[0]} · {e[1]:.2f} s · {e[2]} · {e[3]}' for fn, e in issue_shots] + ['']
    lines += ['Contact sheet: contact_sheet.jpg (one row per run, stills evenly spaced from start to end; time = seconds into the run).', '']
    open(os.path.join(out, 'report.md'), 'w', encoding='utf-8').write('\n'.join(lines))
    contact_sheet(rows, os.path.join(out, 'contact_sheet.jpg'), {k[0] for k in groups} | {l for l, _ in errors} | {l for l, _ in stalls})
    for f in os.listdir(tmp): os.remove(os.path.join(tmp, f))
    os.rmdir(tmp)
    print('\n'.join(lines)); print('wrote', out)
    sys.exit(1 if n_issues else 0)

def contact_sheet(rows, fn, flagged):
    from PIL import Image, ImageDraw, ImageFont
    N = a.stills; TW, TH = 384, 216; LW = 230; PAD = 6
    def font(sz):
        for f in ('arial.ttf', 'DejaVuSans.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'):
            try: return ImageFont.truetype(f, sz)
            except Exception: pass
        return ImageFont.load_default()
    f1, f2 = font(18), font(15)
    sheet = Image.new('RGB', (LW + N * (TW + PAD) + PAD, len(rows) * (TH + PAD) + PAD), (16, 20, 24)); d = ImageDraw.Draw(sheet)
    for r, (label, frames) in enumerate(rows):
        y = PAD + r * (TH + PAD)
        pick = [frames[round(i * (len(frames) - 1) / max(1, N - 1))] for i in range(N)] if len(frames) >= N else frames
        col = (255, 120, 100) if label in flagged else (220, 230, 235)
        words, line, ly = label.split(' '), '', y + 8
        for w in words:   # wrap the label into the left column
            if d.textlength(line + ' ' + w, font=f1) > LW - 16 and line: d.text((10, ly), line, fill=col, font=f1); ly += 22; line = w
            else: line = (line + ' ' + w).strip()
        d.text((10, ly), line, fill=col, font=f1); d.text((10, ly + 26), f'{frames[-1][0]:.1f} s' + ('  · findings' if label in flagged else ''), fill=(150, 165, 175), font=f2)
        for c, (t, f) in enumerate(pick):
            im = Image.open(f).convert('RGB').resize((TW, TH), Image.LANCZOS); x = LW + PAD + c * (TW + PAD); sheet.paste(im, (x, y))
            d.rectangle([x, y + TH - 22, x + 62, y + TH], fill=(0, 0, 0)); d.text((x + 5, y + TH - 20), f'{t:.1f} s', fill=(255, 255, 255), font=f2)
    sheet.save(fn, quality=86)

asyncio.run(main())
