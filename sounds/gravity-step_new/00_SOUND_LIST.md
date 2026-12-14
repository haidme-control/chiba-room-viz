# Gravity Step (Room 5): sounds the recorded set does not have

Gravity Step uses Orlin's recorded set (`sounds/ceiling-run_current/`, Ceiling Run's `SFX.use` block, same names and gains).
The sounds below are not in that set, so the page still synthesises them (Web Audio, engine/04_sfx.js). These WAVs are that synth
rendered offline: 48 kHz, 16-bit stereo, at their in-game mix level (no normalisation), so the relative loudness matches the game.
Return a remake under the same file name (WAV or OGG) and it gets mapped with `SFX.use` in rooms/gravity-step/room.js.

| File | Engine name | When it plays in Gravity Step | Notes for the remake |
|---|---|---|---|
| 17_hull_rupture_boom | boom | beat 6: the 6 × 6 m freight wall blows out (HULL RUPTURE) | ~2.2 s: deep blow-out, metal tearing, air rushing out; bigger and longer than the barrel blast, less "explosive" (no fireball) |
| 18_patch_panel_clank | clank | beat 8: each of the 16 emergency-patch panels locking in (16 in ~3 s) | short metallic latch, ~0.1 s; plays in quick succession, so a tight tail |
| 19_hero_jump_takeoff | jump | every platform jump (beat 4) | very quiet in-game (a soft push-off / cloth swish); can be a bit louder |

## Loops (continuous layers, volume driven by the game state)

| File | Engine loop | When | Notes |
|---|---|---|---|
| L4_jetpack_burn | jet | beat 10 and the failure case: while the jetpack flame is on (~2 s) | must loop seamlessly; steady thrust roar; the game fades it in/out |
| L5_repair_hold_tone | repair | beat 8: while the repair kit is held (3 s); pitch rises with progress (110 → 370 Hz) | must loop seamlessly; if remade as a file the pitch rise is lost unless it is baked into a 3 s one-shot |

Still synthesised and already listed in `sounds/ceiling-run_current/00_SOUND_LIST.md` (renders only): L1 room hum, L3 suction wind and rumble (beats 6–8).
