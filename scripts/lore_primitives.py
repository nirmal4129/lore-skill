"""Deterministic PyCairo/PangoCairo motion primitives for Borninlore-style character lore documentaries."""

import math
import cairo
import gi

gi.require_version("Pango", "1.0")
gi.require_version("PangoCairo", "1.0")
from gi.repository import Pango, PangoCairo  # noqa: E402

PALETTES = {
    "suburban": {
        "sky_top": (0.37, 0.22, 0.34),
        "sky_bot": (0.95, 0.62, 0.40),
        "ground": (0.30, 0.42, 0.29),
        "accent": (1.00, 0.82, 0.40),
        "ink": (0.08, 0.08, 0.10),
    },
    "nocturnal": {
        "sky_top": (0.06, 0.09, 0.15),
        "sky_bot": (0.12, 0.17, 0.27),
        "ground": (0.17, 0.21, 0.28),
        "accent": (0.96, 0.78, 0.43),
        "ink": (0.96, 0.95, 0.92),
    },
    "rainy_urban": {
        "sky_top": (0.23, 0.26, 0.30),
        "sky_bot": (0.35, 0.39, 0.44),
        "ground": (0.17, 0.18, 0.20),
        "accent": (0.84, 0.23, 0.18),
        "ink": (0.97, 0.97, 0.96),
    },
    "inferno": {
        "sky_top": (0.17, 0.04, 0.03),
        "sky_bot": (0.72, 0.20, 0.08),
        "ground": (0.11, 0.07, 0.06),
        "accent": (1.00, 0.62, 0.11),
        "ink": (1.00, 0.96, 0.90),
    },
    "dossier": {
        "sky_top": (0.23, 0.14, 0.09),
        "sky_bot": (0.12, 0.07, 0.04),
        "ground": (0.96, 0.93, 0.87),
        "accent": (0.79, 0.16, 0.16),
        "ink": (0.10, 0.10, 0.12),
    },
    "snow": {
        "sky_top": (0.35, 0.44, 0.51),
        "sky_bot": (0.61, 0.70, 0.76),
        "ground": (0.86, 0.90, 0.93),
        "accent": (0.75, 0.22, 0.17),
        "ink": (0.08, 0.09, 0.12),
    },
}


def clamp01(x: float) -> float:
    return max(0.0, min(1.0, x))


def ease_out(t: float) -> float:
    t = clamp01(t)
    return 1.0 - (1.0 - t) ** 3


def ease_in_out(t: float) -> float:
    t = clamp01(t)
    return t * t * (3.0 - 2.0 * t)


def spring_pop(t: float, start_scale: float = 0.82, peak: float = 1.05) -> tuple[float, float]:
    """Return (scale, alpha) with crisp overshoot spring over normalized t in [0, 1]."""
    t = clamp01(t)
    if t < 0.65:
        u = ease_out(t / 0.65)
        scale = start_scale + (peak - start_scale) * u
    else:
        u = ease_in_out((t - 0.65) / 0.35)
        scale = peak + (1.0 - peak) * u
    return scale, clamp01(t / 0.40)


def seeded_rand(seed: float) -> float:
    """Deterministic [0, 1) pseudo-random value pure of seed."""
    val = math.sin(seed * 127.1 + 311.7) * 43758.5453123
    return val - math.floor(val)


def rounded_rect(ctx: cairo.Context, x: float, y: float, w: float, h: float, r: float) -> None:
    r = min(r, w * 0.5, h * 0.5)
    ctx.new_path()
    ctx.arc(x + w - r, y + r, r, -math.pi / 2, 0)
    ctx.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    ctx.arc(x + r, y + h - r, r, math.pi / 2, math.pi)
    ctx.arc(x + r, y + r, r, math.pi, 3 * math.pi / 2)
    ctx.close_path()


