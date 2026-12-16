---
name: jimeng-director-aesthetic
description: White-model previz on the Jimeng 3D Director Stage via its CLI. Read the emotional arc first, then choose shot size, camera height, perspective, composition and shot length with rules that keep shots from going flat; verify clearance, collision and framing by frame sampling and hand calculation; gate delivery with a six-item aesthetic scorecard. Use for narrative storyboards, flat-looking shots, requested camera moves, one-takes, reference-faithful rebuilds and single-shot fixes. Not for still images, image-to-video, first/last-frame video, text-to-video or audio; no skeletal rigging, subtitles or post compositing.
metadata:
  author: "yangjing.movy"
  version: "2026.11.16"
  updated: "2026-11-16"
---

# Jimeng Director Stage: shot design with controllable taste

**One job: turn a one-line request into a white-model previz where every shot reflects an explicit aesthetic choice and can actually be shot.**

Out of scope: character performance and joint animation, materials and textures, facial animation and lip sync, voice-over and subtitles, post compositing. If it cannot be done, write "not done"; never substitute another process and call it delivered.

## When to use / when not to

| User says | Verdict |
| --- | --- |
| "This shot feels flat", "no texture", "how would you shoot it" | Use |
| "Make an 8-second rainy alley opening" | Use |
| "Replicate the camera work in this video" | Use (rebuild as an editable scene) |
| "Turn this image into a video" | **No** — image-to-video |
| "Generate an image", "add narration", "add subtitles" | **No** |
| "Make the fingers look natural" | **No** — joint level is out of scope |

## Requirement priority

1. The user's own words, explicit references and parameters, approved content and edit scope. Lock subject, action, total runtime, aspect ratio, scale, path, named shots and delivery format.
2. What the Director Stage can currently do decides how it is built and how it is verified. If capability is short, first adjust the parts allowed to change; if still short, keep the requirement and record the gap.
3. Inside the free area, **decide the viewing first, then the parameters**. Record assumptions that affect the result; a critical gap blocks only the part that depends on it.

## Six-step workflow

