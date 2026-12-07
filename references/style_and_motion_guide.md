# Style, Character & Motion Engineering Guide

## 1. Visual Identity & Dual-Scale Art System

`@Borninlore` achieves high emotional range by pairing **approachable cute childhood visuals** with **gritty cel-shaded adult drama** in one cohesive ink-outlined world.

### A. Chibi Stage (Ages 0–12 / Innocence & Origin)
- **Proportions**: Head height = `38–45%` of total character height; stubby rounded torso and limbs; minimal neck.
- **Linework**: Uniform bold dark charcoal/black outline (`3–4 px` at `1080p`), rounded caps and joins (`LINE_CAP_ROUND`, `LINE_JOIN_ROUND`).
- **Facial Rig**: Large dark oval eyes with tiny white specular catchlights (`1–2` dots); thick expressive curved eyebrows (flip from neutral arc to steep `V` for anger); simple curve/oval mouth states (`smile`, `o_shock`, `wavy_nervous`, `frown`, `talk_open`).
- **Visual Emotes**: Red comic anger vein (`💢`) pulsing at `1.0 -> 1.15`, blue sweat drop sliding down temple, floating `?` or `...` bubble.

### B. Cel-Shaded Adult Stage (Teen–Adult / Conflict & Legacy)
- **Proportions & Comic Anatomy**: Realistic comic/Archer-inspired anatomy (`~7.5` heads tall); structured jawlines, sculpted cheekbone polygons, brow furrows, chin-cast neck shadows + sternocleidomastoid creases, anatomical ear folds, and textured multi-strand hair.
- **Shading**: Flat base fill + **1 hard-edged cel shadow plane** (darker multiply tone ~25% darker) + **optional crisp outer rim-light edge** (`#FFB36B` warm fire rim, `#A855F7` studio neon rim, or `#8ECAE6` moonlight rim) hugging strictly the outer contour.
- **Linework**: Thick, slightly irregular hand-drawn black ink contours (`3.5–5.0 px` outer silhouette with subtle deterministic wobble via `drawRoughInkShape`, `1.5–2.5 px` interior creases/folds)—never sterile corporate vector lines and never lineless corporate shapes.
- **Matte Palette & Skin**: Flat matte base fills + 1 clipped hard-edged shadow tone; pale paper-white skin where appropriate; controlled muted scene palette with one story-specific accent.
- **Articulated Hands, Props & Action States**: Never draw floating sticks or detached hand blobs. Mount desk mics on 3-joint scissor boom arms (desk clamp, springs, shock mount, pop filter, coiled XLR cable); wrap held props (cups, helmets, phones, weapons) in sculpted fingers + thumb; drive articulated shoulder -> elbow -> forearm -> hand chains through beat-specific states (`talking` with `words.json` lip-sync, `editing` typing on glowing keyboard + mouse with live NLE timeline, `walking`, `fighting`, `recoiling`, `fake_smile`).

### C. Rough 2D Multi-Plane Sets & Optional Hybrid Toon Environments (`OutlineEffect`)
- Build foreground/midground geometry in HTML5 Canvas 2D with `drawRoughInkShape` / `buildRoughInkPath` (`lore_canvas_lib.js`) for authentic hand-made imperfection, flat matte colors, and thick slightly irregular black outlines; optionally pair with `three_toon_helpers.js` (`MeshToonMaterial` + `OutlineEffect` bold dark outlines) for perspective architecture/desks/props while preserving muted matte palettes + single focal accent.

---

## 2. Dynamic Era & Mood Color Palettes

Never use a flat `#000000` or sterile `#FFFFFF` canvas for live scenes (except pure-black Chapter Cards). Always build an atmospheric gradient + subtle vignette + grain.

