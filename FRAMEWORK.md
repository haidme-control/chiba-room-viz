# CHIBA R1 · Interactive Gameplay Visualization Framework

Reference implementation: **Gravity Step** (Room 5). Live: https://claude.ai/artifact/DK4wefipdYXSngDdpJ5bnx (since Dec 10 also on layout as data, textures, recorded sounds and atmosphere, see 10e)
Owner of this framework: Orlin (Ironbelly Studios). Built with Claude, three.js r0.160.0.

## 1. Purpose and principles

- One browser page per CHIBA R1 room, showing the **intended gameplay** beat by beat. It exists so the team can discuss a room before it is playable. Clarity beats polish.
- Source of truth for each room: the brief PDF *CHIBA R1: Scenario Briefs for Orlin* plus the room's plate in Gundy's artifact *CHIBA | Five rooms under pressure* (Solo Blockout Rev 12, `D:\Work\CHI\AI_Videos\Artefact\chiba-five-rooms-gravity.html`).
- Every view says "Intended gameplay visualization · not build capture". Distances and timings are illustrative tuning values, never presented as validated.
- If you change something from the brief to make a beat read better, mark it on that beat with `note:` (shows a **Changed from the brief** box) and say so in the task.
- Each video must let a reviewer see: start and goal, the cue, action and consequence, failure or recovery, and what completes the room. Optional rewards stay visibly optional.

| # | Room | Owner | Core experience |
|---|------|-------|-----------------|
| 1 | The Fuel Rack | Nourhan ElSherief | Climb under fire by changing gravity direction, chaining jetpack refills (state whether ring or button-only version) |
| 2 | The Wrong Wall | Chris Gundy | **done** · bin → T1 lob → up-field bend to T2 → optional notch shot at S → PRESS latches bay-3 field → down/up/down to T3 → exit; fail: 3 misses → breach → ejection · Dec 10: rebuilt on layout.json + textures + recorded sounds + atmosphere (10g) |
| 3 | Broadside Spiral | Joseph Gorospe | Stay attached in decompression, seal cylinder, fly between gravity spheres, cross rolling beam |
| 4 | Ceiling Run | John Han | **done** · wave 1 floor trios → cover hops → wave 2 ceiling field (telegraph: lamps, arrows, boot silhouettes) → optional S behind island → E strip quiet-gap crossing → wave 3 wall flankers → optional barrel P2 local breach (shutter reseals) → P3 shot from C5's east edge (robot + wrecks pulled out, shutter) → run for B as the final window ends, door opens as she arrives (no wait) → exit with stragglers; fail: F centre drop → ramp → caught in open → death resets waves |
| 5 | Gravity Step | Guyllaume Demers | **done** · 2 g fight → 1 g button → platforms → rupture → repair → clue → ½ g flight · Dec 10: rebuilt on layout.json + textures + recorded sounds + atmosphere (10e) |

## 2. Folder layout

```
Framework/
  FRAMEWORK.md            this file
  build.py                python build.py <room>  →  dist/<room>/index.html + assets/
  engine/                 shared code, identical for every room
    shell.html            CSS + HUD/DOM; placeholders {{TITLE}} {{ROOM_NAME}} {{LOAD_TEXT}} {{EDIT_HINT}} {{FAIL_LABEL}} {{META}}
    01_core.js            imports, V/P/lerp/clamp/ease, renderer (?capture keeps buffer), textures, materials M(), box/plane/door/stripe/decal/sprite
    02_fx.js              beam, spark, puff, landDust, updFx
    03_characters.js      base64 GLB loader, stripRoot, Char class, girl/robots/flame, W, setG/flash/holdBar/say, robotDead/robotReset, setWorld
    04_sfx.js             SFX: Web Audio synthesis + recorded files via SFX.use (see 6d)
    05_director.js        tween/wait (sim time, cancellable), face, walk (+auto roll at 2 g), roll, lookAround, jump, play, shoot, laser, robotShoot, dropWave, updRobots
    06_camera.js          follow() third-person, FREE camera (detach on input, re-attach after 5 s, never in edit mode)
    06b_atmos.js          setupAtmos (fog, mist, DOF + motion blur), renderDOF, fxScene, landFX, explodeFX, hitReact, updAtmos (see 6c)
    06c_layout.js         LY: layout.json (plate frame) → world, named anchors, position specs ('C2.W s1.3'), route points (see 10a)
    07_runner.js          runFrom, timeline chips, Play/Pause/Prev/Next/Speed/Fail/Free, click-to-pause
    08_edit.js            Edit layout: raycast pick, drag on floor plane, clamp, overlap, reset, copy
    09_minimap.js         mx/mz/rect/dot, drawMap (room shapes + robots + player)
    10_loop_boot.js       frame/tick (+capture hooks), boot: loads assets, rifle in hand + holstered copy, jet flame
  rooms/
    gravity-step/         room.js + room.json + layout.json   (reference room; layout as data since Dec 10, 10e)
    wrong-wall/           room.js + room.json + layout.json   (grenade rooms: field simulation, solved throws, hull panels; layout as data since Dec 10, 10g)
    ceiling-run/          room.js + room.json + layout.json   (first textured room; atmosphere, DOF, explosions, robots from wall/ceiling hatches; first room with layout as data, 10a)
    _template/            minimal working room to copy: room.js + room.json + layout.json (layout as data, 10a)
  assets/                 girl.b64.txt, robot.b64.txt, weapon.b64.txt (shared by all rooms)
  tools/
    capture.py            frame-stepped MP4 export (clean for Kling + with HUD)
    check_room.py         one-command full check of a room → check/<room>/report.md + contact_sheet.jpg + issue_NN.jpg (see 10a)
    trace_room.py         seeded headless trace of a build (scene dump + every frame of every beat and the fail case) and --diff of two traces: proof that a refactor changes nothing (10e)
    to_b64.py             .glb → .b64.txt
    blender_add_clips.py  add new Mixamo clips without the full girl re-export (exports an animation-only GLB of the same rig)
    merge_clips.py        copies those clips into assets/girl.b64.txt, matching target nodes by name (replaces same-name clips)
    blender_export_*.py   the Blender (bpy) pipeline used for girl / robot / weapon (paths are from the original session; adapt)
  dist/                   build output (what gets published)
  check/<room>/           last check_room.py report (not published)
```

**Build order matters.** `build.py` concatenates `01–06c`, then `rooms/<room>/room.js`, then `07–10` into one ES module (one shared scope). So room code may use any engine helper, and engine parts 07–10 may run room objects at load time (e.g. chips from `BEATS`, edit helpers from `ROOM.edit.drags()`). Engine 01–06b only touch `ROOM` inside functions.

## 3. Build, preview, publish