def draw_text(
    ctx: cairo.Context,
    text: str,
    x: float,
    y: float,
    font: str = "Liberation Serif Bold 48",
    color: tuple[float, ...] = (1.0, 1.0, 1.0, 1.0),
    align: str = "left",
    max_width: int = -1,
    shadow: bool = True,
) -> tuple[float, float]:
    """Shape and draw UTF-8 text via PangoCairo. Returns (width, height)."""
    rgba = color if len(color) == 4 else (*color, 1.0)
    layout = PangoCairo.create_layout(ctx)
    layout.set_font_description(Pango.FontDescription(font))
    layout.set_text(text, -1)
    if max_width > 0:
        layout.set_width(int(max_width * Pango.SCALE))
        layout.set_wrap(Pango.WrapMode.WORD_CHAR)
    layout.set_alignment(
        Pango.Alignment.CENTER if align == "center" else Pango.Alignment.RIGHT if align == "right" else Pango.Alignment.LEFT
    )
    _, ext = layout.get_pixel_extents()
    tw, th = ext.width, ext.height
    dx = x - tw * 0.5 if (align == "center" and max_width <= 0) else (x - tw if (align == "right" and max_width <= 0) else x)

    if shadow:
        ctx.save()
        ctx.move_to(dx + 2.0, y + 2.5)
        ctx.set_source_rgba(0.0, 0.0, 0.0, 0.55 * rgba[3])
        PangoCairo.show_layout(ctx, layout)
        ctx.restore()

    ctx.save()
    ctx.move_to(dx, y)
    ctx.set_source_rgba(*rgba)
    PangoCairo.show_layout(ctx, layout)
    ctx.restore()
    return float(tw), float(th)


def apply_camera_parallax(
    ctx: cairo.Context,
    w: float,
    h: float,
    t: float,
    t0: float,
    t1: float,
    zoom_from: float = 1.0,
    zoom_to: float = 1.05,
    pan_x: tuple[float, float] = (0.0, 0.0),
    pan_y: tuple[float, float] = (0.0, 0.0),
    depth: float = 1.0,
    shake_times: list[float] | None = None,
    shake_amp: float = 10.0,
) -> None:
    """Apply smooth camera zoom, 2.5D parallax offset, and damped impact shake."""
    u = clamp01((t - t0) / max(0.01, t1 - t0))
    e = ease_in_out(u)
    z = 1.0 + ((zoom_from + (zoom_to - zoom_from) * e) - 1.0) * depth
    px = (pan_x[0] + (pan_x[1] - pan_x[0]) * e) * depth
    py = (pan_y[0] + (pan_y[1] - pan_y[0]) * e) * depth
    sx, sy = 0.0, 0.0
    if shake_times:
        for ts in shake_times:
            dt = t - ts
            if 0.0 <= dt < 0.35:
                decay = math.exp(-dt * 10.5) * shake_amp
                sx += math.sin(dt * 85.0) * decay
                sy += math.cos(dt * 68.0) * decay * 0.7
    ctx.translate(w * 0.5 + px + sx, h * 0.5 + py + sy)
    ctx.scale(z, z)
    ctx.translate(-w * 0.5, -h * 0.5)


