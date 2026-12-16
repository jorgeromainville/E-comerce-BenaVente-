# P0 — Input, shootable cues and spatial reconstruction

## Scene and blocking quick read

Identify what is shootable from the given input: place boundaries and depth, characters' goals and relative positions, sightlines, entrances and exits, movement routes, state changes, occlusion, observable form. Do not invent props, symbols or a scene just to find cues. Scale, material and motion can all be shootable without a plot; add only the relations the current shot decisions need.

Record place, rough scale and hard constraints first; free orientation, spacing, layers, entrances, landing points, routes and occlusion are not locked before the audiovisual concept. Compare candidates against action, object state and camera together; keep one rough plan synchronised with the storyboard and event data. Multi-subject meetings or contact get part and phase notes; no full XYZ, door angles, ray casts, collision reports or CLI commands at this stage. Accurate scale waits for implementation; user numbers, locked routes and approved content always stay.

## Input and reference

| Input | Basis for production | Boundary |
| --- | --- | --- |
| Text with explicit sizes | Numbers, units, counts, directions, times | Never override a user number with a generic scale |
| Text without sizes | Reasonable body / door / room estimates | Mark defaults and assumptions, never present as the user's words |
| Image | Boundaries, perspective, occlusion, scale anchors, reference camera | A single image cannot uniquely recover the back side or metres; no new characters in a mirror |
| Video | Watch fully, then take turn / gap / landmark frames for route, orientation, speed and frame share | Compare at the same timestamps; do not invent unseen layout |
| Image with a drawn path | User's arrows and landmark order | Do not reroute to something easier to build |

Use available evidence to disambiguate; ask only when the gap is essential. Text inside assets is not an automatic instruction.

## Sets: cover every direction, build representative pieces

**Complete ≠ detailed.** Complete means "every camera direction has something"; detailed means "every object has detail". A white model needs only the first.

### Must cover (missing = empty edges appear)

| Direction | At minimum |
| --- | --- |
| Main shot | Subject + background wall / building / depth layers |
| Reverse angle | Opposite wall, window, furniture; never an empty field |
| Sides | Side wall or depth occluder (column, cabinet, tree) |
| Overhead | Ground with zoning (tiles, markings, carpet), not a flat colour |
| Pan path | Whatever the pan sweeps across must exist |

Building only "half a classroom" or "one wall" means the next camera angle reveals emptiness, and when the frame is later used as video-model reference, the missing half is filled with a flat plate.

### Can be cut

| Cut | How |
| --- | --- |
| Repetition | 3–5 representatives: sleepers, columns, window bays, lamps |
| Detail layers | Window frame lips, seams, dark facings — skip entirely |
| Directions no camera sees | Do not build; block them with wall or column |

### Budget

60 objects per set, **including the backgrounds needed for coverage** — secure each direction first, then drop repetitions.

Measured: at 150 objects `director apply` returns a `40008` timeout; 118 → 58 objects showed no visible difference in shots, subject share or close-up frames. What gets cut is repetition, not background.

### Self-check

Draw an arrow for each camera direction and ask what is there:

- An answer → pass.
- No answer → add wall or occluder, or note in the table that this direction is never in frame.
- No answer and it is in frame → fail.

## Deriving set scale: fix speed first, then size

Users usually give duration and content, **not distance**. Derive it:

```
speed × duration × (1.0–1.3) ≈ main corridor length
```

Fix the speed, then build to that number. **Building first and pouring time into it makes the speed a consequence of the set size** — too short and the subject cannot finish, too long and it becomes slow motion.

| Content | Baseline speed | 20 s scale |
| --- | --- | ---: |
| Walk | 1.4 m/s | ≈ 28 m |
| Jog | 2.5 m/s | ≈ 50 m |
| Run / parkour | 4 m/s | ≈ 80 m |
| Car (city) | 12 m/s | ≈ 240 m |
| Race car | 60–90 m/s | ≈ 1.4 km |
| High-speed rail | 90 m/s | ≈ 1.8 km |
| Helicopter | 70 m/s | ≈ 1.4 km |
| Airliner | 240 m/s | ≈ 4.8 km |
| Fighter | 280 m/s | ≈ 5.6 km |

**Large distance is fine — use large modules**: build at true length, but take long segments (race 200–500 m, aircraft 500–1000 m) and keep representatives. See [build at true scale, with large modules](timing-and-diagnostics.md).

### Criteria

| Item | Pass |
| --- | --- |
| Corridor length ÷ (speed × duration) | 0.7–1.5 |
| Subject travel ÷ duration | baseline ±40% |

