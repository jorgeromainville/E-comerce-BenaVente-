# Shots that are not flat: executable methods for cinematic storyboards

A white model has no colour or material. Only six things make a difference: **information order, shot size, perspective, composition, camera position, shot length.** This file turns "cinematic" into operations. **The six devices combine within one scene; they are not six options.** One finished version only; changeability comes from modular shots, not from extra options.

## Diagnose first: why it feels flat

| Symptom | Real cause |
| --- | --- |
| Every shot looks observed from the same place | Camera height, distance and perspective never change |
| Watched but not remembered | No information order, just a list |
| Cuts are right but it looks bad | Sizes step gradually, nothing jumps |
| It drags | All shots the same length, no contrast |
| Frame feels empty | Subject centred, no foreground, nothing off-screen |

**Flatness is not "not enough shots"; it is "every shot watches from the same level".** To unflatten, force the audience to change level.

## Device 1 — Partial first, then the subject

Show a fragment (hand, foot, object, back, door gap), then reveal the subject.

- Mechanism: the fragment poses a question, the whole answers it.
- Method: close-up → cut to medium or wide; keep a readable link (same action, position or object).
- Counterexamples: fragment too small to read; no link to the subject; the fragment is just a pretty insert.
- Coordination: cut while the action continues, not after the fragment finishes.

## Device 2 — Delayed reveal

Hide the key information and give an explicit reveal moment.

- Mechanism: the audience knows something is there but not what; attention holds.
- Method: reaction first (someone recoils or pauses), then the cause; or occlude part of the subject (door frame, column, foreground person) and reveal by camera move or action.
- Counterexamples: hidden too long with no reveal; no reaction after the reveal; hiding just to save work.
- Coordination: give the reveal 0.5–1 s of hold, or it is missed.

## Device 3 — Attention handover

Carry attention from A to B by sightline, action direction or sound source.

- Mechanism: the audience follows a gaze, not a cut.
- Method: A looks off-screen → cut to B's close shot; or A's action points at B → cut to B.
- Counterexamples: A looks left, cut to B on the right (direction reversed); A looks off-screen with no B; an unrelated shot inserted mid-handover.
- Coordination: sightline direction and cut direction agree (A looks frame-right, B sits frame-left).

## Device 4 — Shot-size jumps

Do not step (wide → medium → close); jump (wide → close, or close → extreme wide).

- Mechanism: a jump is an accent; stepping is a slide.
- Method: at most one stepped transition per scene; jump two steps at an emotional key point.
- Counterexamples: three shots in a row at the same size; each shot one step closer (predictable = flat).
- Coordination: after a jump give a stable shot so the audience can absorb.

## Device 5 — Perspective contrast

Wide up close versus long lens from afar give two different textures.

| Perspective | FOV (vertical) | Distance | Effect |
| --- | --- | --- | --- |
| Wide | 60°–75° | 1–2 m | Exaggerated depth, distortion, environment presses |
| Standard | 40°–50° | 3–6 m | Near human eye, objective |
| Long | 20°–30° | 8–15 m | Compressed background, isolated subject, voyeuristic |

- Mechanism: changing perspective in the same space feels like a different world.
- Method: at least two perspectives per scene; wide for establishing, long for emotion.
- Counterexamples: 45° throughout; using FOV change instead of moving the camera (perspective changes, space does not).

## Device 6 — Shot-length contrast

Rhythm comes from contrast, not from cutting fast.

| Rhythm | Sequence (s) | Fits |
| --- | --- | --- |
| Long–short–short | 5 / 1.5 / 2 | Establish then repeated accents |
| Short–short–long | 1.5 / 2 / 6 | Accumulate then release |
| Long–short–long | 4 / 1 / 4 | One impact in the middle |
| Decreasing | 4 / 2.5 / 1.5 / 1 | Acceleration, losing control |

- Counterexamples: everything 3 s; every shot eases in and out.
- Coordination: short shots at information changes, long shots where emotion stays.

### Pick the rhythm type before splitting time

Never divide total runtime by shot count. Choose one type for the film and write it at the top of the table:

| Type | Shape | Fits |
| --- | --- | --- |
| Escalating | Long → short → shorter | Acceleration, losing control |
| Receding | Short → long → longer | Deflation, space, aftertaste |
| Contrast | Long / short / long, or A-long B-short alternating | Two worlds, two relationships |
| Breathing | Mostly even, one sudden change | Everyday plus one incident |

"Even but flat" usually means no type was chosen, not that durations were mis-tuned.

## One film, not a menu

### Combine devices within one design

The devices are a vertical combination inside one scene. Commit to one plan; keep the path not taken as one alternative line per shot.

### Shot table (deliverable)

The "what changed" column takes one or a combination of four words: **position** (viewing position changed), **scale** (shot size changed), **subject** (what is on screen changed), **time** (time point or action stage changed). All four identical = duplicate shot, delete it.

```
no. | function | what changed | frames | duration | speed (m/s) | size / camera | movement | alternative
 1  | establish two people, unequal | — | 0–60 | 2.0s | 0.2 | over-shoulder / 1.5m | static | side two-shot, keep the line
 2  | reaction: she hesitates | scale + subject | 60–96 | 1.2s | 0.0 | close / 1.2m | static | hand close-up
 3  | relation changes: distance opens | scale + position | 96–192 | 3.2s | 0.4 | wide / 2.2m | pull | side truck to the end
 4  | result: who leaves | position + time | 192–240 | 1.6s | 0.0 | high / 3.2m | static | empty-chair close-up
```