def render_atmospheric_backdrop(
    ctx: cairo.Context,
    w: float,
    h: float,
    palette_name: str = "nocturnal",
    t: float = 0.0,
    embers: int = 18,
) -> None:
    """Draw multi-stop gradient sky, horizon vignette, and drifting dust/embers."""
    pal = PALETTES.get(palette_name, PALETTES["nocturnal"])
    grad = cairo.LinearGradient(0, 0, 0, h)
    grad.add_color_stop_rgb(0.0, *pal["sky_top"])
    grad.add_color_stop_rgb(1.0, *pal["sky_bot"])
    ctx.set_source(grad)
    ctx.rectangle(0, 0, w, h)
    ctx.fill()

    # Drifting atmospheric particles (deterministic)
    ar, ag, ab = pal["accent"]
    for i in range(embers):
        px = ((seeded_rand(i * 3.1) * w) + t * (12.0 + seeded_rand(i * 7.7) * 18.0)) % w
        py = ((seeded_rand(i * 5.3) * h) - t * (18.0 + seeded_rand(i * 9.1) * 26.0)) % h
        rad = 1.8 + seeded_rand(i * 2.4) * 3.2
        alpha = 0.22 + 0.30 * (0.5 + 0.5 * math.sin(t * 2.4 + i))
        ctx.set_source_rgba(ar, ag, ab, alpha)
        ctx.arc(px, py, rad, 0, math.tau)
        ctx.fill()

    # Radial edge vignette
    vig = cairo.RadialGradient(w * 0.5, h * 0.48, h * 0.22, w * 0.5, h * 0.5, w * 0.72)
    vig.add_color_stop_rgba(0.0, 0, 0, 0, 0.0)
    vig.add_color_stop_rgba(1.0, 0, 0, 0, 0.48)
    ctx.set_source(vig)
    ctx.rectangle(0, 0, w, h)
    ctx.fill()


def render_hero_title_card(
    ctx: cairo.Context,
    t: float,
    t_enter: float,
    name: str,
    subtitle: str = "(that's you)",
    x: float = 110.0,
    y: float = 410.0,
    max_w: float = 680.0,
) -> None:
    """Render Borninlore Act-0 title bar: uppercase serif + gold rule + italic '(that's you)'."""
    u = clamp01((t - t_enter) / 0.28)
    if u <= 0.0:
        return
    e = ease_out(u)
    slide_y = (1.0 - e) * 18.0

    ctx.save()
    ctx.translate(0, slide_y)
    # Dark translucent strip
    rounded_rect(ctx, x - 24, y - 16, max_w, 92, 6)
    ctx.set_source_rgba(0.06, 0.06, 0.08, 0.72 * e)
    ctx.fill()

    tw, th = draw_text(
        ctx,
        name.upper(),
        x,
        y,
        font="Linux Libertine Display O Bold 60",
        color=(1.0, 1.0, 1.0, e),
        align="left",
    )
    rule_w = max(tw, 280.0) * ease_out(clamp01((t - t_enter - 0.12) / 0.25))
    ctx.set_source_rgba(0.91, 0.72, 0.29, e)
    ctx.set_line_width(3.0)
    ctx.move_to(x, y + th + 10)
    ctx.line_to(x + rule_w, y + th + 10)
    ctx.stroke()

    sub_alpha = ease_out(clamp01((t - t_enter - 0.20) / 0.25))
    draw_text(
        ctx,
        subtitle,
        x + tw * 0.5,
        y + th + 20,
        font="Liberation Serif Italic 26",
        color=(0.95, 0.92, 0.84, sub_alpha),
        align="center",
    )
    ctx.restore()


def render_chapter_card(
    ctx: cairo.Context,
    w: float,
    h: float,
    t: float,
    t0: float,
    t1: float,
    chapter_label: str,
    title: str,
    watermark: str = "@borninlore",
) -> None:
    """Pure-black chapter intertitle with drifting embers and gold serif hierarchy."""
    dur = max(0.4, t1 - t0)
    local_t = t - t0
    fade_in = ease_out(clamp01(local_t / 0.35))
    fade_out = 1.0 - ease_in_out(clamp01((local_t - (dur - 0.35)) / 0.35))
    alpha = fade_in * fade_out

    ctx.set_source_rgb(0.02, 0.02, 0.03)
    ctx.rectangle(0, 0, w, h)
    ctx.fill()

    for i in range(14):
        px = ((seeded_rand(i * 4.7) * w) + local_t * 14.0) % w
        py = ((seeded_rand(i * 8.3) * h) - local_t * 20.0) % h
        ctx.set_source_rgba(0.85, 0.65, 0.35, 0.22 * alpha)
        ctx.arc(px, py, 2.2, 0, math.tau)
        ctx.fill()

    scale = 0.96 + 0.05 * ease_in_out(clamp01(local_t / dur))
    ctx.save()
    ctx.translate(w * 0.5, h * 0.5)
    ctx.scale(scale, scale)
    ctx.translate(-w * 0.5, -h * 0.5)

    draw_text(
        ctx,
        chapter_label.upper(),
        w * 0.5,
        h * 0.41,
        font="Liberation Serif 28",
        color=(0.78, 0.66, 0.42, alpha * 0.9),
        align="center",
        shadow=False,
    )
    draw_text(
        ctx,
        title,
        w * 0.5,
        h * 0.48,
        font="Linux Libertine Display O Bold 68",
        color=(0.95, 0.89, 0.76, alpha),
        align="center",
    )
    draw_text(
        ctx,
        watermark,
        w * 0.5,
        h * 0.59,
        font="Liberation Serif Italic 20",
        color=(0.65, 0.58, 0.50, alpha * 0.55),
        align="center",
        shadow=False,
    )
    ctx.restore()


