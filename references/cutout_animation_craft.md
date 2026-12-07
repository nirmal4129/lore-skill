# Cutout Puppet Kinematics, Overlay Grammar & Set Craft

Distilled from `growkaz-cutout-tales` into our dual JS (`lore_canvas_lib.js`) + Python PyCairo (`lore_primitives.py`) engines so every scene—whether gritty `@Borninlore` 2.5D/3D or warm cutout storybook—animates with expressive physical craft.

## 1. Two-Segment Keyframed Pose System (`POSES` & `poseAt`)

Never snap arm positions abruptly or leave a character locked in one stiff pose for an entire scene. Every articulated character arm has two segments (`shoulder angle a1 -> translate(upperLen) -> elbow angle a2`), interpolated smoothly over `0.45 s` via `smoothstep` (`poseAt(timeline, defaultPose, lt)`), with a `both_front` flag so crossed/thinking arms layer cleanly **in front of** the torso while resting back arms stay **behind** the torso:

| Pose | `ba1` (back shoulder) | `ba2` (back elbow) | `fa1` (front shoulder) | `fa2` (front elbow) | Layering |
|---|---|---|---|---|---|
| `idle` | `0.12` | `-0.12` | `-0.12` | `0.12` | standard |
| `hips` | `0.38` | `-1.25` | `-0.38` | `1.25` | standard |
| `cross` | `-0.25` | `-1.75` | `0.25` | `1.75` | `both_front` |
| `point` | `0.12` | `-0.12` | `-1.75` | `0.15` | standard |
| `shrug` | `0.90` | `-1.70` | `-0.90` | `1.70` | standard |
| `think` | `-0.25` | `-1.75` | `-0.35` | `2.75` | `both_front` |
| `wave` | `0.12` | `-0.12` | `-2.60` | `0.35` | standard |
| `up` | `2.60` | `-0.35` | `-2.60` | `0.35` | standard |
| `sad` | `0.05` | `-0.05` | `-0.05` | `0.05` | standard |
| `hold` | `0.12` | `-0.12` | `-0.55` | `1.60` | standard |
| `present` | `0.12` | `-0.12` | `-1.20` | `-0.30` | standard |

### Continuous `seed`-Desynchronized Micro-Life
In multi-character scenes, pass a distinct `seed` per puppet so characters never breathe or blink like clones:
- Chest breathing scale: `1 + Math.sin(t * 2.1 + seed * 1.7) * 0.012`
- Head vertical bob: `Math.sin(t * 2.1 + 0.6 + seed * 1.7) * 1.6 px`
- Slow head sway: `Math.sin(t * 0.9 + seed * 1.7) * 0.025 rad`
- Out-of-phase natural blink: `((t + seed * 1.37) % 3.6) < 0.13`
- Ground contact shadow: dark `rgba(0,0,0,0.22)` ellipse (`scaleY 0.16`) anchored at feet (`y`).

### Clipped 1-Tone Hard Shading (`shade`)
Every limb, torso, head, hat, and jacket uses a flat matte base fill + **one clipped hard-edged shadow tone** on the side away from the scene's light source, stroked with thick slightly irregular black ink `#121214` (`3.5–4.5 px` at `1080p`) for cohesive rough lore-cartoon readability.

## 2. Expressive Explainer Overlay Grammar

All overlays enter with `backOut(u, c = 2.2)` overshoot (`~0.28 s`), subtle organic tilt (`±0.03–0.08 rad`), and soft drop shadows:
1. **`drawTypewriterBubble`**: Speech or thought bubble dynamically anchored to the character's head (`head_y`), typing out characters progressively (`min(1.2s, 0.4 * dur)`), paired with soft `tick.wav` cadence and shrinking cleanly out at `t1`.
2. **`drawStarRating`**: White uppercase label + 5 gold stars popping in sequentially `0.12 s` apart (`ding.wav` on each star).
3. **`drawChecklistCard` (`qlist`)**: Cream parchment or dark chalkboard card with progressive items and popped `check` (green), `x` (red), or `q` (amber `?`) badges (`ding`/`tock`).
4. **`drawFlowComparison` (`flow`)**: Side-by-side cause/shift cards (`A -> B`) connected by an animated arrow + `bigword` punchline below.
5. **`drawAnimatedCounter`**: Spring-popping numeric/currency/subscriber counter (`$`, `subscribers`, etc.) paired with `coins.wav` or `tick.wav`.
6. **`drawVectorIcon` (`17` built-in icons)**: `money`, `bag`, `house`, `heart`, `shield`, `clock`, `trophy`, `scale`, `bill`, `warning`, `phone`, `briefcase`, `gear`, `book`, `lock`, `handshake`, `question` — gently floating (`sin(t*2 + x) * 4px`).

## 3. Aspect Ratio & Framing (`16:9` vs `9:16` Shorts)
- **Landscape (`16:9`, `1920x1080`, `24 fps`)**: Standard YouTube long-form & 60s essays; character feet around `y = 1035` (`scale 1.2–1.45`), overlays flanking left/right.
- **Vertical Shorts (`9:16`, `1080x1920`, `24/30 fps`)**: Re-frame character centered around `60%` height (`y ≈ 1280`), place title/tags/bubbles cleanly in upper `20–38%` and lower captions in `72–82%` safe zone (avoiding TikTok/Reels/Shorts bottom UI).

## 4. Subtle Room Tone & Pre-Lapped Foley
- Pre-lap scene transition `whoosh` by `-150 ms` before hard cuts or `0.3–0.4s` fade-through-black transitions.
- Layer a quiet room-tone / wind bed (`--room-tone` in `sfx_and_mix.py`) underneath dry voiceovers so silence gaps never feel artificially dead.
