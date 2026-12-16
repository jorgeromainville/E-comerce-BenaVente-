# P2 — Acceptance, delivery and regression

## Review the design

Check that each locked requirement has a shot and that the choice of camera, blocking and cut gives the audience a distinct view of the event.

## Test the intended change on screen

Follow the [information reveal order](story-and-camera.md#information-reveal-order). Record when the viewer can first see the actor, the response and its cause.

## Inspect the frames and the uninterrupted action

Compare adjacent shots or both ends of an unbroken take. If the sequence still feels flat, use the [shot design checks](story-and-camera.md#designing-a-flat-sequence-again).

## Sampling frames for acceptance

**Sample 6–8 frames per film** (start/middle/end per shot plus both sides of each cut). Full decode once, before delivery. A single-shot fix re-checks only that shot and its neighbours.

## Layered acceptance

Check in this order, because each layer invalidates the one below:

1. **Requirement** — locked subject, action, duration, aspect, named shots.
2. **Narrative** — can a viewer say what happened and what changed.
3. **Attention** — does the eye go where the shot intends, and does it hand over at the cut.
4. **Composition** — subject share, edge cut, layers, horizon.
5. **Geometry** — clearance, interpenetration, floating.
6. **Technical** — frames, fps, hash, export settings.

For characters, verify the [asset source](execution-and-recovery.md#character-task-reading). For intersections, ground contact and camera clearance, record the evidence from the [geometry checks](collision-and-performance.md).

**Scorecard and mediocrity list**

Score every shot on the six-item card (0/1/2). Ship at ≥9; any 0 blocks; 7–8 fix the low item; ≤6 redo the shot. Three hits on the mediocrity list = not deliverable.

Scores without evidence (frame number, what is visible) are not scores.

## Delivery layers and version mapping

Deliver four things, and keep them mapped to one version:

| Layer | Check |
| --- | --- |
| Requirement | Every locked item from the brief is present |
| Narrative | The emotional and informational change is visible in the film |
| Action | Blocking, timing and contact read as intended |
| Geometry | No interpenetration, floating or camera clipping |
| Technical | Timeline, fps, aspect, duration, export settings |
| Local delivery | File exists, hash matches the version pushed |
| Cloud state | Each item marked done / not done / unverified |

A film that does not match the work file is not delivered.

## Final brief and regression

Write a one-page brief with: what was delivered, the version and hashes, the shot table, the scores, the unverified items, and what would be improved next. Regression: when a rule changes, re-run one representative case and compare the same three metrics (shot count, longest shot, subject share) before and after.

## A/B discipline

If you run a comparison:

- A and B share the same brief, duration and platform version; they must not share scenes or canvases;
- A runs first and is sealed (film + hash) before the skill is read;
- Same operator, same session, sequential;
- Report wall-clock time, object count, cut count, and the metric table — not impressions;
- **Offline A/B is design-side evidence, not platform acceptance.** Never present it as the latter.

## Known failure patterns

| Pattern | What it means |
| --- | --- |
| Beautiful frames, no progression | Shot list without a story |
| Many shots, all the same size | No size contrast |
| One long take at the end | Time not budgeted |
| Characters very small in wide scenes | No close-up, no subject floor |
| Motion looks slow | Duration not derived from travel |
| Cut feels seamless but flat | End/start frames too similar |