def render_rew_glitch(
    ctx: cairo.Context,
    w: float,
    h: float,
    t: float,
    t0: float,
    t1: float,
) -> None:
    """Overlay Borninlore signature '<< REW' VHS tracking bars and horizontal scan jitter."""
    if not (t0 <= t <= t1):
        return
    step_t = math.floor(t * 14.0) / 14.0  # stepped glitch clock
    ctx.save()
    # Slight cool desaturation wash
    ctx.set_source_rgba(0.75, 0.82, 0.90, 0.16)
    ctx.rectangle(0, 0, w, h)
    ctx.fill()

    # Thin VHS scanlines
    ctx.set_source_rgba(0.0, 0.0, 0.0, 0.18)
    for y in range(0, int(h), 6):
        ctx.rectangle(0, y, w, 2)
    ctx.fill()

    # Sweeping white tracking glitch bands
    for i in range(5):
        band_y = ((seeded_rand(step_t * 3.7 + i) * 0.9 + 0.05) * h)
        band_h = 8.0 + seeded_rand(step_t * 7.1 + i) * 28.0
        ctx.set_source_rgba(1.0, 1.0, 1.0, 0.42)
        ctx.rectangle(0, band_y, w, band_h)
        ctx.fill()

    # '<< REW' corner badge
    draw_text(
        ctx,
        "◀◀ REW",
        56,
        46,
        font="DejaVu Sans Mono Bold 34",
        color=(1.0, 1.0, 1.0, 0.96),
        align="left",
    )
    ctx.restore()


def render_dashed_disappear_item(
    ctx: cairo.Context,
    cx: float,
    cy: float,
    size: float,
    t: float,
    t_vanish: float,
    draw_fn,
) -> None:
    """Draw a prop that flashes a dashed cyan outline and vanishes on exact word timestamp."""
    dt = t - t_vanish
    if dt < 0.0:
        draw_fn(ctx, cx, cy, size, alpha=1.0)
        return

    # Flash out over 120 ms, keep dashed cyan silhouette for 0.65 s then fade
    fill_alpha = max(0.0, 1.0 - dt / 0.12)
    if fill_alpha > 0.0:
        draw_fn(ctx, cx, cy, size, alpha=fill_alpha)

    outline_alpha = 1.0 if dt < 0.55 else max(0.0, 1.0 - (dt - 0.55) / 0.25)
    if outline_alpha > 0.0:
        ctx.save()
        ctx.set_source_rgba(0.49, 0.91, 1.0, outline_alpha)
        ctx.set_line_width(3.0)
        ctx.set_dash([8.0, 6.0], dt * 24.0)
        ctx.arc(cx, cy, size * 0.52, 0, math.tau)
        ctx.stroke()
        ctx.restore()


