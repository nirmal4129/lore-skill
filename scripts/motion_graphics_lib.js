/**
 * motion_graphics_lib.js — Programmatic Motion Graphics, Technical Drafting & HUD Primitives.
 * Distilled from lemomo-ai/lemo-opuscar style engines for 100% deterministic HTML5 Canvas 2D films.
 * Pure time-driven evaluation (no Date.now(), no unseeded Math.random(), no cross-frame mutable state).
 */

const TAU = Math.PI * 2;

function clamp(v, lo = 0, hi = 1) { return Math.max(lo, Math.min(hi, v)); }
function lerp(a, b, u) { return a + (b - a) * u; }
function seg(t, a, b) { return b <= a ? (t >= b ? 1 : 0) : clamp((t - a) / (b - a)); }
function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function eo(t) { return 1 - Math.pow(1 - clamp(t), 3); }
function eio(t) { const u = clamp(t); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }
function backEase(t, s = 1.35) { const u = clamp(t) - 1; return 1 + u * u * ((s + 1) * u + s); }

// ───────────────────────── 1. Precision Easing, Beats & Splines ─────────────────────────

/** Solve an exact cubic-bezier(x1, y1, x2, y2) timing curve via binary search. */
export function cubicBezier(x1, y1, x2, y2) {
  const bx = (u) => 3 * (1 - u) * (1 - u) * u * x1 + 3 * (1 - u) * u * u * x2 + u * u * u;
  const by = (u) => 3 * (1 - u) * (1 - u) * u * y1 + 3 * (1 - u) * u * u * y2 + u * u * u;
  return (t) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let lo = 0, hi = 1, u = t;
    for (let i = 0; i < 28; i++) {
      const x = bx(u);
      if (Math.abs(x - t) < 1e-6) break;
      if (x < t) lo = u; else hi = u;
      u = (lo + hi) * 0.5;
    }
    return by(u);
  };
}

/** Mechanical zero-bounce Swiss curve cubic-bezier(.7, 0, .2, 1). */
export const SWISS_EASE = cubicBezier(0.7, 0, 0.2, 1);

/** Snap starting `dur` seconds before `tArrive`, locking cleanly onto the beat at `tArrive`. */
export function snapOnBeat(t, tArrive, dur = 0.25, easeFn = SWISS_EASE) {
  return easeFn(seg(t, tArrive - dur, tArrive));
}

/** Stepped easing: climbs N discrete units with an eased curve per cell ("one module at a time"). */
export function steppedEase(t, a, b, n, easeFn = SWISS_EASE) {
  const p = seg(t, a, b) * n;
  const i = Math.floor(p);
  return i >= n ? 1 : (i + easeFn(p - i)) / n;
}

/** Underdamped spring settle 0 -> 1 with 1–2 crisp physical rebounds. */
export function springSettle(t, k = 7.0, damping = 0.35) {
  const u = Math.max(0, t);
  return 1 - Math.exp(-damping * k * u) * Math.cos(k * Math.sqrt(1 - damping * damping) * u * 1.6);
}

/** Multi-segment beat-locked value track: keys = [[tArrive, valOrVec, dur?], ...]. */
export function snapTrack(keys, defaultDur = 0.25, easeFn = SWISS_EASE) {
  return (t) => {
    let v = keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      const [t1, v1, d = defaultDur] = keys[i];
      if (t < t1 - d) break;
      const p = snapOnBeat(t, t1, d, easeFn);
      v = Array.isArray(v1) ? v1.map((x, j) => lerp(v[j], x, p)) : lerp(v, v1, p);
      if (p < 1) break;
    }
    return v;
  };
}

