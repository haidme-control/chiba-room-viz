# AGENTS.md — instructions for coding agents (Codex, Claude, others)

## What this is

Interactive, browser-based "intended gameplay" visualizations of CHIBA R1 rooms (Ironbelly Studios).
Each room is a three.js (r160, loaded from the jsDelivr CDN) page built from a shared engine plus
one room folder. This repository is a snapshot from **Dec 11, 2026, before the big layout editor**:
`engine/08_edit.js` is the original simple "Edit layout" (drag objects, reset, copy layout).

## Read first

1. `FRAMEWORK.md` — the full spec: folder layout (section 2), build order, engine features, room API,
   animation clips, sounds, the new-room procedure (section 8), standing visual rules (section 9) and the
   layout-as-data system (sections 10–10g). Treat it as the source of truth.
2. `rooms/_template/` — the minimal working room to copy for a new room.
3. `rooms/ceiling-run/` and `rooms/gravity-step/` — reference rooms.

`LAYOUT_EDITOR_PLAN.md` is the plan for the later editor upgrade. It is NOT implemented in this snapshot.

## Build and run

```
python build.py <room>                  # gravity-step | wrong-wall | ceiling-run | _template
cd dist/<room> && python -m http.server 8000   # open http://localhost:8000
```
- Opening `dist/<room>/index.html` by double-click fails (fetch of assets is blocked on file://).
  Use the local server, or the `<room>_standalone.html` the build also writes.
- Optional: `pip install pillow` (textures are resized to 1024 px when Pillow is present).
- `dist/` and `check/` are build output and are git-ignored.

## Checking a room

```
pip install playwright pillow && playwright install chromium
python tools/check_room.py <room>        # -> check/<room>/report.md + contact_sheet.jpg
```
Fix until the report says **No findings**. Without internet / GPU: `npm i three@0.160.0`, then
`SOFTWARE_GL=1 THREE_LOCAL=<path>/node_modules/three python tools/check_room.py <room>`.
`tools/trace_room.py` makes a seeded per-frame trace of a build; `--diff` two traces to prove a refactor
changes nothing.

## Rules

- Engine code (`engine/`) is shared by every room. After any engine change, rebuild and check **every** room.
- Room-only behaviour goes in `rooms/<room>/room.js`; positions go in `rooms/<room>/layout.json`
  (plate frame: x from the west wall, y from the SOUTH wall). Beats use names, never raw coordinates.
- `build.py` concatenates all engine files and the room into ONE ES module with one shared scope.
  A top-level `const`/`let` in a room that has the same name as one in the engine breaks the page
  ("Identifier 'X' has already been declared"). Prefix new engine globals and load-test every room.
- Keep the third-person camera; no fixed or panoramic shots. Each page says
  "Intended gameplay visualization · not build capture".
- Do not edit `assets/*.b64.txt` by hand (base64 GLB models: girl, robot, weapon); they come from the
  Blender pipeline in `tools/blender_*.py`, whose paths are from the original machine and must be adapted.

## Not in this repository

- The design brief PDF and the room plates (ask the project owner).
- Source Mixamo FBX files and Blender scenes (only needed to add new animations).
- Parts of FRAMEWORK.md describe publishing as claude.ai artifacts, Claude-only tools and paths on the
  owner's PC (`D:\Work\CHI\...`, `/mnt/user-data/...`). Ignore those for local work; a built `dist/<room>/`
  folder can be hosted on any static web server.