def render_callout_arrow(
    ctx: cairo.Context,
    text: str,
    tx: float,
    ty: float,
    ax: float,
    ay: float,
    t: float,
    t_enter: float,
    font: str = "Liberation Sans Bold 26",
) -> None:
    """Draw Borninlore-style uppercase label with curved white pointer arrow."""
    u = clamp01((t - t_enter) / 0.22)
    if u <= 0.0:
        return
    e = ease_out(u)
    align = "left" if tx >= ax else "right"
    draw_text(ctx, text.upper(), tx, ty - 16, font=font, color=(1.0, 1.0, 1.0, e), align=align)

    # Curved quadratic arrow from label toward target (ax, ay)
    sx = tx + (18 if align == "left" else -18)
    sy = ty + 20
    mx = (sx + ax) * 0.5
    my = max(sy, ay) + 28
    ctx.save()
    ctx.set_source_rgba(1.0, 1.0, 1.0, e)
    ctx.set_line_width(2.8)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.move_to(sx, sy)
    ex = sx + (ax - sx) * e
    ey = sy + (ay - sy) * e
    cx_ctrl = sx + (mx - sx) * e
    cy_ctrl = sy + (my - sy) * e
    ctx.curve_to(cx_ctrl, cy_ctrl, cx_ctrl, cy_ctrl, ex, ey)
    ctx.stroke()

    if e > 0.75:
        ang = math.atan2(ey - cy_ctrl, ex - cx_ctrl)
        ah = 11.0
        ctx.move_to(ex, ey)
        ctx.line_to(ex - ah * math.cos(ang - 0.45), ey - ah * math.sin(ang - 0.45))
        ctx.move_to(ex, ey)
        ctx.line_to(ex - ah * math.cos(ang + 0.45), ey - ah * math.sin(ang + 0.45))
        ctx.stroke()
    ctx.restore()


def render_speech_bubble(
    ctx: cairo.Context,
    text: str,
    cx: float,
    cy: float,
    t: float,
    t_enter: float,
    pointer_dx: float = 0.0,
    pointer_dy: float = 22.0,
) -> None:
    """Draw comic pill/speech bubble with dark ink border and spring-pop entrance."""
    u = clamp01((t - t_enter) / 0.16)
    if u <= 0.0:
        return
    scale, alpha = spring_pop(u, 0.80, 1.06)

    layout = PangoCairo.create_layout(ctx)
    layout.set_font_description(Pango.FontDescription("Liberation Sans Bold 24"))
    layout.set_text(text, -1)
    _, ext = layout.get_pixel_extents()
    bw = max(92.0, ext.width + 34.0)
    bh = max(46.0, ext.height + 22.0)

    ctx.save()
    ctx.translate(cx, cy)
    ctx.scale(scale, scale)

    rounded_rect(ctx, -bw * 0.5, -bh * 0.5, bw, bh, 14)
    ctx.set_source_rgba(0.98, 0.97, 0.95, alpha)
    ctx.fill_preserve()
    ctx.set_source_rgba(0.08, 0.08, 0.10, alpha)
    ctx.set_line_width(3.0)
    ctx.stroke()

    # Pointer triangle
    ctx.new_path()
    ctx.move_to(-8, bh * 0.5 - 2)
    ctx.line_to(pointer_dx, bh * 0.5 + pointer_dy)
    ctx.line_to(8, bh * 0.5 - 2)
    ctx.close_path()
    ctx.set_source_rgba(0.98, 0.97, 0.95, alpha)
    ctx.fill_preserve()
    ctx.set_source_rgba(0.08, 0.08, 0.10, alpha)
    ctx.stroke()

    draw_text(
        ctx,
        text,
        0,
        -ext.height * 0.5,
        font="Liberation Sans Bold 24",
        color=(0.08, 0.08, 0.10, alpha),
        align="center",
        shadow=False,
    )
    ctx.restore()