| Era / Mood | Sky / Backdrop | Midground Surface | Accent / Rim | Text / Badge Ink |
|---|---|---|---|---|
| **Warm Suburban / Origin** | `#F29F67` -> `#5E3856` | `#C78A5B` / `#4D6B4A` | `#FFD166` (sun/gold) | `#141418` / `#F8F5EE` |
| **Nocturnal / Nursery / Threat** | `#0F1626` -> `#1E2B45` | `#2B3548` / `#5C4033` | `#F6C86E` (lamp/door light) | `#F4F1EA` |
| **Rainy Urban / Grit** | `#3B424C` -> `#596470` | `#8F4734` (brick) / `#2B2E34` | `#E07A5F` / `#D63A2F` | `#F8F7F4` |
| **Crimson-Gold Grimdark (Reference Theme)** | `#2A0806 -> #45100C -> #160403` | `#3A1510 / #200A07` | `#F5AE2E` (burnished gold) / `#E8621E` (embers) | `#FCECC8` (warm cream) |
| **Dossier / Desk / Parchment** | `#3A2416` -> `#1E120A` (wood) | `#F4ECDD` / `#E5D8BE` (paper) | `#C92A2A` (red ink/stamp) | `#1A1A1E` |
| **Snow / Somber Epilogue** | `#5A7082` -> `#9CB2C2` | `#DCE5EC` / `#3E4A54` | `#C0392B` (blood/badge) | `#14181F` |

---

## 3. Typography Hierarchy (16:9 `1920x1080` Scale)

Prefer installed editorial slab/serif (`C059`, `DejaVu Serif`, `Caladea`), gothic display (`MathJax_Fraktur` for dramatic chapter titles), condensed/clean sans (`Carlito`, `Liberation Sans`), and typewriter mono (`DejaVu Sans Mono`, `Liberation Mono`).

| Element | Font Style | Size (`1080p`) | Styling |
|---|---|---|---|
| **Hero Title** (`THE DOOM SLAYER`) | Bold `C059` / Serif Uppercase (`letterSpacing 4px`) | `72–84 px` | White `#FFFFFF` with `6px` dark outline + drop shadow, glowing gold horizontal rule underneath |
| **Subtitle Tag** (`(that's you)`) | Italic Serif | `28–32 px` | Warm cream `#FFF8E8` with dark stroke, centered clearly below gold rule (`y + 60`) |
| **Chapter Numeral** (`CHAPTER I`) | Tracked Serif Uppercase (`letterSpacing 11px`) | `26–30 px` | Muted bronze/gold `#C3A880`, wide letter spacing |
| **Chapter Title** (`The Hospital`) | Gothic / Display Serif (`UnifrakturMaguntia` or `Cinzel`) | `84–98 px` | Warm cream `#F8EEDA` (clean, no default watermark/seal) |
| **Kinetic Word Line** | `Cinzel` / `Oswald` / `JetBrains Mono` | `24–38 px` | `drawKineticWordLine` (`pillBg: null`), ink stroke + word-locked accent highlight |
| **Date / Location Stamp** (`1993`, `2026`) | Bold `C059` Display Serif | `72–86 px` | Top-left warm cream `#F4EBDC` fill with heavy `12–14 px` `#0E0C0A` stroke |
| **Source / Era Pill** (`• DOOM (1993)`) | Mono / SemiBold Sans | `20–24 px` | Dark translucent pill `rgba(14,16,20,0.78)`, `1px` border, bottom-left or top-right |
| **Callout Arrow Label** (`THE CRUCIBLE`) | Condensed Bold Sans Uppercase | `26–32 px` | Pure white with crisp dark outline/shadow + curved `2.5px` white arrow |
| **Speech / Name Pill** (`MUM`, `"Shhh."`) | Bold Sans / Comic Sans | `22–28 px` | Off-white `#F9F7F1` rounded pill, `2.5px` dark ink border `#141418`, triangular pointer tail |
| **Document / Stamp** (`DECEASED`, `ROBBED`) | Heavy Stencil / Slab | `54–78 px` | Crimson `#C92A2A` (`alpha 0.88`), rotated `-8° to -15°`, double border box |

---

## 4. The 10 Non-Negotiable Motion Engineering Rules

Synthesized from `@Borninlore` frame timing + `remotion-dev/skills` + `claude-remotion-skill`:

