#!/usr/bin/env python3
"""Frame-stepped video export of a built room (deterministic, independent of machine speed).

  python tools/capture.py dist/gravity-step --from 1 --to 3 --out export/GravityStep_beats1-2
     --from N   first beat (1-based) to play
     --to M     stop when beat M starts (default: run to the end)
     --fps 30   --size 1280x720
     --fail     play the room's failure case (ROOM.fail) instead of a beat; stops at the caption 'Fresh attempt.'
     --fail-continue  with --fail: don't stop at 'Fresh attempt.', keep playing beat 1 … to the end
     --flash-only     one video <out>.mp4: no UI at all except the big flashing callouts (#flash)
     --audio          also render the room's synthesised sound in sync (events logged per simulated frame, rendered offline) and mux it in
     --mux-into F.mp4 with --audio: don't capture frames, just replay the same run and add the sound to an existing video F.mp4 (-> F_sound.mp4)
     --split 10 cut each video into equal parts of at most N seconds (_part1, _part2 …) for Kling Omni Edit (3–10.05 s)

Writes <out>_clean_for_Kling.mp4 (canvas only, no HUD) and <out>_with_HUD.mp4.
Needs: pip install playwright && playwright install chromium; ffmpeg on PATH.
How it works: page is opened with ?capture (keeps the WebGL buffer), window.__manual=true
stops the real clock, and every frame calls window.__tick(1/fps), then saves the canvas
(clean) and a page screenshot (HUD).
"""
import argparse, asyncio, base64, functools, http.server, os, shutil, subprocess, tempfile, threading
from playwright.async_api import async_playwright

ap = argparse.ArgumentParser()
ap.add_argument('dist'); ap.add_argument('--from', dest='b0', type=int, default=1); ap.add_argument('--to', dest='b1', type=int)
ap.add_argument('--fps', type=int, default=30); ap.add_argument('--size', default='1280x720'); ap.add_argument('--out', required=True)
ap.add_argument('--max-seconds', type=float, default=90)
ap.add_argument('--fail', action='store_true'); ap.add_argument('--split', type=float, default=0)
ap.add_argument('--fail-continue', action='store_true'); ap.add_argument('--flash-only', action='store_true')
ap.add_argument('--audio', action='store_true'); ap.add_argument('--mux-into')
a = ap.parse_args(); W, H = map(int, a.size.split('x'))

def serve(d):
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *x): pass
    h = functools.partial(Q, directory=d)
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), h); threading.Thread(target=s.serve_forever, daemon=True).start(); return s.server_address[1]