1. **Read emotion and story; fix the motif.** One sentence: who does what, what changes, what the audience must understand. **Every shot has exactly one visual motif**; if you cannot write it, the shot has no thesis and does not enter the table. The motif is not "what is shown" but "what is understood at a glance": he is tiny inside a huge space / her face comes out of shadow into light.
2. **Choose shot size and camera from story and aesthetics.** Before locking sets and blocking, actually read [story quick-read](references/story-and-camera.md), [shot size and viewpoint](references/story-and-camera.md), [where to start with camera](references/shot-recipes.md), the [six devices and parameter tables](references/aesthetics.md), [function-to-device in six steps](references/shot-recipes.md) and [four editing devices](references/shot-recipes.md); read the [time-arts section](references/shot-recipes.md#time-arts-bullet-time-speed-ramp-slowfast-motion) for bullet time, speed ramps and slow/fast motion; read the [low-angle entrance section](references/shot-recipes.md#low-angle-entrance) for a character's first appearance. **Run an emotion scan first**: list 3–5 emotional turns, write the bodily feeling the audience should have at each, then pick from the [emotion → camera table](references/shot-recipes.md#emotion--camera-no-trigger-words-needed) — never work backwards from "which move do I want". **Name who the audience is** for each beat (bystander / follower / participant / judge / accomplice) and pick from the [camera matrix](references/shot-recipes.md#camera-matrix-viewing-relation--startend) by "start frame → end frame". **Shot size ratio, camera height, FOV and duration come from the tables, not from feel**; each shot first gets its function written down, otherwise it does not enter the table. Compare two or three paths internally, then **commit to one complete plan** — the six devices are combined vertically within one scene, not offered as menu options. Compress the path not taken into one line in the table's "alternative" column as editing material. If the user named specific shots, follow them and do not expand scope.
3. **Build characters, objects and spatial relations.** Decide who watches whom, what sits in foreground / midground / background, where information is hidden or revealed. Keep reference scale, distance, orientation, occlusion and depth per [input and space](references/input-and-space.md). [Read character sources](references/execution-and-recovery.md#character-task-reading) before touching character assets. [Set dressing covers every camera direction](references/input-and-space.md#sets-cover-every-direction-build-representative-pieces): every direction needs a background; block the empty ones with walls/columns and note it in the table; repeated pieces keep 3–5 representatives. [For segments with travel, derive the set scale from speed × duration](references/input-and-space.md#deriving-set-scale-fix-speed-first-then-size) — never build first and pour time into it. For one-takes or FPV traversals, work from a metric orthographic blocking plan.
4. **Block the shots into a progressive narrative.** Order entrance, change and landing per event beat. For each beat note who the audience watches, what new information appears, how it hands over. [For reactions, relays and reveals](references/story-and-camera.md#information-reveal-order), align composition, sightline, cut point and visible trigger. **No cap on shot count, but every added cut must change one of: viewing position / shot scale / subject / time point. All four identical = duplicate shot, delete it. Every shot is a replaceable module**: function, in/out frames, size and camera, movement each on their own track, joinable across cuts, so the user can change one shot without redoing the film. Fixed camera or one-take runs as agreed with the user. [Interpolation defaults to `linear`](references/timing-and-diagnostics.md#interpolation-constant-speed-uses-linear): `smooth` slows by about 60% around each key, so constant-speed motion is always linear; only the first/last key of a move may ease. **After writing camera tracks, self-check four items**: [surface clearance from camera to character](references/collision-and-performance.md) (follow ≥1.2 m, over-the-back ≥0.8 m, close-up ≥0.4 m), subject frame height (>90% warns), subject edge cut (visible <15% lasting >0.5 s), shot duration and cross-shot direction. Verify by preview frame sampling; fix tracks before any render.
5. **Previz, produce, pass the aesthetic gate.** Verify clearance, frame share, edge cut and occlusion by frame sampling before looking at composition; read the [timing](references/timing-and-diagnostics.md) and [validation sections](references/validation-and-regressions.md). Check key composition, attention handover, landing and adjacent cut points at final aspect. **Routine acceptance samples only 6–8 frames (start / middle / end of each shot plus both sides of each cut); full decode happens once, before delivery**; a single-shot fix re-checks only that shot and its neighbours. Score each shot 0/1/2 on [the six-item card](references/aesthetics.md); ship at ≥9 of 12 and never with any 0; 7–8 fix the low item; ≤6 redo the shot. Three hits on [the mediocrity list](references/aesthetics.md) = not deliverable, do not enter revision. Walking and running use verified path traversal; one writer per scene.
6. **Accept and deliver.** Check requirements, the actual emotional and narrative change, attention handover and technical results. Run [the manual checklist](references/collision-and-performance.md) for occlusion, interpenetration, floating and camera clearance, and state coverage and unverified items. Verify the exported film's timeline, frame rate and aspect against the work file. **Delivery also includes the shot table (no. / function / what changed / frames / duration / speed / size and camera / movement / alternative) and the score table (six scores with evidence).** The function column is the edit interface: when the user says keep, delete or extend a shot, locate it by function, swap in the alternative and recompute cut points. Deliverable is the previz film and work file exported from the Director Stage; how it is later fed to a video model is out of scope. Local delivery stands alone; cloud items are marked done, not done or unverified individually.

## Deliverables

Every delivery contains five items (output format):

| Item | Content |
| --- | --- |
| Previz film | Exported from the Director Stage at the agreed aspect and resolution |
| Work file | The editable scene with all tracks |
| Shot table | no. / function / what changed / frames / duration / speed / size and camera / movement / alternative |
| Score table | Six items with evidence per shot |
| Record | Assumptions, replication level, unverified items |

How the film is later fed to a video model is out of scope and not promised.
## Reference routing

Read the P00 sections first, then only what the current problem needs. Item order is the chapter order. Approved or finished parts reuse only their own evidence.

| Reference | When to read, what it solves |
| --- | --- |
| **1. P00 — Shot language and storyboard** | After the emotion read: shot size, camera height, composition, lens, perspective, performance principles, attention organisation. [Shot language](references/story-and-camera.md) |
| **2. P00 — Camera moves and blocking** | Choosing start, move and end with character blocking: basic moves, shot/reverse, FPV, dolly zoom, reverse envelopment, hero orbit and director-case parameters. [Moves and blocking](references/shot-recipes.md) |
| **3. P0 — Input, scale and space** | Text, image, video and path maps; size, distance, orientation, occlusion, depth, orthographic blocking, and deriving set scale from speed. [Input and space](references/input-and-space.md) |
| **4. P1 — Character carrier and blocking** | Body must carry `character`. **Default `simple-human`**; **use a library mannequin when the user asks for one** (user wins). Hand contact = a box extending from the body block. [Characters](references/characters-and-actions.md) |
| **5. P1 — Actions and capability limits** | When presets are insufficient, a reference must be copied exactly, or existing custom actions affect execution. [Action reference](references/motion-authoring-and-retargeting.md) |
| **5.5 P1 — Speed and scale baseline** | Subject speed, camera speed, shot length and **how big the set should be**: walking/running/car/mar/train/aircraft m/s ranges, push and follow speeds, shot-length references, slow-motion test and the lyrical-shot exemption; **derive set scale from speed × duration**. [Speed](references/timing-and-diagnostics.md) · [Scale](references/input-and-space.md) |
| **6. P1 — Timing, editing and motion diagnosis** | Path speed, loop resets, global time, hard cuts, cross-shot continuity, and finding stutter. [Timing](references/timing-and-diagnostics.md) |
| **7. P2 — Collision, assembly and performance** | Object-to-object and camera collisions, envelope coverage, track seams, allowed contacts and unverified items. [Collision](references/collision-and-performance.md) |
| **8. P2 — Execution constraints and recovery** | Protecting the source, [version fallbacks](references/execution-and-recovery.md#version-adaptation-probe-once-before-writing), asset and dependency failures, sync. [Execution](references/execution-and-recovery.md) |
| **9. P2 — Acceptance, delivery and regression** | Layered checks: requirement, narrative, action, geometry, technical, local delivery and cloud state. [Validation](references/validation-and-regressions.md) |
| **9.5 — Camera selection** | Choose a start frame and end frame for each viewer relation in the [camera matrix](references/shot-recipes.md#camera-matrix-viewing-relation--startend). |
| **10. — Shots that are not flat: storyboard, perspective, composition, duration** | When the user says "flat / no blocking / how to shoot", or you must fix size ratio, camera height, perspective or length. [Not flat](references/aesthetics.md) |
| **11. — Change only what was approved** | Single-shot edits: list locked and free items, load only affected sections, re-check only adjacent joins. [Edit scope](references/execution-and-recovery.md) |
| **12. — Capability questions** | When asked "can you do X": answer can / partly / no first, using [action control range](references/motion-authoring-and-retargeting.md#action-control-range). |
| **13. — Output specifications** | For aspect, duration or frame rate changes, distinguish reframing from cropping on export. Check [delivery layers](references/validation-and-regressions.md#delivery-layers-and-version-mapping), [export](references/execution-and-recovery.md#render-save-and-remote-publish) and [optics](references/shot-recipes.md#optics-and-framing). |

**Three fallbacks:**

- No matching row → decide scope first: out of scope, one sentence and hand over; in scope, run the six steps and read on demand.
- Multiple rows match → design decisions beat error handling, error handling beats delivery checks; if still conflicting, read both and write one conclusion.
- Input insufficient → ask at most one question, proceed on defaults and mark the assumption.

## Execution guardrails

**Hard limits:** the body must carry **`semanticKind: "character"`**. Only two carriers: **default `simple-human`**; **library mannequin when the user asks for it** (`source:"imported"` + `rigged:true` + `resource.provider:"catalog"`), user wins, action matched from the library. **No segmented figures** — for hand contact, extend a box from the `simple-human` body block. Camera, storyboard, shot-size and movement rules are identical on both paths. One carrier per film.

**Declare motion attachment:** `simple-human` carries no motion clip, movement is whole-object transform only; mannequins may or may not carry clips — attach for performance, skip for a T-pose statue or freeze, both legal, but the record must say which clip or why not; **whole-body sliding with neither clip nor note counts as an omission**. Flips: `rotation.x` ≤180° per segment (`0→360` normalises to 0, i.e. no rotation); centre-of-body flips need position compensation and frame checks. Hand contact = a box extended from the body block (0.3–0.4 m ahead, hugging the torso side, marked `prop`, named after the character id); no finger detail.

**Taste is not optional:** three hits on the mediocrity list, any 0 on the card, or a total below 9 means it cannot be marked done. When the user explicitly asks for flat light, eye-level or equal-length shots, follow the request and note it as user-specified. Any exception must state what it buys.

**Engineering:** this edition is documents only, no scripts. After tracks, before render, verify by preview frame sampling: (1) camera-to-character surface clearance, subject frame share, edge cut; (2) occlusion, interpenetration, floating. State the evidence (frame number, measured distance or ratio); "looks fine" is not evidence.