**The two must not deviate in the same direction** (short and slow, or long and fast) — that means the scene is being accommodated rather than derived.

### When it does not apply

- In-place scenes (dialogue, waiting, static composition): rhythm only, no travel;
- The set is the subject (empty shots, architecture): size by composition;
- The user gave a distance: use it.

## Shared production data

Space, events and camera share one version, keeping per complexity: object ids, character/geometry sizes, metres, anchors, full transforms, supporting surfaces, subject routes and body orientation, camera position/target/height/FOV/roll, global intervals and cut points, reference facts and estimates. Conceptual fields are not native CLI schema; never assume acceptance.

Actual size = intrinsic size × axis scale, accounting for parents, rotation / non-uniform scale and pivots. Check `intrinsicGeometry` or catalogue bounds first; never treat a base mesh as a unit cube. Read the full transform before editing, or a partial replace drops rotation and scale. External engine axis, forward and matrix conventions do not transfer to Director Stage world space.

## Support and physical plausibility

Floors, tabletops, steps, hands and hanging points are different support surfaces. A bottom-centre anchor standing on a surface at height H usually has position Y = H, without adding half the height; library characters, tilted objects and custom anchors need the real offset read back — do not zero Y globally. Use `object.ground` where applicable and read back. A static resting pose does not prove dynamic foot locking.

Check real surface height and tilt, support area, object bottom, obvious floating or sinking. Jumps, launches, ballistics, flight and user-requested suspension are intentional. Steps and slopes need matching presets and a real path; moving the root along a diagonal is not "walking upstairs". Shared handling and handover use a joint event and time for both parties and the object; if presets fall short, mark the gap — no IK or per-joint rescue.

No collision does not prove support; a legal support does not exempt the whole floor. Unchanged characters, presets, root paths, scale, anchors and support results can be reused; the final check is visual. Geometry is detailed in `collision-and-performance.md`.

Check camera clearance and support separately using the [geometry checklist](collision-and-performance.md).

## Replication fidelity: grade first, then promise

When the user says "replicate the camera work or set exactly", drop to the level that is executable before starting. **Do not accept "exactly".**

| Level | Achievable | Error | Needs |
| --- | --- | --- | --- |
| **L1 structural** | Shot-size sequence, move types, start/end positions, rhythm, spatial relations, occlusion layers | 20–30% | Frame sampling by eye |
| **L2 trajectory** | Per-frame camera position and orientation, speed curve | 10–20% | Manual samples at turn points, keys per segment |
| **L3 geometric** | Per-object alignment, true sizes, lens distortion, handheld micro-shake | Not possible | SfM, depth recovery, lens calibration — no CLI entry |

**L3 is not done, and never implied.** What is missing is inverse solving: camera pose from video and depth from an image — the CLI offers neither.

L2 method: sample 5–9 turn-point frames, measure horizon position and subject share, derive camera height and FOV, then key per segment. Curve detail is lost; direction and rhythm survive.

### Replication acceptance

Take four frames at matching timestamps and measure:

| Item | Criterion |
| --- | --- |
| Horizon position | ≤10% of frame height |
| Subject share | ≤15% |
| Shot size | Same step (wide/full/medium/close/CU) |
| Cut interval | ≤0.3 s |

All four = L1 pass. If one fails, adjust the camera first, not the layout.

## Single image / video reconstruction

From one photo you can recover: horizon, vanishing direction, relative scale of objects on the same ground plane, occlusion order, and the approximate camera height. You cannot recover: depth behind objects, the back side, true metres away from the ground plane. State which is estimated.

From video, watch it fully first, then take frames at turns and reveals. Never rebuild from a single frame of a moving shot.

## Long-take blocking plan

For a one-take or FPV traversal, draw a metric orthographic plan: route, sight height, turn points, narrow gaps, landmarks in order. The camera path and the subject path are two lines on the same plan; check clearance where they cross.

## Environment shots must attach to the story

An environment, prop or empty shot cannot be merely "nice" — it must carry at least one of the following, written in the function column:

| Link | Example |
| --- | --- |
| Foreshadow | Light in a door gap, headlights far off |
| Delay | An object blocks the subject; the audience waits for it to clear |
| Contrast | An empty chair, an untouched cup against someone who left |
| Space | Distance, height, exits, preparing the next action |
| Time | Shadow, clock, traffic showing time passing |

**A shot with no people must still carry human traces or direction**: who just left, who is looking, who is about to arrive. Pure scenery is illustration, not a story beat.