1. **Deterministic Pure Function of `t`**: `render_frame(t)` must compute every position, scale, alpha, particle, and blink purely from `t` (never mutating global frame counters or unseeded `random()`).
2. **No Dead Linear Entrances**: Use spring overshoot (`0.82 -> 1.04 -> 1.00`) for stamps/badges/bubbles, and `easeOutCubic` / `easeOutExpo` for slides and camera glides.
3. **Staggered Choreography (`3–6 frames`)**: Never pop a character, its nameplate, and a prop on the exact same frame—offset secondary UI by `120–200 ms`.
4. **Multi-Property Entrances**: Combine `scale + y-translate + opacity` (e.g., `y + 20px -> y`, `alpha 0 -> 1`, `scale 0.88 -> 1.0`).
5. **Motion in the First 15 Frames**: Frame `0.0–0.5 s` must already have camera drift, character breathing, ember float, or title reveal moving.
6. **Zero Dead Stillness (`<= 1.5 s`)**: Every shot keeps at least two layers alive:
   - Camera micro-push (`1.00 -> 1.05` over shot duration) or lateral pan (`dx = ±28 px`).
   - 2.5D Parallax multiplier: Sky `0.15x`, Far buildings `0.4x`, Midground props `0.8x`, Foreground character `1.0x`, Foreground grass/railing `1.35x`.
   - Puppet life: chest breathing sine (`±3 px`, `0.45 Hz`), natural blink (`140 ms` close-open every `3.2–4.4 s`), walk vertical bob (`abs(sin(phase)) * 8 px`).
7. **Word-Locked Prop & Stamp Triggers**: The `"No X, No Y, Not even Z"` dashed-outline pop, stamp slam, and speech bubble appearance happen within `±30 ms` of the exact spoken word onset.
8. **Physical Impact Shake**: Door slams, gunshots, punches, and red stamps trigger a damped sinusoidal camera shake (`±8–14 px` decaying exponentially over `0.25–0.35 s`).
9. **Hard Cuts & Atmospheric Pivots on Phrase Starts**: Standard scene changes cut cleanly on sentence/phrase boundaries (`0 ms`); pivot into origins via atmospheric shadow/smoke dissolves, 2.5D vertical cranes, or fade-to-black Chapter Cards (`1.8–2.4 s`). Only use `◀◀ REW` VHS glitches (`0.8–1.0 s`) when explicitly crafting a retro VHS/creator bio.
10. **Visual Verification Before Final Render**: Always inspect contact sheets of every scene beat before encoding the full video, confirming zero watermarks, zero clunky pill boxes, and silent character mouths during narrator-only voiceover (`getMouthOpen()` only for active on-screen dialogue).
11. **Zero-Crossing Front/3-Quarter Limb Kinematics**: In front or 3/4 walk cycles, limbs MUST NEVER swing symmetrically with `side * Math.sin(ph)` (which scissor-crosses legs/arms across the centerline every half-cycle!). Keep leg & hanging arm rest angles strictly outward (`theta = -side * outwardRad` where `outwardRad >= 0.04`) and animate stride using **alternating vertical knee/foot lift (`dy = -max(0, side*sin(ph)) * 18`, slight `scaleY` foreshortening), subtle hip sway (`±3–4 px`), and outward arm pump**.
12. **Loop-Engineered 2.5D Framing, Brow Sign & Seamless Shapes**:
   - **Brow Tilt Sign & Crib/Military Chibi States**: Because Canvas `y` points down, left-eye (`side = -1`) angry inner-down tilt requires `ctx.rotate(-side * tilt)`. Support `smug`, `yawn`, `pose: 'point'` animated jab, `pose: 'crib'` (solid toddler onesie + over-rail forearms gripping top crib bar, no adult belt or lower-leg peek), and `hairStyle: 'shaved' | 'buzz'` (`steam` multi-lobe puffs + `hatPop` campaign hat for comedic drill rage).
   - **Scene-Filling Scale, Camo/BDU & Outer Rim Alignment**: Scale nursery crib (`~3.05x` chibi inside wide honey-oak vertical-slat crib with pale-blue mattress), outdoor character confrontations (`~2.2–2.4x` with diagonal back-right cast shadows), and chest-up chibi-to-adult match cuts (`~5.85x` adult bust over dusk ridge). Adult cel rigs (`drawAdultCelRig`) use anatomical flattened ear ellipses, jagged buzz-cut crown, tucked upper-arm sockets, subtle weathered cheek nicks (never slicing eyes/hair), and `rimColor` hugging ONLY the outer jawline edge below `-18` (never inside forehead/hair); reserve Imperial chest crests strictly for heroic plate (`armorStyle: 'pauldron'`), using clean mottled camo blotches + shoulder mic + chest placket for `tactical`/`camo` variants.
   - **3/4 Perspective Desk, Silhouette Duels & Seamless Shapes**: Render desk dossiers (`drawMilitaryFileDesk`) on a 3/4 perspective mahogany desk with warm directional golden spotlight wash across ruled dossier sheets, silver paperclip, and twin staggered dog tags on a beaded ball-chain; keep silhouette duelists solid atmospheric dark shapes with subtle horizon-facing edge highlights + central starburst impact flares rather than neon wireframe strokes; draw cel-outlined smoke clouds and puffy sky clouds via combined path strokes before fill.
