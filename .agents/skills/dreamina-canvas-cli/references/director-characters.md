# Character staging

Use this guidance when the user selects characters or needs sitting, lying, gestures or interaction. Prefer simple humanoids for ordinary composition and blocking. See [Director Stage](director.md) for commands.

## Plan relationships and performance first

Establish positions, actual facing, interaction targets, action intervals and shot relationships. Build furniture and surroundings first, then select actions, inspect poses and place characters. Catalog names help selection but do not prove posture or facing at every frame.

Characters are not ordinary geometry. Do not change their pivots or scale to place, ground or resize them. For sitting, locate the feet on the ground in front of the seat and inspect the hips against the seat; do not put the feet on it. Root and body offsets vary across sitting/lying actions. Do not universally ground the body's lowest bounding-box point. Place lying poses from the actual action and images, not static dimension compensation.

## Walking and running

The CLI can combine a route with a catalog path gait directly; it does not need an internal perform tool.

1. Use `director catalog --kind motion --motion-usage path-traversal` to find calibrated walking/running actions, following nextOffset for pagination. Do not relabel ordinary actions as path gaits.
2. In the performance workspace, generate position keyframes using scripts or commands. Plan route and timing around obstacles and other people. Default to equally spaced samples and linear interpolation, expressing speed through displacement. Preserve the intended ground-route height.
3. Add a matching `motion.add` clip over the same interval with `locomotionMode=in-place` and `loop=true`; the CLI hydrates catalog stride calibration. Set `pathFacingEnabled=true` through `object.set` so the route determines forward orientation; do not overlay a contradictory manual turn track.
4. Use integer frames at the timeline's frame rate, not seconds as frame numbers. Synchronize position tracks, clips and pauses. End the gait on arrival and start a new segment after a pause; do not freeze a raised foot with repeated positions.
5. Inspect starts, turns, stops, action boundaries and footwork throughout. Spatial tangents, custom actions and script-generated routes remain available when needed, but verify gait matching. The CLI does not automatically avoid obstacles or adapt to steps.

## Action continuity and framing

Gaps between actions display the saved pose or the compatible character's default natural stance, not the preceding sitting/lying pose. Cover shots and transitions when a character must remain seated. Inspect fallback behavior for custom skeletons.

Confirm actual body facing before designing frontal, reverse or over-shoulder shots. A camera targeting the character's position does not prove a frontal view. Inspect feet, furniture, body and interaction spacing from multiple directions, then verify the complete intended subject in final cameras. Missing static character dimensions do not prove a broken asset, and ordinary bounds checks cannot prove correct seated or lying contact.

Check continuous output for locomotion and action changes. Export MP4 and use a local player, video-understanding tools or FFmpeg extraction as available; stills prove only sampled instants. Handle action-loading failures and timeline conflicts as actual errors. A fallback standing pose is not a completed performance.