/** Monotone Fritsch-Carlson cubic spline over keyframes [[t, value], ...]. */
export function monotoneSpline(keys) {
  const n = keys.length;
  const xs = keys.map((k) => k[0]);
  const ys = keys.map((k) => k[1]);
  if (n <= 1) return () => ys[0] ?? 0;
  const d = [];
  const m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / Math.max(1e-6, xs[i + 1] - xs[i]));
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) * 0.5;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const k = 3 / Math.sqrt(s); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i]; }
  }
  return (t) => {
    if (t <= xs[0]) return ys[0];
    if (t >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    while (t > xs[i + 1] && i < n - 2) i++;
    const h = xs[i + 1] - xs[i];
    const u = (t - xs[i]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * h * m[i] +
      (-2 * u3 + 3 * u2) * ys[i + 1] + (u3 - u2) * h * m[i + 1];
  };
}

/** Quantize animation evaluation to "on twos" (12 fps) or "on threes" (8 fps) while keeping camera at 24 fps. */
export function steppedTime(t, fps = 12) {
  return Math.floor(Math.max(0, t) * fps) / fps;
}

/** Beat-locked rubber-hose / cartoon squash-stretch vector {sx, sy} synced to BPM. */
export function beatSquash(t, bpm = 120, amp = 0.06, stepFps = 12) {
  const ts = stepFps ? steppedTime(t, stepFps) : t;
  const phase = (ts * bpm / 60) * TAU;
  const c = Math.cos(phase);
  return { sx: 1 - amp * c, sy: 1 + amp * c };
}

// ───────────────────────── 2. 2.5D Perspective Camera & World->Screen ─────────────────────────

/**
 * Create a unified 2.5D camera controller so foreground, mid, background, and HUD overlays
 * share a single exact world-to-screen projection: s = 1 / (1 / zoom - z).
 */
export function createCamera25D({ x = 960, y = 540, zoom = 1, rot = 0, sx = 0, sy = 0, W = 1920, H = 1080 } = {}) {
  const inv = 1 / Math.max(0.05, zoom);
  const cosR = Math.cos(rot), sinR = Math.sin(rot);
  const proj = (px, py, z = 0) => {
    const d = inv - z;
    if (d <= 0.02) return null;
    const s = 1 / d;
    const dx = (px - x) * s, dy = (py - y) * s;
    return { x: W * 0.5 + dx * cosR - dy * sinR + sx, y: H * 0.5 + dx * sinR + dy * cosR + sy, s };
  };
  const apply = (ctx, z = 0) => {
    const s = 1 / Math.max(inv - z, 0.02);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.translate(W * 0.5 + sx, H * 0.5 + sy);
    ctx.rotate(rot);
    ctx.scale(s, s);
    ctx.translate(-x, -y);
    return s;
  };
  return { x, y, zoom, rot, sx, sy, proj, apply };
}

// ───────────────────────── 3. Swiss Grid & Kinetic Typography ─────────────────────────

/** Draw an editorial hairline grid (Swiss 12-col or Keynote major/minor grid). */
export function drawHairlineGrid(ctx, { W = 1920, H = 1080, step = 48, major = 4, ox = 0, oy = 0, minorColor = 'rgba(255,255,255,0.032)', majorColor = 'rgba(255,255,255,0.065)' } = {}) {
  ctx.save();
  ctx.lineWidth = 1;
  const xStart = ((ox % step) + step) % step;
  const yStart = ((oy % step) + step) % step;
  for (let pass = 0; pass < 2; pass++) {
    ctx.strokeStyle = pass ? majorColor : minorColor;
    ctx.beginPath();
    for (let i = -1; i * step < W + step; i++) {
      const idx = Math.round((i * step - ox) / step);
      if ((idx % major === 0) !== Boolean(pass)) continue;
      const x = Math.round(xStart + i * step) + 0.5;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
    }
    for (let j = -1; j * step < H + step; j++) {
      const idx = Math.round((j * step - oy) / step);
      if ((idx % major === 0) !== Boolean(pass)) continue;
      const y = Math.round(yStart + j * step) + 0.5;
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** Clip-reveal text rising out cleanly from below its baseline (no soft alpha fades). */
export function drawClipRevealText(ctx, text, x, y, progress, { font = '700 72px Inter', color = '#111111', align = 'left', letterSpacing = '-0.02em', ease = SWISS_EASE } = {}) {
  const p = ease(clamp(progress));
  if (p <= 0 || !text) return 0;
  ctx.save();
  ctx.font = font;
  if ('letterSpacing' in ctx) ctx.letterSpacing = letterSpacing;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  const m = ctx.measureText(text);
  const w = m.width;
  const asc = m.actualBoundingBoxAscent || 64;
  const desc = m.actualBoundingBoxDescent || 16;
  const bx = align === 'center' ? x - w * 0.5 : align === 'right' ? x - w : x;
  ctx.beginPath();
  ctx.rect(bx - 12, y - asc - 12, w + 24, asc + desc + 20);
  ctx.clip();
  ctx.fillStyle = color;
  ctx.fillText(text, x, y + (1 - p) * (asc + desc + 14));
  ctx.restore();
  return w;
}

/** Swiss Knife-Cut transition/deletion: slices across the element and collapses toward midline. */
export function drawKnifeCut(ctx, x, y, w, h, cutProg, renderContent, { lineColor = '#E30613' } = {}) {
  const c = clamp(cutProg);
  const bladeP = seg(c, 0, 0.38);
  const collapseP = SWISS_EASE(seg(c, 0.35, 1));
  if (collapseP >= 1) return;
  ctx.save();
  ctx.translate(x + w * 0.5, y + h * 0.5);
  ctx.scale(1, Math.max(0.001, 1 - collapseP));
  ctx.translate(-(x + w * 0.5), -(y + h * 0.5));
  renderContent(ctx, x, y, w, h);
  ctx.restore();
  if (bladeP > 0 && collapseP < 0.85) {
    ctx.save();
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 12, y + h * 0.5);
    ctx.lineTo(x - 12 + (w + 24) * eo(bladeP), y + h * 0.5);
    ctx.stroke();
    ctx.restore();
  }
}

// ───────────────────────── 4. Blueprint Drafting & Annotations ─────────────────────────

/** Arc-length polyline truncation returning { pts, tip } for deterministic draw-on effects. */
export function truncatePolyline(pts, u) {
  if (!pts || pts.length < 2 || u <= 0) return { pts: [], tip: null };
  if (u >= 1) return { pts, tip: pts[pts.length - 1] };
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const target = total * clamp(u);
  let acc = 0;
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const segLen = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (acc + segLen >= target) {
      const k = (target - acc) / (segLen || 1);
      const q = [lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)];
      out.push(q);
      return { pts: out, tip: q };
    }
    acc += segLen;
    out.push(pts[i]);
  }
  return { pts: out, tip: pts[pts.length - 1] };
}

const BP_DASH = { center: [34, 7, 6, 7], hidden: [11, 7], phantom: [30, 6, 5, 6, 5, 6], dot: [2, 7] };

/** Stroke a CAD/blueprint polyline with zoom^0.65 compensation, CAD dashes, and glowing pen tip. */
export function strokeBlueprintLine(ctx, pts, { u = 1, width = 2.0, zoom = 1, dash = null, color = '#E7F0F9', glowNib = true, closed = false } = {}) {
  const src = closed && u < 1 ? [...pts, pts[0]] : pts;
  const { pts: drawPts, tip } = truncatePolyline(src, u);
  if (drawPts.length < 2) return;
  const zp = Math.pow(Math.max(0.05, zoom), 0.65);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width * zp;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.setLineDash(dash ? (BP_DASH[dash] || dash).map((v) => v * zoom) : []);
  ctx.beginPath();
  for (let i = 0; i < drawPts.length; i++) {
    if (i === 0) ctx.moveTo(drawPts[0][0], drawPts[0][1]);
    else ctx.lineTo(drawPts[i][0], drawPts[i][1]);
  }
  if (closed && u >= 1) ctx.closePath();
  ctx.stroke();
  if (glowNib && tip && u > 0 && u < 1) {
    const gr = ctx.createRadialGradient(tip[0], tip[1], 0, tip[0], tip[1], 14 * zp);
    gr.addColorStop(0, 'rgba(255,255,255,0.95)');
    gr.addColorStop(0.35, 'rgba(200,235,255,0.45)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(tip[0] - 16 * zp, tip[1] - 16 * zp, 32 * zp, 32 * zp);
  }
  ctx.restore();
}

/** Fine-line section hatching inside a polygon with progressive sweep 0..1. */
export function drawHatchRegion(ctx, polyPts, { spacing = 12, angle = Math.PI / 4, u = 1, color = 'rgba(231,240,249,0.72)', lineWidth = 1.1 } = {}) {
  if (u <= 0 || polyPts.length < 3) return;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of polyPts) {
    x0 = Math.min(x0, x); y0 = Math.min(y0, y);
    x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  const cx = (x0 + x1) * 0.5, cy = (y0 + y1) * 0.5;
  const R = Math.hypot(x1 - x0, y1 - y0) * 0.5 + spacing;
  const c = Math.cos(angle), s = Math.sin(angle), n = Math.ceil((2 * R) / spacing);
  ctx.save();
  ctx.beginPath();
  polyPts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    if (i / Math.max(1, n) > u) break;
    const t = -R + i * spacing;
    ctx.moveTo(cx - s * t - c * R, cy + c * t - s * R);
    ctx.lineTo(cx - s * t + c * R, cy + c * t + s * R);
  }
  ctx.stroke();
  ctx.restore();
}

/** Technical CAD dimension line between p1 & p2 with offset extensions, arrows & label. */
export function drawDimensionLine(ctx, p1, p2, offset, label, u = 1, { color = '#E7F0F9', font = '500 22px JetBrains Mono' } = {}) {
  if (u <= 0) return;
  const dx = p2[0] - p1[0], dy = p2[1] - p1[1];
  const L = Math.hypot(dx, dy) || 1;
  const tx = dx / L, ty = dy / L, nx = -ty, ny = tx;
  const sg = Math.sign(offset) || 1;
  const a = [p1[0] + nx * offset, p1[1] + ny * offset];
  const b = [p2[0] + nx * offset, p2[1] + ny * offset];
  const extU = clamp(u * 2);
  strokeBlueprintLine(ctx, [[p1[0] + nx * 8 * sg, p1[1] + ny * 8 * sg], [a[0] + nx * 14 * sg, a[1] + ny * 14 * sg]], { u: extU, width: 1.1, color, glowNib: false });
  strokeBlueprintLine(ctx, [[p2[0] + nx * 8 * sg, p2[1] + ny * 8 * sg], [b[0] + nx * 14 * sg, b[1] + ny * 14 * sg]], { u: extU, width: 1.1, color, glowNib: false });
  const spanU = clamp((u - 0.15) * 1.4);
  if (spanU > 0) {
    const mid = [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5];
    const half = spanU * 0.5;
    strokeBlueprintLine(ctx, [mid, [mid[0] - tx * L * half, mid[1] - ty * L * half]], { width: 1.2, color, glowNib: false });
    strokeBlueprintLine(ctx, [mid, [mid[0] + tx * L * half, mid[1] + ty * L * half]], { width: 1.2, color, glowNib: false });
    if (spanU >= 0.99) {
      const drawArrow = (pt, dir) => {
        ctx.save();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(pt[0], pt[1]);
        ctx.lineTo(pt[0] + dir[0] * 14 + -dir[1] * 4, pt[1] + dir[1] * 14 + dir[0] * 4);
        ctx.lineTo(pt[0] + dir[0] * 14 - -dir[1] * 4, pt[1] + dir[1] * 14 - dir[0] * 4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };
      drawArrow(a, [tx, ty]);
      drawArrow(b, [-tx, -ty]);
    }
    if (label && u > 0.55) {
      let ang = Math.atan2(ty, tx);
      if (ang > Math.PI * 0.51) ang -= Math.PI;
      if (ang < -Math.PI * 0.51) ang += Math.PI;
      ctx.save();
      ctx.translate(mid[0] + Math.sin(ang) * 14, mid[1] - Math.cos(ang) * 14);
      ctx.rotate(ang);
      ctx.font = font;
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.globalAlpha = clamp((u - 0.55) / 0.35);
      ctx.fillText(label, 0, 0);
      ctx.restore();
    }
  }
}

// ───────────────────────── 5. HUD Target Lock, Rolling Digits & Light Reveal ─────────────────────────

/** Scramble text from random glyphs into final string right-to-left over lockProgress 0..1. */
export function rollScrambleText(str, lockProgress, frameIdx, seed = 0) {
  if (lockProgress >= 1) return str;
  const DIGITS = '0123456789';
  const CHARS = 'ABCDEFGHJKLMNPRSTUVWXYZ#%/<>=';
  let out = '';
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    const lockAt = 0.22 + ((str.length - 1 - i) / Math.max(1, str.length)) * 0.72;
    if (lockProgress >= lockAt || /[\s.,:·$%]/.test(ch)) { out += ch; continue; }
    if (lockProgress <= 0) { out += ' '; continue; }
    const pool = /\d/.test(ch) ? DIGITS : CHARS;
    out += pool[Math.floor(hash(frameIdx * 13.7 + i * 7.1 + seed) * pool.length)];
  }
  return out;
}

/**
 * Monospace-stabilized rolling stat display (no horizontal jitter during scrambling).
 * If `rollUpFrom` is a finite number, smoothly climbs monotonically toward the parsed target number
 * while scrambling only trailing unsettled digits so figures never jump wildly higher then drop.
 */
export function drawScrambleStat(ctx, valueStr, x, y, t, tStart, lockDur = 0.65, {
  font = '700 88px JetBrains Mono', color = '#E8EAF0', accentColor = '#B7F34A',
  align = 'left', fps = 24, rollUpFrom = null,
} = {}) {
  const k = clamp((t - tStart) / Math.max(0.05, lockDur));
  if (k <= 0) return;
  const f = Math.floor(t * fps);
  let shown;
  if (k >= 1) {
    shown = valueStr;
  } else if (rollUpFrom !== null && Number.isFinite(rollUpFrom)) {
    const cleanNum = Number(String(valueStr).replace(/[^0-9.-]/g, '')) || 0;
    const suffix = String(valueStr).replace(/^[0-9,.\s+-]+/, '');
    const curVal = Math.round(lerp(rollUpFrom, cleanNum, eo(k)));
    const formatted = curVal.toLocaleString('en-US') + suffix;
    const DIGITS = '0123456789';
    let out = '';
    const keepLeading = Math.max(1, Math.floor(formatted.length * (0.35 + k * 0.65)));
    for (let i = 0; i < formatted.length; i++) {
      const ch = formatted[i];
      if (!/\d/.test(ch) || i < keepLeading) { out += ch; continue; }
      out += DIGITS[Math.floor(hash(f * 13.7 + i * 7.1) * 10)];
    }
    shown = out;
  } else {
    shown = rollScrambleText(valueStr, k, f, 11);
  }
  const locked = k >= 1;
  ctx.save();
  ctx.font = font;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const digitW = ctx.measureText('0').width * 1.06;
  const advOf = (ch) => {
    if (/[\s.,:]/.test(ch)) return Math.max(ctx.measureText(ch).width * 1.25, digitW * 0.35);
    if (/\d/.test(ch)) return digitW;
    return Math.max(digitW, ctx.measureText(ch).width * 1.06);
  };
  const advs = [...shown].map(advOf);
  const totalW = advs.reduce((acc, v) => acc + v, 0);
  let cx = align === 'center' ? x - totalW * 0.5 : align === 'right' ? x - totalW : x;
  const bounce = locked && (t - (tStart + lockDur)) < 0.25 ? -8 * Math.exp(-(t - (tStart + lockDur)) * 16) * Math.cos((t - (tStart + lockDur)) * 42) : 0;
  ctx.fillStyle = locked ? accentColor : color;
  for (let i = 0; i < shown.length; i++) {
    const ch = shown[i];
    const w = ctx.measureText(ch).width;
    const adv = advs[i] ?? digitW;
    ctx.fillText(ch, cx + (adv - w) * 0.5, y + bounce);
    cx += adv;
  }
  ctx.restore();
}

/** Corner-bracket target lock rotating 45 deg -> 0 deg and tightening 1.9x -> 1.0x onto `rect`. */
export function drawTargetLock(ctx, x, y, w, h, progress, { tag = '', color = '#5BE7FF', hiColor = '#FFFFFF', flash = false } = {}) {
  if (progress <= 0) return;
  const e = eo(progress);
  const scale = lerp(1.9, 1.0, e);
  const rot = lerp(Math.PI / 4, 0, e);
  const hw = w * 0.5 * scale, hh = h * 0.5 * scale;
  const L = Math.min(hw, hh) * 0.36 + 8;
  ctx.save();
  ctx.translate(x + w * 0.5, y + h * 0.5);
  ctx.rotate(rot);
  ctx.globalAlpha = clamp(progress * 3.5);
  ctx.strokeStyle = flash ? hiColor : color;
  ctx.lineWidth = flash ? 3.2 : 2.0;
  ctx.beginPath();
  ctx.moveTo(-hw, -hh + L); ctx.lineTo(-hw, -hh); ctx.lineTo(-hw + L, -hh);
  ctx.moveTo(hw - L, -hh); ctx.lineTo(hw, -hh); ctx.lineTo(hw, -hh + L);
  ctx.moveTo(hw, hh - L); ctx.lineTo(hw, hh); ctx.lineTo(hw - L, hh);
  ctx.moveTo(-hw + L, hh); ctx.lineTo(-hw, hh); ctx.lineTo(-hw, hh - L);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.moveTo(0, -10); ctx.lineTo(0, 10);
  ctx.stroke();
  ctx.restore();

  if (tag && e > 0.78) {
    const ta = clamp((e - 0.78) * 4.5);
    ctx.save();
    ctx.globalAlpha = ta;
    ctx.font = '700 18px JetBrains Mono';
    const tw = ctx.measureText(tag).width + 20;
    const tx = x + w * 0.5 - hw, ty = y + h * 0.5 - hh - 8;
    ctx.fillStyle = flash ? hiColor : color;
    ctx.fillRect(tx, ty - 26, tw, 26);
    ctx.fillStyle = '#071018';
    ctx.textBaseline = 'middle';
    ctx.fillText(tag, tx + 10, ty - 13);
    ctx.restore();
  }
}

/** HUD callout plate: translucent dark backing + corner brackets + animated elbow leader. */
export function drawHudCallout(ctx, anchor, elbow, boxRect, title, body, prog, { color = '#5BE7FF', accent = '#FFAE42' } = {}) {
  const p = clamp(prog);
  if (p <= 0) return;
  const lineP = seg(p, 0, 0.5);
  const plateP = eo(seg(p, 0.3, 0.9));
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  const d1 = Math.hypot(elbow[0] - anchor[0], elbow[1] - anchor[1]);
  const endPt = [boxRect.x, boxRect.y + 18];
  const d2 = Math.hypot(endPt[0] - elbow[0], endPt[1] - elbow[1]);
  let rem = (d1 + d2) * lineP;
  ctx.beginPath();
  ctx.moveTo(anchor[0], anchor[1]);
  if (rem <= d1) {
    ctx.lineTo(lerp(anchor[0], elbow[0], rem / (d1 || 1)), lerp(anchor[1], elbow[1], rem / (d1 || 1)));
  } else {
    ctx.lineTo(elbow[0], elbow[1]);
    rem -= d1;
    ctx.lineTo(lerp(elbow[0], endPt[0], rem / (d2 || 1)), lerp(elbow[1], endPt[1], rem / (d2 || 1)));
  }
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.beginPath(); ctx.arc(anchor[0], anchor[1], 4 * clamp(lineP * 4), 0, TAU); ctx.fill();
  ctx.strokeStyle = color;
  ctx.beginPath(); ctx.arc(anchor[0], anchor[1], 10 * clamp(lineP * 4), 0, TAU); ctx.stroke();

  if (plateP > 0) {
    const rw = boxRect.w * plateP;
    ctx.fillStyle = `rgba(4,10,16,${0.78 * plateP})`;
    ctx.fillRect(boxRect.x, boxRect.y, rw, boxRect.h);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(boxRect.x, boxRect.y, rw, boxRect.h);
    if (plateP > 0.55) {
      ctx.globalAlpha = clamp((plateP - 0.55) * 2.2);
      ctx.fillStyle = accent;
      ctx.font = '700 18px JetBrains Mono';
      ctx.textBaseline = 'top';
      ctx.fillText(title, boxRect.x + 14, boxRect.y + 12);
      ctx.fillStyle = '#E6F4F9';
      ctx.font = '600 22px Inter';
      ctx.fillText(body, boxRect.x + 14, boxRect.y + 38);
    }
  }
  ctx.restore();
}

/** Soft diagonal light-sweep reveal across a bounded rectangular region + optional glossy glint. */
export function drawLightSweepMask(ctx, x, y, w, h, p, drawContent, { baseAlpha = 0.08, glint = 0.35, angle = 0.58 } = {}) {
  ctx.save();
  ctx.globalAlpha = baseAlpha;
  drawContent(ctx);
  ctx.restore();

  const u = clamp(p);
  if (u <= 0) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const c = Math.cos(angle), s = Math.sin(angle);
  const L = Math.abs(w * c) + Math.abs(h * s);
  const front = -140 + u * (L + 280);
  const cx = x + w * 0.5, cy = y + h * 0.5;
  const p0x = cx - c * L * 0.5, p0y = cy - s * L * 0.5;
  // Simplified feather clip for progressive draw reveals
  const gr = ctx.createLinearGradient(p0x + c * (front - 140), p0y + s * (front - 140), p0x + c * front, p0y + s * front);
  gr.addColorStop(0, 'rgba(255,255,255,0)');
  gr.addColorStop(0.65, `rgba(255,255,255,${glint})`);
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.globalAlpha = clamp(u * 2);
  drawContent(ctx);
  if (u > 0.02 && u < 0.98) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = gr;
    ctx.fillRect(x, y, w, h);
  }
  ctx.restore();
}

