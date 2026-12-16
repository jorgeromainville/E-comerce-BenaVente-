# Examples

## A character without geometry

State clearly whether the body carries `character` and whether it is `simple-human` or a library mannequin. Check with a 0.5 × 1.75 × 0.5 m envelope; the envelope is for occupancy only and proves nothing about skin, internal limbs or hand contact. If the character is visibly taller or shorter, change the envelope and record it.

## Characters walking along a road marking

Character paths and road markings share coordinates. Static, ground-hugging, thin objects with marking semantics count as ground decals; solid barriers, rails, steps and raised thin plates still need checking. Record separately: objects, ground decals, allowed contacts, unverified items.

## Fast motion through a thin obstacle

No overlap at the start and end frames does not mean nothing crossed in between. Sample the **fastest segment** and write "only N frames sampled here, not continuously verified" in the record. A safe conclusion covers only the frames sampled.

## Record format

```text
coverage: 12 objects × 5 shots × 4 frames (start/middle/end/fastest)
allowed contact: door-frame, car-sleeper
unverified: shot 3, frames 180–220, only 2 frames
conclusion: no interpenetration; closest camera 1.35 m (shot 2, frame 96, by hand)
```

A conclusion without frame numbers and values is not a pass.

## One film plus one local edit (8-second dialogue)

**Input**: "Two people talking in a café, 8 seconds."

**Shot table (single version)**

```text
no. | function | what changed | frames | duration | speed | size / camera | movement | alternative
 1  | establish the two, unequal | — | 0–60 | 2.0s | 0.2 | over-shoulder / 1.50m | static | side two-shot, keep the line
 2  | reaction: she hesitates | scale + subject | 60–96 | 1.2s | 0.0 | close / 1.20m | static | hand close-up (cup pauses)
 3  | relation changes: distance opens | scale + position | 96–192 | 3.2s | 0.4 | wide / 2.20m | pull | side truck to the end
 4  | result: who leaves | position + time | 192–240 | 1.6s | 0.0 | high / 3.20m | static | empty-chair close-up
```

The four sizes are **one device**: opposition, wavering, opening, consequence — not four options.

**User edit**: "Keep the shot/reverse; drop the overhead; the side pull should run to the end."

**Execution**

1. Keep shot 1 unchanged.
2. Delete shot 4.
3. Replace shot 3 with the alternative "side truck to the end", 3.2 s → 4.8 s (frames 96–240), movement changed from pull to continuous truck.
4. Total runtime unchanged (240 frames / 8 s), last frame 239.
5. Re-check: cut 2→3 (close → wide, two-step jump, holds); the end frame of shot 3; re-run the manual collision check if the camera moved.

**Not doing**: reordering shots 1/2, re-comparing plans, touching other shots.

**Score after the edit**

| Item | Score | Evidence |
| --- | --- | --- |
| Story is clear | 2 | Opposition and wavering kept, side truck lands the ending |
| Set is credible | 2 | Table gap 0.9 m, people 1.1 m apart, no interpenetration found |
| Camera work | 2 | Each change has a reason (1.50→1.20→2.20) |
| Storyboard progression | 2 | One addition per shot: oppose → hesitate → open → end |
| Composition | 2 | Foreground shoulder takes the left quarter; negative space opens to the door |
| Rhythm and events | 2 | 2.0 / 1.2 / 4.8 s — contrast held |
| **Total** | **12** | Deliver |
