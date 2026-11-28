# GyroLock Video V29 — Dynamic Range experiment

This is based on V28.6 Video FIXED. Existing CameraX capture and post-record Vulkan stabilization pipeline are retained.

## Included in this revision
- Experimental, restrained SDR tone mapping in the Vulkan stabilization shader: mild shadow lift, highlight compression, and chroma restraint.
- Tone mapping occurs in the post-record stabilization/transcode path, not live preview or the original capture stream.
- Original audio is remuxed by the existing pipeline.
- GitHub Actions workflow remains from V28.6.

## Important limitations / next engineering step
- This is not true multi-exposure HDR and cannot restore clipped highlights. It is a single-frame SDR tonal curve applied during stabilized export.
- Seamless optical 0.5x/1x switching during recording is NOT implemented in this revision. CameraX's single bound VideoCapture cannot be safely swapped while a Recording is active; a dual-camera concurrent capture + frame routing architecture would need a dedicated Camera2/encoder implementation and must be verified against the device's advertised concurrent-camera combinations.
- The existing gyro samples and offline stabilizer are retained as the starting point, not claimed as validated or ported from the Live Photo project.
- Build/test on Samsung A16 is still required; the shader modification is unverified on-device.