```
python build.py gravity-step
cd dist/gravity-step && python -m http.server 8000   →  http://localhost:8000
```
Publishing: Claude publishes `dist/<room>/index.html` + the three `assets/*.b64.txt` as a claude.ai artifact (`.glb` isn't a served type, hence base64). Gravity Step artifact slug `63b37b34-4817-4464-869f-4c57b360c441`, public link, so republishing needs `shared_live: "public"` and `artifact_title: "CHIBA R1 · Gravity Step"`. Each room gets its own artifact. "Anyone with the link" works without login; the link never changes when updated.

**Opening locally:** `dist/<room>/index.html` needs a web server (`python -m http.server`): opened by double-click (`file://`) the browser blocks `fetch` of `assets/*.b64.txt` → "Could not load the scene: Failed to fetch". `build.py` therefore also writes `dist/<room>/<room>_standalone.html` (~9 MB, the three assets embedded as `window.__ASSETS`, read by `load()`), which opens by double-click and can be sent as one file. three.js still comes from the CDN, so it needs internet.

## 4. What the viewer gives every room (engine features)

- **Timeline of beats**: chip row, one per beat (`s` small label, `t` title). Click a chip to jump; Prev/Next; Space pause, ← → beat. Each beat starts from a clean state (`st`) so jumping is always consistent.
- **Transport**: Play/Pause/Replay, Speed 1× / 1.5× / 0.5×, click on the 3D view pauses in third person ("❚❚ PAUSED" panel bottom-right, never covering the scene). Pause also suspends audio.
- **Cameras**: always third-person over-the-shoulder (`follow()` variants; never fixed cinematic shots: user rule). Free camera: orbits, follows the hero from a distance, detaches on any drag/zoom, re-attaches after 5 s idle keeping the user's angle. Button label shows the mode you'd switch to ("Free camera" ↔ "3rd person"). Free camera hides `ROOM.hideInFree` (south wall, ceiling).
- **HUD**: player gravity (big number, colour amber >1.5 g, cyan <0.9 g, sub-label from `ROOM.gLabel`), objective panel (beat n of N, title, "intended gameplay" line), caption box bottom-left (`say()`), optional status panel (`#press`, used for pressure lock) and hold bar (`holdBar(k,label)`), "Changed from the brief" note, minimap top-right.
- **Big flashing callouts**: `flash('GRAVITY 2 g','heavy freight deck','#ff3b30')` blinks centre screen for 2.6 s of sim time (respects pause and reduced motion). Red for danger/2 g/rupture, blue `#3aa8ff` for 1 g.
- **Edit layout** (free camera only): drag `ROOM.edit.drags()` objects on the floor, height locked; can't overlap each other or `blockers`; clamped to `bounds`; while editing the sim pauses and the camera never re-attaches; leaving edit replays the current beat with the new layout (waypoints are functions of live positions). Reset and Copy layout (text to clipboard for the room owner). Room `check()` colours unreachable things red and writes warnings (Gravity Step: a platform is red only if it's farther than 3.4 m from every neighbour one level up/down).
- **Failure case button** (`ROOM.fail`): runs a prelude before a beat (Gravity Step: missed jump → catch deck → lift → retry).
- **Sound**: Orlin's recorded set where the room names it with `SFX.use` (6d), synthesised (Web Audio) for everything else; mute button. Steps per stride (heavy at 2 g with dust puff), shots, lasers, robot slam/die, button, gravity swoosh, boom, seal, door, clank, jump, land, plus loops for alarm, hum, wind (suction), rumble, jet, repair tone.
- **Capture**: `?capture` + `window.__manual=true` + `window.__tick(dt)` for deterministic video export; `body.clean` hides all HUD.
- `window.__dbg` = {girl, camera, orbit, THREE, FREE, t(), robots} for tests.

## 5. Writing a room (`rooms/<slug>/layout.json` + `room.js`)

Coordinates: metres, x east, z north (−) to south (+), y up. Gravity Step: x 0..36, z −9..9.
**New rooms start from `_template` (Dec 10): layout as data.** Every plate number goes in `layout.json` (plate frame, named as in the brief: room size, doors A/B, covers, hazards, panels, robots R1…, route points); room.js only builds from it, and beats name places and robots, never coordinates. See 10a for the file format and the position specs. Items 2–6 below still apply, with these changes:
- geometry positions come from `LY.rect(...)` / `DOORS` / `LY.wall(...)`; lights, walls and textures follow `LX`, `HZ`, `HY` (the template shows how);
- each draggable registers itself with `LY.def(name, ()=>({cx,cz,hw,hd}))`, so route points that name it follow it in Edit layout;
- camera: named shots only, `shot('cover')`, `shot('low', rb('R13'))` (10c); `follow({...})` still works but new rooms should not use it;
- waypoints: `WP('route_name')` (route in layout.json, e.g. `"c2_peek": "C2.W s1.3"`); start states `p: pose('route_name', yaw)`;
- robots: `RPOS = LY.robotPos()`, by name `rb('R3')`, `dropWave(ids('R1','R2'))`, `st: {dead: ids('R1-R4')}`;
- `ROOM.solids()` (`LY.solidsOf(coverG)`, `LY.doorSolid('B', dOut)`, plus room props), `ROOM.spaces()` and `ROOM.robotIds = LY.robotIds()`: they switch on `tools/check_room.py` and, in the engine, the camera that never ends up inside geometry and robot lasers that stop on cover.

1. **Lights** (hemisphere + shadowed directional key sized to the room + point fills).
2. **Geometry** with `box(w,h,d,mat,x,y,z,parent)`, `plane(...)`, `door(x,y,z,ry,label)` → {g,leaf}, `stripe(x,z,w,d,y)` (hazard), `decal(text,col,x,y,z,s,rz)` floor label, `sprite(text,col,x,y,z,s,parent)` billboard. Materials: `M(color,{...})`, `matFloor/matWall/matPlat/matDeck/matCover/matDark`. Stripes: rotate so they cross the path; check from above.
3. **Draggable objects**: a `THREE.Group` at floor height with `userData={kind,i,w,d,home:[x,z],name}`. Anything attached (chest on a platform, gate in front of P1) is parented to it or synced in `edit.onMoved`.
4. **Waypoints as functions of live positions** (`CP(i)`, `PLT(i)`, `BTN_AT()`), never hard-coded, so Edit layout re-routes the hero.
5. **`RPOS`**: robot homes `[x,y,z,(yaw)]`. Robots drop in with `dropWave([order])` when combat starts (0.55–0.9 s apart; `Robot_Hard_Landing` clip + `landFX` dust cloud and sparks on landing). Any burst from `shoot()` plays one `Robot_Hit_Reaction` (`hitReact`) on the first round. The hero starts shooting the first ones as soon as she reaches cover.
6. **`BEATS`** array of `{t, s, note?, st, run}`
   - `st` (jump-to state): `g`, `p:[x,y,z,yaw]` or `()=>[...]`, `anim`, `animEnd` (hold last frame), `hideRobots`, `combat`, `dead:[i]`, `gone:[i]`, `alarm`, `lane`, plus any room fields read in `ROOM.apply(s)`.
   - `run`: async script. Typical calls: `follow({back,up,side,look,ly})`, `say(text)`, `setG(v)`, `flash(...)`, `W.heavy/W.combat/W.shake`, `walk(girl,[pts],{anim,speed,ts})`, `roll(girl,to)`, `jump(girl,to,h)`, `face(girl,target)`, `play(girl,'push2',dur)`, `shoot(robots[i])`, `robotShoot(r,hit)`, `tween(dur,k=>...)`, `wait(s)`, `SFX.*`.
   - Fire-and-forget tweens must end with `.catch(()=>{})` (cancelled on beat jump).
7. **`ROOM` object** (hooks): `size`, `camBounds`, `robots`, `hideInFree`, `fail?`, `gLabel?`, `apply(s)` (reset room objects per beat), `tick(dt)` (per-frame room animation; `W.blink` = alarm phase), `drawMap()` (use `rect/dot/mg/mx/mz`), `mapLabels`, `edit:{drags,bounds,blockers?,onMoved?,check?,copyHeader}`.
8. `room.json`: page title, loading text, edit hint, fail button label, footer meta (owner · plate · size).

## 6. Characters and animation

Hero: Orlin's AI-made character, Mixamo-rigged (A-pose), 45k tris, rifle (2k tris, baked texture) in the right hand; a holstered copy on the back shows for non-rifle clips (`RIFLE` set in boot). Robot: 5k tris, rigid-skinned to a Mixamo armature, `LaserEye` empty in the head; lasers fire from it.