// ───────────────────────── 6. True 30° Isometric Stage (Painter's Order) ─────────────────────────

function shadeTriColor(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const mixC = (t, tr, tg, tb) => `rgb(${Math.round(lerp(r, tr, t))},${Math.round(lerp(g, tg, t))},${Math.round(lerp(b, tb, t))})`;
  return [mixC(0.20, 255, 247, 230), `rgb(${r},${g},${b})`, mixC(0.24, 24, 18, 32)];
}

/** True 30° Canvas 2D Isometric Builder with automatic depth sorting and 3-tone directional faces. */
export class IsoStage {
  constructor(ctx, { cx = 960, cy = 540, scale = 10, camX = 0, camY = 0, camZ = 0 } = {}) {
    this.ctx = ctx;
    this.cx = cx;
    this.cy = cy;
    this.scale = scale;
    this.cam = { x: camX, y: camY, z: camZ };
    this.queue = [];
    this._seq = 0;
  }

  proj(x, y, z) {
    const C30 = Math.cos(Math.PI / 6), S30 = 0.5;
    const dx = x - this.cam.x, dy = y - this.cam.y, dz = z - this.cam.z;
    return [this.cx + (dx - dy) * C30 * this.scale, this.cy + ((dx + dy) * S30 - dz) * this.scale];
  }

