# P1 — Character carriers, blocking and motion

A white-model character has one job: be a body the audience can read position, direction and state from. It is not a performance asset.

## The default simple-human primitive

Use one carrier throughout the film. Default to the built-in primitive for blocking.

### Why mannequins are not the default

| Problem | Detail |
| --- | --- |
| T-pose without a clip | Without `motion.add` the body stands in T-pose; it can be intentional, but must be declared |
| Clip length mismatch | Clips are fixed lengths; trimming and transitions need care |
| Imported asset state | Loading an asset is slower and depends on the resource reference being correct |

**Default: do not use.** But when the user explicitly asks for a mannequin, this does not apply — user requirement wins, and follow the fields and motion rules below.

### The body must carry `character`

**The body must be `semanticKind: "character"`.** That tag is the only evidence that "this is a person": frame share, edge cut, clearance and axis checks all find the subject by it.

Only two carriers, one per film:

| Carrier | When |
| --- | --- |
| `primitive: "simple-human"` single object | **Default.** Blocking, composition, silhouette |
| Library mannequin | **When the user asks for one** (user wins); fields in the next section |

**Hand contact uses a box extended from the `simple-human` body block**: hug the torso side, reach 0.3–0.4 m forward, mark `prop`, name it after the character id. Never split a person into torso, head and four limbs — that is more objects, needs manual proportion work, and has never been validated on the platform.

Measured: a chase once split a character into torso + ball head (composite) + two arms and two legs (cubes), all tagged `prop`; the check reported "no character found", i.e. nothing was checked.

## Library mannequin (when the user asks)

Body fields (missing `resource` = `invalid_document`):

```json
{"id":"hero","name":"Hero","semanticKind":"character","kind":"model",
 "source":"imported","rigged":true,
 "placementAnchor":"legacy-bottom-y-v1",
 "resource":{"provider":"catalog","kind":"model",
             "resourceId":"canonical:dpa_…","format":".fbx"}}
```

`director catalog --kind character` lists 12: male/female, teen, child, slim, athletic, full-bodied.

### Motion: attach or not

| Need | Approach |
| --- | --- |
| Performance (walk, sit, fight, shout) | `motion.add` with a catalogue clip |
| A still statue, freeze, surreal pose | **No clip**, whole-object transform |
| Walk / run | Path-traversal clip (walk 1.75 m per cycle, run 2.53 m per cycle); position keys carry the route |

Without a clip the body stays in T-pose. **That can be intentional**; record it: "T-pose kept on purpose because ___". Only an undeclared, unclipped whole-body slide counts as an omission.

### Attaching a clip

Give each clip a unique `id`, set `createdAt` to its creation time in ISO 8601 format, and use the `resourceId` from the motion catalogue.

```json
{"type":"motion.add","clip":{
  "id":"hero-walk","createdAt":"2026-01-01T00:00:00Z",
  "objectId":"hero",
  "motion":{"provider":"catalog","kind":"motion","resourceId":"canonical:dpa_…"},
  "startFrame":0,"sourceInFrame":0,"durationFrames":72,
  "speed":1,"loop":true,"transitionInFrames":0,"locomotionMode":"in-place"}}
```

- Clips are in-place by default; position keys carry travel — keep the division clear;
- Between two clips set `transitionInFrames` (6–12) or the pose jumps;
- If a clip is too short, use `loop:true` or pick a longer one; do not stretch `speed`;
- To stop at the end, trim `durationFrames` and add an idle clip.

### Judgement

- Body slides or rotates with no pose change and no "intentional T-pose" note → missing clip;
- Body animates but stays rigid, sinks or floats → check clip length and `locomotionMode`;
- The user wants T-pose → note it and deliver.

## Size and colour

- `height` is required (`kind` alone = `invalid_document`); adult 1.75, female 1.65, child 1.20;
- `placementAnchor` accepts only `legacy-bottom-y-v1` (feet); `center` = `invalid_document`;
- `position.y` is ground height; `color` separates characters (red/blue), not shape.

## Motion: whole-object transform, no clips

For `simple-human`, motion is transform only:

| Movement | How |
| --- | --- |
| Walk | Position keys, linear, plus a 6–8 frame vertical bob ±3–5 cm |
| Turn | `rotation.y`, 0→±90/180, linear |
| Lean | `rotation.x` or `rotation.z`, ≤20° |
| Jump | `position.y` arc with 2 keys per apex, plus scale squash optional |
| Flip | `rotation.x` ≤180° per segment; `0→360` normalises to 0 |
| Fall | `position.y` down, slight rotation into the fall |

**Flips need three segments 0→120→240→360.** A single 0→360 key is normalised and the body never rotates. A flip around the body centre also needs position compensation so the feet do not sink.

## Hands and props

- Hand contact: a box extended from the body block, 0.3–0.4 m ahead, hugging the torso side, `prop`, named `<character>-hand`;
- Held props follow the hand box's keys; do not animate the prop separately unless it is released;
- No finger detail; a mitten reads better than a broken hand.

## One carrier per film

Use one carrier throughout: all `simple-human` or all mannequins. No mixing, no cylinder stand-ins.

| Need | Approach |
| --- | --- |
| Silhouette | Adjust `height` and `color`, keep the carrier |
| Centre-axis flip | Position compensation, not a cylinder |
| Hand contact | Box from the body block, still `simple-human` |
| User asks for mannequins | Switch the whole film to mannequins + catalogue clips |

Switching carriers mid-film reads as a different person.

## Primitive field traps

| Trap | Result |
| --- | --- |
| `primitive` present but `intrinsicGeometry` missing | `invalid_document` |
| `placementAnchor: "center"` | `invalid_document`; only `legacy-bottom-y-v1` |
| `position.y` set to half height | Body floats; Y is the ground |
| `rotation.x` 0→360 | Normalised to 0, no rotation |
| `smooth` on walk keys | Stutter at every key |
| Non-uniform scale on a character | Distorted proportions; scale uniformly |

## Preview parameters

Preview at the delivery aspect and short edge 1280. Sample the start, middle and end of each shot; a 0.5 s preview at 24 fps is enough to catch clearance and framing.

## Blocking and performance beats

Blocking is read from three things: **facing, distance and height**. Before keying, write for each shot: where the body faces at start, how the distance changes, where it ends.

| Beat | Blocking choice |
| --- | --- |
| Two people talking | Face each other at 1.2–1.8 m, slight angle, not square-on |
| Confrontation | One closer to camera, one further; unequal frame share |
| Comfort | Same distance, mirrored angles |
| One leaves | Distance opens along the exit line |
| Crowd | 3–5 representatives, staggered depth, no even spacing |

### Choosing and rehearsing key reactions

A reaction must be visible in a still: recoil, lean back, head turn, hand stop. If a single frame cannot show it, the reaction needs a bigger change or a closer shot. Rehearse by sampling the frame before and after the change.

For a reaction that reveals story information, rehearse the [order of the reveal](story-and-camera.md#information-reveal-order).

## Multi-subject interaction

Two characters interacting need one shared event frame: the contact, the handover, the pass. Key both bodies to that frame, then build the camera around it. Do not key one body and let the other drift.

## Walking, crowds and ground contact

Walking uses position keys plus path traversal where available. Feet must meet the ground plane: sample the frame where the foot lands and check the sole against the surface height. Crowds: 3–5 representatives, each with its own phase offset; identical phases read as a chorus line.

For a looped walk, inspect [continuous action loops](timing-and-diagnostics.md#continuous-action-loops) before extending the take.
