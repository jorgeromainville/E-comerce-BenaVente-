# P2 — Execution constraints and recovery

## Source, version and edit scope

Read the current document before writing. Record the version id, the source of truth (work file vs remote node) and what the user approved. Never overwrite a remote version without reading it back first; a merge or a conflicting save must be resolved from the actual content, not from memory.

When the user says "keep everything else", list what is locked and what is free before touching anything, then load only the affected sections.

## CLI discovery and editing

Use `director create` to create the stage on the target canvas. Add `--file scene.json` to keep a work file bound to that node. Existing scene: read the node, save a local copy, edit the copy, push, read back.

- One writer per scene. Parallel writers produce conflicting versions;
- Every command returns a receipt; read it, do not assume success;
- `director show` is the validator: run it after structural changes;
- Export is a separate step; never assume the file on disk equals the exported film.

## Character task reading

Body must carry `semanticKind: "character"`. Default to `simple-human` or a hand-made block figure; do not search the character catalogue. **When the user asks for a library mannequin**, switch to `source:"imported"` + `rigged:true` + `resource.provider:"catalog"` and attach catalogue motion as needed (see characters-and-actions).

| Command | Use |
| --- | --- |
| `director catalog --kind builtin` | Lists built-in primitives and command fields |
| `director catalog --kind character` | Use only when the user asks for a mannequin: 12 library bodies |
| `director catalog --kind motion` | Use when a mannequin needs a clip: 50 in-place clips + 2 path-traversal clips |
| `director catalog --kind motion --motion-usage path-traversal` | Walking and running on position keys |

For a library mannequin, use the [character carrier and motion rules](characters-and-actions.md#library-mannequin-when-the-user-asks).

## Version adaptation: probe once before writing

Platform facts come in three levels; only the first may be hard-coded.

| Level | Example | How to write |
| --- | --- | --- |
| Stable contract | `director-stage-cli/v1`, `object.add`, `timeline.objectTracks` | Hard-code |
| Version observation | Whether a field is required, which values are allowed | Write + mark version + give fallback |
| Known unreliable | Web export has "simplify character" while CLI has no such flag; camera `hold` interpolation unusable | State explicitly "do not rely on it" |

### Version observations

| Fact | First seen | How to verify | If it fails |
| --- | --- | --- | --- |
| `cube` uses `sideLength`; width/height/depth are invalid | 1.3.0 | Add a cube and run `director show` | Switch to `cuboid` |
| `cuboid` uses `width/height/depth` | 1.3.0 | Same | Switch to `cube` + `sideLength` |
| Camera `role` is only `main` or `shot-camera` | 1.3.0 | Create two cameras and run show | Use `main` for all |
| Camera `tracks` must keep all 8 channels (may be empty arrays) | 1.3.0 | Delete a channel and run show | Restore 8 keys |
| Camera keyframe ids use the `camera-property-keyframe-` prefix | 1.3.0 | Inspect a file that passed show | Copy an existing file |
| Camera does not support `hold` interpolation | 1.3.0 | Key two holds and run show | Approximate a hard cut with two linear frames |
| Object-track `smooth` drops to ~40% speed at keys | 1.3.0 | Key a straight line with smooth, sample either side of a key | Use `linear`; smooth only on end keys |
| `--long-edge` accepts only 1280 / 1920 | 1.3.0 | Pass 960 and read the error | Use 1280 |
| `director export` has no "simplify character" flag | 1.3.0 | `director export --help` | Use web export, or cylinders inside the scene |

### Process

1. Before writing a structure for the first time, **run `director show` on a minimal sample**.
2. On `ok:false` with `reason: director.invalid_document`, apply the fallback — **do not retry in place**.
3. When a new behaviour is discovered, add it to the table with its verification method.

**Standard**: an outdated entry is tolerable as long as the verification method and fallback are recorded.

## Scene scale and batches

Measured (2026-11-12, platform A run): at 150 objects and 42 motion tracks `director apply` returned a `40008` timeout; smaller batches succeeded.

- **Probe before a large write**: `apply` a minimal 2-object batch to confirm the channel and parameters are accepted, then push the rest. A probe takes ~2 s; a `40008` timeout costs 60–170 s.
- Keep one `apply` to 24–48 commands.
- Merge decorative objects where possible; target ≤60 objects; beyond that, batch.
- Object count is not image quality; a white model needs only what makes the space readable.

## Parallel execution and single-writer

Scenes can be built in parallel, but each file has one writer. Merge by content, not by order. When two tasks touch the same object track, serialise them.

## Low rework and session independence

Keep a local copy of every accepted version (file + exported film + hash). A session must be able to resume from files alone; never depend on chat history for scene state.

## Render, save and remote publish

Export at the delivery aspect and 1280 or 1920 long edge. Save the work file, push the node, read the remote version back and compare hashes. A saved file is not a delivered film.

## Recover by reading back side effects

After a failure, read the current state before retrying: what objects exist, which version is live, what the last receipt said. Retrying blind doubles the damage. If the file is invalid, fall back to the last known-good copy and re-apply only the missing part.

Check the affected frame pairs with the [geometry checklist](collision-and-performance.md).