async def main():
    port = serve(os.path.abspath(a.dist)); tmp = tempfile.mkdtemp()
    os.makedirs(f'{tmp}/clean'); os.makedirs(f'{tmp}/hud')
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] if os.environ.get('SOFTWARE_GL') else ['--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': W, 'height': H})
        if os.environ.get('THREE_LOCAL'):   # offline: serve three@0.160.0 from a local node_modules/three folder
            import re
            async def route(r):
                m = re.match(r'https://cdn.jsdelivr.net/npm/three@0.160.0/(.*)', r.request.url)
                await (r.fulfill(path=os.path.join(os.environ['THREE_LOCAL'], m.group(1)), content_type='application/javascript') if m else r.abort())
            await pg.route('https://**/*', route)
        await pg.goto(f'http://127.0.0.1:{port}/index.html?capture'); await pg.wait_for_selector('#start', state='visible', timeout=180000)
        await pg.evaluate('window.__manual=true'); await pg.click('#start')
        if a.flash_only:   # hide every UI element except the big flashing callouts
            await pg.add_style_tag(content='.hud,#dock,#vign,#paused,#note,#editwarn{display:none!important}')
        await pg.evaluate("document.getElementById('fail').click()" if a.fail else f"document.querySelectorAll('.chip')[{a.b0 - 1}].click()")
        n = 0; stop = f'Beat {a.b1} ' if a.b1 else None
        if a.audio: T0 = await pg.evaluate('(window.__sfxLog=[], __dbg.t())')
        while n < a.fps * a.max_seconds:
            await pg.evaluate(f'window.__tick({1 / a.fps})')
            if a.mux_into: pass
            elif not a.flash_only:
                durl = await pg.evaluate("document.querySelector('canvas.gl').toDataURL('image/jpeg',0.93)")
                open(f'{tmp}/clean/{n:05d}.jpg', 'wb').write(base64.b64decode(durl.split(',')[1]))
            if not a.mux_into: await pg.screenshot(path=f'{tmp}/hud/{n:05d}.jpg', type='jpeg', quality=90)
            n += 1
            on = await pg.evaluate("document.getElementById('on').textContent")
            if a.fail and a.fail_continue:
                if await pg.evaluate("document.getElementById('play').textContent==='Replay'"): break
            elif a.fail:
                if await pg.evaluate("document.getElementById('cap').textContent.startsWith('Fresh attempt')"): break
            elif (stop and on.startswith(stop)) or (not stop and await pg.evaluate("document.getElementById('play').textContent==='Replay'")): break
            if n % 60 == 0: print('frames', n, on[:12], flush=True)
        if a.audio:
            log = await pg.evaluate('window.__sfxLog'); print('sound events', sum(1 for e in log if e[0] == 'E'), flush=True)
            smap = await pg.evaluate('__dbg.sfx.__smap?__dbg.sfx.__smap():{}')   # recorded sounds the room mapped with SFX.use (files in dist/<room>/assets/snd)
            sd = os.path.join(a.dist, 'assets', 'snd'); files = {}
            if os.path.isdir(sd):
                for f in os.listdir(sd):
                    nm, ext = os.path.splitext(f); mt = {'.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg'}.get(ext.lower())
                    if mt and any(m[0] == nm for m in smap.values()): files[nm] = 'data:%s;base64,' % mt + base64.b64encode(open(os.path.join(sd, f), 'rb').read()).decode()
            print('recorded sounds', len(files), flush=True)
            wav = await render_audio(b, log, T0, n / a.fps + 3, smap=smap, files=files)
            open(f'{tmp}/sound.wav', 'wb').write(wav)
        await b.close()
    if a.audio:
        target = a.mux_into or ((a.out + '.mp4') if a.flash_only else None)
        if a.mux_into:
            out = a.mux_into[:-4] + '_sound.mp4'
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', a.mux_into, '-i', f'{tmp}/sound.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', out], check=True)
            shutil.copy(f'{tmp}/sound.wav', out[:-4] + '.wav'); shutil.rmtree(tmp); print('wrote', out); return
    if a.flash_only:
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(a.fps), '-i', f'{tmp}/hud/%05d.jpg', '-c:v', 'libx264',
                        '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', a.out + '.mp4'], check=True)
        if a.audio: mux(a.out + '.mp4', f'{tmp}/sound.wav')
        shutil.rmtree(tmp); print('wrote', a.out + '.mp4', n, 'frames', round(n / a.fps, 2), 's'); return
    for kind, name, crf in (('clean', '_clean_for_Kling', 17), ('hud', '_with_HUD', 19)):
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(a.fps), '-i', f'{tmp}/{kind}/%05d.jpg', '-c:v', 'libx264',
                        '-preset', 'veryfast', '-crf', str(crf), '-pix_fmt', 'yuv420p', a.out + name + '.mp4'], check=True)
        if a.audio and kind == 'hud': mux(a.out + name + '.mp4', f'{tmp}/sound.wav')   # Kling input stays silent
    if a.split and n / a.fps > a.split:   # equal parts, each <= split seconds
        import math
        k = math.ceil(n / a.fps / a.split); L = n / a.fps / k
        for name in ('_clean_for_Kling',):   # only the clean video goes to Kling
            for i in range(k):
                subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', f'{i * L:.3f}', '-i', a.out + name + '.mp4', '-t', f'{L:.3f}', '-c:v', 'libx264', '-preset', 'veryfast',
                                '-crf', '17' if 'clean' in name else '19', '-pix_fmt', 'yuv420p', f'{a.out}{name.replace("_for_Kling", "")}_part{i + 1}.mp4'], check=True)
        print('split into', k, 'parts of', round(L, 2), 's')
    shutil.rmtree(tmp); print('wrote', a.out + '_clean_for_Kling.mp4 and _with_HUD.mp4', n, 'frames', round(n / a.fps, 2), 's')