  /** Queue a 3-tone shaded isometric box from (x, y, z) of size (w, d, h). */
  box(x, y, z, w, d, h, hexColor, { stroke = null } = {}) {
    const tones = Array.isArray(hexColor) ? hexColor : shadeTriColor(hexColor);
    const depth = (x + w * 0.5) + (y + d * 0.5) + (z + h * 0.5);
    this.queue.push({
      depth,
      seq: this._seq++,
      draw: () => {
        const g = this.ctx;
        const fillFace = (pts3, fill) => {
          const p = pts3.map(([px, py, pz]) => this.proj(px, py, pz));
          g.beginPath();
          p.forEach(([sx, sy], i) => (i ? g.lineTo(sx, sy) : g.moveTo(sx, sy)));
          g.closePath();
          g.fillStyle = fill;
          g.fill();
          if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1; g.stroke(); }
        };
        const X = x + w, Y = y + d, Z = z + h;
        fillFace([[x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]], tones[1]); // Left (+y)
        fillFace([[X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z]], tones[2]); // Right (+x)
        fillFace([[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]], tones[0]); // Top (+z)
      },
    });
  }

  flush() {
    this.queue.sort((a, b) => a.depth - b.depth || a.seq - b.seq);
    for (const item of this.queue) item.draw();
    this.queue.length = 0;
  }
}

