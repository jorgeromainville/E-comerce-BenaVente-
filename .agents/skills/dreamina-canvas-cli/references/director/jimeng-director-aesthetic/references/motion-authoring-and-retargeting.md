# P1 — Actions and capability boundaries

## Matching an action preset

Whether a requested action can be expressed on the Director Stage, and how to approximate it when it cannot. Inputs: the action the story needs, the assets available, and the time budget. Output: can do / partly / no, with the gap named.

## Action control range

| Level | Supported | How |
| --- | --- | --- |
| Whole-body transform | Yes | Position, rotation, scale keys on the object |
| Path traversal | Yes | Path-traversal motion clips + position keys |
| Library action clips | Yes (mannequins only) | `motion.add` with a catalogue clip |
| Pose snapping | Partly | Static `pose.set` for a fixed pose |
| Joint-level animation | No | Requires rigging, IK and per-joint keys — out of scope |
| Finger articulation | No | Hand is a single block |

**Answer in three grades first** — can / partly / no — then explain the gap. Do not propose a joint-level plan.

## Existing action dependencies

**Root motion and scale**

A library clip may carry root motion; check `locomotionMode` (`in-place` vs `embedded`) before combining with position keys. Double-driving the root produces sliding or teleporting.

Non-uniform scale on a character distorts proportions; scale uniformly.

**Retargeting**

Retargeting a reference video's performance is not available. What is available: match the silhouette, timing and direction with a transform-driven body. Say "approximation" in the record; never claim performance fidelity.

## Validating the action timing

An action clip has a fixed length; the story may need a different one. Options, in order: pick a closer clip, trim, change speed (record it), or restructure the beat. Do not stretch an action clip beyond ±20% without noting it.

Check a reused clip across its [loop boundary](timing-and-diagnostics.md#continuous-action-loops) before extending it.
