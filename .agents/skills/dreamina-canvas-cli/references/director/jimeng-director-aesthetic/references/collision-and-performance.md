# Collision, assembly and performance (manual check)

No scripts in this edition. Collision and clearance are checked by **frame sampling and hand calculation**, and the conclusion must state its coverage and evidence.

## Contact intent

When the user wants contact, assembly, handover or impact, define first: **which part, which phase, when separation is expected, which penetration must be avoided**.

- Only part-and-phase-limited contact is allowed; a whole-object or whole-interval whitelist cannot substitute;
- Do not forbid contact globally, and do not delete the action;
- Once the relation is decided, build it; do not turn precise contact verification into a gate before work starts.

## Check flow (six steps)

1. **List candidate pairs**: character × wall/column, character × prop, character × character, camera × character, camera × wall.
2. **Use envelopes**: 0.5 × 1.75 × 0.5 m for a character (origin at the feet); bounding boxes for props.
3. **Choose frames**: start, middle, end of each shot, plus the fastest segment, plus one frame either side of each cut. **Sampling only the end is not checking.**
4. **Read the frames**: interpenetration, floating, sinking, camera pushed into geometry. A near-clip lasts only a few frames — sample exactly where it is closest.
5. **List allowed contacts**: door and frame, rail and sleeper, hand-held props; written as allowed, not as collisions.
6. **State coverage**: how many objects, how many frames, what is allowed contact, what was not checked.

## Hand calculations

Without scripts, use these three formulas instead of per-frame maths:

| Item | Calculation | Criterion |
| --- | --- | --- |
| Camera clearance | Horizontal distance from camera to character axis − 0.25 m | Follow ≥1.2, over-the-back ≥0.8, close-up ≥0.4 |
| Subject frame height | `(character height ÷ 2) ÷ (depth × tan(FOV ÷ 2))` | >0.9 warns; a close-up is about 0.5–0.9 |
| Edge cut | Overlap of the character's left/right bounds with the frame edge | Visible <15% lasting >0.5 s fails |

`depth` is the distance from character to camera; `FOV` is the vertical field of view (the Director Stage reports vertical FOV).

## Method boundaries

| Case | Can do | Cannot prove |
| --- | --- | --- |
| Static geometry | Check the assembly once | Still needs checking if cameras change |
| Straight translation | Sample start, end and middle | What happens between frames |
| Rotation / variable speed | Sample more frames, mark "not continuously verified" | Continuous safety |
| Whole character | Envelope-based coarse check | Internal limbs, hand contact, naturalness |
| Camera | Check each active camera interval separately | Continuity across cuts, near clip plane |

**More samples is not a proof of continuity**: uncovered intervals must be written as "unverified", not as passed.

## Common failures

| Symptom | Problem |
| --- | --- |
| Only sampling the end | All mid-motion interpenetration is missed |
| Only checking the frame edge | Near-clip and body penetration happen inside the frame |
| Treating tolerance as clearance | Tolerance is allowed penetration, not a safety distance |
| Allowed contacts not listed | Door frames and rail joints get reported as collisions |
| Not rechecking after merging | An outer envelope hides internal problems |
| Turning a failed check into a pass | Missing files, missing envelopes or too few frames are "unverified" |

## Record format

```text
coverage: 12 objects × 5 shots × 4 frames each (start/middle/end/fastest)
allowed contact: door-frame, car-sleeper
unverified: shot 3, frames 180–220 (turn) — only 2 frames sampled
conclusion: no interpenetration; closest camera 1.35 m (shot 2, frame 96, by hand)
```

A conclusion must be reproducible by someone else at the same frames; a conclusion without frame numbers and numbers is not a pass.
