# Open-source tools for template artwork

Research date: 2026-11-30. Goal: make illustrated templates (like Haveli) richer and cheaper to
produce without paid, closed tools.

Licence notes below come from web searches, mostly secondary sources. Check each project's own
LICENSE file before commercial use; I am not an authoritative source on licensing.

## What was tried in this project

| Job | Tool | Result |
|---|---|---|
| Sharpen artwork | Real-ESRGAN x4plus weights, loaded with `spandrel` on CPU PyTorch (`web/scripts/upscale.py`) | Works here. Clearly crisper than plain resizing. About 8 minutes per 1536x864 image on 4 CPU cores. Used for both street paintings. |
| Cut characters from backgrounds | Green-screen keying in `web/scripts/process-art.py` | Works; the image model also often returns real transparency when asked. |
| Walking animation | Splitting the elephant into body and legs by hand-measured ranges, swinging legs in code | Works for a side-view animal. Manual per character. |
| Music | Synthesised in `web/scripts/make-music.py` | Original, nothing to license. Not checked by ear. |
| Reference art | Cleveland Museum of Art open-access API | Reachable. 106 CC0 paintings match "rajput", for example Ragamala folios from c. 1650-1695. |

## Tools worth adopting next

| Job | Tool | Needs | Notes |
|---|---|---|---|
| Generate artwork locally | ComfyUI with an open-weights image model | A GPU (not available in this cloud session) | Removes per-image credits. Licences differ per model: a third-party comparison lists Qwen-Image and FLUX.2 Klein-4B as Apache 2.0, and other FLUX checkpoints as non-commercial for deployment. Verify before choosing. |
| Keep one style across scenes | Style-reference adapters (IP-Adapter) or a small LoRA trained on our own approved scenes | GPU | Fixes the main weakness of prompt-only generation: drift between scenes. |
| Generate layers directly | LayerDiffuse (transparent output) or Qwen-Image-Layered | GPU | Gives foreground, midground and background as separate images, so parallax needs no cutting. Licence of community ports is unclear. |
| Cut out and split layers | rembg or BiRefNet for background removal; Segment Anything for picking parts | CPU is enough for rembg | BiRefNet is listed as MIT on its model page. Replaces green-screen keying and the hand-measured leg ranges. |
| Animate people | Meta Animated Drawings | CPU | Rigs a human-like figure from one drawing and plays walk and dance presets. Could make the couples in the event scenes move. Licence not confirmed in my search. |
| Animate whole scenes | Open image-to-video models | GPU | Sources point to Wan 2.2 (Apache 2.0) as the safest licence; LTX has a revenue-threshold licence; CogVideoX-2B is Apache 2.0 but lower quality. Good for short looping plates: water shimmer, swaying lights, fluttering drapes. |
| Hand-made motion | Rive or Lottie for rigged characters; Blender Grease Pencil, Krita, OpenToonz for drawing | None | For a designer rather than automation. Lottie and Rive files play in both the website and the video. |
| Reference and textures | Met Museum and Cleveland Museum open access (CC0) | None | Real Rajput and Mughal miniatures for palette, borders and composition reference. Open-access status is per object. |
| Music | CC0 or CC-BY libraries (for example FreePD, Incompetech) | None | Prefer a human-made licensed track over synthesis for the final product. |

## Recommended order

1. Upscale all backdrops with Real-ESRGAN (done for the streets).
2. Replace keying with rembg or BiRefNet so any generated character can be cut out reliably.
3. Try Animated Drawings on one couple to bring an event scene to life.
4. When a GPU is available: ComfyUI with a permissively licensed model plus a style adapter, so
   whole template sets come out in one consistent style, with layers.
5. Image-to-video loops for scene backgrounds, last, because they cost the most compute.

## Limits found

- This cloud session has no GPU. Upscaling and cut-outs are practical here; image and video
  generation models are not.
- Illustration-tuned upscaler weights are often non-commercial (CC-BY-NC-SA). The stock
  Real-ESRGAN weights used here are reported as BSD-3-Clause.

## Sources

- Layered generation and model licences: https://invideo.io/blog/open-source-image-models-licenses/ , https://comfy.org/cloud/supported-nodes/comfyui-layerdiffuse.md , https://arxiv.org/html/2505.22523v1
- Animated Drawings: https://developers.facebook.com/blog/post/2023/04/13/meta-os-animated-drawings/ , https://sdtimes.com/open-source/sd-times-open-source-project-of-the-week-animated-drawings/
- Open video models: https://www.kdnuggets.com/top-5-open-source-video-generation-models , https://vast.ai/article/wan-2-2-vs-ltx-2-which-ai-video-model-should-you-use , https://www.forasoft.com/learn/ai-for-video-engineering/articles-ai/self-hosting-hunyuanvideo-cogvideox-mochi-ltx
- Upscaling and matting: https://studio.aifilms.ai/blog/birefnet-real-esrgan-swinir-open-source-matting-upscaling , https://huggingface.co/ViperYX/BiRefNet/blob/main/README.md
- Museum open access: https://www.metmuseum.org/en/hubs/open-access , https://openaccess-api.clevelandart.org/api/collectiononline/metadata/1931.451
