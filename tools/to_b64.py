#!/usr/bin/env python3
"""Convert .glb models to the .b64.txt files the page loads (artifacts can't serve .glb).
   python tools/to_b64.py girl.glb robot.glb weapon.glb  ->  girl.b64.txt ...  (put them in assets/)"""
import base64, os, sys
for p in sys.argv[1:]:
    out = os.path.splitext(p)[0] + '.b64.txt'
    open(out, 'w').write(base64.b64encode(open(p, 'rb').read()).decode())
    print(out, os.path.getsize(out), 'bytes')