def render_stamp_badge(
    ctx: cairo.Context,
    label: str,
    cx: float,
    cy: float,
    t: float,
    t_hit: float,
    angle_deg: float = -11.0,
    color: tuple[float, float, float] = (0.79, 0.16, 0.16),
) -> None:
    """Slam an ink stamp onto a dossier/map/polaroid (2.5x -> 1.0x overshoot)."""
    u = clamp01((t - t_hit) / 0.12)
    if u <= 0.0:
        return
    scale = 2.4 - (2.4 - 0.96) * ease_out(u) if u < 0.75 else 0.96 + 0.04 * ease_in_out((u - 0.75) / 0.25)
    alpha = clamp01(u / 0.35) * 0.90

    layout = PangoCairo.create_layout(ctx)
    layout.set_font_description(Pango.FontDescription("Liberation Sans Bold 52"))
    layout.set_text(label.upper(), -1)
    _, ext = layout.get_pixel_extents()
    bw, bh = ext.width + 44, ext.height + 24

    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(math.radians(angle_deg))
    ctx.scale(scale, scale)

    rounded_rect(ctx, -bw * 0.5, -bh * 0.5, bw, bh, 8)
    ctx.set_source_rgba(*color, alpha * 0.12)
    ctx.fill_preserve()
    ctx.set_source_rgba(*color, alpha)
    ctx.set_line_width(5.0)
    ctx.stroke()

    draw_text(
        ctx,
        label.upper(),
        0,
        -ext.height * 0.5,
        font="Liberation Sans Bold 52",
        color=(*color, alpha),
        align="center",
        shadow=False,
    )
    ctx.restore()


def render_citation_pill(
    ctx: cairo.Context,
    text: str,
    x: float = 44.0,
    y: float = 1016.0,
    alpha: float = 0.92,
) -> None:
    """Draw subtle lower-left or top-right source/era citation tag (e.g. '• DOOM (1993)')."""
    layout = PangoCairo.create_layout(ctx)
    layout.set_font_description(Pango.FontDescription("DejaVu Sans Mono Bold 18"))
    layout.set_text(f"• {text}", -1)
    _, ext = layout.get_pixel_extents()
    pw, ph = ext.width + 26, ext.height + 14

    rounded_rect(ctx, x, y, pw, ph, 14)
    ctx.set_source_rgba(0.06, 0.07, 0.09, 0.78 * alpha)
    ctx.fill_preserve()
    ctx.set_source_rgba(1.0, 1.0, 1.0, 0.25 * alpha)
    ctx.set_line_width(1.2)
    ctx.stroke()
    draw_text(
        ctx,
        f"• {text}",
        x + 13,
        y + 7,
        font="DejaVu Sans Mono Bold 18",
        color=(0.94, 0.93, 0.90, alpha),
        shadow=False,
    )


def render_watermark(ctx: cairo.Context, w: float, handle: str = "@borninlore") -> None:
    """Subtle top-right channel watermark badge."""
    x = w - 210
    y = 30
    ctx.save()
    ctx.set_source_rgba(0.68, 0.16, 0.16, 0.45)
    ctx.arc(x, y + 12, 11, 0, math.tau)
    ctx.fill()
    draw_text(ctx, handle[1:2].upper(), x, y + 2, font="Liberation Serif Bold 13", color=(1, 1, 1, 0.65), align="center", shadow=False)
    draw_text(ctx, handle, x + 18, y, font="Liberation Serif Italic 20", color=(1, 1, 1, 0.45), align="left", shadow=False)
    ctx.restore()