def mux(video, wav):
    t = video[:-4] + '.tmp.mp4'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', video, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', t], check=True)
    os.replace(t, video)

SFX_JS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'engine', '04_sfx.js')
async def render_audio(browser, log, T0, dur, sr=44100, smap=None, files=None):
    """Replay the logged SFX calls in an OfflineAudioContext with the engine's own synth code (same sounds as the page)."""
    import json
    html = """<html><body><script>
let simT=0;const W={};const flame={visible:false};let SND_AVAIL={};
const _P=()=>({x:0,y:0,z:0,distanceTo(q){return Math.hypot(this.x-q.x,this.y-q.y,this.z-q.z)}});const girl={pos:_P()};const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const camera={position:{x:0,y:0,z:0,distanceTo(q){return Math.hypot(this.x-q.x,this.y-q.y,this.z-q.z)}}};
window.AudioContext=function(){return new OfflineAudioContext(2,Math.ceil(%d*%f),%d)};
%s
async function go(log,T0,smap,files){SND_AVAIL=files;SFX.init();if(Object.keys(smap).length){SFX.use(smap);const t=Date.now();while(!SFX.__ready()&&Date.now()-t<20000)await new Promise(r=>setTimeout(r,50))}
 for(const e of log){SFX.__setT(Math.max(0,e[1]-T0));simT=e[1];
  if(e[0]==='U'){[W.alarm,W.suck,W.shake]=[!!e[2],e[3],e[4]];flame.visible=!!e[5];W.hold=e[6];SFX.update()}
  else{const c=e[4],g=e[5]||c;Object.assign(camera.position,{x:c[0],y:c[1],z:c[2]});Object.assign(girl.pos,{x:g[0],y:g[1],z:g[2]});SFX[e[2]](...e[3].map(v=>v&&v.v3?{x:v.v3[0],y:v.v3[1],z:v.v3[2]}:v))}}
 const b=await SFX.ctx.startRendering(),n=b.length,ch=[b.getChannelData(0),b.getChannelData(1)];let pk=0;
 for(const c of ch)for(let i=0;i<n;i++)pk=Math.max(pk,Math.abs(c[i]));const g=pk>.98?.98/pk:1;
 const u=new Uint8Array(44+n*4),dv=new DataView(u.buffer),w=(o,s)=>{for(let i=0;i<s.length;i++)u[o+i]=s.charCodeAt(i)};
 w(0,'RIFF');dv.setUint32(4,36+n*4,true);w(8,'WAVEfmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,2,true);dv.setUint32(24,%d,true);dv.setUint32(28,%d*4,true);dv.setUint16(32,4,true);dv.setUint16(34,16,true);w(36,'data');dv.setUint32(40,n*4,true);
 for(let i=0;i<n;i++)for(let k=0;k<2;k++)dv.setInt16(44+i*4+k*2,Math.max(-1,Math.min(1,ch[k][i]*g))*32767,true);
 window.__wav=u;return [u.length,pk]}
function chunk(i,L){const u=window.__wav.subarray(i,i+L);let s='';for(let j=0;j<u.length;j+=32768)s+=String.fromCharCode.apply(null,u.subarray(j,j+32768));return btoa(s)}
</script></body></html>""" % (sr, dur, sr, open(SFX_JS, encoding='utf-8').read(), sr, sr)
    pg = await browser.new_page(); await pg.set_content(html)
    size, pk = await pg.evaluate('([l,t,m,f])=>go(l,t,m,f)', [log, T0, smap or {}, files or {}]); print('audio rendered, peak', round(pk, 3), flush=True)
    out = bytearray(); L = 4 * 1024 * 1024
    for i in range(0, size, L): out += base64.b64decode(await pg.evaluate('([i,L])=>chunk(i,L)', [i, L]))
    await pg.close(); return bytes(out)

asyncio.run(main())
