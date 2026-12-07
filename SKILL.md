---
name: lore-skill
description: >-
  Produces 100% code-driven rough cinematic lore-cartoon documentaries with
  hand-drawn slightly irregular black outlines, intentionally simplified anatomy,
  strong readable silhouettes, flat matte colors, muted scene palettes with one
  story-specific accent, articulated cutout kinematics, and precision motion
  graphics—rendered deterministically at 1080p via Chromium CDP and FFmpeg.
---

# Character Lore Documentary (100% Code-Driven Rough Lore-Cartoon & Motion Graphics)

Produce retention-engineered animated lore documentaries (**"Your life as..."**, **"What if you were born as...?"**, historical/dark-fantasy lore) built **100% programmatically in code**—combining **rough cinematic 2D lore-cartoon illustration**, **`growkaz-cutout-tales` articulated puppet kinematics**, **Hybrid Three.js Toon+Outline environments (`three_toon_helpers.js`)**, and **`lemo-opuscar` precision motion graphics & directing**. Rendered deterministically frame-by-frame to `1080p` MP4 via HTML5 Canvas 2D -> headless Chromium (`chrome-headless-shell` CDP) -> FFmpeg.

## Canonical Visual Style & Theme (Main Style of This Skill)

Every generated lore video MUST adhere to this exact visual aesthetic:
- **Original Rough Cinematic Lore-Cartoon Illustration**: Hand-drawn digital line-art look in deliberate `16:9` cinematic composition with subtle organic imperfection—**never photorealism, never painterly rendering, never glossy anime, and never vector-perfect corporate art**.
- **Bold Smooth Organic Black Outlines & Two-Arm Completeness**: Bold black ink contours (`4.2–5.8 px` outer silhouette, `2.2–3.2 px` interior creases/folds, `lineCap = 'round'`, `lineJoin = 'round'`) using smooth organic Bezier curves (`fillAndInk` / `drawCapsuleLimb` / `drawRoughInkShape`)—**never lineless flat shapes**. Every character rig (including chest-up busts) MUST render **both articulated arms and sculpted hands** (`open` thumb + 4 fingers, or `fist` thumb-over-knuckles gauntlet—never coin blobs or detached chest-sprouting sticks) and MUST strictly balance every `ctx.save()`/`ctx.restore()`.
- **Intentionally Simplified Anatomy, Expressive Cartoon Faces & Strong Readable Silhouettes**: Expressive simplified geometric costumes and environments with instant silhouette readability, warm cream-ivory/tan skin (`#F4DFC4` / `#E4C09A` + 1 clipped cel shadow), large expressive eyes with sclera/pupils/under-eye lines, and properly signed brows (`+s * tilt` for sorrowful `/ \`, `-s * tilt` for fierce `\ /`).
- **Controlled Grimdark / Muted Scene Palette + One Story-Specific Accent**: Moody gradient backdrops (such as deep crimson-oxblood `#2A0806 -> #45100C -> #160403` with subtle grain and rising embers—never flat dark oval clouds) paired with burnished gold (`#F5AE2E`) or crimson danger (`#C92A2A` / `#D62C24`).
- **Zero Clutter & Clean Screen**: **No watermark, no logo, no YouTube interface, no random readable text, no bulky bulleted dossier paragraphs, no continuous bottom karaoke subtitles when minimal callouts suffice.**
- **Minimal High-Impact Callout Typography, Curved Arrows & Zero Chapter Cards**: Every intentional on-screen title or key-fact callout MUST use:
  - **Proper Font**: Genre-matched editorial typography (`Cinzel 900`, `UnifrakturMaguntia`, `Oswald`, `JetBrains Mono`—never generic default sans).
  - **Proper Font Color**: Warm cream/parchment (`#FCECC8` / `#F7F3EA`) accented with the **single story-specific accent color** (`#F5AE2E` / `#E88824` / `#C92A2A`) + crisp dark ink outline & drop shadow (`pillBg: null`).
  - **Proper Motion & Layout**: Stacked minimal editorial callouts (`drawReferenceCallout` advancing `curY` by `(nextLineSize) * 1.18` so mixed-size lines never overlap) + thin burnished-gold rule + **hand-drawn curved cream arrows (`drawCurvedArrow`)** pointing directly at the focal subject, plus 1–3 word minimal stat/date tags (`drawMinimalTag`) and visual icon cards (`drawVisualNodeCard`) so zero lore information is lost. **Do NOT insert black `CHAPTER II / III` intertitle cards** unless explicitly requested; transition seamlessly via visual cuts.

## Core Rules (Non-Negotiable)

1. **Unified 3-Pillar Code Engine (Zero AI Raster Generation)**:
   - **Never use AI pixel/raster image generators** (`image-generator` / Flux / Midjourney). Draw every world, prop, character, and infographic procedurally using rough hand-inked 2D vectors (`drawRoughInkShape`), articulated cutouts (`drawCutoutCharacter` with thick black outlines), Hybrid Three.js Toon+Outline architectural sets (`three_toon_helpers.js`), and precision motion-graphics primitives (`motion_graphics_lib.js`).
   - **One Canonical Runtime**: **HTML5 Canvas 2D (`lore_canvas_lib.js` + `motion_graphics_lib.js`) + Three.js Toon (`three_toon_helpers.js`) + Headless Chromium CDP (`render_canvas_mp4.mjs`) -> FFmpeg**.
2. **Thematic Lore Narrative & Visual Spine (No Rewind, No Watermarks)**:
   - **Act 0 — Flash-Forward Hook (`0:00–0:14`)**: Tight `1.0–3.0 s` cinematic lore-cartoon shots (action strike -> signature chest-up hero bust with minimal stacked `Cinzel 900` title + curved cream arrow -> low-angle silhouette).
   - **Transition — Seamless Visual Cut (No Rewind, No Chapter Cards)**: Pivot cleanly into age `0` / origin and across every act via visual cuts, smoke/ember transitions, or 2.5D camera angle shifts. Do **not** insert black `CHAPTER II / III` intertitle cards or `◀◀ REW` VHS glitches unless explicitly requested.
   - **Act 1 — Origin & Rapid Beat Progression**: Shift to youth/origin rig; vary framing constantly (`wide`, `medium`, `bust_closeup`, `split_panel`, `tactical_map`, `diagram`) every **`1.0–3.0 s` max**—never hold any shot or character stance static beyond `3.0 s`.
   - **Acts 2–N — Escalation & Callback Outro**: Alternating `1.0–3.0 s` thematic shots (both arms & hands visibly rendered on all characters, `1.0–1.8 s` fast montage cuts for rapid lists/escalations) + callback ending with `3.5–5 s` BGM breathing room. Keep frames **100% watermark-free**.
3. **Voiceover Is the Master Clock (Silent Mouths During Narration)**:
   - Extract exact word/pause timestamps (`scripts/analyze_voiceover.py`) and bind every prop vanish, stamp slam, shadow loom, camera move, kinetic word, and SFX to exact spoken onsets (`±30 ms`).
   - Keep character mouths **closed/expressive (`speaking: false`) during narrator-led voiceover**; enable `getMouthOpen()` lip-sync ONLY when a character visibly speaks on-screen dialogue.
4. **10 Motion Engineering Guarantees**:
   - Deterministic pure `renderFrame(t)` (no `Date.now()`, no `Math.random()`—use `seededRand()`).
   - Smooth `SWISS_EASE` / cubic / `springPop` easings on every camera move and entrance; never raw linear pops.
   - Stagger secondary elements (`3–6 frames` / `120–200 ms`).
   - Motion within the first `15 frames`; **never hold any constant shot/framing `> 3.0 s`** (`1.0–3.0 s` max per shot via `runShotTimeline`, changing framing/camera/character pose/position on every cut, plus continuous 2.5D multi-plane parallax, idle breathing `±2.5 px`, natural blinking `~3.7 s`, rising embers, and camera drift).
   - **Automated Pacing & Rig Checks**: Verify every shot block satisfies `dur <= 3.0 s` before rendering, and inspect preview contact sheets for two-arm completeness, clean curved hands/gauntlets, zero stacked-text overlaps, and proper brow tilt signs.
   - Multi-plane depth separation (`sky 0.1x`, `far 0.35x`, `mid 0.7x`, `char 1.0x`, `fg 1.35x`) + exponential-decay impact shake.
5. **Broadcast Audio & Visual QA Gates**: Mix voiceover (`0 dB`), SFX (`-8 to -15 dB`), and music bed (`-19 to -22 dB`) to **`-14.0 LUFS ± 0.5 LU`** and **`<= -1.0 dBTP`**. Always render preview contact sheets and inspect every beat before final MP4 encode.

## Reference Library (Load as Needed)

- [`references/style_and_motion_guide.md`](./references/style_and_motion_guide.md) — Skeletal puppet math (Chibi vs Adult 7.5-head rigs), muted palettes + single accent, rough ink linework, doorway light/shadow geometry, and transition specs.
- [`references/cutout_animation_craft.md`](./references/cutout_animation_craft.md) — Two-segment keyframed `POSES` / `EXPR` state machine (`poseAt`/`exprAt` smoothstep), clipped 1-tone matte `shade()`, `seed`-desynced micro-life, and `9:16` / `16:9` framing.
- [`references/scriptwriting_and_factual_rigor.md`](./references/scriptwriting_and_factual_rigor.md) — Historical & lore documentary script rigor (`130–160 WPM`, primary-source verification, zero invented dialogue/motives, clean read-aloud narration).
- [`references/storyboard_and_assets.md`](./references/storyboard_and_assets.md) — `character_bible.json`, `storyboard.json`, 15 procedural visual devices, and audio mix table.
- [`references/lemo_opuscar_motion_styles.md`](./references/lemo_opuscar_motion_styles.md) — Treatment-First directing, J/L cuts, 2.5D camera splines (`createCamera25D`), `SWISS_EASE`, Blueprint draw-on lines, Hologram HUD target locks, and readability formula.
- [`references/borninlore_analysis.md`](./references/borninlore_analysis.md) — Frame-by-frame pacing & shot-length reference.
- [`references/github_skills_patterns.md`](./references/github_skills_patterns.md) — Integrated 3-Pillar Animation & Directing Architecture.

## 3-Perspective Consistency & Reliability Standard

- **Viewer Lens**: Matches the rough cinematic lore-cartoon look (thick slightly irregular black outlines, flat matte colors, pale paper-white skin where appropriate, simplified geometric costumes/environments, controlled muted palette + one story-specific accent, subtle hand-made imperfection); zero photorealism/painterly/glossy anime/corporate vector art; zero watermarks/logos/YouTube UI; zero random readable text; every intentional text cue has proper font, proper color, and proper motion graphics; every sentence triggers a visible beat (`1.5–3.2 s`).
- **Video Editor Lens**: `analyze_voiceover.py` produces real `words.json` millisecond alignment; `loadWordClock()` / `wordTime()` drive cuts, stamps, and `drawKineticWordLine`; `speaking: false` during narrator-only voiceover (`getMouthOpen()` only for active on-screen dialogue); `sfx_and_mix.py` yields `-14.0 ± 0.5 LUFS` and `<= -1.0 dBTP` with J-cut `pre_lap` foley and `>= 2` dramatic near-silences.
- **Animator & Technical Director Lens**: Reuse `scripts/three_toon_helpers.js` (`createToonEngine`, `createWindowGobo`) for 3D Toon architectural sets when appropriate and `drawRoughInkShape` / `buildRoughInkPath` for rough hand-inked 2D characters & environments; zero bent-arm elbow pinches, zero off-frame stumps, zero scissor-crossing front walk cycles, and atomic MP4 rendering via `render_canvas_mp4.mjs`.

---

## Code-Driven Production Pipeline

### Stage 1: Intake, Reference Analysis & Timed Script
1. **Title, Mode & Target Duration** (`16:9` `1920x1080` or `9:16` Shorts).
2. **Script, Audio & Reference-Job Replacement Mode**:
   - **Title-Only Mode**: Research canonical lore or primary historical sources via `search_web` ([`references/scriptwriting_and_factual_rigor.md`](./references/scriptwriting_and_factual_rigor.md) — `130–160 WPM`, zero *"Welcome back"* filler).
   - **Script/Audio/Reference-Job Mode**: Use user-supplied script + voiceover + BGM verbatim. When replacing a sliding-image job, inspect its `script/`, `audio/`, `scene_timings.json`, and sample `images/` first to lock the exact muted palette, single accent, character silhouettes, and iconic props, then replace every sliding image with procedural animation matching that theme.

### Stage 2: Voiceover Analysis & Treatment-First Scene Plan
1. Run [`scripts/analyze_voiceover.py`](./scripts/analyze_voiceover.py) (`--audio ... --script script.txt --out data/words.json`).
2. Author **`TREATMENT.md`**, `character_bible.json`, and `storyboard.json` locking every beat (**`1.0–3.0 s` max per shot**, fast `1.0–2.0 s` montage beats) to audio timestamps, with varied camera angles (`wide`, `medium`, `bust_closeup`, `split`, `map`, `diagram`), `>= 2` silences, and J/L-cut `pre_lap` cues. Never schedule black Chapter Cards unless explicitly requested.
3. Run [`scripts/check_readability.mjs`](./scripts/check_readability.mjs) (`--storyboard storyboard.json`) to verify every title and label meets `hold >= max(1.8s, chars / 15 + 1.5s)`.

### Stage 3: Author Modular Rough Lore-Cartoon & Motion Graphics Code (`index.html` + `film.js`)
Scaffold from [`examples/html5_canvas_template/`](./examples/html5_canvas_template/index.html) and copy [`scripts/lore_canvas_lib.js`](./scripts/lore_canvas_lib.js), [`scripts/motion_graphics_lib.js`](./scripts/motion_graphics_lib.js), and (when using 3D Toon+Outline sets) [`scripts/three_toon_helpers.js`](./scripts/three_toon_helpers.js):
- Build custom character rigs (`character_rigs.js`) and environments using **`drawRoughInkShape` / `buildRoughInkPath`** and `drawCutoutCharacter` (`outlineWidth >= 3.5`, thick slightly irregular black outlines, flat matte colors, clipped 1-tone shadow, pale paper-white skin where appropriate, simplified geometric silhouettes, muted palette + one story accent).
- Drive 2-segment arms, elbows, and poses through smoothstep interpolation (`poseAt`/`exprAt`) with `seed`-desynced breathing/blinking and outward knee-lift walk cycles (zero scissor-crossing); keep `speaking: false` during narrator-only voiceover.
- Animate intentional text with **proper motion graphics, fonts & colors**: `Cinzel` / `UnifrakturMaguntia` / `Oswald` / `JetBrains Mono` in high-contrast matte cream/accent tones, using `drawClipRevealText` (`SWISS_EASE`), `drawLightSweepMask` metallic sheens, expanding rules, and `drawKineticWordLine` (`pillBg: null`) locked to `words.json`—zero watermarks, zero logos, zero random readable text.
- Expose `window.renderFrame(t)` as a pure deterministic function of `t` and set `window.READY = true`.

### Stage 4: Audio Mix (`-14 LUFS`) & Preview Contact-Sheet QA
1. Build `audio/final_mix.wav` with [`scripts/sfx_and_mix.py`](./scripts/sfx_and_mix.py) (`--duck-bgm --room-tone`).
2. Run fast `--preview` sweep before final encode:
   ```bash
   node /home/nirmal/.agents/skills/lore-skill/scripts/render_canvas_mp4.mjs \
     --dir /path/to/project --preview --samples 0,1,2,3,...
   ```
   Tile into `3x3` contact sheets via `ffmpeg`, inspect every beat via `read_file`, and fix any silhouette, elbow-pinch, framing, text-color, or motion flaw before final encode.

### Stage 5: Final Deterministic 1080p Render (Parallel Chunking) & Verification
For long-form documentaries, use [`scripts/render_chunk.mjs`](./scripts/render_chunk.mjs) (`--workers 4 --fast --startFrame ... --endFrame ...`) to render in parallel chunks, inspecting a contact sheet after each chunk before concatenating with `ffmpeg -f concat` into `output/final.mp4`. For short films, use [`scripts/render_canvas_mp4.mjs`](./scripts/render_canvas_mp4.mjs):
```bash
node /home/nirmal/.agents/skills/lore-skill/scripts/render_canvas_mp4.mjs \
  --dir /path/to/project --render --dur 31.8 --fps 24 \
  --audio /path/to/project/audio/final_mix.wav \
  --out /path/to/project/output/final.mp4
```
Verify with `ffprobe` (`1920x1080`, `24 fps`, `yuv420p`) and `ffmpeg loudnorm` (`-14.0 ± 0.5 LUFS`, `<= -1.0 dBTP`).
