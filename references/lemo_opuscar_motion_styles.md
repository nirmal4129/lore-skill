# Motion Graphics, Directing & Style Presets (`lemo-opuscar` Patterns)

Adapted from [`lemomo-ai/lemo-opuscar`](https://github.com/lemomo-ai/lemo-opuscar) (`DIRECTOR.md`, `TECHNIQUE.md`, `core/lib.js`, `core/post/crt.js`, and its modular `styles/*/STYLE.md` engines). Use these patterns alongside `@Borninlore` character rigs to turn explainer beats, stats, flashbacks, and title cards into cinema-grade motion graphics.

## 1. Directing Workflow: Treatment First & Sound-Led Editing

Before coding `film.js` or drawing assets, write `TREATMENT.md` (short Markdown spec inside the project folder):
1. **3 Candidate Structures + Choice**: Compare three narrative hooks/arcs (e.g., *flash-forward rewind*, *before/after contrast*, *countdown progression*) and pick one.
2. **Benchmark (Grammar Only)**: Pick 1–2 visual/motion references (`What to learn` vs `What never to copy`).
3. **One Subject, One Goal, One Turn + Hook in `<= 3s` + Echo Ending**: The climax transforms the opening motif; end echoes the start.
4. **One Signature Native Move**: Choose one medium-specific visual turn (a `◀◀ REW` CRT collapse, a blueprint fold/extrusion, a Swiss grid re-flow, or a target-lock scramble reveal) for the story peak.
5. **Shot List & Cue Map**:
   - At least **4 distinct camera moves** across the short (`push-in`, `whip-pan`, `2.5D crane/parallax`, `locked reaction ECU`, `dolly track`, `pull-back scale reveal`) — every camera move expresses meaning.
   - Lock major visual entrances (`snapOnBeat`) to arrive **cleanly on the beat** (`dur = 0.20–0.30s` starting one eighth/beat early).
   - **Never constant speed**: alternate rapid beat cuts (`0.8–1.6s`) with held dramatic pauses (`3.5–5s`), including at least **two true audio silences / near-silences** right before key reveals.
   - **J-Cuts & L-Cuts (`>= 2` per film)**: Let the next scene's signature foley (`pre_lap` in `sfx_events.json`, `0.15–0.45s` early) pull the viewer across a cut (J-cut), or let a chord/SFX tail bleed past a visual cut (L-cut).

## 2. Motion Engineering Primitives (`scripts/motion_graphics_lib.js`)

| Feature Pack | Imported Symbols | When to Use |
|---|---|---|
| **Precision Easing & Beat Splines** | `SWISS_EASE`, `cubicBezier`, `snapOnBeat`, `steppedEase`, `snapTrack`, `springSettle`, `monotoneSpline` | Clean editorial snaps with zero floaty drift, stepped chart bars, multi-keyframe camera splines. |
| **On-Twos Stepping + Smooth Camera** | `steppedTime(t, 12)`, `beatSquash(t, bpm)` | Step character poses/FX at `12 fps` (`twos`) or `8 fps` (`threes`) for hand-animated punch while driving `camera` continuously at `24 fps`. |
| **2.5D Perspective Projection** | `createCamera25D({ x, y, zoom, rot })` | Unifies background/midground/foreground depth (`s = 1 / (1 / zoom - z)`) so HUD target locks and highlights never desync from camera moves. |
| **Swiss Editorial Grid & Knife Cut** | `drawHairlineGrid`, `drawClipRevealText`, `drawKnifeCut` | Crisp modern motion-graphics titles, timeline grids, mask-clipped baseline reveals (no cheap fade-ins), and midline deletion cuts. |
| **Blueprint Drafting & Callouts** | `truncatePolyline`, `strokeBlueprintLine`, `drawHatchRegion`, `drawDimensionLine` | Engineering specs, architectural/gear anatomy, historical maps, zoom-compensated outlines (`w * zoom^0.65`) with glowing pen nibs. |
| **Hologram HUD & Tech Keynotes** | `drawTargetLock`, `drawHudCallout`, `drawScrambleStat`, `drawLightSweepMask` | `45° -> 0°` tightening reticles, elbow leaders onto translucent dark plates, jitter-free monospace rolling digits, diagonal sheen sweeps. |
| **True 30° Isometric Stage** | `IsoStage` (`box`, `proj`, `flush`) | Painter-sorted isometric rooms, desk clusters, servers, and 3-tone shaded infographic blocks. |
| **Lineless Characters, Words, Pixels & Envs** | `fillTwoToneShape`, `drawKineticWordLine`, `drawWordFlashStamp`, `drawPixelSprite`, `drawPixelBurst`, `drawHaloBackdrop`, `drawParallaxParticles`, `drawFourPointSparkle` | Zero-stroke two-tone character limbs/faces (`twoTone`), whisper-timed kinetic word reveals & rapid word flash cards, 8-bit `living-screencast` pixel badges/confetti bursts, hard-ring screen-printed halos, and drifting geometric dust particles. |

## 3. Style Invariants Cheat Sheet (Mix Without Clashing)

- **Swiss Motion Graphics**: Strictly flat surfaces, one saturated signal hue (`#E30613` or `#FF5A00`), zero gradients/shadows, `SWISS_EASE` snaps only, clip-reveals (`drawClipRevealText`), overdraw adjacent bars `+1px` to prevent diagonal subpixel hairlines.
- **Blueprint**: White lines on uneven Prussian blue (`#18336B`–`#2A58A6`), strict drafting order (`centerlines -> outlines -> hatching -> dimensions -> labels`), one red stamp ink reserved only for the verdict.
- **Sci-Fi Hologram HUD / Dark Tech Keynote**: Near-black base + hairline `48px` grid + one brand accent (`#B7F34A` / `#5BE7FF`) reserved strictly for locked numbers/protagonist focus + translucent backing plates behind every text block so lines never slice typography.
- **80s Cel Anime & CRT Flashback (`scripts/post_crt.js`)**: Colored ink outlines (dark warm brown/purple, never pure `#000`), hard shadow crescents, characters on `12/8 fps` + camera on `24 fps`, subtle `createCRTPost` scanlines/chroma bleed + `power` collapse or `track` tear bars for retro TV/monitor/rewind beats.
- **1930s Rubber Hose**: Constant screen-space ink thickness regardless of zoom, equal-width noodle bends, world objects subtly squashing with `beatSquash(t, bpm)` on beat, freeze completely during music stops.

## 4. Mandatory Readability & Audio QA Gates

- **Readability Formula (`scripts/check_readability.mjs`)**: Every on-screen title, stat callout, and bubble stays fully legible for at least:
  $$\text{hold} \ge \max(1.8\text{ s},\; \frac{\text{CJK chars}}{4.5} + \frac{\text{Latin non-space chars}}{15} + 1.5\text{ s})$$
- **Never Bake Heavy Grain in JS**: Animated Canvas grain hurts x264 compression and doubles render time; apply subtle grain in FFmpeg only when appropriate (zero grain on clean vector/Swiss styles).
- **BGM & Foley Balance (`scripts/sfx_and_mix.py`)**: Pass `--duck-bgm` when mixing music so `sidechaincompress` cleanly ducks music under VO & punchy foley while holding `-14.0 LUFS ± 0.5`.
