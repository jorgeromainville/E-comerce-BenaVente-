# P1 — Timing, editing and motion diagnosis

Design in rough time blocks; production runs on one global frame clock. Do not read the whole diagnosis section for every job — read the relevant part when speed, cut points, loops or anomalies are specified. Inputs are actual fps, global time, action clips and camera tracks; outputs are the problem object / shot / interval, actual evidence and the minimum fix.

## Interpolation: constant speed uses `linear`

**Everything except deliberate ease in/out uses `linear`.**

Measured on Director Stage 1.3.0, 24 fps, object position keyed every 8 frames along a straight line:

| Frames | linear per frame | smooth per frame |
| --- | ---: | ---: |
| 6→7 | 0.80 | 0.73 |
| 7→8 | 0.82 | **0.29** |
| 8→9 | 0.81 | **0.29** |
| 9→10 | 0.77 | 0.72 |

**`smooth` cuts speed to about 40% around every key** and recovers after — one brake-and-accelerate per key, which reads as stutter.

- Walk, run, vehicle, follow, steady truck: `linear`.
- `smooth` only on the first and last key of a move; keep the middle linear.
- Several `smooth` keys in one shot = several stops; a walk becomes a robot.
- Camera tracks: measured difference between smooth and linear is negligible; do not use it for easing — change key distribution instead.

Self-check: sample one frame either side of each key and compare displacement. **A dip below 60% of normal means the interpolation is braking.**

## Speed baseline

**World speed decides whether it looks like slow motion; camera speed decides whether it drags.** Decide them separately.

### World speed (subject's real travel)

Use real physics, not "looks about right". **20 s distance** is the travel at that speed over a full 20 s, used to derive set scale; **load** is the cost of building at true scale.

| Class | Object | Speed m/s | 20 s distance | Load |
| --- | --- | ---: | ---: | --- |
| Human | Walk | 1.2–1.5 | 28 m | light |
| Human | Brisk walk / jog | 2–3 | 50 m | light |
| Human | Run / parkour | 3–5 | 80 m | light |
| Human | Sprint | 8–10 | 180 m | light |
| Bike | Leisure / racing | 5–8 / 12–15 | 280 m | medium |
| Animal | Horse (walk / gallop) | 4–6 / 15–20 | 400 m | medium |
| Animal | Cheetah sprint | 25–30 | 550 m | medium |
| Road | City car | 8–15 | 240 m | medium |
| Road | Suburban / highway | 20–35 | 600 m | medium-heavy |
| Road | Race / rally car | 40–90 | 1.4 km | heavy |
| Rail | Metro / conventional train | 15–30 | 500 m | medium-heavy |
| Rail | High-speed rail | 80–100 | 1.8 km | heavy |
| Air | Helicopter | 60–80 | 1.4 km | heavy |
| Air | Propeller aircraft | 80–120 | 2 km | heavy |
| Air | Airliner cruise | 230–250 | 4.8 km | very heavy |
| Air | Fighter (cruise / afterburner) | 250–350 / 400–600 | 6–12 km | very heavy |
| Weapon | Bullet / shell | 700–1000 | — | instant |
| Weapon | Missile | 400–1000 | 12 km | very heavy |
| Nature | Rain / snow / strong wind | 8 / 1.5 / 25 | — | light |

### Build at true scale, with large modules

Real speed × 20 s is not small (race 1.4 km, high-speed rail 1.8 km, fighter 5.6 km). **Do not slow down, and do not compress the set** — a white model spends object count, not ground area.

One rule: **build at true length, but with large modules, and never repeat at real detail density.**

| Speed | Module length |
| --- | --- |
| Slow (walk, run) | 20–50 m |
| Medium (car) | 100–200 m |
| Fast (race, rail) | 200–500 m |
| Very fast (aircraft) | 500–1000 m |

- Object count ≈ `length ÷ module length + props`. A 1.4 km road is 14 × 100 m segments plus lines, cars and signs — about 40 objects.
- **Do not repeat at real detail density**: sleepers, window grids, brick seams — 3–5 representatives, or none.
- Close the unbuilt ends with occlusion (hill, building, cloud wall); never leave an empty edge.

**Reference spacing = speed × (1–2 s)** for the near layer, × (3–5 s) for far layers. At 250 m/s cloud spacing near layer should be 250–500 m; spacing clouds like a car scene makes a correct speed look like gliding.

**No stream layers or looping reuse for now**: loop seams, repetition and mismatched layer speeds are easier to get wrong than building a few more large modules. Only when a true-scale build exceeds the object budget (about 60–80) should compression be evaluated separately.

### Camera speed

| Move | Usual range |
| --- | --- |
| Slow push / pull (emotional) | 0.05–0.2 m/s |
| Normal dolly | 0.3–1 m/s |
| Follow | same speed as the subject |
| Crane rise / fall | 0.3–0.8 m/s |
| Whip | 2 m/s and up, momentary |

### Shot-length reference (not hard rules)

| Type | Average shot length |
| --- | --- |
| Action / fight | 2–3 s |
| Standard drama | 4–6 s |
| Lyrical | 8–15 s |
| Minimalist long take | 20 s and up, carried by blocking |

### Three uses

1. **Compute before keying**: for shots with travel, `duration = travel ÷ speed`. Building the duration first and pouring action into it produces "3 metres in 20 seconds".
2. **Slow-motion test**: subject speed below 60% of baseline and not a lyrical shot → slow motion; shorten the duration or increase travel.
3. **Lyrical shots argue their case**: no 60% limit, but write one recognisable change per 2 s (expression, occlusion, light, travel, object state); four seconds with nothing changing is padding — delete it.

**Relative speed**: a tracer, missile or pursuer moves at least 2–3× the subject, otherwise it cannot close and does not read as fast.

**Give simple-human a step rhythm**: for walk or run, add a small vertical bob every 6–8 frames (±3–5 cm); without cadence, correct speed still floats.

## Camera multi-channel rhythm

Position, target, FOV and roll each have a rhythm; if they disagree the move looks wrong. When pushing in, move position and target together; when revealing, move target ahead of position. Roll changes must be completed before the cut.

## Path timing and speed

Path traversal clips carry a calibrated distance per cycle (walk 1.75 m, run 2.53 m). Do not hand-tune speed on top of the calibration; adjust `speed` only when deviating deliberately, and record it.

## Continuous action loops

A loop needs matching start and end pose, or the seam shows. Shorten the clip, or cross-fade with `transitionInFrames` 6–12. A loop that resets pose mid-shot reads as a jump cut inside the shot.

## Global time and hard cuts

One clock for the whole film. Hard cuts are camera-track segment boundaries, not keyframe gaps. A cut needs at least one frame of stable framing either side, or it flashes.

## Locating the responsible layer

| Symptom | First suspect |
| --- | --- |
| Stutter at keys | `smooth` interpolation, uneven keys |
| Slide without weight | No vertical bob, no acceleration |
| Jerk at shot start | First frame cut against the motion |
| Speed wrong overall | Duration not derived from travel |
| Loop jump | Mismatched loop poses |

## Evidence and parallel limits

Only claim what was measured. Sample frames and record numbers; unverified intervals are marked unverified.

Once independent tracks are ready, reconcile event frames before writing to the scene. See [execution and recovery](execution-and-recovery.md).