def render_chibi_character(
    ctx: cairo.Context,
    cx: float,
    cy: float,
    scale: float = 1.0,
    t: float = 0.0,
    skin: tuple[float, float, float] = (0.87, 0.70, 0.56),
    outfit: tuple[float, float, float] = (0.55, 0.72, 0.56),
    hair: tuple[float, float, float] = (0.20, 0.14, 0.10),
    mood: str = "neutral",
    speaking: bool = False,
    anger_vein: bool = False,
    sweat: bool = False,
) -> None:
    """Draw a pure-vector Borninlore-style chibi character with breathing, blinking, and emotion rig."""
    breath = math.sin(t * 2.8) * 2.5
    blink_phase = t % 3.7
    eye_h = 0.15 if (3.52 <= blink_phase <= 3.66) else 1.0
    mouth_open = 0.5 + 0.5 * math.sin(t * 18.0) if speaking else 0.0

    ctx.save()
    ctx.translate(cx, cy + breath)
    ctx.scale(scale, scale)
    ink = (0.08, 0.08, 0.10)
    ctx.set_line_width(4.0)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)

    # Torso
    rounded_rect(ctx, -38, 35, 76, 84, 24)
    ctx.set_source_rgb(*outfit)
    ctx.fill_preserve()
    ctx.set_source_rgb(*ink)
    ctx.stroke()

    # Arms
    for side in (-1, 1):
        ctx.save()
        ctx.translate(side * 40, 48)
        ctx.rotate(side * (0.28 + math.sin(t * 2.8) * 0.04))
        rounded_rect(ctx, -10, 0, 20, 48, 10)
        ctx.set_source_rgb(*outfit)
        ctx.fill_preserve()
        ctx.set_source_rgb(*ink)
        ctx.stroke()
        ctx.restore()

    # Big Chibi Head (~42% of height)
    ctx.set_source_rgb(*skin)
    ctx.arc(0, -18, 62, 0, math.tau)
    ctx.fill_preserve()
    ctx.set_source_rgb(*ink)
    ctx.stroke()

    # Simple Hair Crown
    ctx.set_source_rgb(*hair)
    ctx.arc(0, -24, 62, math.pi * 1.05, math.pi * 1.95)
    ctx.close_path()
    ctx.fill_preserve()
    ctx.set_source_rgb(*ink)
    ctx.stroke()

    # Eyes
    for ex in (-22, 22):
        ctx.save()
        ctx.translate(ex, -14)
        ctx.scale(1.0, eye_h)
        ctx.set_source_rgb(*ink)
        ctx.arc(0, 0, 7.5, 0, math.tau)
        ctx.fill()
        if eye_h > 0.5:
            ctx.set_source_rgb(1, 1, 1)
            ctx.arc(-2.5, -2.5, 2.5, 0, math.tau)
            ctx.fill()
        ctx.restore()

    # Eyebrows
    ctx.set_source_rgb(*ink)
    ctx.set_line_width(4.2)
    tilt = 0.35 if mood == "angry" else (-0.25 if mood == "sad" else 0.0)
    for side in (-1, 1):
        ctx.save()
        ctx.translate(side * 22, -31)
        ctx.rotate(side * tilt)
        ctx.move_to(-11, 0)
        ctx.line_to(11, 0)
        ctx.stroke()
        ctx.restore()

    # Mouth
    ctx.set_line_width(3.6)
    if mouth_open > 0.15:
        ctx.set_source_rgb(*ink)
        ctx.arc(0, 12, 8 * mouth_open + 2, 0, math.tau)
        ctx.fill()
    elif mood == "happy":
        ctx.move_to(-12, 8)
        ctx.curve_to(-6, 18, 6, 18, 12, 8)
        ctx.stroke()
    elif mood in ("angry", "sad"):
        ctx.move_to(-12, 16)
        ctx.curve_to(-6, 8, 6, 8, 12, 16)
        ctx.stroke()
    else:
        ctx.move_to(-9, 12)
        ctx.line_to(9, 12)
        ctx.stroke()

    # Anime anger vein
    if anger_vein:
        pulse = 1.0 + 0.12 * math.sin(t * 14.0)
        ctx.save()
        ctx.translate(36, -54)
        ctx.scale(pulse, pulse)
        ctx.set_source_rgb(0.85, 0.14, 0.14)
        ctx.set_line_width(3.0)
        for ang in (0, math.pi * 0.5, math.pi, math.pi * 1.5):
            ctx.save()
            ctx.rotate(ang)
            ctx.move_to(-6, -3)
            ctx.line_to(-2, -3)
            ctx.line_to(-2, -7)
            ctx.stroke()
            ctx.restore()
        ctx.restore()

    # Sweat drop
    if sweat:
        dy = (t * 14.0) % 10.0
        ctx.set_source_rgba(0.35, 0.72, 0.96, 0.9)
        ctx.move_to(-44, -36 + dy)
        ctx.curve_to(-51, -24 + dy, -37, -24 + dy, -44, -36 + dy)
        ctx.fill()

    ctx.restore()