// ───────────────────────── 7. Lineless Two-Tone, Words, Pixels & Envs (Lemo Templates) ─────────────────────────

/**
 * Lemo-Opuscar `twoTone` lineless shading: fills the entire shape in `shadeCol`, clips to it,
 * offsets toward light (`-lightDx, -lightDy`), and fills `baseCol` for zero-outline clean 2D cel depth.
 */
export function fillTwoToneShape(ctx, buildPath, baseCol, shadeCol, lightDx = 7, lightDy = 5) {
  ctx.save();
  buildPath(ctx);
  ctx.fillStyle = shadeCol;
  ctx.fill();
  ctx.clip();
  ctx.translate(-lightDx, -lightDy);
  buildPath(ctx);
  ctx.fillStyle = baseCol;
  ctx.fill();
  ctx.restore();
}

/**
 * Kinetic spoken-word reveal strip locked directly to `words.json` tokens:
 * words clip-rise cleanly from their baseline at `w.t0` and illuminate in `activeColor` while spoken (`w.t0 <= t <= w.t1`).
 * Defaults to blended ink-outlined editorial text (`pillBg = null`) without clunky wide empty boxes.
 */
export function drawKineticWordLine(ctx, wordTokens, t, x, y, {
  font = '700 32px "Cinzel", serif', color = 'rgba(235, 232, 222, 0.35)', activeColor = '#F8FAFC', accentColor = '#F5B841',
  gap = 14, align = 'center', maxWidth = 1400, pillBg = null,
  strokeColor = 'rgba(10, 10, 12, 0.92)', strokeWidth = 5.5, shadow = true,
} = {}) {
  if (!wordTokens || !wordTokens.length) return;
  ctx.save();
  ctx.font = font;
  ctx.textBaseline = 'alphabetic';
  const measured = wordTokens.map((tok) => ({
    tok, w: ctx.measureText(tok.word).width,
  }));
  let totalW = measured.reduce((a, m) => a + m.w + gap, -gap);
  const scaleDown = totalW > maxWidth ? maxWidth / totalW : 1;
  if (scaleDown < 1) {
    ctx.font = font.replace(/(\d+)px/, (_, px) => `${Math.round(Number(px) * scaleDown)}px`);
  }
  const widths = wordTokens.map((tok) => ctx.measureText(tok.word).width);
  const spacedGap = gap * scaleDown;
  totalW = widths.reduce((a, w) => a + w + spacedGap, -spacedGap);
  const startX = align === 'center' ? x - totalW * 0.5 : align === 'right' ? x - totalW : x;

  if (pillBg) {
    ctx.fillStyle = pillBg;
    ctx.beginPath();
    ctx.roundRect(startX - 24, y - 42, totalW + 48, 60, 14);
    ctx.fill();
  }

  let cx = startX;
  for (let i = 0; i < wordTokens.length; i++) {
    const tok = wordTokens[i];
    const w = widths[i];
    const rise = SWISS_EASE(seg(t, tok.t0 - 0.08, tok.t0 + 0.08));
    if (rise > 0.01) {
      const speaking = t >= tok.t0 && t <= tok.t1 + 0.09;
      const dy = (1 - rise) * 34;
      ctx.save();
      ctx.beginPath();
      ctx.rect(cx - 8, y - 52, w + 16, 68);
      ctx.clip();
      ctx.globalAlpha = clamp(rise * 1.25);
      if (shadow) {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 3;
      }
      if (strokeWidth > 0 && strokeColor) {
        ctx.lineWidth = strokeWidth;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = strokeColor;
        ctx.strokeText(tok.word, cx, y + dy);
      }
      ctx.shadowBlur = 0;
      ctx.fillStyle = speaking ? accentColor : (t > tok.t1 ? activeColor : color);
      ctx.fillText(tok.word, cx, y + dy);
      ctx.restore();
    }
    cx += w + spacedGap;
  }
  ctx.restore();
}