First shot fills `—`; every other row must fill it. **Speed column = actual m/s** of subject or camera, computed as `travel ÷ duration`. [Speed baselines](timing-and-diagnostics.md#speed-baseline): walk 1.2–1.5, run 3–5, slow push 0.05–0.2; below 60% of baseline and not a lyrical shot = slow motion.

**Movement words only**: static, push, pull, truck, follow, rise, fall, orbit, whip. Three consecutive shots with the same word = flat rhythm.

### Cut check: previous end frame vs next start frame

**Shot labels are not enough; check the boundary frames.** A moving shot often settles back to a normal position, and the next shot starts from the same one — however fancy the move, that cut cannot be felt.

| Item | Criterion |
| --- | --- |
| Shot size | End and start differ by ≥1 step (CU/C/M/W/EW) |
| Angle | Horizontal or vertical differs ≥15°, or pitch reverses |
| Subject frame share | Differs by ≥15% |
| Direction | Same direction needs a reason, otherwise reverse |

**At least two must hold**, else it is a soft cut. Moving shots (orbit, rise, follow) must be designed so the end differs from the start; do not come back to the origin.

### Local shot edits

Freeze unaffected shots and update the chosen row and its two neighbouring cuts.

**Adjacent contrast (legacy form)**

Three items — size, movement, camera height — at least two must differ; all three identical means the two shots are the same shot.

## Duration in action scenes

Check the longest shots against the action beats. An explicitly requested unbroken take can carry several visibly distinct phases.

## Parameter tables

### Shot size and subject share

Measure subject height against frame height at the two ends of a move. A size label alone cannot establish the amount of change.

### Camera height

Measure from the floor to the lens. Compare with the subject's eye line to decide how the viewer relates to it.

### Composition

Compare foreground, subject and background at the start and end frames. Give the viewer a reason to move their attention.

### Cropping a foreground character

Keep the image readable when framing cuts a foreground character. Identify the character, preserve a clear silhouette and check the other subject's sightline at the cut.

## Mediocrity list (3 hits = not deliverable)

| Pattern | Why it is flat |
| --- | --- |
| Every shot eye-level, same distance | No change of level |
| Subject centred in every frame | No composition decision |
| All shots 3–4 s | No rhythm |
| Same size for three consecutive shots | No accent |
| No foreground anywhere | No depth |
| Camera moves for no reason | Move is decoration |
| Character enters, stands, leaves | No event |
| Environment shots with no link to the story | Illustration |

## Large-scene subject floor

In wide environments (bamboo, street, valley, factory) people become dots.

- **At least one shot in the film with the subject at ≥30% of frame height**; if not, state why it is unnecessary.
- No stated reason and below 30% → deduct on composition.
- 30% is a floor, not a target; close-ups still follow the story.

Hand calculation: `(subject height ÷ 2) ÷ (depth × tan(FOV ÷ 2))`. Depth 20 m, FOV 50°, 1.75 m person → about 5%, the "dot" magnitude.

## Emotion scan

Before shot planning, list **3–5 emotional turns** and write the bodily feeling for each: pressured, unstable, closing in, awe, isolated, losing control, relief.

Then use the [emotion and camera table](shot-recipes.md#emotion--camera-no-trigger-words-needed).

**Do not start from "what move goes here"; start from "what should the audience feel".** That transfers across genres: a wuxia standoff, a boardroom squeeze and a family estrangement use the same bodily feelings, not the same shots.

## Scorecard (0 / 1 / 2, six items)

| Item | 0 | 1 | 2 |
| --- | --- | --- | --- |
| Story is clear | Cannot say who is where within 3 s | Sayable but nothing changes | Understood at a glance with a clear change |
| Set is credible | Wrong scale / clipping / floating | Minor issues | Scale and occlusion correct |
| Camera work | No motivation | Weak motivation | Motivation matches rhythm |
| Storyboard progression | Parallel display | Ordered but no push | Information advances shot by shot |
| Composition | Centred, no layers | Offset but careless | Negative space / foreground / layers work |
| Rhythm and events | Single shot >6 s (measured) | 4–6 s | ≤4 s |

**Ship at ≥9/12; 7–8 fix the low item; ≤6 redo the shot; any 0 = not deliverable.**

"Rhythm and events" uses **single-shot duration**, not total runtime. Total runtime is the user's delivery requirement; single-shot length is how long this cut runs — compute them separately.

- Single shot ≤4 s: 2
- 4–6 s: 1
- >6 s: 0

## When a shot can be an exception

**Exemption**: when the user asks for a one-take, or names a single-shot duration, this item scores 2 and only checks whether something recognisable changes inside the shot (no change → 0). **A total runtime such as "20 seconds" does not license a 20-second single shot** — that is only the total length.

When the user specified nothing, a shot over 6 s scores 0 and is not deliverable; to keep it, cut it. This is mechanical and cannot be offset by "there is an event in this shot".

Every score needs evidence: which shot, which second, what is visible. Scores without evidence do not count.
