# Storyboard Schema, Character Bible, Code-Driven Devices & Audio Spec

## 1. Character Bible (`character_bible.json`)

Define character proportions, palette tokens, and procedural prop geometries before writing `film.js`:

```json
{
  "subject": "Simon 'Ghost' Riley",
  "universe": "Call of Duty",
  "narrator_hook_question": "how do you think Ghost got it?",
  "stages": {
    "baby": { "proportion": "chibi", "hair": "#2E2018", "outfit": "#C9D6DF", "signature_props": ["skull_mask", "pistol", "dog_tags"] },
    "youth": { "proportion": "chibi_tall", "hair": "#2E2018", "outfit": "#32363E" },
    "adult": { "proportion": "cel_shaded", "armor": "#3A4638", "trim": "#1E2226", "scar": true, "mask": "skull_balaclava" }
  },
  "core_wound": "abusive father + Manchester terraced house",
  "chapters": [
    { "num": "I", "title": "The Boy in Manchester", "palette": "rainy_urban" },
    { "num": "II", "title": "The S.A.S.", "palette": "dossier" },
    { "num": "III", "title": "Buried Alive", "palette": "inferno" }
  ]
}
```

---

## 2. Procedural 2D Visual Device Catalog (100% Code-Drawn)

Alternate devices across shots (median shot `2.3–4.1 s`, never repeat the same layout 3 times in a row):

1. **`hero_title_card`**: Multi-plane parallax backdrop + articulated adult puppet (`drawAdultCelRig` breathing/blinking/walking) + uppercase serif name + `(that's you)` + gold rule.
2. **`action_beat`**: 2.5D parallax environment + articulated puppets (`walk`, `punch`, `aim`, `raise_claw`) + impact flash & damped camera shake.
3. **`rew_glitch`**: Multi-shot rapid reverse cut (`drawRewGlitch`) cycling backwards through previous scene callbacks with scrolling VHS bars + `◀◀ REW` + white flash dissolve.
4. **`storybook_open`**: 3D perspective open book `"from the archives of @borninlore"` with wax `B` seal on left, `"Prologue / you, age 0"` live-animated crib canvas portal on right zooming full-screen.
5. **`chibi_crib_gag`**: Vector nursery + crib rails + `drawChibiRig` + `"No X, No Y, Not even Z"` `drawDashedDisappearItem` with cyan dashed contours and radial burst ticks synced to spoken words.
6. **`door_shadow_loom`**: `drawDoorwayLightAndShadow` — hinged door skews open, trapezoidal light beam sweeps floor, feathered black silhouette scales `0.35x -> 1.35x` over trembling baby with sweat drop.
7. **`todo_strike_scroll`**: Unrolling parchment scroll + item icons + animated fiery orange brush strike-through + starburst sparks + propagating fracture cracks.
8. **`deal_contract`**: Scroll with line-by-line reveal + animated red marker ellipse circling key word + cursive signature path + slammed `NO REFUNDS` stamp.
9. **`dossier_desk`**: Overhead wood desk + `IMPERIAL ARCHIVE` / `PERSONNEL RECORD` card + animated red marker underline + redaction bars + slammed red stamp (`DECEASED`, `UNRECORDED`, `FAILED`) + pinned yellow sticky note.
10. **`corkboard_evidence`**: Corkboard (`THINGS TO REMEMBER`) with taped vector polaroids, red pushpins, and progressive red string connecting clues.
11. **`vector_map_heist`**: Clean vector geography + progressive dashed red route lines + pulsing pins + animated stacked chips / launching jetpack + red `X` marker cross-out strokes.
12. **`perspective_street`**: Symmetrical 1-point perspective vector street (repeating brick townhouses, numbered doors, wet asphalt reflections, diagonal rain, character nameplate card).
13. **`chapter_card`**: Pure black frame + drifting ember particles + centered gold `CHAPTER N` + display serif title (`1.8–2.4 s`).
14. **`flashback_overlay` / `split_mirror`**: Translucent sepia memory vector scene behind sharp foreground character, or 50/50 vertical split (`THEN | NOW`, `YOU | YOUR FATHER`).
15. **`poll_outro`**: Final moral reflection + dark frosted interactive comment-poll card (`"Which character should be born next?"`).

---

## 3. Multi-Framework Authoring Parity

All scenes follow one pure contract `renderFrame(t)` so the same design runs across:
- **HTML5 Canvas + Hybrid Three.js 3D Toon (`scripts/lore_canvas_lib.js` + `three_scenes.js` with `OutlineEffect` + `scripts/render_canvas_mp4.mjs`)**: Runs offline, composites 3D cel-shaded rooms/desks/cribs with `words.json`-driven lip-synced comic/chibi rigs, instant browser scrubbing (`index.html`).
- **Remotion (`useCurrentFrame() / fps`)**: Translate each `drawScene(ctx, t)` into React `<svg>`/`<canvas>` components using `spring()` and `<Sequence>`.
- **Motion Canvas**: Translate `drawChibiRig` / `drawAdultCelRig` into `@motion-canvas/2d` `Node` hierarchies (`Rect`, `Circle`, `Spline`, `Line`) with generator `yield*` tweens.
- **Linnea (`film.js` + `.rppet`)**: Wrap every character and prop inside `el()` / `KE.puppet` so the user can also interactively move/retime layers in the Linnea UI.
- **Python PyCairo (`scripts/lore_primitives.py`)**: For pure Python/PangoCairo vector rendering piped directly to `ffmpeg`.

---

## 4. Audio Mixing & SFX Spec

Reference levels relative to `0 dB` normalized voiceover (`audio/final_mix.wav` normalized to **`-14.0 LUFS`**, **`<= -1.0 dBTP`**):

| Role | Cues | Level vs VO | Placement Rule |
|---|---|---|---|
| **Voiceover** | Second-person narration | `0 dB` (ref) | Normalized first (`-16 LUFS` stem) |
| **UI / Pop** | Dashed gag vanish, speech bubble, callout | `-14 dB` | Exact word onset (`±30 ms`) |
| **Paper / Marker** | Dossier, red underline, map route, red `X` | `-14 dB` | Exact stroke/entry onset |
| **Impact / Stamp** | Stamp slam, door hit, punch | `-8 dB` | Exact impact frame + camera shake |
| **Rewind / Chapter** | `◀◀ REW` screech, Chapter Card boom, whoosh | `-10 to -12 dB` | Pre-lapped `150–250 ms` into transition |
| **Music Bed** | Chapter-matched ambient pad/score | `-19 to -22 dB` | Continuous under voice; swells during Chapter Cards |
