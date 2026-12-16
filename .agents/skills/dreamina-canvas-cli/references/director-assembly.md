# 3D object design

Use this workflow to assemble primitives or existing objects into a new object absent from the catalog. Follow [Director Stage](director.md) for commands and saving.

## Decompose before building

Observe the reference or plan the silhouette, proportions, counts, contacts and occlusion. Write a short tree: finished object -> components -> subcomponents/primitives. Split by function and editing needs, not primitive type. Distinguish the subject, supports and environment. Check the catalog for reusable presets. Build repeated structures once and identify independently moving parts early.

## Assemble from the inside out

1. Complete one meaningful component at a time. Build in an upright, axis-aligned, easy-to-inspect arrangement, starting with silhouette before detail. Do not use a plane for a solid rod.
2. Prefer modelling parameters. Build a component upright before applying its final tilt: inspect, merge, then rotate the whole component. Keep angles intrinsic to its internal structure.
3. Inspect counts, thickness and joints from multiple directions, then use `object.merge` for rigid parts and give the new object a meaningful name. Merging does not weld, cut holes or repair geometry. The new pivot is the combined bottom center; old member IDs become invalid.
4. Copy verified components with `object.duplicate`. Duplication applies a default positional offset; place the copy at its intended coordinates. Set final orientation before checking support and contact; rotation can break earlier alignment.
5. Assemble larger components from smaller ones. Merge for shared delivery, copying, rotation or motion when internal parts need no independent change. Keep moving parts, supporting furniture and environment separate. Nesting is limited to 10 levels; do not add meaningless layers.
6. Finish and merge rigid parts before animating the new ID. Do not copy identical motion tracks onto every part first. After checking structure, verify final cameras, storyboard and continuous motion.

Local scripts can generate repeated parts and calculate geometry or trajectories. Automation does not replace a component plan and visual checks. Respect the current apply batch limit and use real IDs read back from successful batches.

## Repair by separating components

Locate the faulty layer first. `object.unmerge` separates one layer only; nested components remain intact. Supply fresh ids matching the immediate components count, read back, edit the relevant parts and merge from the inside out. Do not reuse obsolete member IDs.

Merging/separating animated objects requires frame and freezes the result without its original animation. It is not lossless animation reorganization; do not remove user animation without authorization. Address actual failures such as unrepresentable shear.

## Example: a planter with plants

Split the result into a planter body and plants 1, 2 and 3. Split the body into vessel/rim and each plant into a solid stem/leaves. Build, inspect and merge the body, then build one upright plant, inspect, merge and duplicate twice. Finally tilt each complete plant and place it in the planter. Check silhouette and contact from all sides. Merge the finished object for shared movement; retain separate components for independent edits or motion. A visible opening requires geometry that expresses an opening; stacked solids do not automatically become hollow.