/**
 * Lemo `text-flash-cuts` high-contrast beat slam card for rapid word accents (`pass: true`).
 * Each entry: `{ text, t0, t1, bg?, fg? }`.
 */
export function drawWordFlashStamp(ctx, entries, t, W = 1920, H = 1080) {
  const hit = entries.find((e) => t >= e.t0 && t < e.t1);
  if (!hit) return false;
  const lt = t - hit.t0;
  const sc = lt < 0.04 ? 1.08 : lt < 0.08 ? 1.02 : 1.0;
  const jx = lt < 0.08 ? (hash(Math.floor(t * 24) * 3.1) - 0.5) * 10 : 0;
  const jy = lt < 0.08 ? (hash(Math.floor(t * 24) * 7.3) - 0.5) * 10 : 0;
  ctx.save();
  ctx.fillStyle = hit.bg || '#0A0A0D';
  ctx.fillRect(0, 0, W, H);
  ctx.translate(W * 0.5 + jx, H * 0.5 + jy);
  ctx.scale(sc, sc);
  ctx.fillStyle = hit.fg || '#F2EFE8';
  ctx.font = '900 132px "Cinzel", "Montserrat", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(hit.text, 0, 0);
  ctx.restore();
  return true;
}

/**
 * Render crisp integer-grid pixel sprites (`living-screencast` aesthetic) cleanly on 2D Canvas.
 */