def back_out(t: float, c: float = 2.2) -> float:
    t = clamp01(t)
    return 1.0 + (c + 1.0) * (t - 1.0) ** 3 + c * (t - 1.0) ** 2


def shade_shape(ctx: cairo.Context, path_fn, shadow_fn, base: tuple, dark: tuple, line: tuple = (0.17, 0.11, 0.09), lw: float = 3.2) -> None:
    """Flat fill + clipped 1-tone hard cel shadow + crisp ink contour (GrowKaz style)."""
    path_fn()
    ctx.set_source_rgba(*(base if len(base) == 4 else (*base, 1.0)))
    ctx.fill_preserve()
    ctx.save()
    ctx.clip()
    shadow_fn()
    ctx.set_source_rgba(*(dark if len(dark) == 4 else (*dark, 1.0)))
    ctx.fill()
    ctx.restore()
    path_fn()
    ctx.set_source_rgb(*line[:3])
    ctx.set_line_width(lw)
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.stroke()


CUTOUT_POSES = {
    "idle": dict(ba1=0.12, ba2=-0.12, fa1=-0.12, fa2=0.12),
    "hips": dict(ba1=0.38, ba2=-1.25, fa1=-0.38, fa2=1.25),
    "cross": dict(ba1=-0.25, ba2=-1.75, fa1=0.25, fa2=1.75, both_front=True),
    "point": dict(ba1=0.12, ba2=-0.12, fa1=-1.75, fa2=0.15),
    "shrug": dict(ba1=0.90, ba2=-1.70, fa1=-0.90, fa2=1.70),
    "think": dict(ba1=-0.25, ba2=-1.75, fa1=-0.35, fa2=2.75, both_front=True),
    "wave": dict(ba1=0.12, ba2=-0.12, fa1=-2.60, fa2=0.35),
    "up": dict(ba1=2.60, ba2=-0.35, fa1=-2.60, fa2=0.35),
    "sad": dict(ba1=0.05, ba2=-0.05, fa1=-0.05, fa2=0.05),
    "hold": dict(ba1=0.12, ba2=-0.12, fa1=-0.55, fa2=1.60),
    "present": dict(ba1=0.12, ba2=-0.12, fa1=-1.20, fa2=-0.30),
}

CUTOUT_EXPR = {
    "neutral": dict(brow=0, smile=0, look=0, tilt=0, mouth_o=False),
    "happy": dict(brow=-3, smile=6, look=0, tilt=0, mouth_o=False),
    "worried": dict(brow=-6, smile=-4, look=0, tilt=1, mouth_o=False),
    "angry": dict(brow=6, smile=-3, look=0, tilt=0, mouth_o=False),
    "sly": dict(brow=4, smile=5, look=2, tilt=0, mouth_o=False),
    "think": dict(brow=-4, smile=-1, look=3, tilt=0, mouth_o=False),
    "sad": dict(brow=-7, smile=-6, look=-1, tilt=0, mouth_o=False),
    "shock": dict(brow=-9, smile=0, look=0, tilt=0, mouth_o=True),
}


def pose_at(gestures: list[tuple[float, str]], default_pose: str, lt: float, trans_dur: float = 0.45):
    cur = default_pose
    for tt, p in gestures:
        if lt >= tt:
            k = ease_in_out((lt - tt) / trans_dur)
            if k < 1.0:
                return cur, p, k
            cur = p
    return cur, None, 0.0


def expr_at(expr_events: list[tuple[float, str]], default_expr: str, lt: float) -> str:
    ex = default_expr
    for tt, x in expr_events:
        if lt >= tt:
            ex = x
    return ex
