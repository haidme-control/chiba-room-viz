# The Wrong Wall (Room 2): sounds the recorded set does not have

The Wrong Wall uses Orlin's recorded set (`sounds/ceiling-run_current/`, Ceiling Run's `SFX.use` block, same names and gains).
The sounds below are not in that set, so the page still synthesises them (Web Audio, engine/04_sfx.js). These WAVs are that synth
rendered offline: 48 kHz, 16-bit stereo, at their in-game mix level (no normalisation), so the relative loudness matches the game.
Return a remake under the same file name (WAV or OGG) and it gets mapped with `SFX.use` in rooms/wrong-wall/room.js.

| File | Engine name | When it plays in The Wrong Wall | Notes for the remake |
|---|---|---|---|
| 20_grenade_throw_whoosh | whoosh | every grenade throw, at the release frame of the throw (beats 2, 3, 4, 6 and the three misses of the failure case) | ~0.35 s air swish of a grenade leaving the hand; very quiet in-game now (peak −35 dB), can be a bit louder; no impact at the end (the detonation is a separate sound) |

Also synthesised here, already listed in `sounds/gravity-step_new/00_SOUND_LIST.md` (same synth, one remake serves both rooms):
- 18_patch_panel_clank (`clank`): here it is the grenade pickup from the supply bin (one short metallic clink per pickup).
- 17_hull_rupture_boom (`boom`): here it is the third miss blowing out hull panel B1 (HULL BREACH).

Loops still synthesised (renders in `sounds/ceiling-run_current/`): L1 room hum; L3 suction wind and rumble (the room-wide venting in the failure case).