export function drawPixelSprite(ctx, rows, x, y, px = 7, pal = {}, { alpha = 1, flip = false, alignBottom = false } = {}) {
  if (!rows || !rows.length || alpha <= 0) return;
  const cols = rows[0].length, rowCount = rows.length;
  const ox = x - cols * px * 0.5;
  const oy = alignBottom ? y - rowCount * px : y - rowCount * px * 0.5;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha *= alpha;
  for (let r = 0; r < rowCount; r++) {
    const line = rows[r];
    for (let c = 0; c < cols; c++) {
      const ch = line[flip ? cols - 1 - c : c];
      const fill = pal[ch];
      if (!fill) continue;
      ctx.fillStyle = fill;
      ctx.fillRect(Math.round(ox + c * px), Math.round(oy + r * px), Math.ceil(px + 0.5), Math.ceil(px + 0.5));
    }
  }
  ctx.restore();
}

/** Deterministic pixel particle burst for milestone pops, subscriber confetti, and impacts. */
export function drawPixelBurst(ctx, x, y, progress, { count = 14, color = '#5BE7FF', px = 7, radius = 95, seed = 1 } = {}) {
  const u = clamp(progress);
  if (u <= 0 || u >= 1) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = color;
  ctx.globalAlpha = 1 - u * u;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU + hash(i * 11.3 + seed) * 0.45;
    const dist = radius * eo(u) * (0.5 + hash(i * 5.7 + seed) * 0.7);
    const sz = Math.max(2, px * (1 - u * 0.65));
    const pxX = Math.round(x + Math.cos(a) * dist - sz * 0.5);
    const pxY = Math.round(y + Math.sin(a) * dist - sz * 0.5);
    ctx.fillRect(pxX, pxY, sz, sz);
  }
  ctx.restore();
}

