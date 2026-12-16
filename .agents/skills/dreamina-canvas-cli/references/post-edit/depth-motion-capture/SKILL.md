---
name: depth-motion-capture
description: Convert source video into grayscale depth video, then use it as a motion reference with target subjects, backgrounds, and reference images to generate a new video while retaining overall movement paths, timing, and camera motion. Use for depth capture trials and motion transfer; prefer video editing for changing one element while preserving everything else.
---

# Depth motion capture

Use for replacing subjects and backgrounds in videos with clear movement while reusing overall actions and camera motion. Grayscale depth video reduces color and texture, using contours, pose changes, and spatial layers as a motion reference. It is not skeleton or trajectory-coordinate data, and downstream generation does not guarantee frame-exact reproduction. Prefer video editing for local changes that should leave everything else unchanged.

Two steps: **source video → grayscale video through depth capture → new video using transfer requirements and reference images**. Follow the main Skill for authorization, canvas, imports, model selection, credits, recovery, and delivery.

## 1. Convert the source into grayscale depth video

Use the user's upload, explicitly referenced output, or canvas node. Adopt a clear source directly; ask only when missing or ambiguous. Reuse an existing successful depth video rather than converting again. Explain concept-only questions without generation.

After importing through the main Skill, run on a ready video node:

```bash
dreamina-canvas node depth-capture video --project-id '<canvasID>' --node-id '<sourceVideoNodeID>' --resolution 480p --wait --format json
```

- Accepts exactly one ready video node, up to 30 seconds long. Agree on a segment if over the limit; do not silently trim.
- Output short edge defaults to 480p, with 720p available. Submission executes immediately, without `--run`, model, or prompt arguments.
- Preserve the returned `submitId`, output `nodeId` when present, and `resourceIds`. Wait for terminal success before using the result; acceptance is not success.
- The depth command handles credit approval against the current quote. If user approval is required, continue after approval with the original `submitId` and parameters, passing the approved ceiling through `--credit-ceiling`. Any token must be operation-specific, not an ordinary `node confirm` token, and cannot be combined with `--credit-ceiling`. For accepted or unknown states, recover the original task under the main Skill rather than resubmitting.

Show the successful depth output directly for the user to assess, without extra frame extraction or visual acceptance checks. Stop if the user only wants the depth video; continue to step two when motion transfer is wanted.

## 2. Generate a new video using the grayscale depth reference

### Establish replacements and references

Reuse existing goals and materials. Ask only for missing requirements: “What should the subject and background become? You can provide reference images or describe the desired appearance.” If transfer has not been requested, you may ask whether to continue after delivering the depth video; do not generate the next stage on your own.

- **Grayscale depth video:** Reference for action order, pose changes, movement paths, rhythm, and camera motion.
- **Subject image, if provided:** Appearance, clothing, or other identity details; do not copy its static pose or unrelated background.
- **Background image, if provided, or text description:** New environment and style without overriding the intended motion.

Proceed when inputs are sufficient, without repeated confirmation or mandatory extra images. Import only required materials and reuse same-canvas nodes. Choose a video-reference-capable model under the main Skill; subject images require mixed image/video reference support. The source duration accepted for depth conversion is not necessarily supported for generation; use actual model specifications.

### Writing the prompt

Specify which input provides motion, which provides appearance, and the desired background, followed by preserved actions/camera motion, style, and sound. A second-by-second script is not mandatory. Unless the user requests new actions, use the depth video as the motion source rather than inventing additional actions. Generate normal-color video rather than reproducing grayscale depth imagery.

Example: the user provides a character image and wants to reuse the depth video's motion in a forest:

> Use the character in (character) as the subject, preserving appearance and clothing. Use the grayscale depth video in (depth_video) as the motion reference, retaining action order, pose changes, movement paths, rhythm, and camera motion as closely as possible. Use the moonlit forest described by (background), with plausible contact and occlusion between the character, ground, and trees. Generate normal-color cinematic footage without grayscale depth effects or a static character-photo opening. Use forest ambience and footsteps matching the movement, without dialogue.

In this example, (character) refers to the subject image, (depth_video) to the grayscale depth output, and (background) to a background image or text description. These labels explain input roles only. Compose the actual prompt from the user's materials and requirements, and follow the main Skill for reference binding. Adapt the subject, scene, and sound accordingly. The depth conversion command itself does not replace subjects or backgrounds.

With sufficient requirements, use the main Skill's ordinary submission flow without adding standalone quotes, fixed confirmation forms, or a custom runner. Once the task reaches terminal success with deliverable media, show the video and canvas link directly for the user to judge motion, subject, and background quality. Do not make Agent visual inspection a delivery prerequisite. Revise on specific user feedback, reusing valid depth and subject references rather than automatically regenerating in a loop.