13. **Max 3.0s Pacing, Two-Arm Completeness & Minimal Stacked Callouts**:
    - **1.0s–3.0s Hard Shot Ceiling**: Every shot MUST change framing, camera angle, character position/pose, or visual scene at least every `3.0 s` (`1.0–2.0 s` for fast lists/montages). Enforce via `runShotTimeline` and verify `max(b - a) <= 3.0 s` across all parts before rendering.
    - **Zero Chapter Cards & Minimal Stacked Callouts**: Omit black `CHAPTER II / III` intertitle screens unless explicitly requested. Prefer bold stacked serif callouts (`drawReferenceCallout` advancing `curY` by `(nextLineSize) * 1.18` to prevent vertical overlap) + gold hairline rule + hand-drawn curved cream arrows (`drawCurvedArrow`) over bottom karaoke subtitles or wordy bulleted dossiers.
    - **Two-Arm Rig Completeness & Smooth Organic Hands**: Even in tight chest-up busts (`drawEmperorBust`), render **both arms** emerging cleanly from beneath both pauldrons (never a single-armed torso or chest-sprouting stick), use sculpted fingers/gauntlets (`drawOrganicHand` with balanced single `ctx.save()`/`ctx.restore()`), avoid flat oval cloud shapes on gradient backdrops, and verify `+s * tilt` = sorrowful `/ \` vs `-s * tilt` = fierce `\ /`.

---

## 5. Signature Transition & Visual Device Specs

- **`◀◀ REW` VHS Cutback (`0.85 s`)**:
  - Desaturate/tint frame slightly cool; overlay 4–6 horizontal white/translucent tracking bars (`height 6–28 px`) scrolling vertically; jitter frame `x` by `±10 px` on a stepped `12 fps` clock; render `◀◀ REW` badge in top-left/top-right; layer tape-rewind screech SFX.
- **Dashed-Outline Disappearing Gag**:
  - Draw item in full color inside thought bubble or over character; on target word `t_w`, flash a cyan-white (`#7CE8FF`) dashed contour (`dash=[8, 6]`), shrink/pop fill opacity `1 -> 0` over `120 ms` with `pop.wav`, leaving the empty dashed outline (or fading it out `0.5 s` later).
- **Animated Stamp Slam (`0.14 s`)**:
  - Scale `2.4 -> 0.96 -> 1.00` (`easeOut`) over `110 ms`, rotate `-11°`, trigger `stamp_thud.wav` + `0.25 s` micro camera shake at exact impact frame (`t_hit`).
- **Sepia Memory Flashback**:
  - Render memory scene at `0.35` alpha with warm sepia tint (`#C8A878` multiply/overlay) + soft edge vignette behind the sharp full-color present-day foreground character.