/** Hard-ring screen-print halo backdrop (`flat-space-explainer` style). */
export function drawHaloBackdrop(ctx, cx, cy, rInner, rOuter, { ring1 = 'rgba(255,255,255,0.03)', ring2 = 'rgba(255,255,255,0.055)' } = {}) {
  ctx.save();
  ctx.fillStyle = ring1;
  ctx.beginPath(); ctx.arc(cx, cy, rOuter, 0, TAU); ctx.fill();
  ctx.fillStyle = ring2;
  ctx.beginPath(); ctx.arc(cx, cy, rInner, 0, TAU); ctx.fill();
  ctx.restore();
}

/** Drifting deterministic ambient star/dust particles (`seed`-desynced). */
export function drawParallaxParticles(ctx, t, { W = 1920, H = 1080, count = 42, speedX = 18, speedY = -12, colors = ['#94A3B8', '#E2E8F0', '#F2C252'], seed = 1 } = {}) {
  ctx.save();
  for (let i = 0; i < count; i++) {
    const k = hash(i * 19.3 + seed);
    const x = ((hash(i * 3.7 + seed) * W + t * speedX * (0.4 + k * 0.8)) % W + W) % W;
    const y = ((hash(i * 8.1 + seed) * H + t * speedY * (0.4 + k * 0.8)) % H + H) % H;
    const r = k < 0.7 ? 1.6 : 3.0;
    ctx.fillStyle = colors[i % colors.length];
    ctx.globalAlpha = 0.28 + k * 0.45;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

/** Crisp 4-point concave sparkle emblem (`flat.js` / `dark-keynote`). */
export function drawFourPointSparkle(ctx, x, y, r, color = '#F2C252', rot = 0, k = 0.20) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = i * (TAU / 4), b = a + TAU / 8, a2 = a + TAU / 4;
    const px = Math.cos(a) * r, py = Math.sin(a) * r;
    const qx = Math.cos(a2) * r, qy = Math.sin(a2) * r;
    const cx = Math.cos(b) * r * k, cy = Math.sin(b) * r * k;
    if (i === 0) ctx.moveTo(px, py);
    ctx.quadraticCurveTo(cx, cy, qx, qy);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
