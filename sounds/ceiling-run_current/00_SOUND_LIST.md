# Ceiling Run (Room 4): sounds currently in use

All sounds are synthesised in the browser (Web Audio, engine/04_sfx.js); these WAVs are that synth rendered offline.
48 kHz, 16-bit stereo, at their in-game mix level (no normalisation), so the relative loudness matches the game.
Positional sounds also get quieter with distance in-game (vol = 1.25 - distance/28, clamped to 0.12..1).

| File | Engine name | When it plays in Ceiling Run | Notes for the remake |
|---|---|---|---|
| 01_rifle_shot | shot | every hero rifle round (6 per burst, 0.13 s apart) | short, ~0.1 s; plays in fast bursts, so a tight tail |
| 02_robot_laser | laser | robot eye-laser shot | ~0.3 s descending zap |
| 03_robot_landing_slam | slam | robot drops onto the floor / lands from a hatch | heavy metal impact |
| 04_robot_death | die | robot destroyed | sparking breakdown + body thud at ~0.45 s |
| 05_hero_dive_roll_land | land | hero dive-roll touchdown; floor tile F collapse landing | body hitting a steel floor |
| 06_footstep_walk | stepLight | hero walk steps | one step; played per stride |
| 07_footstep_run | stepLight (run) | hero run steps | one step, a bit brighter |
| 08_footstep_heavy | step | heavy-gravity steps (other rooms; Ceiling Run only after jumps) | |
| 09_barrel_explosion | blast | barrels P2 / P3 exploding (hull breach) | the big one: crack, thump, roar, shrapnel rattle, steel-room reverb |
| 10_button_console | button | console / button press | two-tone beep |
| 11_hull_panel_crack | crack | hull panel cracking before the breach | |
| 12_door_shutter_motor | door | IN/OUT doors opening, robot hatches opening | ~1 s motor; could be longer if the door is |
| 13_field_on_ceiling_up | grav(up) | "CEILING FIELD" callout, wave 2 | rising sweep |
| 14_field_on_walls_down | grav(down) | "WALL FIELDS" callout, wave 3 | falling sweep |
| 15_breach_seal | seal | shutter slams down to seal the hull hole | hiss, clunk, two confirm chimes |
| 16_electric_strip_zap | zap | electric strip E discharging | crackle + buzz |

## Loops (continuous layers, volume driven by the game state)

| File | Engine loop | When | Notes |
|---|---|---|---|
| L1_room_hum_constant | hum + hum2 | always (55 Hz + 110 Hz) | must loop seamlessly |
| L2_alarm | alarm | wave telegraphs, hull breach | alternates 620 / 880 Hz about 2.6 times a second; must loop seamlessly |
| L3_suction_wind_and_rumble | wind + rumble | while a hull breach is open (suction) | must loop seamlessly; the game fades it in/out |

## Returning the remakes

- Keep the same file names (WAV or OGG, 44.1 or 48 kHz). Loops must loop without a click.
- Anything not returned keeps the synth sound.