Clip names in `girl.b64.txt` (source FBX under `D:\Work\CHI\AI_Videos\Models\Model2\`):

| name | source | used for |
|---|---|---|
| idle, run, fire, strafe, walk, jump | Shooter Pack (T-pose → retargeted) | rifle states |
| heavy | Walking_Forward_Heavy | 2 g walk (with 0.8 ts) |
| normwalk | Walking_Forward_Normal | 1 g walk |
| jumpn | Jump_Normal (forward travel stripped) | platform jumps |
| roll | Running_Dive_Roll (root driven by ROLL_PROF, 4.958 m) | dive roll; auto every 2 s of heavy walk at 2 g |
| look | Looking Around (root by LOOK_PROF) | startled by alarm |
| push2 / push1 | Pushing big button two hands / one hand | buttons |
| brace, crouch, brace4 | Brace1 / Brace2 / brace4 (plays once, holds) | suction, shelter |
| repair | repair.fbx (hands only, rifle holstered) | hold-to-repair |
| land | Hard_Landing (+ landDust) | after jetpack flight |
| hit | Hit_Reaction | taking a laser hit |
| float, fly | Floating / Floating_Forward_faster | zero-g / jetpack flight (with flame) |
| throw | Throw_idle (release at 40.5 % of the clip) | grenade throw (rifle holstered) |
| pickup | Picking_Up (grab at 43.75 %) | taking grenades / a chest |
| crouchidle, crouchfire | Rifle Crouch Idle / Crouch Rapid Fire (Actions/, same rest pose) | peeking from a cover edge (Room 4) |
| fall | Falling Idle (Actions/) | fake-floor drop (Room 4) |
| die | ShooterPack/walking to dying (T-pose → retargeted; start at 1.0 s to skip the walk) | death (Room 4 fail case) |
| robot: ridle, rshoot, rdie, rland, rwalk, rhit | Robot_Idle(1), Robot_shoot1 frames 1–38 (Dec 9; was Robot_shoot3; the rest of the clip turns the body 90°), Robot_die, Robot_Hard_Landing (robot rig, Dec 9; was the hero's Hard_Landing), mutant walk, Robot_Hit_Reaction (`rhit`, once per hero burst in Room 4: `hitReact`) | robots |

Lessons (do not repeat):
- **Mixamo hips track axes are X side, Y forward, Z up.** `stripRoot` locks X/Y and keeps Z (bob); pass clip names in `noUp` to lock Z too (jump/fly/float). Wrong axes = sliding feet and snapping back.
- **Rest-pose mismatch**: Shooter Pack clips are T-pose, hero is A-pose. Retarget with world-space COPY_ROTATION/COPY_LOCATION + `nla.bake(visual_keying)` when the rest difference is >1° (see `tools/blender_export_girl.py`). Otherwise hands are wrong.
- Some Mixamo FBX have an empty 2-frame action plus the real one: pick the longest new action.
- Walk speed ×1.2 (`WALK_MUL`) was requested; strides in `STRIDE` drive footstep sounds.
- Robot aim compensates for clip yaw (`SHOOT_OFF` measured at boot).
- Unreal GASP clips were tried and rejected (`USE_UE=false` keeps the code path).
- Robot clips: `BASE=RobotModel/Robot_5k_rigged.fbx python3 tools/blender_add_clips.py <Model2 dir> new.glb rland=Actions/Robot_Hard_Landing.fbx rshoot=Actions/Robot_shoot1.fbx@1-38 rhit=Actions/Robot_Hit_Reaction.fbx` (`@first-last` trims a clip) then `merge_clips.py assets/robot.b64.txt new.glb`. Old robot asset: `Backup/robot.b64_before_robot_hard_landing.txt`.
- Adding a clip: `python3 tools/blender_add_clips.py <Model2 dir> new.glb name=Actions/File.fbx ...` then `python3 tools/merge_clips.py assets/girl.b64.txt new.glb` (needs `pip install bpy pygltflib`). Throw_idle and Picking_Up share the hero's rest pose (no retarget needed).
- Room code shares one scope with the engine: never reuse an engine name (`chest`, `box`, `door`, `fx`, `cam`…). A collision is a SyntaxError and the page hangs on the loader. `node --check` on the built module catches it.
- Engine SFX added for Room 2: `blast(p)` (grenade), `whoosh()` (throw), `crack(p)` (hull plate). `blast` (Dec 8, approved by Orlin) is layered: distance delay (343 m/s), supersonic crack, 78→26 Hz thump, roaring body, ~20 shrapnel rattles, through a tanh saturator and a generated steel-chamber reverb (`blastBus`, `rvb`); `tone`/`noise` take `out` to route into it. Previous version: `Backup/04_sfx_before_new_blast.js`; artifact v1 = 1796662088-369f. shell.html now carries the `claude:search` meta.
- Engine additions for Room 4 (Dec 9): `SFX.zap(p)` (electric discharge); `RIFLE` set in boot also covers crouchidle/crouchfire/die. Backups of the previous files: `Backup/04_sfx_before_zap.js`, `Backup/10_loop_boot_before_crouch.js`, `Backup/girl.b64_before_room4_clips.txt`.
- Ceiling Run artifact: https://claude.ai/artifact/NttJ63UhZZhu2xDeL3F1Nu (slug b14e749f-097a-4582-9545-7278c297ae66, owner-only until shared). Ceiling and wall robots: `RKIND` c/n/s, oriented every frame in `ROOM.tick` by a basis built from the surface normal (`orientRobot`), and they come out of their own hatch (`emerge`); floor robots still use `dropRobot`. `window.__cr.move(g,x,z)` for tests.
- Playwright: when stepping `window.__tick` in a loop, yield between ticks (`await new Promise(r=>setTimeout(r,0))`), otherwise every `await` in a beat costs one whole evaluate() call and beats look far longer than they are.
- The Wrong Wall artifact: https://claude.ai/artifact/T95pq2k1JxA8snMH7mDEBT (slug d3ae8752-4301-4494-b6c9-8ec1cffdb292, public: republish with `shared_live: "public"` and `artifact_title: "CHIBA R1 · The Wrong Wall"`). Room 2 targets are docked robots (`TSCALE`, `TINV` for inverted ones in up-fields); `window.__ww.move(g,x,z)` moves a draggable for tests.

## 6b. Image textures (shared folder `Framework/textures/`)

- One folder for every room: `<name>.png` colour map plus optional `<name>_normal.png` (RGB) and `<name>_roughness.png` (grey). Names say what they are for (`floor_industrial`, `walls_industrial`, `cover_crate_yellow_lid`, `barrel_explosive_red`, `vent_open_deep_robot_entrance` …).
- `build.py` ships only the textures a room names as a quoted string (`'floor_industrial'`) anywhere in its `room.js`, with their normal/roughness maps, resized to 1024 px JPG into `dist/<room>/assets/tex/` (Pillow; without it the PNGs are copied as they are). The page gets `TEX_AVAIL` = {name: url}; the standalone build embeds them as data URLs.
- Engine (`01_core.js`): `TEX(name,{rep,off,srgb})` → texture or null; `texMat(name,{rep,off,color,ns,rk,mat})` → MeshStandardMaterial with the normal/roughness maps when present (`ns` normal strength, default 0.7; `rk` roughness-map contrast around mid grey, 1 = as painted), or null. Always write `texMat(...)||<procedural material>` so a room still runs without the file. Crops into atlases use `off`/`rep` in UV with v measured from the bottom (an image region from top fraction t0 to t1 is `off.y = 1-t1`, `rep.y = t1-t0`). Boot waits for all textures before the first frame (`TEX_WAIT`).
- Ceiling Run mapping: floor 3 m tiles + variant tiles on the 3 m grid (cable channel run along the north side); walls in 4 m strips on the world grid, each strip walls_industrial or one of walls_variant_01/02/03 (fixed pseudo-random, `wallPiece`), ceiling = walls_industrial darker; walls, floor and electrodes use normal strength 1.05 and roughness contrast `rk` 1.5 (`SURF`); covers alternate yellow/orange crates (top = lid strip); F = one cracked-panel texture across 3 × 3 m (the centre 60 % is the drop tile); E = middle band of the electrified floor, its emissive flickers with the discharge cycle; coils = electrode_sci_fi_texture wrapped twice (tileable side, plain metal caps); barrels = barrel atlas (side + caps); hull panels P1–P3 = wall_cracked_exposed_panel; doors = door_upward_sci_fi (centre square) + doorframe_industrial with the opening cut by an alpha map; robot hatches = vent_open_deep_robot_entrance.

- **Engine-wide effect textures** (Dec 9; build.py also ships any texture the engine names): `laser_beam` (grey on black, additive; beams become camera-facing ribbons, tinted per call) and `spark_bw_tapered_128x32` (head on the left; sparks become velocity-stretched streaks). Both live in `textures/`; without them the old cylinder beams / point sparks are used.
- **Texture manifest (Dec 10, section 10 point 7).** Every `python build.py <room>` also writes `check/<room>/textures.md`: textures in use (where named, source size, which maps), **missing** ones (named in `texMat('x')` / `TEX('x')` or listed in layout.json `"textures"`, with no file in `textures/`; the room runs on its fallback meanwhile) and ones **without `_normal` / `_roughness`** (engine effect textures `laser_beam`, `spark_*` are colour-only on purpose). If anything is to be made it also writes `check/<room>/texture_request.txt`: English, ready to paste into ChatGPT, with the naming, size, map and style rules and each item's description. Descriptions come from layout.json: `"textures": {"floor_ice_slick": {"what": "frosted steel deck plates, thin ice in the seams", "tile": "3 × 3 m"}}`. When ChatGPT's files are in `AI_Videos\Textures`, `python build.py <room> --take-textures` copies the missing ones (and their maps) into `Framework\textures` before building; it never overwrites an existing file. The console line shows the counts.
- **Every new room is textured.** Before building, list what the plate needs (floor, walls, ceiling, covers, doors, special tiles, hazards, props) and map each to a file in `textures/`. Anything with no fitting texture gets a name and a description in layout.json `"textures"` (e.g. `floor_ice_slick` — 3 × 3 m tileable, plus `_normal` and `_roughness`); meanwhile the room runs on the procedural fallback.
- **Making missing textures (rule from Orlin, Dec 10): Claude does it, not Orlin.** Claude opens the **ChatGPT desktop app** on Orlin's PC (computer use), finds the project **"Rooms Textures"** (chat "Създай текстури за сцената"), and writes the prompts itself, from `check/<room>/texture_request.txt` (one texture per prompt: colour map, then `_normal`, then `_roughness`, exact file names, size and style rules from the request). ChatGPT always saves to `D:\Work\CHI\AI_Videos\Textures`. Then Claude copies the new files from there into `Framework\textures` (`python build.py <room> --take-textures`, never overwrites), checks the textures in the room (build, `tools/check_room.py`, look at stills), and republishes the room. Orlin only reviews the result.

## 6c. Atmosphere, blur and effects (engine `06b_atmos.js`, from Ceiling Run, Dec 9)

Every new room calls `setupAtmos()` once, **after** `const ROOM` (the template does). Defaults are the Ceiling Run values; override per room where the plate's mood differs:
```js
setupAtmos({fog:[0xa8c2d4,.009],                       // FogExp2 light blue-white haze (false = none)
  mist:{y:[.4,6.9]},                                   // slow mist sprites drifting east over ROOM.size, n defaults to Ceiling Run's density (x / z / n optional; false = none)
  dof:{near:25.5,far:30.5,lead:20.5,maxPx:3.15,mb:.42,mbMax:11.2}});   // false = no blur
```
- **Depth of field**: blur starts at max(`near`, hero distance + `lead`) metres from the camera and reaches full radius `maxPx` (px at 1080p) over `far−near` m. Scene renders to a half-float MSAA target with a depth texture; a full-screen pass does the depth-weighted disc blur, then ACES + sRGB. `DOF.on=false` turns it off (Ceiling Run exposes it as `window.__cr.dof`).
- **Camera-turn motion blur**: from the camera's per-frame rotation, `mb` × the image shift, capped at `mbMax` px; rotations > 0.2 rad in a frame count as cuts and get none.
- **Chromatic aberration** (`dof.ca`, Dec 9): screen-space, red pushed outward and blue inward, growing from 0 at the centre to `ca` px (1080p) at the corners. Ceiling Run uses 4.2. Part of the same post pass, so it needs `dof` on.
- `fxScene`: anything added there (fireballs) is drawn after the blur pass so it stays crisp at any distance.
- `landFX(p, normal=up)`: a ring of 12 dust sprites + two spark bursts, for any landing (floor, wall or ceiling: pass the surface normal). Engine `dropRobot` uses it.
- `explodeFX(p)`: barrel/charge explosion: white-hot core flash, 26 additive orange fireball sprites in `fxScene`, 20 dark rising smoke sprites, three spark showers. Pair with `SFX.blast(p)`.
- `hitReact(r)`: one `rhit` (Robot_Hit_Reaction) per burst; cancels the robot's pending shot and delays its next one by 2.5 s. Engine `shoot()` calls it on the first round; room-specific fire helpers should too.
- The loop calls `updAtmos(dt)` (mist + smoke/fireball sprites) every frame and renders with `ROOM.render` if defined, else `renderDOF()`. Rooms without `setupAtmos()` (Gravity Step, Wrong Wall) still render as before; they do get the new landing dust and hit reaction from the engine.
- Room-only atmosphere stays in `room.js` (Ceiling Run: yellow sparks on breakable panels, vent hiss particles, pulsing purple field volumes shown only after their callout).

## 6d. Sounds (rule from Dec 10)

- **Default for every new room and every room we rework: Orlin's recorded set** in `sounds/ceiling-run_current/` (Dec 9; list and remake notes in its `00_SOUND_LIST.md`). Copy Ceiling Run's `SFX.use({...})` block (room.js, after the atmosphere; gains tuned by ear) and keep its names and gains unless Orlin says otherwise; build.py ships only the files a room names (any subfolder of `sounds/`, names unique across folders). Synth sounds stay as the fallback when a file is missing.
- **A sound the set does not have**: make it with Web Audio in `engine/04_sfx.js` (an `SFX.<name>(p)` method, like `zap`, `blast`), at a level that sits with the recorded set, and use it. Then:
  1. render it offline to WAV at its in-game level (48 kHz, 16-bit stereo, no normalisation, as the Dec 9 set) with the next free number, e.g. `17_<what_it_is>.wav`, into `sounds/<room>_new/`;
  2. add its row to that folder's `00_SOUND_LIST.md` (same columns: file · engine name · when it plays · notes for the remake; loops in their own table, "must loop seamlessly");
  3. **in the reply, give Orlin the table of new sounds** (same columns) plus the WAVs (zip in `Claude outputs`), so he can remake them.
- **Orlin's remake comes back** with the same file name (WAV or OGG): put it in the sounds folder, add / point the `SFX.use` entry to it, rebuild, listen. Anything not returned keeps the synth sound.
- Loops: alarm uses the recorded `L2_alarm`; hum and suction wind / rumble are still synth (L1, L3 exist as renders only) until Orlin returns loop-safe remakes.
- Exported video: `capture.py --audio` replays recorded files and synth alike (6 / 7).

## 7. Video export and AI restyle

- `python tools/capture.py dist/<room> --from 1 --to 3 --out Export/<Room>_beats1-2` → `_clean_for_Kling.mp4` and `_with_HUD.mp4` (30 fps, H.264 veryfast, CRF 17/19). Offline/no GPU: `SOFTWARE_GL=1 THREE_LOCAL=<node_modules/three>`.
- Export pairs of beats; Kling Omni Edit takes 3–10.05 s, so split longer pairs into part1/part2.
- `--split 10` does that cut automatically (equal parts ≤ 10 s → `<out>_clean_part1.mp4` …); `--fail` records the room's failure case (stops at the caption "Fresh attempt."). Container run (2 cores, swiftshader): ~0.4 s per frame, so run two captures in parallel.
- `--flash-only` writes one `<out>.mp4` with no UI except the big flashing callouts; `--fail --fail-continue` records the failure case and keeps playing beat 1 … to the end (one continuous take). Example: `Export/WrongWall_full_breach_then_beats1-7_flash_only.mp4` (102.5 s).
- **Sound in exported video**: `--audio`. Capture is frame-stepped, so live Web Audio can't be recorded; instead the engine logs every SFX call and the per-frame loop state into `window.__sfxLog` (only when that array exists), and capture.py replays the log in an OfflineAudioContext with the same `04_sfx.js` (`SFX.__setT` shifts the clock), then muxes AAC into the HUD / flash-only video (the `_clean_for_Kling` file stays silent). `--audio --mux-into existing.mp4` replays the same run without capturing frames and writes `existing_sound.mp4` + `.wav`. Sync checked: blast peaks land on the explosion frames.
- The Wrong Wall export (Dec 2026): `Export/WrongWall_beats1-2`, `_beats3-4`, `_beats5-6`, `_beat7`, `_fail_hull_breach`.
- **Kling 3.0 Omni Edit** (Higgsfield or ComfyUI node `KlingOmniProEditVideoNode`) preserves the input motion; prompts can't change animations. Describe every structural element you need kept (e.g. baffle with viewing slot), otherwise it may drop them.
- **Wan Animate 2** (ComfyUI) = character motion transfer: regenerates the background from text, so room layout is not preserved. `length` is frames (4n+1, output fps = input fps), width/height step 16 (832×480).
- For layout-faithful restyle: Wan VACE with depth/edge control; the scene can export exact depth/edge passes.
- Message to the team (Dec 2026): the interactive version gives exact scale and distances; an AI video with correct layout needs a visualization like this first anyway.

## 8. Procedure for a new room

1. Read that room's section in the brief PDF and its plate in Gundy's artifact (dimensions, objects, heights, intended beats, owner, details requiring care).
2. Write the beat list first (5–11 beats, each one cue → action → consequence), plus failure case and optional reward. Agree with Orlin before building if anything is ambiguous.
3. `cp -r rooms/_template rooms/<slug>`; fill `room.json`; **put every plate number into `layout.json`** (room, doors, covers, hazards, panels, robots R1…, then the route points the beats need).
4. Build geometry from layout.json in room.js; check the layout from the top (free camera) against the plate.
   - **Textures (6b):** map every surface to a file in `textures/` with `texMat(...)||<procedural>`. Textures the folder doesn't have: describe them in layout.json `"textures"`, then make them yourself through the ChatGPT desktop app (project "Rooms Textures"), take them from `AI_Videos\Textures` with `--take-textures` and use them (6b).
   - **Atmosphere (6c):** `setupAtmos()` after `const ROOM`; explosions with `explodeFX`, robot landings with `landFX`, hits with `hitReact`.
5. Draggables (`LY.def`) + route points + `RPOS = LY.robotPos()`; write `BEATS` with `st` for each (names only: `WP`, `pose`, `rb`, `ids`).
6. `ROOM` hooks: `apply`, `tick`, `drawMap`, `edit`, plus `solids`, `spaces`, `robotIds` for the check.
7. New animations: Orlin downloads Mixamo FBX into `Models\Model2\...`; add them to the Blender export script, re-export girl GLB, `to_b64.py`, replace `assets/girl.b64.txt` (all rooms share it, so keep existing clip names).
8. `python tools/check_room.py <slug>` (builds, runs every beat by jump-to + the fail case, reports shots through cover, robots on cover, camera in geometry, hero through objects, stalls and console errors, writes the contact sheet). Fix until it says **No findings**, then try `--move <cover>=x,z` to confirm Edit layout re-routes the hero. Look at the contact sheet yourself.
9. Publish as a new artifact; share the link; export clips for AI restyle if wanted.
10. Engine fixes go into `engine/` (then rebuild every room); room-only behaviour stays in `room.js`.

## 9. Orlin's standing preferences for these visualizations

- Always third-person; no switches to fixed or panoramic cameras.
- Big readable state changes (flash text) for gravity changes and hull events.
- Robots appear when combat starts (drop from above, staggered), not standing there on entry.
- Combat should be broken up (dive rolls, hits), heavy gravity should feel heavy.
- Mark deviations from the brief on the beat.
- Keep a fallback: back up the published page before risky changes.
- Textured, not flat-coloured: use the shared `textures/` folder; walls in mixed variants; a missing texture is made by Claude through the ChatGPT desktop app (project "Rooms Textures", saves to `AI_Videos\Textures`), never faked (6b).
- Atmosphere on: light blue-white fog + slow mist, distant blur (starting ~20 m past the hero), light motion blur on camera turns.
- Explosions read as explosions: bright orange fireball + rising smoke + sparks, crisp (not blurred); short look at the blast before moving on.
- Robots land with Robot_Hard_Landing + dust and sparks; one hit reaction per burst; robots shoot with Robot_shoot1.
- Clear firing lines: shots never pass through covers; the hero walks around covers, never through them.
- Sound: his recorded set first (6d); a missing sound is synthesised and listed for him in a table to remake.
- Communicate in Bulgarian; team-facing texts in English.

## 10. Upgrade: rooms that are quick to rebuild from a new plate revision (agreed Dec 10; points 1, 2, 4 piloted on Ceiling Run Dec 10, see 10a)

Goal: another team owns room design; we update existing rooms and build new ones from their documents. No in-page editor. Optimise for how fast and safely a room can be rebuilt from a new revision. Pilot on Ceiling Run (the most complex room), then fold into `_template` and this file.

Priority 1 (do first, ~80 % of the value):
1. **Layout as data.** One `layout` block/file per room with every number from the plate (room size, covers, doors, hatches/spawns, hull panels, hazards, props), named as in the brief (C1, P2, E, F, S...). Beats never contain coordinates, only names. A new revision = edit the layout data.
2. **Relative positions.** Helpers such as "west side of C2", "north wall, 12 m from A", "between C3 and C4". Wall-mounted things stay on their wall when the room is resized; hero waypoints and robot landing spots follow their objects.
4. **One-command full check.** A headless run of every beat that reports shots through cover, robots landing on cover, camera inside geometry, hero passing through objects and console errors, plus a contact sheet of stills per beat.

Later:
3. **Named camera shots** (low behind her looking at target, over-shoulder to door...) computed from hero + target, pushed out of walls/covers automatically. **Done Dec 10, see 10c.**
5. **Plate revision shown in the page** (e.g. "Plate 04 · Rev 12"); on a new revision, first produce a diff table (moved/added/removed) for Orlin to approve, then change code. **Done Dec 10, see 10b.**
6. **Robots by zone, not point** ("3 robots in the lane between C2 and C3"), positions chosen automatically with a clear firing line and not on cover. **Done Dec 10, see 10d.** All points of section 10 are now done.
7. **Texture manifest from the build**: which textures a room uses and which are missing → the request list for ChatGPT (project "Rooms Textures", chat "Създай текстури за сцената"; it saves to `AI_Videos\Textures`, we copy to `Framework\textures`). **Done Dec 10, see 6b.** Since Dec 10 Claude sends the prompts itself through the ChatGPT desktop app (6b).

State before the pilot (Dec 10): Ceiling Run artifact b14e749f-097a-4582-9545-7278c297ae66, everything committed to `D:\Work\CHI\AI_Videos\Framework`. Covers use checkerboard textures (C1, C3, C4 `cover_crate_yellow_lid`; C2, C5, C6 `cover_crate_orange_lid`, the original crate textures). Film grain and floor reflections were tried and removed at Orlin's request.

## 10a. Layout as data, relative positions, one-command check (pilot: Ceiling Run, Dec 10)

Status: points 1, 2 and 4 of section 10 are done on Ceiling Run (and, since Dec 10, Gravity Step: 10e, and The Wrong Wall: 10g). Republished Dec 10 as artifact version 1796917365-d1c8 (only index.html changed; previous version 1796892245-d114 is the fallback; old sources in `Backup/*_before_layout_data.*`). (Then Gravity Step and Wrong Wall still built the old way; both are on layout.json now.)
**Folded into `_template` (Dec 10, after Orlin's OK):** the template now has `layout.json` (24 × 14 × 10 m, doors A / B, covers C1 / C2, robots R1 / R2, route), builds everything from it, and defines `ROOM.solids / spaces / robotIds`; check_room.py reports **No findings**, also with both covers moved. Two old template bugs the check found and fixed: the hero walked through C1 on entry (beat 1) and through C1's east end on the way to C2 (beat 2); both now round the corner (`c1_sw`, `c1_se`). Generic helpers moved into the engine's `LY`: `LY.pose`, `LY.robotPos`, `LY.robotIds`, `LY.ids` (ranges like 'R1-R4'), `LY.rb`, `LY.solidsOf`, `LY.doorSolid` (Ceiling Run keeps its own identical copies). `camSolve` and check_room.py now treat touching spaces as one (no false "in the wall" at a doorway seam). check_room.py stops at once with the error when the page fails to load (e.g. a SyntaxError in room.js). Ceiling Run republished with the seam fix as artifact version 1796924346-ead9 (fallback 1796922461-bab9); old template in `Backup/_template_before_layout_data/`.

**Proof that the room did not change.** A seeded headless trace (Math.random fixed, 30 fps, every beat jumped to + the failure case) of the old and the new build matched: all 297 scene objects (position, geometry, material, texture crop) and every sampled frame (hero position / yaw / clip, camera, all 20 robots, caption, flash, HUD) are identical to 0.002 m; differences were only float noise (1.8 vs 1.7999999999999972). Gravity Step and Wrong Wall traced identical before/after the engine changes.

**1. Layout as data: `rooms/<room>/layout.json`.** `build.py` reads it and puts `const LAYOUT=<json>` ahead of the engine (null without the file). It holds every plate number, named as in the brief, in the **plate frame** (as Gundy's plates draw it): x = metres east from the west wall (door A), y = metres north from the **south** wall, h = height; world z = width/2 − y. Ceiling Run's file: `room` (48 × 12 × 9), `doors` A/B (wall, y, w), `covers` C1–C6 (corner x, y + w, d, h, skin), `S` (`"at":"C3 n1.6"`: behind the island), `F` (+ rim), `ramp` (channel and ramp, not on the plate), `E`, `panels` P1–P3 (wall, x, w, h, barrel distance, shutter), `fields` (ceiling slab, N/S wall strips), `waveBudget`, `robots` R1–R20 (wave, surface floor / ceiling / N / S, x + y or h), `route` (named hero waypoints) and `decor.floorTiles`. Fields starting with `_` are comments. Textures named in layout.json ship like those in room.js.
- **New plate revision = edit layout.json**, `python build.py ceiling-run`, `python tools/check_room.py ceiling-run`. room.js only builds from the data: walls cut their openings behind the panels that have shutters, the channel and ramp follow F's hole, field arrows and labels sit at offsets from their field, lights and mist follow the room size, the minimap and Edit-layout blockers come from the same objects.
- **Beats contain names, never coordinates**: `RUN_([WP('c2_out'),WP('to_island'),WP('c3_peek')])`, `face(girl,LY.pt('P2'))`, `st:{p:pose('c4_peek',yE), dead:ids('R1-R8','R10'), …}`, robots by id `rb('R7')`, `spawn('R4','R5','R6')`, `setTele('R13','R14')`, panels by name `blowPanel('P3',…)`, `sealPanel('P2')`, `barrelPt('P3')`. Camera presets (back / up / side) and small body-sway offsets are not positions and stay in the beats.

**2. Relative positions (engine `06c_layout.js`, object `LY`).**
- Position spec: `'NAME[.part] e1.2 n0.5 …'`. NAME = any named object (C1…C6, S, A, B, E, F, P1…P3, ramp). part: `c` centre (default); `W E N S` = standing spot 0.5 m out from that side, middle of the side (for a 2.7 × 1.4 cover that is the old `SPOT` 1.85 / 1.2 m); `NW NE SW SE` = the same at a corner; room parts such as `F.pit`, `ramp.low`, `ramp.top`. Offsets e/w (x), n/s (z, north = −z), u/d (y), metres.
- `LY.def(name, getter)` registers an anchor; covers and S read their **live** position, so Edit layout (and `check_room.py --move`) carries every route point with them. `LY.rect(o)` reads plate rectangles (corner + size, corners, or `{at, w, d}`), `LY.wall('N', x, h, inset)` / `LY.wallSign` keep wall items on their wall when the room is resized (panels, wall robots, wall fields, doors on the end walls), `LY.route(name)` / `WP(name)` resolves a route point, `LY.between(a, b, t)`.
- Robots may use `"at": "<spec>"` instead of x/y to land next to an object; in Ceiling Run they keep the plate's absolute sample positions (the check reports any that end up on cover).

**4. One-command check: `python tools/check_room.py <room>`** (builds first; `--no-build`, `--move C4=29.5,-3.7` tries a layout change with the Edit-layout rules, `--stills 5`, `--out`). Headless, seeded, stepped at 30 fps without drawing; only the stills are rendered (~70 s for Ceiling Run in the container). Each beat is jumped to from its own `st`, then the failure case. Reports shots through cover (hero rounds and robot lasers crossing a cover / prop / closed door), robot landing spots and standing robots inside cover, the follow camera inside a solid or outside every space (= in a wall, floor or ceiling), the hero's body inside an object, beats that stall, console errors (with the beat). Writes `check/<room>/report.md`, `contact_sheet.jpg` (a row per beat + fail case) and `issue_NN.jpg` (first frame of each problem); exit code 1 if anything was found. Rooms opt in with `ROOM.solids()` → `[{name, kind: cover|prop|target|door, box:[x0,x1,y0,y1,z0,z1]}]`, `ROOM.spaces()` → boxes the camera may be in, `ROOM.robotIds`. Same requirements as capture.py (`SOFTWARE_GL=1 THREE_LOCAL=…` offline).
- Engine hooks for tools (no effect on the page): `window.__norender` (step without drawing), `window.__beamLog` (shot lines), `window.__run` (cur / done / beats / runFrom), `window.__room`, `window.__edit` (drags / moveTo).
- First Ceiling Run report (Dec 10, before fixes): camera inside C2 (beat 3) and C4 (beat 6), camera below the floor slab ~2.5 s in the failure case, hero rounds through E coil 2 (beat 5), robot lasers through C3, C4, C5; and in beat 7 the shot at barrel P2 had been lost in an earlier edit (left inside a comment).
- **Fixed Dec 10 (second pass; check now reports no findings):**
  - Engine `06_camera.js` `camSolve` (only for rooms with `ROOM.solids` / `ROOM.spaces`): the follow camera is pulled in along the line to her head when it would sit inside a cover / prop / door or outside every space (wall, floor, ceiling). Same angle, no cut. Fixes beat 3 (C2) and the failure-case pit (the camera now stays in the channel behind her).
  - Engine `05_director.js` `laser()`: in those rooms a robot laser stops on the first cover / prop / closed door on its line (spark there). A *hit* that had to cross cover is logged and reported by check_room.py as "robot laser hit through …".
  - Beat 6: she turns to R13 first, then the camera cut (cutting before the turn swung the camera through C4).
  - Beat 7: `await fireAtPoint(barrelPt('P2'),4)` restored before the blast (+0.8 s).
  - layout.json R10: plate y 6 → 7.2 (1.2 m north of the plate sample) so her beat-5 shots from C3 clear E coil 2.
  - Gravity Step and Wrong Wall traced identical after these engine changes (they define no `ROOM.solids`).
  - Republished as artifact version 1796922461-bab9 (fallback: 1796917365-d1c8 = pilot without fixes; sources in `Backup/*_before_check_fixes.*`).

## 10b. Plate revisions (section 10 point 5, Dec 10)

**Revision in the page.** layout.json carries `"plate": "Plate 04", "rev": "Rev 12", "source": "Solo Blockout"`. room.json texts use tokens that build.py fills from it: `{{PLATE}}` = "Plate 04 · Rev 12", `{{PLATE_NO}}`, `{{REV}}`, `{{SOURCE}}`, `{{SIZE}}` = "48 × 12 × 9 m" (room size from layout.json). Ceiling Run's footer now reads "Room owner: John Han · Plate 04 · Rev 12 · 48 × 12 × 9 m" and the loading text "Layout from the Rev 12 blockout (Plate 04)"; the template does the same. Rooms without layout.json keep their hand-written room.json.

**New revision procedure.**
1. Read the new plate / brief; write the whole new layout as a candidate next to the old one, e.g. `rooms/<room>/layout.rev13.json` (same format; bump `rev`). Do not touch room.js yet.
2. `python tools/plate_diff.py <room> rooms/<room>/layout.rev13.json` → `check/<room>/plate_diff.md`: per named object what changed / was added / removed and how far its centre moved (plate frame: east/west, north/south), the route points that follow a changed object, **BROKEN** entries (route points naming an object that is gone; robots that beats still name but the new layout removed — the page would stop with "unknown robot"), new robots no beat uses yet, and the beats to re-check (route points, robots acting in the beat, objects named directly, e.g. `blowPanel('P2')`).
3. Orlin approves the table (or says what to keep). Fix BROKEN items in room.js first.
4. `python tools/plate_diff.py <room> rooms/<room>/layout.rev13.json --apply`: saves the old layout as `Backup/<room>_layout_Rev_12.json`, puts the candidate in place, builds, runs check_room.py. Whatever the check reports becomes a decision for Orlin (as in 10a), then republish.
- Tried on a copy of Ceiling Run with a made-up Rev 13 (C4 1.5 m west, P2 1 m west, R10 back to the plate point, R20 removed, R21 added): the table caught all of it, flagged R20 as BROKEN in every beat (it is in the start-state lists), and after `--apply` (without removing R20) the check reported no findings: the route followed C4.
- Ceiling Run republished with the revision in the footer: artifact version 1796930914-f5c8 (fallback 1796924346-ead9); sources before this step in `Backup/*_before_plate_rev.*`.
- **Rev 13 (Gundy's `chiba-five-rooms-under-pressure_V13.html`, checked Dec 11):** Plate 04 unchanged (same drawing code, same numbers, same texts); only Room 1 (Fuel Rack) changed: 72 × 72 × 72 m level envelope, its plate is now a route schematic not to scale. Ceiling Run's layout.json `rev` → "Rev 13" (nothing else), republished as artifact version 1796941176-ab58 (fallback 1796932506-0cb6); old layout in `Backup/ceiling-run_layout_Rev_12.json`.
- Ceiling Run's `ALL` is now the list of robot ids (it was a numbered range 'R1-R20', which would break when a robot is removed). Behaviour unchanged (traced).

## 10c. Named camera shots (section 10 point 3, Dec 10)

Engine `06_camera.js`. Beats ask for a shot by name instead of numbers: `shot('cover')`, `shot('cover', {ly:1.4})` (override any value), `shot('low', rb('R13'))` (with a target).
- **Library `SHOTS`** (engine): `run` (default third person, right shoulder), `cover` (crouched at a cover edge, right shoulder), `cover_left`, `low` (low behind her, looking up at a high target), `look_up` (into a ceiling lane), `tight` (narrow places), `overhead` (falls, drops). A room adds its own with `Object.assign(SHOTS, {name: {back, up, side, look, ly}})` (Ceiling Run: `brace_p2`, `brace_p3`, `tight_wall`). Values mean the same as in `follow()`; `side` > 0 = over her right shoulder.
- **Target** (robot, Vector3, Object3D or a function such as `()=>WP('exit')`): the camera stands behind her on the line from the target through her, so the target is always in front of her, whichever way she is turned at that moment; the look point tilts toward the target's height by `tilt` (default 0.35 of the way; `tilt:false` = no tilt). Without a target the shot uses her facing, exactly like `follow()`.
- **Pushed out automatically** (rooms with `ROOM.solids` / `ROOM.spaces`): if the asked spot is inside a cover / prop / door / wall, or a cover stands between it and her chest, the camera takes the other shoulder if that one is clear, otherwise moves closer, in front of the obstacle; the last resort is the existing pull-in toward her head (camSolve). Gravity Step and Wrong Wall (no solids) traced identical.
- **Ceiling Run converted**: all 27 `follow(...)` calls are named shots with the same values. Traced against the previous version: beats 1–5 and the failure case are identical; beat 6 loses the 0.25 s swing through C4 (the shot is now aimed at R13 *before* she turns: `shot('low', rb('R13'), {tilt:false}); camSnap=true;` then `face`), and beats 7–9 differ by at most 0.6 m for about a second where the camera used to brush C5 and door B's frame. The template uses `shot('cover', rb('R1'))` and `shot('run', ()=>WP('exit'))`.
- Beat 6's framing behind C4 (hero low in frame, as before): **Orlin, Dec 10: keep it as it is.** (A corridor shot over her left shoulder aimed at R13 was tried and not used.)
- Ceiling Run republished: artifact version 1796931621-e25c (fallback 1796930914-f5c8). Sources before this step: `Backup/*_before_named_shots.*`.

## 10d. Robots by zone (section 10 point 6, Dec 10)

layout.json `"zones"` names areas; a robot with `"zone"` instead of x / y gets its spot from engine `LY.placeRobots` when the room loads, and again after every Edit-layout move (the room calls it in `edit.onMoved`; Ceiling Run also moves the robot's hatch).
- Zone forms: `{x, y, w, d}` (plate corner + size) · `{x0, x1, y0, y1}` · `{"between": ["C2", "C3"], "pad": 1}` (from the east edge of the western object to the west edge of the eastern one + 0.5 m clear, across both objects' depth + pad) · `{"at": "C3 e3", "w": 4, "d": 3}`. `on`: floor (default) · ceiling · N · S (walls: `x0`, `x1`, `h: [lo, hi]`). `aim`: a route name or position spec, or a list = where the hero fights these robots from. `minDist` (default 5 m from the aim points), `step` (grid, default 0.5 m).
- Choice (deterministic, no Math.random, so the same layout always gives the same spots): candidate grid in the zone; drop spots on or within 0.75 m of a cover or a room keep-out (`LY.keepOut = () => [[x0,x1,z0,z1], …]`; Ceiling Run: F, E, ramp slot, door locks), closer than 1.6 m to another robot, or closer than `minDist` to an aim point; score = firing lines that are clear (robot eye → her chest at each aim point, covers + `LY.blockers()` with 0.3 m spare) × 100 + spread from the zone's other robots + nearness to the zone centre.
- check_room.py lists the chosen spots ("Robots placed by zone", with "n of m" clear firing lines) and, as before, any shot through cover; plate_diff.py shows zone changes and which zone robots will pick new spots (zone changed, or an object the zone or its aim names moved).
- The template's two robots are now one zone (`far_side`, between C2 and exit B, aim `c1_back` + `c2_back`); check: no findings, also with C2 moved. Ceiling Run keeps its absolute robot spots (traced identical), but builds them with the same code, so zones work there too.
- Tried on a copy of Ceiling Run: R4–R6 as `lane_c2_c3` (between C2 and C3, aim `c2_peek`). The spots had clear lines to c2_peek, and the check then caught that in the failure case she shoots R6 from elsewhere, through C3. With `aim: ["c2_peek", "ramp_out"]` no spot clears both, the report says "1 of 2" and the check flags a beat-3 shot through C2. That is the intended loop: the zone or the aim list is a decision, not something the code hides.
- Ceiling Run republished (same behaviour, new engine code): artifact version 1796932506-0cb6 (fallback 1796931621-e25c). Sources before this step: `Backup/*_before_zones.*`.


## 10e. Gravity Step on the new rules (Dec 10)

Gravity Step now builds like Ceiling Run and the template: `rooms/gravity-step/layout.json` (plate frame) holds every number of the room, room.js only builds from it, beats name route points (`WP('c1_back')`, `pose('strip_end',yaw)`), robots by id (`rb('R5')`, `ids('R1-R5')`), and the room defines `ROOM.solids / spaces / robotIds` (covers, BTN pedestal, P1–P3 slabs, service / exit / catch decks, baffle (stub after the rupture), repair socket R, barrels, door B).
- **Values = the room as built and approved**, not Plate 05 where they differ. Each object keeps the plate's numbers beside it in `"_plate"` (covers 2.4 × 1.1 × 1.25 vs plate 2 × 0.8 × 1.5; P1–P3 up to 0.7 m west of the plate; service deck x 21–26.6 vs 22–27; exit deck 5 m long vs 3 m; door IN 1.1 m south; R, the ½ g control, baffle, R6, barrels, conduit). **Orlin, Dec 10: keep the built values.** Switching to the plate later = 10b procedure (candidate layout, plate_diff, OK, check).
- Names: A / B doors, C1–C3 covers (titles still "Cover A/B/C" in Edit layout), BTN, P1–P3, gate (laser barrier in front of P1), S (on P2), deck, baffle, HG (½ g control), R, lamp, breach, strip, conduit, debris, EXD, catch, lift, lane, barrels XN / XS, beacons, R1–R6 (R6 `"on": "deck"`, h 6). `runup` is an anchor computed in room.js (P1 run-up, `platforms.runup` m short of P1 on the line from `btn_from`).
- **Proof of the conversion** (tools/trace_room.py, seeded, Math.random reset before every run): the layout-only build (no textures / atmosphere / recorded sounds / solids) against the published one: all 154 scene objects identical, beats 1–5, 9–11 and the fail case identical frame by frame; beats 6–8 differ only in camera x/y by ≤ 0.07 m = the random shake (W.shake), because the suction particles start from a different random state (three.js draws a random UUID for every object, so object counts at load shift the stream).
- Then textured (6b: floor_industrial + variant tiles from `decor.floorTiles`, wall strips with variants, ceiling darker, crates for covers and debris, grate tops on platforms / decks, cracked panels for the breach tiles and the barrel panels, barrel atlas, CR doors, electrode posts on the laser gate, salvage_crate_blue for S), atmosphere (6c, Ceiling Run's values; stars and planet have `fog:false` so space still shows through the breach), recorded sounds (6d, Ceiling Run's `SFX.use` block without the intro voice-over).
- The four textures the folder lacked (`console_pedestal_button`, `repair_socket_teal`, `baffle_observation_shield`, `support_pillar_industrial`) were made the same evening by Claude through the ChatGPT desktop app (first use of the 6b rule) and taken with `--take-textures`. Mapping: pedestal = whole image per face; repair socket = the tall panel in the middle of the image (`rep [.355,.977] off [.322,.013]`); baffle = one texture across the whole baffle, each piece shows its own part; posts = centre half of the pillar image, one 3 m tile per 3 m. Check: no findings.
- New-to-the-set sounds still synthesised, rendered to `sounds/gravity-step_new/` with `00_SOUND_LIST.md`: 17_hull_rupture_boom (boom), 18_patch_panel_clank (clank), 19_hero_jump_takeoff (jump), loops L4_jetpack_burn (jet), L5_repair_hold_tone (repair).
- First check (7 findings) and the fixes **Orlin approved Dec 10**: beat 2 R3's laser hit her through C1 and she walked through C1's corner → she steps out past `C1.SE` and **R5** hits her in the open, then rolls to C3; beat 3 she ran through the BTN pedestal → round it (`btn_sw`, `btn_se`, ~0.5 s longer); beat 4 she passed through the edges of P1–P3 and the deck → room helper `hop()` (same clip and duration as `jump()`, rises first, moves forward later). Check: **No findings**, also with C1 and BTN moved.
- Other differences from the old page: the engine camera now stays out of geometry (camSolve), which pulls the camera in by up to 0.7 m for about a second in the failure case (catch deck); robot drop delays in beat 1 differ by tenths of a second (random jitter; recorded sounds use no random numbers, the synth did).
- Published: artifact version 1796934555-af69, then the version with the four new textures (see the artifact history) (fallback: 1796369607-4fbb, the page before this step; 1796934510-5c7f is an intermediate upload without textures / sounds). Old sources: `Backup/gravity-step_room_before_layout_data.js`, `Backup/gravity-step_room_json_before_layout_data.json`, `Backup/GravityStep_index_v1796369607-4fbb_before_layout_data.html`, whole Framework before: `Backup/Framework_before_gravity_layout.tar`.
- shell.html: the `claude:search` text now says "Textured sci-fi industrial blockout" (was "Programmer-art"); other rooms get it on their next build.

## 10f. North-wall frame and layout rules (Dec 10, Gravity Step)

Test that started it: Gravity Step at width 20 m passed check_room.py, yet the service deck stood 2 m off the breach wall, because everything on the breach side was measured from the south wall.
- **`yN` (engine `06c_layout.js`, generic):** any object may give `yN` = metres from the NORTH wall to its north edge (rectangles, robots) instead of `y`; points use `LY.zN(yN)`, a point list says `"fromN": true`; `LY.yOf(o)` converts to plate y. Use it for whatever belongs to the north wall. plate_diff.py understands `yN` / `cyN`.
- Gravity Step: the whole breach side is in the north frame (deck, baffle, HG (`cyN`), R, strip, conduit, debris, catch deck, lift, ½ g lane, R6, the beacons by the breach, the alarm light). Doors, covers, BTN, platforms and the exit deck stay measured from the south wall. Traced: identical to the published page at 18 m (190 scene objects, every beat and the fail case). Other rooms: unchanged (the new code only acts on `yN`); the template check still reports no findings.
- **`ROOM.layoutRules()` (check_room.py, generic):** a room returns the rules its layout breaks, as text; the report lists them under "Layout rules broken" and counts them as findings. Gravity Step: deck against the breach wall and under at least half the breach; R on the deck, < 1 m from the breach wall, ≤ 1.5 m from the east jamb; lamp above R; baffle on the deck; P1 → P2 → P3 → deck jumps ≤ `jumpMax`; return lift on the catch deck and ≤ 0.5 m from the deck.
- Width tests: 20 m → no findings (the breach side moves with the north wall; P3 → deck jump 3.3 m, still under 3.4). 16 m → "hero through service deck" in beat 4: the deck's south lip comes over P3, so a narrower room needs the platforms moved too (a design decision, not automatic).
- Backups: `Backup/*_before_north_frame.*`, `Backup/check_room_before_layout_rules.py`, `Backup/plate_diff_before_north_frame.py`.

## 10g. The Wrong Wall on the new rules (Dec 10)

The Wrong Wall now builds like Ceiling Run, Gravity Step and the template: `rooms/wrong-wall/layout.json` (plate frame, y from the south = gallery wall; the target wall with B1–B3 is the north wall) holds every number of the room; room.js only builds from it.
- **layout.json:** `bays` (x, w, floor labels), `gallery` (y 0–3 + walk line), `fields.bands` per bay (y0, y1, dir, `shutter` for the bay-3 band; `fieldDir()` and the volumes are built from it), doors IN / OUT, `bulkheads` D1 / D2 (+ which target opens them), hull `panels` B1–B3 + `missBudget`, T3 `recess`, `bins` bin1–3 (+ drag range), target `docks` T1 / T2, hood `S` (+ screen, pole, drag box), `notch` (+ recess), `CRADLE` (+ chute height, chest), `PRESS`, `EMIT`, `soffit`, `trunk` (+ vents), targets as robots T1 / T2 / S / T3 (x, y, h = root height, `inv`, `scale`, `aimH`), `throws` (flight times, release height), route points, `decor.floorTiles`, and the two textures the set lacked. **Values = the room as built and approved;** Plate 02 numbers that differ are kept beside them in `"_plate"` (bins y 0.3 / h 0.9, target points (A+7, 11.8, 2.7), S (21, 10.5, 2.3), notch throw point (13.5, 2.8), PRESS 1.1 × 1.0 × 1.15, doors at y 0).
- Beats name route points (`WP('bin2_throw')`, `pose('d1_in',yaw)`), targets by id (`AIM('T2')`, `targetHit('S')`, `ids('T1','T2')`), doors by name (`DR.D1`, `open:['D1','D2']`), panels by name (`PANEL_AIM('B1')`); named shots `run`, room shots `throw`, `field_up`, `notch` (same values as the old `follow()` calls).
- **Proof:** the layout-only build (before textures / atmosphere / sounds / solids) traced identical to the published page (181 scene objects, every frame of all 7 beats and the fail case).
- Then textures (Ceiling Run's floor / wall strips with variants / dark ceiling, CR doors, wall_cracked_exposed_panel for B1–B3 with the flashing crack as an overlay, door_downward_gray for the shutter leaves and the hood, walls_variant_* for bulkheads, soffit, notch wall and the S screen, support_pillar_industrial for the docks and the cradle, console_pedestal_button for PRESS, salvage_crate_blue for the chest), atmosphere (6c, Ceiling Run's values; stars and planet `fog:false`), recorded sounds (6d, Ceiling Run's block without the voice-over), `ROOM.solids / spaces / robotIds` (bulkheads + lintels, bins, docks, hood, S screen, notch wall, soffit, trunk, cradle, PRESS, closed doors; spaces add the B1 hole and the space outside once a panel is breached).
- New textures made through the ChatGPT app: `grenade_supply_bin` (bins), `pressure_trunk_duct` (trunk).
- New sound for remaking: `sounds/wrong-wall_new/20_grenade_throw_whoosh.wav` (whoosh); clank (grenade pickup) and boom (breach) are the Gravity Step 18 / 17 synth.
- First check: hero through the PRESS pedestal in beat 5 (also in the old page) and the camera through D1 / the wall next to B1 during the ejection. **Orlin approved (Dec 10):** beat 5 walks round PRESS's north side (`press_nw`, `press_n`); during the ejection the camera is `shot('run', ()=>WP('eject_out'))` (behind her on the line out through B1, no spin with her). Also approved: the engine camera rule (camSolve) moves the camera by up to 1.2 m for about a second in beat 4 (notch), ≤ 0.14 m in beats 5–6. Check: **No findings.**
- Published Dec 10 as artifact version 1796938926-e548 (public link unchanged: https://claude.ai/artifact/T95pq2k1JxA8snMH7mDEBT; fallback 1796719178-3830).
- Backups: published page `Backup/WrongWall_index_v1796719178-3830_before_layout_data.html` (artifact version 1796719178-3830 = fallback), `Backup/wrong-wall_room_before_layout_data.js`, `Backup/wrong-wall_room_json_before_layout_data.json`.

