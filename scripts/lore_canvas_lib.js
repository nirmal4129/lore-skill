/**
 * Programmatic 2D Vector & Skeletal Puppet Engine for @Borninlore-style Documentaries.
 * Deterministic pure function of `t` (HTML5 Canvas 2D; compatible with headless CDP / FFmpeg).
 */

export const SERIF = '"C059", "DejaVu Serif", "Caladea", Georgia, serif';
export const GOTHIC = '"MathJax_Fraktur", "C059", "DejaVu Serif", serif';
export const SANS = '"Carlito", "Liberation Sans", "DejaVu Sans", sans-serif';
export const MONO = '"DejaVu Sans Mono", "Liberation Mono", monospace';

export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const prog = (t, a, b) => clamp((t - a) / Math.max(0.001, b - a));
export const seededRand = (s) => {
  const v = Math.sin(s * 127.1 + 311.7) * 43758.5453123;
  return v - Math.floor(v);
};

export const ease = {
  out: (x) => 1 - Math.pow(1 - clamp(x), 3),
  inOut: (x) => {
    x = clamp(x);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  },
  back: (x) => {
    x = clamp(x);
    const c = 1.7;
    return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
  },
};

export function springPop(u, startScale = 0.80, peak = 1.06) {
  u = clamp(u);
  const scale = u < 0.65
    ? lerp(startScale, peak, ease.out(u / 0.65))
    : lerp(peak, 1.0, ease.inOut((u - 0.65) / 0.35));
  return { scale, alpha: clamp(u / 0.35) };
}

export function applyCamera(ctx, W, H, t, t0, t1, {
  zoomFrom = 1.0, zoomTo = 1.06, panX = [0, 0], panY = [0, 0],
  depth = 1.0, shakeAt = [], shakeAmp = 12, tilt = 0
} = {}) {
  const e = ease.inOut(prog(t, t0, t1));
  const z = 1 + (lerp(zoomFrom, zoomTo, e) - 1) * depth;
  const px = lerp(panX[0], panX[1], e) * depth;
  const py = lerp(panY[0], panY[1], e) * depth;
  let sx = 0, sy = 0;
  for (const ts of shakeAt) {
    const dt = t - ts;
    if (dt >= 0 && dt < 0.38) {
      const dec = Math.exp(-dt * 9.5) * shakeAmp;
      sx += Math.sin(dt * 86) * dec;
      sy += Math.cos(dt * 71) * dec * 0.72;
    }
  }
  ctx.translate(W * 0.5 + px + sx, H * 0.5 + py + sy);
  if (tilt !== 0) ctx.rotate(tilt * depth);
  ctx.scale(z, z);
  ctx.translate(-W * 0.5, -H * 0.5);
}

export function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(0, w), Math.max(0, h), r);
}

/**
 * Trace a polyline with subtle deterministic hand-made imperfection (rough ink wobble).
 */
export function buildRoughInkPath(ctx, pts, { closed = true, wobble = 1.6, step = 18, seed = 1 } = {}) {
  if (!pts || pts.length < 2) return;
  ctx.beginPath();
  const n = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const segs = Math.max(1, Math.round(dist / step));
    for (let s = 0; s < segs; s++) {
      if (i === 0 && s === 0) {
        ctx.moveTo(x1, y1);
      } else {
        const u = s / segs;
        const jx = (seededRand(seed * 13.7 + i * 31 + s * 7) - 0.5) * 2 * wobble;
        const jy = (seededRand(seed * 29.3 + i * 19 + s * 11) - 0.5) * 2 * wobble;
        ctx.lineTo(lerp(x1, x2, u) + jx, lerp(y1, y2, u) + jy);
      }
    }
  }
  if (closed) ctx.closePath();
  else ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
}

/**
 * Draw a rough hand-inked 2D lore-cartoon shape: flat matte fill, clipped 1-tone shadow,
 * and thick slightly irregular black outline (`drawRoughInkShape`).
 */
export function drawRoughInkShape(ctx, pts, {
  fill = '#6D8254', shade = null, shadeFn = null,
  inkColor = '#121214', lineWidth = 4.2, wobble = 1.6, seed = 1, closed = true,
} = {}) {
  ctx.save();
  buildRoughInkPath(ctx, pts, { closed, wobble, seed });
  if (closed && fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (closed && shade && shadeFn) {
    ctx.save();
    buildRoughInkPath(ctx, pts, { closed: true, wobble, seed });
    ctx.clip();
    shadeFn(ctx);
    ctx.fillStyle = shade;
    ctx.fill();
    ctx.restore();
  }
  if (lineWidth > 0) {
    buildRoughInkPath(ctx, pts, { closed, wobble, seed });
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draw an articulated 2D vector Chibi Character (Ages 0-12).
 * Supports crib gripping, fur pelt collars, shiver motion, wind-swept scarf/cape, spear/shield.
 */
export function drawChibiRig(ctx, {
  x, y, scale = 1, t = 0, pose = 'idle', mood = 'neutral', speaking = false,
  skin = '#ECC4A4', outfit = '#634A34', hair = '#2E2018', trim = '#453224',
  swaddled = false, furCollar = false, angerVein = false, sweat = false,
  shiver = false, facing = 1, lookX = 0, lookY = 0, prop = 'none',
  backView = false, lean = 0, hat = 'none', hatPop = 0, hairStyle = 'default', steam = false
} = {}) {
  const breath = Math.sin(t * 2.8) * 2.2;
  const shivX = shiver ? Math.sin(t * 36) * 2.4 : 0;
  const blink = (t % 3.6) > 3.44 ? 0.12 : 1.0;
  const stepPh = pose === 'walk' ? t * 7.5 : 0;
  const walkBob = pose === 'walk' ? -Math.abs(Math.sin(stepPh)) * 7 : 0;
  const swayX = pose === 'walk' ? Math.sin(stepPh) * 3 : 0;

  ctx.save();
  ctx.translate(x + shivX + swayX, y + 145 + breath + walkBob);
  if (lean !== 0) ctx.rotate(lean);
  ctx.translate(0, -145);
  ctx.scale(scale * facing, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#141418';
  ctx.lineWidth = 4;

  // Flowing cloak behind chibi if outdoors
  if (furCollar && !swaddled && pose !== 'crib') {
    const fl = Math.sin(t * 6.5) * 14;
    ctx.fillStyle = '#4B392B';
    ctx.beginPath();
    ctx.moveTo(-34, 42);
    ctx.quadraticCurveTo(-58 - fl * 0.5, 92, -46 - fl, 140);
    ctx.lineTo(42 - fl * 0.6, 136);
    ctx.quadraticCurveTo(48, 86, 34, 42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Legs + Fur Boots (vertical stride lift + outward stance — NEVER scissor-crossing!)
  if (!swaddled && pose !== 'crib') {
    for (const side of [-1, 1]) {
      const lift = pose === 'walk' ? Math.max(0, side * Math.sin(stepPh)) * 12 : 0;
      ctx.save();
      ctx.translate(side * 16, 108 - lift);
      ctx.rotate(-side * 0.05);
      ctx.fillStyle = trim;
      roundRectPath(ctx, -11, 0, 22, 46 - lift * 0.25, 10);
      ctx.fill();
      ctx.stroke();
      if (furCollar) {
        ctx.fillStyle = '#8C8175';
        roundRectPath(ctx, -14, 18, 28, 12, 5);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Torso / Swaddle / Crib Onesie
  ctx.fillStyle = outfit;
  if (swaddled) {
    roundRectPath(ctx, -38, 30, 76, 84, 28);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7D6E60';
    roundRectPath(ctx, -36, 56, 72, 24, 10);
    ctx.fill();
    ctx.stroke();
  } else {
    roundRectPath(ctx, -36, 34, 72, 82, 22);
    ctx.fill();
    ctx.stroke();
    if (pose !== 'crib') {
      // Leather belt
      ctx.fillStyle = '#2B2018';
      ctx.fillRect(-35, 86, 70, 12);
      ctx.strokeRect(-35, 86, 70, 12);
    }

    if (pose !== 'crib') {
      for (const side of [-1, 1]) {
        const pump = pose === 'walk' ? Math.max(0, -side * Math.sin(stepPh)) : 0;
        ctx.save();
        ctx.translate(side * 38, 46 - pump * 5);
        let rot = -side * (0.24 + pump * 0.14); // Strictly outward!
        if (pose === 'raise_arms') rot = -side * 2.4;
        if (pose === 'point' && side === 1) rot = -1.55 + Math.sin(t * 14) * 0.14;
        if (pose === 'shield_eyes' && side === 1) rot = -2.25;
        if (pose === 'hold_spear' && side === 1) rot = -0.65;
        ctx.rotate(rot);
        ctx.fillStyle = outfit;
        roundRectPath(ctx, -10, 0, 20, 48, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = skin;
        ctx.beginPath();
        ctx.arc(0, 48, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Optional Iron Spear in hand
        if (prop === 'spear' && side === 1) {
          ctx.fillStyle = '#3B281B';
          ctx.fillRect(-4, -85, 8, 175);
          ctx.strokeRect(-4, -85, 8, 175);
          ctx.fillStyle = '#B8C6D4';
          ctx.beginPath();
          ctx.moveTo(-10, -85);
          ctx.lineTo(0, -124);
          ctx.lineTo(10, -85);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  // Fluffy Fenrisian Fur Mantle Collar
  if (furCollar) {
    ctx.fillStyle = '#9E9386';
    ctx.beginPath();
    ctx.ellipse(0, 38, 46, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Cute side ears + Big Expressive Chibi Head
  for (const side of [-1, 1]) {
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.ellipse(side * 58, -12, 8.5, 13, side * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(0, -18, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Back-view Chibi Head (e.g. sitting on rooftop ledge gazing out!)
  if (backView) {
    // Layered hoodie / jacket collar across shoulders
    ctx.fillStyle = outfit;
    ctx.beginPath();
    ctx.moveTo(-48, 36);
    ctx.quadraticCurveTo(0, 68, 48, 36);
    ctx.quadraticCurveTo(36, 16, 0, 22);
    ctx.quadraticCurveTo(-36, 16, -48, 36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(0, -18, 61, Math.PI * 0.85, Math.PI * 2.15);
    ctx.lineTo(48, 22);
    ctx.quadraticCurveTo(18, 12, 0, 22);
    ctx.quadraticCurveTo(-18, 12, -48, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(0, 12, 56, 0.28 * Math.PI, 0.72 * Math.PI);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Warm cheek ovals
  ctx.fillStyle = 'rgba(225, 115, 95, 0.28)';
  ctx.beginPath();
  ctx.ellipse(-30, 0, 10, 6, 0, 0, Math.PI * 2);
  ctx.ellipse(30, 0, 10, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle Rosy Cheek Blush for Cute Crib / Youth Chibi
  if (pose === 'crib' || mood === 'yawn' || mood === 'happy') {
    ctx.fillStyle = 'rgba(235, 130, 118, 0.28)';
    for (const bx of [-34, 34]) {
      ctx.beginPath(); ctx.ellipse(bx, 2, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Hair crown ('buzz' | 'bob' | 'default' | 'shaved')
  if (hairStyle !== 'shaved') {
    ctx.fillStyle = hair;
    if (hairStyle === 'buzz') {
      ctx.beginPath();
      ctx.arc(0, -24, 60, Math.PI * 1.12, Math.PI * 1.88);
      ctx.quadraticCurveTo(0, -54, -56, -42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, -24, 61, Math.PI * 1.03, Math.PI * 1.97);
      ctx.quadraticCurveTo(26, -34, 6, -42);
      ctx.quadraticCurveTo(-4, -28, -14, -42);
      ctx.quadraticCurveTo(-36, -36, -60, -28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Optional Drill Sergeant Campaign Hat + Big Hat Pop / Comic Steam Clouds!
  if (hat === 'drill') {
    ctx.save();
    ctx.translate(0, -72 - hatPop * 62);
    ctx.rotate(-hatPop * 0.28);
    ctx.fillStyle = '#756649';
    ctx.beginPath();
    ctx.moveTo(-38, 12); ctx.quadraticCurveTo(-18, -32, 0, -24);
    ctx.quadraticCurveTo(18, -32, 38, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 12, 74, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  if (steam) {
    for (const s of [-1, 1]) {
      const pu = (t * 2.2 + (s > 0 ? 0.35 : 0)) % 1;
      const sx = s * (48 + pu * 36), sy = -68 - pu * 44;
      ctx.fillStyle = `rgba(250, 250, 255, ${(1 - pu * 0.6) * 0.92})`;
      ctx.strokeStyle = `rgba(40, 40, 48, ${(1 - pu * 0.6) * 0.55})`;
      ctx.lineWidth = 2.4;
      for (const [ox, oy, rr] of [[0, 0, 16], [-12, 6, 12], [12, 6, 12], [0, -10, 13]]) {
        ctx.beginPath();
        ctx.arc(sx + ox * (1 + pu * 0.3), sy + oy * (1 + pu * 0.3), rr * (0.9 + pu * 0.45), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#141418';
      ctx.lineWidth = 4;
    }
  }

  // Eyes
  if (mood === 'happy') {
    ctx.lineWidth = 4.2;
    for (const ex of [-22, 22]) {
      ctx.beginPath();
      ctx.arc(ex, -11, 10, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    }
  } else if (mood === 'yawn') {
    ctx.lineWidth = 4.0;
    for (const ex of [-22, 22]) {
      ctx.beginPath();
      ctx.arc(ex, -14, 10, Math.PI * 0.12, Math.PI * 0.88);
      ctx.stroke();
    }
  } else if (mood === 'smug') {
    for (const ex of [-22, 22]) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(ex, -14, 11, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#141418';
      ctx.beginPath();
      ctx.arc(ex + lookX * 3, -13 + lookY * 2, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = skin;
      ctx.fillRect(ex - 12, -23, 24, 9);
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(ex - 12, -14); ctx.lineTo(ex + 12, -14); ctx.stroke();
    }
  } else {
    const rEye = mood === 'shocked' ? 11 : 8.5;
    for (const ex of [-22, 22]) {
      ctx.save();
      ctx.translate(ex, -14);
      ctx.scale(1, blink);
      if (mood === 'shocked') {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(0, 0, rEye, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#141418';
        ctx.beginPath();
        ctx.arc(lookX * 3, lookY * 3, 4.4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#141418';
        ctx.beginPath();
        ctx.arc(0, 0, rEye, 0, Math.PI * 2);
        ctx.fill();
        if (blink > 0.5) {
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(-2.5 + lookX * 2, -2.5 + lookY * 2, 3.0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  // Expressive Brows
  ctx.lineWidth = 4.2;
  const tilt = mood === 'angry' ? 0.42 : (mood === 'worried' || mood === 'shocked' ? -0.34 : (mood === 'smug' ? 0.18 : 0));
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 22, -32);
    ctx.rotate(-side * tilt);
    ctx.beginPath();
    ctx.moveTo(-11, 0);
    ctx.lineTo(11, 0);
    ctx.stroke();
    ctx.restore();
  }

  // Mouth
  const mOpen = speaking ? 0.35 + 0.65 * Math.abs(Math.sin(t * 14)) : 0;
  ctx.lineWidth = 3.5;
  if (mood === 'yawn') {
    ctx.fillStyle = '#6B2428';
    ctx.beginPath();
    ctx.ellipse(0, 15, 10.5, 13.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (mOpen > 0.25 || mood === 'shocked') {
    if (mood === 'angry') {
      ctx.fillStyle = '#5E1E24';
      ctx.beginPath();
      ctx.ellipse(0, 15, 13, 8 + mOpen * 6, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFFDF8';
      ctx.fillRect(-9, 8, 18, 4);
    } else {
      ctx.fillStyle = '#141418';
      ctx.beginPath();
      ctx.ellipse(0, 14, 7.8, mood === 'shocked' ? 9.5 : 4 + mOpen * 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (mood === 'smug') {
    ctx.beginPath();
    ctx.moveTo(-10, 14);
    ctx.quadraticCurveTo(4, 18, 12, 10);
    ctx.stroke();
  } else if (mood === 'happy') {
    ctx.beginPath();
    ctx.moveTo(-12, 10);
    ctx.quadraticCurveTo(0, 22, 12, 10);
    ctx.stroke();
  } else if (mood === 'worried') {
    ctx.beginPath();
    ctx.moveTo(-14, 14);
    ctx.bezierCurveTo(-5, 8, 5, 20, 14, 12);
    ctx.stroke();
  } else if (mood === 'angry') {
    ctx.beginPath();
    ctx.moveTo(-12, 18);
    ctx.quadraticCurveTo(0, 8, 12, 18);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-9, 13);
    ctx.lineTo(9, 13);
    ctx.stroke();
  }

  if (angerVein) {
    const p = 1 + 0.16 * Math.sin(t * 15);
    ctx.save();
    ctx.translate(36, -52);
    ctx.scale(p, p);
    ctx.strokeStyle = '#E02424';
    ctx.lineWidth = 3.6;
    for (let a = 0; a < 4; a++) {
      ctx.save();
      ctx.rotate(a * Math.PI * 0.5);
      ctx.beginPath();
      ctx.moveTo(-8, -3);
      ctx.lineTo(-3, -3);
      ctx.lineTo(-3, -8);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
  if (sweat) {
    const dy = (t * 18) % 12;
    ctx.fillStyle = '#6BC4FF';
    ctx.strokeStyle = '#141418';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-44, -36 + dy);
    ctx.quadraticCurveTo(-53, -22 + dy, -44, -17 + dy);
    ctx.quadraticCurveTo(-35, -22 + dy, -44, -36 + dy);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function drawWoodenCrib(ctx, cx, railY, w = 880, gripSkin = '#ECC4A4', frontOnly = false, sleeveCol = '#8BA687') {
  ctx.save();
  ctx.strokeStyle = '#141418';
  ctx.lineWidth = 4.5;
  const left = cx - w * 0.5;
  const h = 340;

  if (!frontOnly) {
    // Back crib headboard & pale blue-white striped mattress inside
    ctx.fillStyle = '#C9A47C';
    ctx.fillRect(left + 16, railY - 12, w - 32, 22);
    ctx.strokeRect(left + 16, railY - 12, w - 32, 22);
    ctx.fillStyle = '#D6E4F0';
    ctx.fillRect(left + 20, railY + 95, w - 40, 155);
  }

  // Thick Corner Honey-Oak Wooden Posts with Rounded Tops
  ctx.fillStyle = '#DBB78E';
  for (const px of [left, left + w - 34]) {
    roundRectPath(ctx, px, railY - 32, 34, h + 8, 12);
    ctx.fill();
    ctx.stroke();
  }

  // Evenly Spaced Vertical Wooden Slats
  ctx.fillStyle = '#CAA47A';
  for (let rx = left + 56; rx <= left + w - 66; rx += 54) {
    ctx.fillRect(rx, railY + 18, 16, h - 78);
    ctx.strokeRect(rx, railY + 18, 16, h - 78);
  }

  // Straight Horizontal Bottom & Top Crib Rails (honey-blonde oak!)
  ctx.fillStyle = '#DDB88E';
  roundRectPath(ctx, left - 6, railY + h - 68, w + 12, 24, 6);
  ctx.fill();
  ctx.stroke();
  roundRectPath(ctx, left - 10, railY - 4, w + 20, 26, 8);
  ctx.fill();
  ctx.stroke();

  // Chubby Baby Forearms & Hands Resting/Gripping Over Top Rail!
  if (gripSkin) {
    ctx.strokeStyle = '#141418';
    ctx.lineWidth = 4.2;
    for (const side of [-1, 1]) {
      const hx = cx + side * 86;
      ctx.fillStyle = sleeveCol;
      ctx.beginPath();
      ctx.ellipse(hx + side * 24, railY + 18, 36, 20, side * -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = gripSkin;
      ctx.beginPath();
      ctx.arc(hx, railY + 6, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Upgraded 2.5D Cel-Shaded Adult Hero / Space Marine Rig.
 * Supports: backView (for awe/Throne scenes), helmeted mode, layered wolf pelts,
 * kneepads, breastplate runes, hero poses (idle, walk, march, raise_claw, punch, shield, crouch).
 */
export function drawAdultCelRig(ctx, {
  x, y, scale = 1, t = 0, pose = 'idle', speaking = false, facing = 1,
  skin = '#D2A17E', skinShade = '#A9734E',
  armor = '#526578', armorShade = '#334250', armorHi = '#6F8499',
  trim = '#D8AB48', cape = '#32353D', hair = '#261D17',
  scar = true, weapon = 'none', rimColor = null, backView = false,
  helmet = false, furPelt = true, armorStyle = 'pauldron'
} = {}) {
  const breath = Math.sin(t * 2.4) * 2.2;
  const blink = (t % 4.1) > 3.95 ? 0.15 : 1.0;
  const isWalk = pose === 'walk' || pose === 'march';
  const ph = isWalk ? t * 6.2 : 0;
  const bob = isWalk ? -Math.abs(Math.sin(ph)) * 7 : 0;
  const swayX = isWalk ? Math.sin(ph) * 4 : 0;

  ctx.save();
  ctx.translate(x + swayX, y + breath + bob);
  ctx.scale(scale * facing, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#101216';
  ctx.lineWidth = 3.8;

  // Flowing Hero Cloak (drawn BEFORE backView torso? Actually behind legs for front, OVER back for backView)
  const drawCape = () => {
    if (!cape) return;
    const wave = Math.sin(t * 3.5) * 16;
    ctx.fillStyle = cape;
    ctx.beginPath();
    ctx.moveTo(-68, 38);
    ctx.quadraticCurveTo(-98 + wave, 185, -82 + wave * 1.2, 326);
    ctx.lineTo(-22 + wave, 316);
    ctx.lineTo(14 + wave * 0.9, 328);
    ctx.lineTo(84 + wave * 0.8, 318);
    ctx.quadraticCurveTo(92 + wave * 0.5, 178, 68, 38);
    ctx.closePath();
    ctx.fill();
    // Hard cel fold on cape
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.moveTo(12, 42);
    ctx.quadraticCurveTo(32 + wave * 0.6, 180, 16 + wave * 0.9, 326);
    ctx.lineTo(84 + wave * 0.8, 318);
    ctx.quadraticCurveTo(92 + wave * 0.5, 178, 68, 38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };

  if (!backView) drawCape();

  // Sculpted Armored Greaves & Sabatons (vertical knee lift + strictly outward stance — NEVER crossing!)
  for (const side of [-1, 1]) {
    const lift = isWalk ? Math.max(0, side * Math.sin(ph)) * 18 : 0;
    const lenScale = 1 - lift * 0.004;
    ctx.save();
    ctx.translate(side * 30, 176 - lift);
    ctx.rotate(-side * 0.05);
    ctx.scale(1, lenScale);
    ctx.fillStyle = armor;
    roundRectPath(ctx, -23, 0, 46, 134, 10);
    ctx.fill();
    ctx.fillStyle = armorShade;
    ctx.fillRect(2, 2, 20, 130);
    ctx.stroke();
    // Rounded Kneepad Plate
    ctx.fillStyle = armorHi;
    ctx.beginPath();
    ctx.arc(0, 56, 18, Math.PI * 0.9, Math.PI * 2.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = trim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-18, 60);
    ctx.lineTo(18, 60);
    ctx.stroke();
    ctx.strokeStyle = '#101216';
    ctx.lineWidth = 3.8;
    // Armored boot
    ctx.fillStyle = armorShade;
    roundRectPath(ctx, -26, 120, 52, 26, 7);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Torso & Ceramite Chestplate (sloped anatomical trapezius shoulders!)
  ctx.fillStyle = armor;
  ctx.beginPath();
  ctx.moveTo(-74, 44);
  ctx.lineTo(-24, 25);
  ctx.lineTo(24, 25);
  ctx.lineTo(74, 44);
  ctx.lineTo(52, 186);
  ctx.lineTo(-52, 186);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = armorShade;
  ctx.beginPath();
  ctx.moveTo(8, 25);
  ctx.lineTo(24, 25);
  ctx.lineTo(74, 44);
  ctx.lineTo(52, 186);
  ctx.lineTo(8, 186);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-74, 44);
  ctx.lineTo(-24, 25);
  ctx.lineTo(24, 25);
  ctx.lineTo(74, 44);
  ctx.lineTo(52, 186);
  ctx.lineTo(-52, 186);
  ctx.closePath();
  ctx.stroke();

  if (!backView && armorStyle !== 'tactical' && armorStyle !== 'camo') {
    // Winged Imperial Chest Crest
    ctx.fillStyle = trim;
    ctx.strokeStyle = '#101216';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-42, 74);
    ctx.lineTo(-8, 86);
    ctx.lineTo(0, 74);
    ctx.lineTo(8, 86);
    ctx.lineTo(42, 74);
    ctx.lineTo(28, 96);
    ctx.lineTo(0, 102);
    ctx.lineTo(-28, 96);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Heavy Belt + Fur Loincloth Pelt
    ctx.fillStyle = '#23262C';
    ctx.fillRect(-52, 158, 104, 22);
    ctx.strokeRect(-52, 158, 104, 22);
    if (furPelt) {
      ctx.fillStyle = '#736A60';
      ctx.beginPath();
      ctx.moveTo(-26, 178);
      ctx.lineTo(26, 178);
      ctx.lineTo(18, 232);
      ctx.lineTo(0, 218);
      ctx.lineTo(-18, 234);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = trim;
    ctx.beginPath();
    ctx.arc(0, 169, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (!backView) {
    // Clean Tactical / USMC BDU collar + chest placket
    ctx.fillStyle = armorShade;
    ctx.strokeStyle = '#101216';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-22, 26); ctx.lineTo(0, 52); ctx.lineTo(22, 26);
    ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 52); ctx.lineTo(0, 150); ctx.stroke();
  }

  // Articulated Arms & Gauntlets (tucked cleanly against shoulder sockets!)
  for (const side of [-1, 1]) {
    const pump = isWalk ? Math.max(0, -side * Math.sin(ph)) : 0;
    ctx.save();
    ctx.translate(side * 66, 50 - pump * 8);
    let uRot = -side * (0.12 + pump * 0.12);
    if (pose === 'raise_claw' && side === -1) uRot = 2.15;
    if (pose === 'punch' && side === 1) uRot = -1.45;
    if (pose === 'shield_face' && side === 1) uRot = -2.1;
    if (pose === 'reach_out' && side === 1) uRot = -1.35;
    ctx.rotate(uRot);
    ctx.fillStyle = side === 1 ? armorShade : armor;
    ctx.lineWidth = 3.8;
    roundRectPath(ctx, -18, 0, 38, 108, 12);
    ctx.fill();
    if (armorStyle === 'camo') {
      ctx.fillStyle = '#473D2E';
      ctx.beginPath(); ctx.ellipse(-4, 24, 11, 7, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = armorHi;
      ctx.beginPath(); ctx.ellipse(4, 52, 9, 6, -0.3, 0, Math.PI * 2); ctx.fill();
    }
    roundRectPath(ctx, -18, 0, 38, 108, 12);
    ctx.stroke();

    if (weapon === 'claw' && side === -1 && !backView) {
      // Ornate Trueclaw Power Gauntlet + 4 Curved Energy Talons
      ctx.fillStyle = trim;
      roundRectPath(ctx, -24, 80, 48, 48, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#92ECFF';
      for (const bx of [-15, -5, 5, 15]) {
        ctx.beginPath();
        ctx.moveTo(bx - 3.5, 126);
        ctx.quadraticCurveTo(bx - 2, 160, bx - 6, 190);
        ctx.lineTo(bx + 3.5, 126);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.strokeStyle = '#D6FAFF';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-18, 146);
      ctx.lineTo(0, 140 + Math.sin(t * 25) * 6);
      ctx.lineTo(18, 152);
      ctx.stroke();
    } else if (weapon === 'chainsword' && side === 1 && !backView) {
      ctx.fillStyle = armor;
      ctx.beginPath();
      ctx.arc(0, 112, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#313740';
      ctx.fillRect(-10, 115, 22, 118);
      ctx.strokeRect(-10, 115, 22, 118);
      ctx.fillStyle = trim;
      ctx.fillRect(-12, 115, 26, 18);
      ctx.strokeRect(-12, 115, 26, 18);
    } else if (weapon === 'frostblade' && side === 1 && !backView) {
      // Heroic Primarch Frostblade MJALNAR attached cleanly to right gauntlet hand!
      ctx.fillStyle = armorHi;
      ctx.beginPath();
      ctx.arc(0, 112, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.save();
      ctx.translate(4, 112);
      ctx.rotate(0.75);
      ctx.fillStyle = trim;
      ctx.fillRect(-16, -8, 32, 16);
      ctx.strokeRect(-16, -8, 32, 16);
      ctx.fillStyle = '#8FE8FF';
      ctx.beginPath();
      ctx.moveTo(-10, -8); ctx.lineTo(-10, -172); ctx.lineTo(0, -206); ctx.lineTo(10, -172); ctx.lineTo(10, -8);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#E8FCFF';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, -178); ctx.stroke();
      ctx.restore();
    } else {
      ctx.fillStyle = armorHi;
      ctx.beginPath();
      ctx.arc(0, 112, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Shoulder Armor: Heroic Space/Fantasy Pauldrons OR Clean Tactical / Camo Vest Straps!
  if (armorStyle === 'tactical' || armorStyle === 'camo') {
    if (armorStyle === 'camo') {
      // Subtle military camo blotches across chest/sleeves
      ctx.fillStyle = armorShade;
      ctx.beginPath(); ctx.ellipse(-28, 66, 16, 11, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(22, 88, 18, 12, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3B3427';
      ctx.beginPath(); ctx.ellipse(-10, 108, 14, 9, 0.2, 0, Math.PI * 2); ctx.fill();
    }
    for (const side of [-1, 1]) {
      ctx.fillStyle = trim;
      ctx.fillRect(side * 42 - 12, 32, 24, 66);
      ctx.strokeRect(side * 42 - 12, 32, 24, 66);
      ctx.fillStyle = '#3A4035';
      ctx.fillRect(side * 42 - 10, 44, 20, 8);
    }
    // Tactical shoulder radio mic on right strap
    ctx.fillStyle = '#1E2226';
    roundRectPath(ctx, 36, 48, 18, 26, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#16191D';
    ctx.fillRect(42, 30, 4, 20);
  } else {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 72, 46);
      ctx.fillStyle = side === 1 ? armorShade : armor;
      ctx.beginPath();
      ctx.ellipse(0, 0, 38, 30, side * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = trim;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 32, 24, side * 0.24, -0.4, Math.PI * 1.15);
      ctx.stroke();
      ctx.restore();
    }
  }

  if (backView) {
    // Power pack on Astartes back + flowing cape
    ctx.fillStyle = '#333C47';
    roundRectPath(ctx, -40, 26, 80, 74, 8);
    ctx.fill();
    ctx.stroke();
    for (const sx of [-42, 42]) {
      ctx.beginPath();
      ctx.arc(sx, 28, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    drawCape();
  }

  if (furPelt) {
    // Rugged grey/white wolf-pelt mantle across upper shoulders
    ctx.fillStyle = backView ? '#6A655D' : '#7E766C';
    ctx.beginPath();
    ctx.moveTo(-64, 30);
    ctx.quadraticCurveTo(0, 12, 64, 30);
    ctx.lineTo(54, 54);
    ctx.lineTo(22, 46);
    ctx.lineTo(0, 62);
    ctx.lineTo(-24, 46);
    ctx.lineTo(-56, 54);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Neck + Sculpted Head (Back View OR Helmet OR Bare Unmasked Face)
  ctx.fillStyle = backView ? armorShade : skinShade;
  ctx.fillRect(-15, 16, 30, 24);
  ctx.strokeRect(-15, 16, 30, 24);

  ctx.save();
  if (backView) {
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(0, -14, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.restore();
    return;
  }

  if (helmet) {
    // MK III / MK VII Space Marine Helmet
    ctx.fillStyle = armor;
    roundRectPath(ctx, -32, -48, 64, 72, 22);
    ctx.fill();
    ctx.fillStyle = armorShade;
    ctx.fillRect(2, -46, 28, 68);
    ctx.stroke();
    // MK III faceplate grille
    ctx.fillStyle = '#252B33';
    roundRectPath(ctx, -20, -4, 40, 26, 6);
    ctx.fill();
    ctx.stroke();
    // Glowing Eye Lenses
    ctx.fillStyle = '#FF422E';
    ctx.beginPath();
    ctx.moveTo(-22, -16);
    ctx.lineTo(-5, -11);
    ctx.lineTo(-22, -7);
    ctx.closePath();
    ctx.moveTo(22, -16);
    ctx.lineTo(5, -11);
    ctx.lineTo(22, -7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.restore();
    return;
  }

  // Bare Cel-Shaded Head (Anatomical Ears, Sculpted Jaw, Cheekbone Shading & Jagged Buzz-Cut Hairline!)
  for (const side of [-1, 1]) {
    ctx.fillStyle = side === 1 ? skinShade : skin;
    ctx.beginPath();
    ctx.ellipse(side * 28.5, -8, 4.4, 9.5, side * -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = skin;
  const drawAdultHeadContour = () => {
    ctx.beginPath();
    ctx.moveTo(-27, -42);
    ctx.quadraticCurveTo(0, -48, 27, -42);
    ctx.lineTo(29, 2);
    ctx.quadraticCurveTo(23, 21, 12, 27);
    ctx.lineTo(-12, 27);
    ctx.quadraticCurveTo(-23, 21, -29, 2);
    ctx.closePath();
  };
  drawAdultHeadContour();
  ctx.fill();
  ctx.fillStyle = skinShade;
  ctx.beginPath();
  ctx.moveTo(8, -42);
  ctx.lineTo(27, -42);
  ctx.lineTo(29, 2);
  ctx.quadraticCurveTo(23, 21, 12, 27);
  ctx.lineTo(4, 27);
  ctx.quadraticCurveTo(16, 4, 8, -42);
  ctx.closePath();
  ctx.fill();
  // Subtle cheekbone cel shadows tucked along outer jawline
  ctx.fillStyle = 'rgba(110, 58, 35, 0.13)';
  ctx.beginPath();
  ctx.moveTo(-27, -6); ctx.lineTo(-17, 2); ctx.lineTo(-20, 14); ctx.lineTo(-28, 4); ctx.closePath();
  ctx.moveTo(27, -6); ctx.lineTo(17, 2); ctx.lineTo(20, 14); ctx.lineTo(28, 4); ctx.closePath();
  ctx.fill();
  drawAdultHeadContour();
  ctx.stroke();

  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.moveTo(-28, -22);
  ctx.quadraticCurveTo(-28, -54, 0, -54);
  ctx.quadraticCurveTo(28, -54, 28, -22);
  ctx.lineTo(19, -31);
  ctx.lineTo(12, -26);
  ctx.lineTo(5, -32);
  ctx.lineTo(-2, -27);
  ctx.lineTo(-10, -33);
  ctx.lineTo(-18, -26);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Short textured buzz-cut strokes + optional subtle weathered cheek nick (never overlapping eyeball or hair!)
  ctx.strokeStyle = 'rgba(20, 12, 8, 0.38)';
  ctx.lineWidth = 1.4;
  for (let hx = -18; hx <= 18; hx += 6) {
    ctx.beginPath(); ctx.moveTo(hx, -46); ctx.lineTo(hx + 1, -38); ctx.stroke();
  }
  if (scar) {
    ctx.strokeStyle = '#9E5346';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(11, -3);
    ctx.lineTo(18, 4);
    ctx.stroke();
  }

  ctx.strokeStyle = '#101216';
  for (const ex of [-13, 13]) {
    ctx.save();
    ctx.translate(ex, -15);
    ctx.scale(1, blink);
    // Sculpted almond comic eye + dark upper eyelid shadow + iris specular dot
    ctx.fillStyle = '#F6F5F0';
    ctx.beginPath();
    ctx.moveTo(-8.5, 0);
    ctx.quadraticCurveTo(0, -5.2, 8.5, 0);
    ctx.quadraticCurveTo(0, 4.6, -8.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#253447';
    ctx.beginPath(); ctx.arc(0, 0, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0D0E12';
    ctx.beginPath(); ctx.arc(0, 0, 1.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(-1.1, -1.1, 0.85, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // Tapered curved expressive eyebrow
    ctx.fillStyle = hair;
    ctx.beginPath();
    const yIn = -20.5, yOut = -24.5;
    if (ex < 0) {
      ctx.moveTo(ex - 9.5, yOut); ctx.quadraticCurveTo(ex, yOut - 1.5, ex + 9.5, yIn);
      ctx.lineTo(ex + 9.0, yIn + 3.2); ctx.quadraticCurveTo(ex, yOut + 1.4, ex - 9.0, yOut + 2.5);
    } else {
      ctx.moveTo(ex - 9.5, yIn); ctx.quadraticCurveTo(ex, yOut - 1.5, ex + 9.5, yOut);
      ctx.lineTo(ex + 9.0, yOut + 2.5); ctx.quadraticCurveTo(ex, yOut + 1.4, ex - 9.0, yIn + 3.2);
    }
    ctx.closePath(); ctx.fill();
  }
  // Subtle jaw stubble & lower-lip shadow
  ctx.fillStyle = 'rgba(40, 24, 16, 0.20)';
  for (let i = 0; i < 16; i++) {
    const sx = (seededRand(i * 5.3) - 0.5) * 34;
    const sy = 15 + seededRand(i * 9.1) * 9;
    ctx.fillRect(sx, sy, 1.3, 1.3);
  }
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-1, -12);
  ctx.lineTo(-2.5, 2);
  ctx.lineTo(3.5, 3.5);
  ctx.stroke();
  ctx.lineWidth = 2.4;
  const mouthH = speaking ? 4 + 4 * Math.abs(Math.sin(t * 14)) : 0;
  if (mouthH > 1) {
    ctx.fillStyle = '#121318';
    ctx.fillRect(-8, 12, 16, mouthH);
  } else {
    ctx.beginPath();
    ctx.moveTo(-9, 13.5);
    ctx.quadraticCurveTo(0, 12.2, 9, 13.5);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(110, 58, 35, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-4, 17); ctx.lineTo(4, 17); ctx.stroke();
  }

  if (rimColor) {
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-28.8, -18);
    ctx.quadraticCurveTo(-29.5, 1, -21, 18);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

export function drawRewGlitch(ctx, W, H, t, t0, t1, prevScenes = []) {
  if (t < t0 || t > t1) return;
  const u = prog(t, t0, t1);
  const stepT = Math.floor(t * 15) / 15;
  const jitterX = (seededRand(stepT * 13.7) - 0.5) * 26;

  ctx.save();
  ctx.translate(jitterX, 0);
  if (prevScenes.length > 0) {
    const idx = Math.min(prevScenes.length - 1, Math.floor(u * prevScenes.length));
    prevScenes[idx](ctx, t);
  }
  ctx.restore();

  ctx.save();
  ctx.fillStyle = 'rgba(135, 180, 225, 0.24)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 2);

  // Horizontal VHS tracking tear bars
  for (let i = 0; i < 6; i++) {
    const by = ((seededRand(stepT * 4.1 + i) * 0.88 + 0.06) * H + t * 280) % H;
    const bh = 6 + seededRand(stepT * 8.3 + i) * 22;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.48)' : 'rgba(140, 235, 255, 0.30)';
    ctx.fillRect(0, by, W, bh);
  }
  // Crisp short 2-frame transition flash right at the very end
  if (u > 0.91) {
    ctx.fillStyle = `rgba(255,255,255,${((u - 0.91) / 0.09) * 0.85})`;
    ctx.fillRect(0, 0, W, H);
  }

  // Plain crisp vector ◀◀ REW badge (large Borninlore VHS badge!)
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
  for (const ox of [72, 106]) {
    ctx.beginPath();
    ctx.moveTo(ox, 90); ctx.lineTo(ox + 28, 72); ctx.lineTo(ox + 28, 108); ctx.closePath(); ctx.fill();
  }
  ctx.font = `900 46px ${SANS}`;
  ctx.fillText('REW', 148, 92);
  ctx.fillStyle = '#FFFFFF';
  for (const ox of [68, 102]) {
    ctx.beginPath();
    ctx.moveTo(ox, 86); ctx.lineTo(ox + 28, 68); ctx.lineTo(ox + 28, 104); ctx.closePath(); ctx.fill();
  }
  ctx.fillText('REW', 144, 88);
  ctx.restore();
}

export function drawDashedDisappearItem(ctx, cx, cy, size, t, tVanish, drawPropFn, drawDashShapeFn = null) {
  const dt = t - tVanish;
  if (dt < 0) {
    drawPropFn(ctx, cx, cy, size, 1.0);
    return;
  }
  const fillAlpha = Math.max(0, 1 - dt / 0.11);
  if (fillAlpha > 0) drawPropFn(ctx, cx, cy, size, fillAlpha);

  // Persistent faded dashed vector ghost outline inside thought cloud (just like Borninlore!)
  const ghostAlpha = dt < 0.35 ? 1.0 : 0.65;
  ctx.save();
  ctx.strokeStyle = dt < 0.35 ? `rgba(110, 225, 255, ${ghostAlpha})` : `rgba(125, 148, 168, ${ghostAlpha})`;
  ctx.lineWidth = 3.2;
  ctx.setLineDash([6, 6]);
  if (drawDashShapeFn) {
    drawDashShapeFn(ctx, cx, cy, size);
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.45, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (dt < 0.25) {
    const pu = dt / 0.25;
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(110, 225, 255, 0.95)';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r1 = size * (0.45 + pu * 0.35);
      const r2 = r1 + 15 * (1 - pu);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawHeroTitleCard(ctx, t, tEnter, name, sub = "(that's you)", x = 76, y = 410) {
  const u = prog(t, tEnter, tEnter + 0.30);
  if (u <= 0) return;
  const e = ease.out(u);
  ctx.save();
  ctx.translate(0, (1 - e) * 18);
  ctx.font = `900 72px ${SERIF}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '4px';
  const tw = ctx.measureText(name.toUpperCase()).width;

  ctx.save();
  ctx.shadowColor = `rgba(0, 0, 0, ${0.92 * e})`;
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 4;
  ctx.lineWidth = 6;
  ctx.strokeStyle = `rgba(10, 8, 8, ${0.88 * e})`;
  ctx.strokeText(name.toUpperCase(), x, y);
  ctx.fillStyle = `rgba(255, 255, 255, ${e})`;
  ctx.fillText(name.toUpperCase(), x, y);
  ctx.restore();

  const rw = tw * ease.out(prog(t, tEnter + 0.08, tEnter + 0.34));
  ctx.strokeStyle = `rgba(240, 192, 78, ${e})`;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(x, y + 18);
  ctx.lineTo(x + rw, y + 18);
  ctx.stroke();

  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  const subA = ease.out(prog(t, tEnter + 0.16, tEnter + 0.40));
  ctx.font = `italic 700 30px ${SERIF}`;
  ctx.lineWidth = 5;
  ctx.strokeStyle = `rgba(0, 0, 0, ${0.88 * subA})`;
  ctx.textAlign = 'center';
  ctx.strokeText(sub, x + tw * 0.5, y + 60);
  ctx.fillStyle = `rgba(255, 248, 232, ${subA})`;
  ctx.fillText(sub, x + tw * 0.5, y + 60);
  ctx.restore();
}

export function drawChapterCard(ctx, W, H, t, t0, t1, chapterLabel, title, watermark = '') {
  const dur = Math.max(0.4, t1 - t0);
  const lt = t - t0;
  const fadeIn = Math.min(0.22, dur * 0.25);
  const fadeOut = Math.min(0.36, dur * 0.30);
  const alpha = ease.out(clamp(lt / fadeIn)) * (1 - ease.inOut(clamp((lt - (dur - fadeOut)) / fadeOut)));

  ctx.fillStyle = '#030305';
  ctx.fillRect(0, 0, W, H);
  const rg = ctx.createRadialGradient(W * 0.5, H * 0.5, 40, W * 0.5, H * 0.5, 620);
  rg.addColorStop(0, `rgba(180, 120, 45, ${0.12 * alpha})`);
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 16; i++) {
    const px = ((seededRand(i * 4.7) * W) + lt * 18) % W;
    const py = ((seededRand(i * 8.3) * H) - lt * 26 + H) % H;
    ctx.fillStyle = `rgba(218, 166, 88, ${0.24 * alpha})`;
    ctx.beginPath();
    ctx.arc(px, py, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  const sc = 0.96 + 0.05 * ease.inOut(clamp(lt / dur));
  ctx.translate(W * 0.5, H * 0.5);
  ctx.scale(sc, sc);
  ctx.textAlign = 'center';

  ctx.font = `600 28px ${SERIF}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '11px';
  ctx.fillStyle = `rgba(195, 168, 128, ${0.90 * alpha})`;
  ctx.fillText(chapterLabel.toUpperCase(), 5, -62);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.font = `700 98px ${GOTHIC}`;
  ctx.fillStyle = `rgba(248, 238, 218, ${alpha})`;
  ctx.fillText(title, 0, 38);

  if (watermark) {
    ctx.fillStyle = `rgba(155, 36, 36, ${0.75 * alpha})`;
    ctx.beginPath(); ctx.arc(-72, 114, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(248, 238, 218, ${0.85 * alpha})`;
    ctx.font = `700 14px ${SERIF}`;
    ctx.fillText('B', -72, 119);
    ctx.font = `italic 26px ${SERIF}`;
    ctx.fillStyle = `rgba(195, 168, 140, ${0.75 * alpha})`;
    ctx.fillText(watermark, 12, 121);
  }
  ctx.restore();
}

export function drawStampBadge(ctx, label, cx, cy, t, tHit, angleDeg = -11, color = '#C92A2A') {
  const u = prog(t, tHit, tHit + 0.12);
  if (u <= 0) return;
  const sc = u < 0.75 ? lerp(2.4, 0.96, ease.out(u / 0.75)) : lerp(0.96, 1.0, ease.inOut((u - 0.75) / 0.25));
  const alpha = clamp(u / 0.35) * 0.94;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((angleDeg * Math.PI) / 180);
  ctx.scale(sc, sc);
  ctx.globalAlpha = alpha;
  ctx.font = `900 52px ${SANS}`;
  const tw = ctx.measureText(label.toUpperCase()).width;
  const bw = tw + 48, bh = 74;
  ctx.fillStyle = 'rgba(14, 14, 18, 0.42)';
  roundRectPath(ctx, -bw * 0.5, -bh * 0.5, bw, bh, 8);
  ctx.fill();
  ctx.fillStyle = color + '28';
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeRect(-bw * 0.5 + 7, -bh * 0.5 + 7, bw - 14, bh - 14);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label.toUpperCase(), 0, 2);
  ctx.restore();
}

export function drawCalloutArrow(ctx, text, tx, ty, ax, ay, t, tEnter) {
  const u = prog(t, tEnter, tEnter + 0.24);
  if (u <= 0) return;
  const e = ease.out(u);
  const align = tx >= ax ? 'left' : 'right';
  ctx.save();
  ctx.globalAlpha = e;
  ctx.font = `900 36px ${SANS}`;
  ctx.textAlign = align;
  ctx.lineWidth = 7;
  ctx.strokeStyle = 'rgba(8, 10, 14, 0.90)';
  ctx.strokeText(text.toUpperCase(), tx, ty);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(text.toUpperCase(), tx, ty);

  const sx = tx + (align === 'left' ? 12 : -12);
  const sy = ty + 16;
  const mx = (sx + ax) * 0.5;
  const my = Math.max(sy, ay) + 26;
  const ex = lerp(sx, ax, e);
  const ey = lerp(sy, ay, e);
  const cxC = lerp(sx, mx, e);
  const cyC = lerp(sy, my, e);
  ctx.strokeStyle = 'rgba(8,10,14,0.65)';
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.quadraticCurveTo(cxC, cyC, ex, ey);
  ctx.stroke();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3.2;
  ctx.stroke();
  if (e > 0.72) {
    const ang = Math.atan2(ey - cyC, ex - cxC);
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex - 14 * Math.cos(ang - 0.45), ey - 14 * Math.sin(ang - 0.45));
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex - 14 * Math.cos(ang + 0.45), ey - 14 * Math.sin(ang + 0.45));
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSpeechBubble(ctx, text, cx, cy, t, tEnter, pointerDy = 20) {
  const u = prog(t, tEnter, tEnter + 0.16);
  if (u <= 0) return;
  const { scale, alpha } = springPop(u, 0.80, 1.07);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;
  ctx.font = `800 26px ${SANS}`;
  const tw = ctx.measureText(text).width;
  const bw = Math.max(108, tw + 42), bh = 54;
  ctx.fillStyle = '#FAF8F2';
  ctx.strokeStyle = '#141418';
  ctx.lineWidth = 3.5;
  roundRectPath(ctx, -bw * 0.5, -bh * 0.5, bw, bh, 15);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-9, bh * 0.5 - 2);
  ctx.lineTo(0, bh * 0.5 + pointerDy);
  ctx.lineTo(9, bh * 0.5 - 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#141418';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 1);
  ctx.restore();
}

export function drawCitationPill(ctx, text, x = 44, y = 1004, alpha = 0.94) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `700 21px ${MONO}`;
  const str = `• ${text}`;
  const pw = ctx.measureText(str).width + 32;
  ctx.fillStyle = 'rgba(12, 15, 22, 0.84)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.30)';
  ctx.lineWidth = 1.5;
  roundRectPath(ctx, x, y, pw, 40, 16);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#F5F2EB';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x + 16, y + 20);
  ctx.restore();
}

export function drawWatermark(ctx, W, handle = '@borninlore') {
  ctx.save();
  const x = W - 212, y = 42;
  ctx.fillStyle = 'rgba(175, 42, 42, 0.72)';
  ctx.beginPath();
  ctx.arc(x, y, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = `700 15px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(handle[1].toUpperCase(), x, y + 1);
  ctx.textAlign = 'left';
  ctx.font = `italic 24px ${SERIF}`;
  ctx.fillStyle = 'rgba(255,255,255,0.68)';
  ctx.fillText(handle, x + 21, y + 1);
  ctx.restore();
}

export function drawOpenStorybookOutro(ctx, W, H, t, {
  questionLine1 = 'Would you still answer',
  questionLine2 = 'when they wake you?',
  commentPrompt = 'Which character should be born next?',
  skin = '#ECC4A4',
  outfit = '#634A34',
  hair = '#2D2118',
  handle = '@borninlore',
  tEnter = 48.90,
  nextLives = ['THE ASTRONAUT', 'THE DETECTIVE', 'THE CHEF'],
} = {}) {
  const lt = Math.max(0, t - tEnter);
  const g = ctx.createRadialGradient(W * 0.5, H * 0.5, 80, W * 0.5, H * 0.5, W * 0.72);
  g.addColorStop(0, '#241812');
  g.addColorStop(1, '#090705');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Flickering lineless brass candlestick on left table
  const lx = 195, ly = 540;
  ctx.fillStyle = '#9C7B38';
  roundRectPath(ctx, lx - 32, ly + 132, 64, 18, 6); ctx.fill();
  ctx.fillStyle = '#EDE4CE';
  ctx.fillRect(lx - 20, ly, 40, 134);
  ctx.fillStyle = 'rgba(200, 185, 160, 0.35)';
  ctx.fillRect(lx + 4, ly, 16, 134);
  ctx.fillStyle = `rgba(255, 190, 68, ${0.24 + 0.08 * Math.sin(t * 14)})`;
  ctx.beginPath(); ctx.arc(lx, ly - 30, 145, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FFD152';
  ctx.beginPath(); ctx.ellipse(lx, ly - 24, 11, 25, Math.sin(t * 10) * 0.12, 0, Math.PI * 2); ctx.fill();

  // Open Cream 2-page Book with lineless dark leather binding & red velvet ribbon
  const bx = 370, by = 125, bw = 1260, bh = 810;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRectPath(ctx, bx - 10, by + 10, bw + 38, bh + 34, 16); ctx.fill();
  ctx.fillStyle = '#4A2B1B';
  roundRectPath(ctx, bx - 22, by - 16, bw + 44, bh + 32, 14); ctx.fill();
  ctx.fillStyle = '#9A1F24';
  ctx.beginPath();
  ctx.moveTo(bx + bw * 0.5 - 12, by + bh);
  ctx.lineTo(bx + bw * 0.5 + 12, by + bh);
  ctx.lineTo(bx + bw * 0.5 + 18 + Math.sin(t * 2.5) * 4, by + bh + 86);
  ctx.lineTo(bx + bw * 0.5, by + bh + 68);
  ctx.lineTo(bx + bw * 0.5 - 14 + Math.sin(t * 2.5) * 4, by + bh + 86);
  ctx.closePath(); ctx.fill();

  ctx.fillStyle = '#F5EDD8';
  roundRectPath(ctx, bx, by, bw * 0.5, bh, 6); ctx.fill();
  roundRectPath(ctx, bx + bw * 0.5, by, bw * 0.5, bh, 6); ctx.fill();

  // Subtle curved gutter shadow along spine
  const sp = ctx.createLinearGradient(bx + bw * 0.5 - 32, 0, bx + bw * 0.5 + 32, 0);
  sp.addColorStop(0, 'rgba(0,0,0,0)');
  sp.addColorStop(0.5, 'rgba(35, 22, 10, 0.24)');
  sp.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sp;
  ctx.fillRect(bx + bw * 0.5 - 32, by, 64, bh);

  // LEFT PAGE: Ornamental vignette frame + Question + Comment CTA + Ink Helm Doodle
  const lcx = bx + bw * 0.25;
  ctx.strokeStyle = '#9A8C74';
  ctx.lineWidth = 2;
  ctx.strokeRect(bx + 42, by + 42, bw * 0.5 - 84, bh - 84);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#1A1612';
  ctx.font = `800 38px ${SERIF}`;
  ctx.fillText(questionLine1, lcx, by + 160);
  ctx.fillText(questionLine2, lcx, by + 210);

  ctx.font = `italic 25px ${SERIF}`;
  ctx.fillStyle = '#4A3E30';
  ctx.fillText(commentPrompt, lcx, by + 298);
  ctx.fillText('Tell me in the comments.', lcx, by + 334);

  // Ink-sketch medallion on left page
  ctx.strokeStyle = '#6E5E48';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(lcx, by + 485, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = `800 58px ${SERIF}`;
  ctx.fillStyle = '#524432';
  ctx.fillText('?', lcx, by + 505);

  // RIGHT PAGE: Two @Borninlore dashed YouTube End-Card Boxes + Wax 'B' Seal
  const rcx = bx + bw * 0.75;
  ctx.strokeStyle = '#9A8C74';
  ctx.lineWidth = 2;
  ctx.strokeRect(bx + bw * 0.5 + 42, by + 42, bw * 0.5 - 84, bh - 84);

  const cards = [
    { x: bx + bw * 0.56, y: by + 100, w: 468, h: 232, col: '#1E293B', acc: '#38BDF8', idx: 0, delay: 0.7 },
    { x: bx + bw * 0.56, y: by + 365, w: 224, h: 155, col: '#31151B', acc: '#F59E0B', idx: 1, delay: 1.4 },
    { x: bx + bw * 0.56 + 244, y: by + 365, w: 224, h: 155, col: '#13281D', acc: '#4ADE80', idx: 2, delay: 2.1 },
  ];

  // Dashed empty slot guides (fade away cleanly once animated card fills slot)
  for (const c of cards) {
    const cu = clamp((lt - c.delay) / 0.35);
    if (cu >= 0.96) continue;
    ctx.save();
    ctx.globalAlpha = 1 - cu;
    ctx.strokeStyle = '#8C7E6B';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([10, 8]);
    ctx.strokeRect(c.x, c.y, c.w, c.h);
    ctx.restore();
  }

  // Animated "Next Life" Poll Cards popping smoothly into slots (clean titles only)
  for (const c of cards) {
    const label = nextLives[c.idx];
    const cu = backOut(clamp((lt - c.delay) / 0.35));
    if (!label || cu <= 0.02) continue;
    ctx.save();
    ctx.translate(c.x + c.w * 0.5, c.y + c.h * 0.5);
    ctx.scale(cu, cu);
    ctx.fillStyle = c.col;
    roundRectPath(ctx, -c.w * 0.5, -c.h * 0.5, c.w, c.h, 10);
    ctx.fill();
    ctx.fillStyle = c.acc;
    roundRectPath(ctx, -c.w * 0.36, -c.h * 0.24, c.w * 0.72, 4, 2);
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `900 ${c.idx === 0 ? 30 : 21}px ${SERIF}`;
    ctx.textAlign = 'center';
    ctx.fillText(label, 0, c.h * 0.12);
    ctx.restore();
  }

  ctx.font = `italic 21px ${SERIF}`;
  ctx.fillStyle = '#6E6252';
  ctx.textAlign = 'center';
  ctx.fillText('the next life', rcx, by + 88);

  // Clean Lineless Scalloped Red Wax 'B' Seal
  const sx = rcx, sy = by + 615;
  ctx.fillStyle = '#9E1A22';
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rad = i % 2 === 0 ? 64 : 57;
    if (i === 0) ctx.moveTo(sx + Math.cos(a) * rad, sy + Math.sin(a) * rad);
    else ctx.lineTo(sx + Math.cos(a) * rad, sy + Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.font = `800 54px ${SERIF}`;
  ctx.fillStyle = '#F7E7C8';
  ctx.fillText('B', sx, sy + 18);
  ctx.font = `italic 28px ${SERIF}`;
  ctx.fillStyle = '#241E18';
  ctx.fillText(handle, sx, sy + 106);

  // Cute lineless Spine Chibi mascot peeking cleanly at bottom
  const cb = Math.sin(t * 2.6) * 2.5;
  ctx.save();
  ctx.translate(bx + bw * 0.5, by + bh + 18 + cb);
  ctx.scale(0.82, 0.82);
  ctx.fillStyle = outfit;
  roundRectPath(ctx, -34, 18, 68, 72, 24); ctx.fill();
  for (const side of [-1, 1]) {
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.ellipse(side * 54, -14, 8, 12, side * 0.1, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(0, -18, 56, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = hair;
  ctx.beginPath(); ctx.arc(0, -24, 57, Math.PI * 1.03, Math.PI * 1.97);
  ctx.quadraticCurveTo(18, -34, 0, -40); ctx.quadraticCurveTo(-18, -34, -56, -24); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#3B2820'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (const ex of [-20, 20]) { ctx.beginPath(); ctx.arc(ex, -11, 9, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); }
  ctx.beginPath(); ctx.arc(0, 8, 9, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  ctx.restore();
}

export function drawDoorwayLightAndShadow(ctx, W, H, t, tOpen, tShadow) {
  const openU = ease.out(prog(t, tOpen, tOpen + 0.65));
  if (openU <= 0) return;

  const dx = 1360, dy = 220, dw = 220, dh = 560;
  ctx.save();
  ctx.fillStyle = `rgba(255, 212, 130, ${0.95 * openU})`;
  ctx.fillRect(dx, dy, dw * openU, dh);

  ctx.fillStyle = `rgba(255, 218, 145, ${0.34 * openU})`;
  ctx.beginPath();
  ctx.moveTo(dx, dy + dh);
  ctx.lineTo(dx + dw * openU, dy + dh);
  ctx.lineTo(dx - 460, H);
  ctx.lineTo(dx - 980, H);
  ctx.closePath();
  ctx.fill();

  const panelW = dw * (1 - openU * 0.82);
  ctx.fillStyle = '#4A382B';
  ctx.strokeStyle = '#141418';
  ctx.lineWidth = 4;
  ctx.fillRect(dx + dw - panelW, dy, panelW, dh);
  ctx.strokeRect(dx + dw - panelW, dy, panelW, dh);

  const shU = ease.out(prog(t, tShadow, tShadow + 0.85));
  if (shU > 0) {
    const s = lerp(0.35, 1.35, shU);
    ctx.save();
    ctx.translate(960, 820);
    ctx.scale(s, s);
    ctx.fillStyle = `rgba(8, 10, 14, ${0.78 * shU})`;
    ctx.beginPath();
    ctx.arc(0, -320, 74, 0, Math.PI * 2);
    ctx.moveTo(-160, 200);
    ctx.quadraticCurveTo(-180, -210, 0, -230);
    ctx.quadraticCurveTo(180, -210, 160, 200);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/**
 * 2.5D Perspective Stone Temple Archway + 3-Tone Cel Fire + Slamming Double Doors & Dust Clouds.
 */
export function drawPerspectiveTempleAndDoors(ctx, W, H, t, doorCloseAmt = 0, dustAmt = 0, drawInsideFn = null) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#3D130C');
  sky.addColorStop(0.55, '#7E2816');
  sky.addColorStop(1, '#2D100C');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Inner blazing inferno fire filling entire tall trapezoidal portal
  const fg = ctx.createRadialGradient(960, 520, 60, 960, 520, 540);
  fg.addColorStop(0, '#FFFCD1');
  fg.addColorStop(0.52, '#FF7614');
  fg.addColorStop(1, '#9E1B08');
  ctx.fillStyle = fg;
  ctx.fillRect(540, 80, 840, 820);

  for (const [col, hScale, step] of [['#DF330E', 1.0, 74], ['#FF8F18', 0.86, 84], ['#FFF49E', 0.65, 96]]) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(560, 900);
    for (let fx = 570; fx <= 1360; fx += step) {
      const fh = (730 + Math.sin(t * 7.8 + fx * 0.04) * 145) * hScale;
      const sway = Math.cos(t * 6.2 + fx * 0.03) * 52;
      ctx.bezierCurveTo(fx - 14, 900 - fh * 0.45, fx + sway, 900 - fh * 0.85, fx + sway * 0.65, 900 - fh);
      ctx.bezierCurveTo(fx + step * 0.42, 900 - fh * 0.72, fx + step * 0.56, 900 - fh * 0.38, fx + step * 0.82, 900 - fh * 0.20);
    }
    ctx.lineTo(1370, 900);
    ctx.closePath();
    ctx.fill();
  }

  // Optional character inside/walking through archway
  if (drawInsideFn) drawInsideFn(ctx, t);

  // Slamming Double Riveted Stone Temple Doors (clipped to stepped trapezoidal portal!)
  if (doorCloseAmt > 0.01) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(590, 910); ctx.lineTo(665, 110); ctx.lineTo(1255, 110); ctx.lineTo(1330, 910);
    ctx.closePath(); ctx.clip();
    const cover = 400 * doorCloseAmt;
    ctx.strokeStyle = '#121010';
    ctx.lineWidth = 5;
    for (const [dx, dw, isLeft] of [[560, cover, true], [1360 - cover, cover, false]]) {
      ctx.fillStyle = '#5D4E46';
      ctx.fillRect(dx, 105, dw, 795);
      ctx.strokeRect(dx, 105, dw, 795);
      ctx.fillStyle = '#483B35';
      ctx.fillRect(dx + 18, 150, Math.max(0, dw - 36), 710);
      for (let sy = 210; sy < 830; sy += 110) {
        for (let sx = dx + 68; sx < dx + dw - 42; sx += 96) {
          ctx.fillStyle = '#736157';
          ctx.beginPath();
          ctx.moveTo(sx, sy - 24); ctx.lineTo(sx + 20, sy); ctx.lineTo(sx, sy + 24); ctx.lineTo(sx - 20, sy);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
        }
      }
      ctx.fillStyle = '#2E2521';
      ctx.fillRect(isLeft ? dx + dw - 18 : dx, 105, 18, 795);
    }
    ctx.restore();
  }

  // Jagged Red-Brown Hell Canyon Cliffs Flanking Portal
  ctx.strokeStyle = '#121010';
  ctx.lineWidth = 4.5;
  ctx.fillStyle = '#4B1F1A';
  ctx.beginPath();
  ctx.moveTo(0, 110); ctx.lineTo(140, 190); ctx.lineTo(250, 165); ctx.lineTo(360, 310); ctx.lineTo(430, 910); ctx.lineTo(0, 910);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(W, 95); ctx.lineTo(1750, 185); ctx.lineTo(1630, 210); ctx.lineTo(1540, 350); ctx.lineTo(1480, 910); ctx.lineTo(W, 910);
  ctx.closePath(); ctx.fill(); ctx.stroke();

  // Stepped Trapezoidal Carved Stone Temple Gateway + Circular Medallions!
  ctx.fillStyle = '#6E5F56';
  ctx.beginPath();
  ctx.moveTo(270, 910); ctx.lineTo(410, 16); ctx.lineTo(1510, 16); ctx.lineTo(1650, 910);
  ctx.lineTo(1330, 910); ctx.lineTo(1255, 110); ctx.lineTo(665, 110); ctx.lineTo(590, 910);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Inner beveled stone trim + top-corner carved circular sigils
  ctx.strokeStyle = '#8F7E74';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(590, 905); ctx.lineTo(665, 110); ctx.lineTo(1255, 110); ctx.lineTo(1330, 905);
  ctx.stroke();

  ctx.strokeStyle = '#121010';
  ctx.lineWidth = 3;
  for (const cx of [525, 1395]) {
    ctx.fillStyle = '#53453E';
    ctx.beginPath(); ctx.arc(cx, 195, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#8C3522';
    ctx.beginPath(); ctx.arc(cx, 195, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(22, 16, 15, 0.42)';
  for (let ry = 280; ry < 820; ry += 96) {
    ctx.fillRect(455, ry, 58, 52); ctx.strokeRect(455, ry, 58, 52);
    ctx.fillRect(1407, ry, 58, 52); ctx.strokeRect(1407, ry, 58, 52);
  }

  // Threshold Floor + Sculpted Cel-Outlined Cartoon Smoke Clouds on Door Slam
  ctx.fillStyle = '#2B201C';
  ctx.fillRect(0, 880, W, 200);
  ctx.strokeStyle = '#121010';
  ctx.beginPath(); ctx.moveTo(0, 880); ctx.lineTo(W, 880); ctx.stroke();
  if (dustAmt > 0 && dustAmt < 0.99) {
    // Dual Symmetrical Curling Cel-Outlined Door-Slam Smoke Plumes!
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1 - dustAmt) * 1.18);
    ctx.strokeStyle = '#322925';
    ctx.fillStyle = '#C9BFB3';
    ctx.lineWidth = 4;
    for (const side of [-1, 1]) {
      const puffs = [[58, 12, 34], [118, -4, 44], [178, -22, 48], [238, -8, 38]];
      ctx.beginPath();
      for (const [dx, dy, rad] of puffs) {
        const px = 960 + side * dx * (0.65 + dustAmt * 0.85);
        const py = 868 + dy * (0.5 + dustAmt * 0.9) - dustAmt * 24;
        const r = rad * (0.85 + dustAmt * 0.65);
        ctx.moveTo(px + r, py);
        ctx.arc(px, py, r, 0, Math.PI * 2);
      }
      ctx.stroke();
      ctx.fill();
    }
    ctx.restore();
  }
}

/**
 * Overhead Honey-Walnut Wooden Desk + Angled Laminated ID Card + 4-Pane Window Sunlight Sweep.
 */
export function drawIDCardDesk(ctx, W, H, t, tStart, tEnd, {
  title = 'IDENTIFICATION',
  fields = [['NAME', 'UNKNOWN'], ['DATE OF BIRTH', 'UNKNOWN'], ['PLACE OF BIRTH', 'UNKNOWN'], ['PARENTS', 'UNKNOWN']],
  photoMissing = true,
} = {}) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#6B492A');
  g.addColorStop(0.55, '#855E39');
  g.addColorStop(1, '#472E18');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  for (let y = 0; y < H; y += 135) ctx.fillRect(0, y, W, 3);

  ctx.save();
  applyCamera(ctx, W, H, t, tStart, tEnd, { zoomFrom: 0.98, zoomTo: 1.09, panY: [10, -14] });

  const cw = 920, ch = 550, cx = (W - cw) * 0.5, cy = (H - ch) * 0.5;
  ctx.save();
  ctx.translate(W * 0.5, H * 0.5);
  ctx.rotate(-0.042);
  ctx.translate(-W * 0.5, -H * 0.5);

  ctx.fillStyle = 'rgba(0,0,0,0.44)';
  roundRectPath(ctx, cx + 14, cy + 18, cw, ch, 22); ctx.fill();

  ctx.fillStyle = '#EFECE2';
  ctx.strokeStyle = '#9C968B';
  ctx.lineWidth = 3;
  roundRectPath(ctx, cx, cy, cw, ch, 22); ctx.fill(); ctx.stroke();

  // Blue ID Header Bar
  ctx.fillStyle = '#385C7E';
  roundRectPath(ctx, cx, cy, cw, 98, [22, 22, 0, 0]); ctx.fill();
  ctx.font = `700 34px ${SANS}`;
  ctx.fillStyle = '#F5F7FA';
  ctx.textAlign = 'center';
  ctx.fillText(title.toUpperCase(), W * 0.5, cy + 62);

  // Blank Portrait Cutout Box Left
  ctx.fillStyle = '#CFC4B5';
  ctx.strokeStyle = '#9E9488';
  roundRectPath(ctx, cx + 46, cy + 136, 232, 310, 10); ctx.fill(); ctx.stroke();
  if (!photoMissing) {
    ctx.fillStyle = '#384654';
    ctx.beginPath(); ctx.arc(cx + 162, cy + 250, 52, 0, Math.PI * 2); ctx.fill();
  }

  // Labels & Values
  ctx.textAlign = 'left';
  fields.forEach(([k, v], i) => {
    const fy = cy + 182 + i * 78;
    ctx.font = `700 18px ${SANS}`;
    ctx.fillStyle = '#7A7268';
    ctx.fillText(k, cx + 318, fy);
    ctx.font = `800 30px ${MONO}`;
    ctx.fillStyle = '#1D1C1A';
    ctx.fillText(v, cx + 545, fy);
    ctx.fillStyle = 'rgba(80, 74, 65, 0.25)';
    ctx.fillRect(cx + 318, fy + 18, cw - 368, 2);
  });
  ctx.restore();
  ctx.restore();

  // Warm Golden 4-Pane Window Mullion Sunlight Sweep across Left/Center Desk & Card!
  const u = prog(t, tStart, tEnd);
  const sw = lerp(-460, 420, u);
  const sunA = 0.22 + 0.34 * Math.pow(u, 1.1);
  ctx.save();
  ctx.fillStyle = `rgba(255, 226, 152, ${sunA})`;
  for (const [pxOff, pyOff] of [[0, -60], [380, -60], [200, 480], [580, 480]]) {
    ctx.beginPath();
    ctx.moveTo(sw + pxOff, pyOff);
    ctx.lineTo(sw + pxOff + 320, pyOff);
    ctx.lineTo(sw + pxOff + 520, pyOff + 500);
    ctx.lineTo(sw + pxOff + 200, pyOff + 500);
    ctx.closePath();
    ctx.fill();
  }
  const glow = ctx.createRadialGradient(sw + 460, 440, 40, sw + 460, 440, 660);
  glow.addColorStop(0, `rgba(255, 236, 175, ${sunA * 0.78})`);
  glow.addColorStop(1, 'rgba(255, 210, 120, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

/**
 * 2.5D Multi-Plane Night City Skyline + Over-the-Shoulder Chibi Rooftop Lookout + Star-Burst Beacon.
 */
export function drawRooftopSkylineScene(ctx, W, H, t, { beaconAt = 34.4, chibiOpts = {} } = {}) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0C1024');
  g.addColorStop(0.45, '#1D2246');
  g.addColorStop(0.72, '#57435D');
  g.addColorStop(0.84, '#B56E52');
  g.addColorStop(1, '#2B2238');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Far Skyline Silhouettes (0.2x subtle parallax — lower sleek horizon!)
  const drift = (t % 30) * 1.4;
  ctx.fillStyle = '#181D3A';
  for (let fx = 0; fx < W; fx += 78) {
    const fh = 175 + Math.floor(seededRand(fx * 0.7) * 145);
    ctx.fillRect(fx - drift * 0.2, 810 - fh, 68, fh);
  }

  // Midground Skyline Buildings (0.4x drift + dense pinpoint city dots + sleek right spire!)
  const towers = [
    [90, 560, 90], [200, 520, 105], [330, 580, 85], [440, 495, 110], [580, 540, 95],
    [705, 470, 115], [850, 550, 95], [975, 485, 110], [1115, 535, 100], [1250, 465, 115],
    [1395, 530, 100], [1530, 490, 105], [1670, 540, 110], [1800, 505, 115],
  ];
  towers.forEach(([bx, by, bw], idx) => {
    const rx = bx - drift * 0.4;
    ctx.fillStyle = '#0B0F22';
    ctx.strokeStyle = '#20294C';
    ctx.lineWidth = 1.5;
    ctx.fillRect(rx, by, bw, H - by);
    ctx.strokeRect(rx, by, bw, H - by);
    if (idx === 5) {
      // Tall Central Spire Base Directly Anchoring Beacon Star!
      ctx.fillRect(rx + bw * 0.5 - 6, by - 48, 12, 48);
    }
    // Dense pinpoint dot lights
    for (let wy = by + 16; wy < 765; wy += 16) {
      for (let wx = rx + 10; wx < rx + bw - 12; wx += 14) {
        if (seededRand(idx * 17 + wx + wy) > 0.58) {
          ctx.fillStyle = (wx + wy) % 5 === 0 ? 'rgba(255, 224, 150, 0.90)' : 'rgba(210, 232, 255, 0.62)';
          ctx.fillRect(wx, wy, 4, 4);
        }
      }
    }
    if (by < 490 && idx !== 5) {
      const p = 0.4 + 0.6 * Math.abs(Math.sin(t * 2.8 + idx));
      ctx.fillStyle = `rgba(255, 70, 70, ${p})`;
      ctx.beginPath(); ctx.arc(rx + bw * 0.5, by - 12, 4, 0, Math.PI * 2); ctx.fill();
    }
  });

  // Signature Bright Needle Spire on Right Horizon
  const sx = 1585 - drift * 0.4;
  ctx.fillStyle = '#D5D8E6';
  ctx.beginPath(); ctx.moveTo(sx, 795); ctx.lineTo(sx + 8, 435); ctx.lineTo(sx + 15, 395); ctx.lineTo(sx + 22, 435); ctx.lineTo(sx + 30, 795); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#283254';
  ctx.fillRect(sx + 16, 435, 14, 360);

  // Sharp Star-Burst Golden Beacon Flare Atop Tall Central Skyscraper Spire ("Remember that city.")
  if (t >= beaconAt) {
    const bu = prog(t, beaconAt, beaconAt + 1.6);
    const ba = Math.sin(bu * Math.PI);
    const bx0 = 762 - drift * 0.4, by0 = 422;
    const rg = ctx.createRadialGradient(bx0, by0, 4, bx0, by0, 105 * ba + 8);
    rg.addColorStop(0, `rgba(255, 252, 230, ${0.98 * ba})`);
    rg.addColorStop(0.35, `rgba(255, 215, 125, ${0.55 * ba})`);
    rg.addColorStop(1, 'rgba(255, 200, 100, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(bx0, by0, 120, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `rgba(255, 250, 220, ${0.92 * ba})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx0 - 48 * ba, by0); ctx.lineTo(bx0 + 48 * ba, by0);
    ctx.moveTo(bx0, by0 - 48 * ba); ctx.lineTo(bx0, by0 + 48 * ba);
    ctx.stroke();
  }

  // Rooftop Parapet Ledge + Vent Box (Foreground 1.2x)
  ctx.fillStyle = '#1E2333';
  ctx.strokeStyle = '#090B12';
  ctx.lineWidth = 4;
  ctx.fillRect(0, 785, W, 295); ctx.strokeRect(0, 785, W, 295);
  ctx.fillStyle = '#2C3347';
  ctx.fillRect(1140, 725, 86, 64); ctx.strokeRect(1140, 725, 86, 64);

  // Larger Chibi Back-View Boy Seated on Ledge!
  drawChibiRig(ctx, {
    x: 410, y: 665, scale: 3.05, t, backView: true,
    outfit: '#454C3C', hair: '#3B281B', ...chibiOpts,
  });
}

/**
 * 3/4 Perspective Oak Desk + Articulated Desk Lamp + Year Counter + 3D Opening Military Folder Dossier!
 */
export function drawMilitaryFileDesk(ctx, W, H, t, tStart, {
  years = [[49.8, '1993'], [50.4, '1998'], [51.0, '2014'], [51.6, '2019'], [52.2, '2026']],
  coverTitle = 'TAGGART, F.\nCPL.',
  openAt = 55.2,
  cardName = 'TAGGART, FLYNN',
  cardRank = 'CORPORAL',
  cardUnit = 'FOX COMPANY',
  drawPortraitFn = null,
} = {}) {
  // Subtle dark vertical room paneling behind desk
  ctx.fillStyle = '#090605';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(46, 28, 18, 0.25)';
  ctx.lineWidth = 3;
  for (let px = 120; px < W; px += 240) {
    ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, 600); ctx.stroke();
  }

  ctx.save();
  const zoomP = ease.inOut(prog(t, tStart + 3.8, tStart + 9.6));
  ctx.translate(W * 0.5, H * 0.60);
  ctx.scale(lerp(1.0, 2.04, zoomP), lerp(1.0, 2.04, zoomP));
  ctx.translate(-W * 0.5, -H * 0.60);

  // Perspective Wooden Desk Polygon + Thick 3D Desk Edge & Drawer Pulls!
  const deskG = ctx.createLinearGradient(200, 320, 1600, H);
  deskG.addColorStop(0, '#2B160C');
  deskG.addColorStop(0.45, '#59311A');
  deskG.addColorStop(1, '#261209');
  ctx.fillStyle = deskG;
  ctx.beginPath();
  ctx.moveTo(0, 560); ctx.lineTo(1320, 280); ctx.lineTo(W, 420); ctx.lineTo(W, H); ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();
  // Desk front-right cabinet apron & drawer handles
  ctx.fillStyle = '#1E0E07';
  ctx.beginPath();
  ctx.moveTo(1560, 740); ctx.lineTo(W, 620); ctx.lineTo(W, H); ctx.lineTo(1560, H);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7C7268';
  ctx.fillRect(1660, 820, 72, 14);
  ctx.fillRect(1660, 960, 72, 14);
  ctx.strokeStyle = 'rgba(15, 7, 3, 0.45)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 620 + i * 95);
    ctx.lineTo(1380 + i * 90, 310 + i * 75);
    ctx.stroke();
  }

  // Warm Golden Desk Lamp Spotlight Cone + Pool on Desk
  const spot = ctx.createRadialGradient(990, 620, 30, 990, 620, 580);
  spot.addColorStop(0, 'rgba(255, 206, 112, 0.80)');
  spot.addColorStop(0.42, 'rgba(235, 128, 38, 0.36)');
  spot.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, W, H);

  // Metal Coffee Mug + Tall Standing Articulated Black Desk Lamp!
  ctx.fillStyle = '#4B535D';
  ctx.strokeStyle = '#0D0E12';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(1445, 365, 34, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillRect(1411, 365, 68, 62); ctx.strokeRect(1411, 365, 68, 62);
  ctx.save();
  ctx.strokeStyle = '#14171C'; ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(1320, 355); ctx.lineTo(1340, 120); ctx.lineTo(1235, 145); ctx.stroke();
  ctx.fillStyle = '#1B1F24'; ctx.strokeStyle = '#0B0C0E'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(1320, 355, 64, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.translate(1225, 158); ctx.rotate(-0.28);
  ctx.beginPath(); ctx.arc(0, 0, 74, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFF4C8';
  ctx.beginPath(); ctx.ellipse(0, 4, 62, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Perspective-Foreshortened Manila Folder + 3D Page-Stack Thickness + 3D Cover Flip Open!
  const cx = 960, cy = 640;
  const openU = ease.inOut(prog(t, openAt, openAt + 0.72));
  const tiltY = lerp(0.56, 0.78, zoomP);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.14);
  ctx.scale(1, tiltY);

  const fw = 360, fh = 430;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRectPath(ctx, -fw * 0.5 + 16, -fh * 0.5 + 22, fw, fh, 10);
  ctx.fill();
  // 3D stacked paper slab beneath folder cover
  ctx.fillStyle = '#CEC2A8';
  ctx.strokeStyle = '#3A3228';
  ctx.lineWidth = 3;
  roundRectPath(ctx, -fw * 0.5 + 6, -fh * 0.5 + 10, fw, fh, 8);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#F5F2EA';
  roundRectPath(ctx, -fw * 0.5, -fh * 0.5, fw, fh, 8);
  ctx.fill(); ctx.stroke();

  if (openU > 0.45) {
    // Horizontal ruled dossier lines across record sheet
    ctx.strokeStyle = 'rgba(130, 120, 108, 0.25)';
    ctx.lineWidth = 1.2;
    for (let ly = -165; ly <= 175; ly += 22) {
      ctx.beginPath(); ctx.moveTo(-150, ly); ctx.lineTo(155, ly); ctx.stroke();
    }
    ctx.fillStyle = '#C9BDA8';
    ctx.strokeStyle = '#2B241E';
    ctx.lineWidth = 2.6;
    ctx.fillRect(-142, -168, 108, 130);
    ctx.strokeRect(-142, -168, 108, 130);
    if (drawPortraitFn) {
      ctx.save();
      ctx.beginPath(); ctx.rect(-142, -168, 108, 130); ctx.clip();
      drawPortraitFn(ctx, -88, -98);
      ctx.restore();
    }
    // Silver metallic paperclip on top-left corner of portrait photo
    ctx.strokeStyle = '#9BA5B2';
    ctx.lineWidth = 2.8;
    roundRectPath(ctx, -124, -182, 16, 36, 7);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#1E1D1B';
    ctx.font = `700 13px ${MONO}`;
    ctx.fillText('NAME:', -20, -142); ctx.fillText(cardName, 36, -142);
    ctx.fillText('RANK:', -20, -96); ctx.fillText(cardRank, 36, -96);
    ctx.fillText('UNIT:', -20, -50); ctx.fillText(cardUnit, 36, -50);
  }

  const hingeScale = Math.cos(openU * Math.PI);
  ctx.save();
  ctx.translate(-fw * 0.5, 0);
  ctx.scale(hingeScale, 1);
  ctx.fillStyle = hingeScale >= 0 ? '#D8C398' : '#C5B086';
  ctx.strokeStyle = '#3E3224';
  ctx.lineWidth = 3;
  roundRectPath(ctx, 0, -fh * 0.5, fw, fh, 8);
  ctx.fill(); ctx.stroke();
  if (hingeScale > 0.15) {
    ctx.fillStyle = '#F2EFE6';
    ctx.fillRect(36, -fh * 0.5 + 32, fw - 72, 62);
    ctx.strokeRect(36, -fh * 0.5 + 32, fw - 72, 62);
    ctx.fillStyle = '#2B231A';
    ctx.textAlign = 'center';
    ctx.font = `800 22px ${MONO}`;
    coverTitle.split('\n').forEach((line, idx) => ctx.fillText(line, fw * 0.5, -15 + idx * 30));
  }
  ctx.restore();

  // Twin Staggered USMC Silver Dog Tags & Beaded Ball-Chain
  ctx.strokeStyle = '#C8D3DE';
  ctx.lineWidth = 3.2;
  ctx.setLineDash([3, 3]);
  ctx.beginPath(); ctx.arc(218, -68, 38, 0.10, Math.PI * 1.75); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#141418'; ctx.lineWidth = 2.4;
  ctx.save(); ctx.translate(232, -14); ctx.rotate(-0.22);
  ctx.fillStyle = '#AEBAC6';
  roundRectPath(ctx, -17, -28, 34, 56, 8); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.save(); ctx.translate(212, -2); ctx.rotate(0.14);
  ctx.fillStyle = '#DCE4ED';
  roundRectPath(ctx, -17, -28, 34, 56, 8); ctx.fill(); ctx.stroke();
  ctx.restore();

  // Warm Golden Desk-Lamp Directional Light Wash across Open Record & Dog Tags
  const docGlow = ctx.createRadialGradient(130, -140, 20, 120, -100, 420);
  docGlow.addColorStop(0, 'rgba(255, 178, 64, 0.34)');
  docGlow.addColorStop(0.55, 'rgba(245, 136, 40, 0.14)');
  docGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = docGlow;
  ctx.fillRect(-260, -260, 560, 520);
  ctx.restore();
  ctx.restore();

  // Huge Stroked Display Serif Year Flip Counter ("1993 -> 2026") fading out during zoom!
  let curYear = years[0][1];
  for (const [yt, yv] of years) if (t >= yt) curYear = yv;
  const yrA = 1 - clamp((t - (openAt - 0.5)) / 0.6);
  if (yrA > 0.01) {
    ctx.save();
    ctx.font = `900 84px ${SERIF}`;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 14;
    ctx.strokeStyle = `rgba(14, 12, 10, ${yrA})`;
    ctx.strokeText(curYear, 48, 104);
    ctx.fillStyle = `rgba(244, 235, 220, ${yrA})`;
    ctx.fillText(curYear, 48, 104);
    ctx.restore();
  }
}



/**
 * Load faster-whisper word timestamps (`data/words.json`) for lip-sync & cue locking.
 */
export async function loadWordClock(url = './data/words.json') {
  try {
    const res = await fetch(url);
    const data = await res.json();
    return data.words || [];
  } catch {
    return [];
  }
}

/**
 * Compute deterministic mouth opening amplitude [0..1] from `words.json` at timestamp `t`.
 */
export function getMouthOpen(words, t) {
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (t >= w.s && t <= w.e) {
      const u = (t - w.s) / Math.max(0.05, w.e - w.s);
      return Math.sin(u * Math.PI) * (0.55 + 0.45 * Math.abs(Math.sin(t * 28)));
    }
  }
  return 0;
}

/**
 * Resolve exact onset timestamp (seconds) of the Nth occurrence of a word in `words.json`.
 */
export function wordTime(words, query, occurrence = 1, fallback = 0) {
  const re = query instanceof RegExp ? query : new RegExp(`^${String(query).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
  let seen = 0;
  for (let i = 0; i < words.length; i++) {
    const clean = String(words[i].w || '').replace(/^[^\w]+|[^\w]+$/g, '');
    if (re.test(clean)) {
      seen++;
      if (seen === occurrence) return words[i].s;
    }
  }
  return fallback;
}

/**
 * Reusable 3-joint articulated studio boom mic arm with shock mount, pop filter, and XLR cable.
 */
export function drawArticulatedBoomMic(ctx, {
  clampX = 760, clampY = 1100, elbowX = 830, elbowY = 840, micX = 1110, micY = 695,
  scale = 1, ledColor = '#EF4444',
} = {}) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#0D0E12';
  ctx.lineWidth = 7 * scale;
  ctx.beginPath();
  ctx.moveTo(clampX - 18 * scale, clampY);
  ctx.bezierCurveTo(
    clampX - 45 * scale, lerp(clampY, elbowY, 0.45),
    elbowX - 55 * scale, elbowY + 55 * scale,
    micX - 28 * scale, micY + 42 * scale
  );
  ctx.stroke();

  const drawStrutPair = (x1, y1, x2, y2, sep) => {
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const nx = -Math.sin(ang) * sep;
    const ny = Math.cos(ang) * sep;
    for (const s of [-1, 1]) {
      ctx.strokeStyle = '#0E0F14'; ctx.lineWidth = 10 * scale;
      ctx.beginPath(); ctx.moveTo(x1 + nx * s, y1 + ny * s); ctx.lineTo(x2 + nx * s, y2 + ny * s); ctx.stroke();
      ctx.strokeStyle = '#2B313C'; ctx.lineWidth = 5 * scale; ctx.stroke();
    }
  };
  drawStrutPair(clampX, clampY, elbowX, elbowY, 8 * scale);
  drawStrutPair(elbowX, elbowY, micX - 24 * scale, micY + 26 * scale, 6 * scale);

  for (const [jx, jy, jr] of [[elbowX, elbowY, 14 * scale], [micX - 24 * scale, micY + 26 * scale, 10 * scale]]) {
    ctx.fillStyle = '#374151'; ctx.strokeStyle = '#0E0F14'; ctx.lineWidth = 3 * scale;
    ctx.beginPath(); ctx.arc(jx, jy, jr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#9CA3AF'; ctx.beginPath(); ctx.arc(jx, jy, jr * 0.4, 0, Math.PI * 2); ctx.fill();
  }

  ctx.save();
  ctx.translate(micX, micY);
  ctx.scale(scale, scale);
  ctx.rotate(0.42);
  ctx.strokeStyle = '#0E0F14'; ctx.lineWidth = 4;
  roundRectPath(ctx, -26, -12, 52, 54, 10); ctx.stroke();
  ctx.fillStyle = '#2A303B'; ctx.lineWidth = 3.5;
  roundRectPath(ctx, -18, -32, 36, 72, 16); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#475569';
  roundRectPath(ctx, -17, -32, 34, 34, 15); ctx.fill(); ctx.stroke();
  ctx.fillStyle = ledColor;
  ctx.beginPath(); ctx.arc(0, 18, 4.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#141418'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-18, 28); ctx.quadraticCurveTo(-48, 22, -44, -14); ctx.stroke();
  ctx.fillStyle = 'rgba(15, 18, 26, 0.82)'; ctx.strokeStyle = '#1F2937'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(-44, -18, 9, 26, -0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
}

export const backOut = (t, c = 2.2) => {
  const u = clamp(t);
  return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2);
};

export const CUTOUT_POSES = {
  idle: { ba1: 0.12, ba2: -0.12, fa1: -0.12, fa2: 0.12 },
  hips: { ba1: 0.38, ba2: -1.25, fa1: -0.38, fa2: 1.25 },
  cross: { ba1: -0.25, ba2: -1.75, fa1: 0.25, fa2: 1.75, bothFront: true },
  point: { ba1: 0.12, ba2: -0.12, fa1: -1.75, fa2: 0.15 },
  shrug: { ba1: 0.9, ba2: -1.7, fa1: -0.9, fa2: 1.7 },
  think: { ba1: -0.25, ba2: -1.75, fa1: -0.35, fa2: 2.75, bothFront: true },
  wave: { ba1: 0.12, ba2: -0.12, fa1: -2.6, fa2: 0.35 },
  up: { ba1: 2.6, ba2: -0.35, fa1: -2.6, fa2: 0.35 },
  sad: { ba1: 0.05, ba2: -0.05, fa1: -0.05, fa2: 0.05 },
  slump: { ba1: 0.08, ba2: 0.22, fa1: -0.08, fa2: -0.22 },
  hold: { ba1: 0.12, ba2: -0.12, fa1: -0.55, fa2: 1.6 },
  present: { ba1: 0.12, ba2: -0.12, fa1: -1.2, fa2: -0.3 },
  defend: { ba1: 0.72, ba2: -1.35, fa1: -1.45, fa2: -0.95, bothFront: true },
  reach: { ba1: 0.15, ba2: -0.18, fa1: -1.95, fa2: 0.25, bothFront: true },
};

export const CUTOUT_EXPR = {
  neutral: { brow: 0, smile: 0, look: 0, tilt: 0, mouthO: false },
  happy: { brow: -3, smile: 6, look: 0, tilt: 0, mouthO: false },
  worried: { brow: -6, smile: -4, look: 0, tilt: 1, mouthO: false },
  angry: { brow: 6, smile: -3, look: 0, tilt: 0, mouthO: false },
  sly: { brow: 4, smile: 5, look: 2, tilt: 0, mouthO: false },
  think: { brow: -4, smile: -1, look: 3, tilt: 0, mouthO: false },
  sad: { brow: -7, smile: -6, look: -1, tilt: 0, mouthO: false },
  shock: { brow: -9, smile: 0, look: 0, tilt: 0, mouthO: true },
};

/**
 * Smoothstep-interpolated 2-segment pose resolver: gestures = [[t, 'point'], ...].
 */
export function poseAt(gestures = [], defaultPose = 'idle', lt = 0, transDur = 0.45) {
  let cur = defaultPose;
  for (let i = 0; i < gestures.length; i++) {
    const [tt, p] = gestures[i];
    if (lt >= tt) {
      const k = ease.inOut(clamp((lt - tt) / transDur));
      if (k < 1) return { pose1: cur, pose2: p, k };
      cur = p;
    }
  }
  return { pose1: cur, pose2: null, k: 0 };
}

export function exprAt(exprEvents = [], defaultExpr = 'neutral', lt = 0) {
  let ex = defaultExpr;
  for (let i = 0; i < exprEvents.length; i++) {
    const [tt, x] = exprEvents[i];
    if (lt >= tt) ex = x;
  }
  return ex;
}

function _shadeShape(ctx, drawPathFn, drawShadowFn, baseCol, darkCol, lineCol = '#2B1C17', lw = 0) {
  drawPathFn();
  ctx.fillStyle = baseCol;
  ctx.fill();
  ctx.save();
  drawPathFn();
  ctx.clip();
  drawShadowFn();
  ctx.fillStyle = darkCol;
  ctx.fill();
  ctx.restore();
  if (lw > 0 && lineCol) {
    drawPathFn();
    ctx.strokeStyle = lineCol;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

function _cutoutArm(ctx, sx, sy, a1, a2, col, darkCol, skin, lineCol = '#2B1C17', lw = 0) {
  const ua = 88, fa = 80, w = 26;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(a1);
  _shadeShape(
    ctx,
    () => roundRectPath(ctx, -w / 2, -w * 0.42, w, ua + w * 0.45, w / 2),
    () => { ctx.beginPath(); ctx.rect(w * 0.15, -14, w, ua + 34); },
    col, darkCol, lineCol, lw
  );
  ctx.translate(0, ua);
  ctx.rotate(a2);
  _shadeShape(
    ctx,
    () => roundRectPath(ctx, -w / 2 + 1, -w * 0.46, w - 2, fa + w * 0.42, w / 2 - 1),
    () => { ctx.beginPath(); ctx.rect(w * 0.12, -14, w, fa + 24); },
    col, darkCol, lineCol, lw
  );
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(0, fa + 4, 13.5, 0, Math.PI * 2);
  ctx.fill();
  if (lw > 0 && lineCol) { ctx.strokeStyle = lineCol; ctx.lineWidth = lw; ctx.stroke(); }
  ctx.restore();
}

/**
 * Draw a keyframed lineless 2-segment Cutout Character (GrowKaz kinematics + clipped 1-tone shading)
 * with seed-desynced breathing/blinks, ground contact shadow, and smoothstep pose interpolation.
 */
export function drawCutoutCharacter(ctx, {
  x, y, scale = 1.25, t = 0, lt = 0, seed = 0, flip = false,
  pose = 'idle', gestures = [], expr = 'neutral', exprEvents = [],
  talking = false, mouthOpen = 0, skin = '#C98D68', skinShade = '#A9714F',
  hairCol = '#2B1F1A', hairStyle = 'short', shirt = '#E9E2D2', shirtShade = '#C9C0AE',
  jacket = null, jacketShade = '#2D526B', pants = '#3A3F4C', pantsShade = '#282C36',
  shoes = '#2D2A2A', tie = null, bandana = null, stetson = null,
  stubble = false, mustache = false, glasses = false, female = false, chubby = false,
  lineCol = '#121214', outlineWidth = 3.8,
} = {}) {
  const { pose1, pose2, k } = poseAt(gestures, pose, lt);
  const p = { ...(CUTOUT_POSES[pose1] || CUTOUT_POSES.idle) };
  if (pose2 && CUTOUT_POSES[pose2]) {
    const q = CUTOUT_POSES[pose2];
    for (const key of ['ba1', 'ba2', 'fa1', 'fa2']) p[key] = lerp(p[key], q[key], k);
    if (k > 0.5) p.bothFront = Boolean(q.bothFront);
  }
  const exName = exprAt(exprEvents, expr, lt);
  const ex = { ...(CUTOUT_EXPR[exName] || CUTOUT_EXPR.neutral) };
  if (talking && Math.floor(lt * 8) % 2 === 0) ex.mouthO = true;
  const blink = ((t + seed * 1.37) % 3.6) < 0.13;

  const ph = seed * 1.7;
  const breathe = Math.sin(t * 2.1 + ph) * 0.012;
  const bob = Math.sin(t * 2.1 + 0.6 + ph) * 1.6;
  const wid = chubby ? 1.25 : 1.0;
  const legh = 230;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * (flip ? -1 : 1), scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Ground contact shadow
  ctx.save();
  ctx.scale(1, 0.16);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.beginPath(); ctx.arc(0, 0, 110, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Legs + Shoes
  for (const lx of [-24, 24]) {
    _shadeShape(
      ctx,
      () => {
        ctx.beginPath();
        ctx.moveTo(lx - 22 * wid, -legh); ctx.lineTo(lx + 22 * wid, -legh);
        ctx.lineTo(lx + 19, -26); ctx.lineTo(lx - 19, -26); ctx.closePath();
      },
      () => { ctx.beginPath(); ctx.rect(lx + 6, -legh - 10, 34, legh); },
      pants, pantsShade, lineCol, outlineWidth
    );
    ctx.fillStyle = shoes;
    roundRectPath(ctx, lx - 22 + (lx > 0 ? 0 : -8), -30, 46, 30, 12);
    ctx.fill();
    if (outlineWidth > 0 && lineCol) { ctx.strokeStyle = lineCol; ctx.lineWidth = outlineWidth; ctx.stroke(); }
  }

  // Breathing Torso + Arms + Head
  ctx.save();
  ctx.translate(0, -legh + 2);
  ctx.scale(1 + breathe, 1 + breathe);
  ctx.translate(0, bob * 0.3);

  const sleeve = jacket || shirt;
  const sleeveShade = jacket ? jacketShade : shirtShade;
  if (!p.bothFront) _cutoutArm(ctx, -52 * wid, -150, p.ba1, p.ba2, sleeve, sleeveShade, skin, lineCol, outlineWidth);

  const tw = 56 * wid;
  _shadeShape(
    ctx,
    () => {
      ctx.beginPath();
      ctx.moveTo(-tw, -168);
      ctx.bezierCurveTo(-tw - 4, -100, -tw + 6, -40, -tw + 10, 6);
      ctx.lineTo(tw - 10, 6);
      ctx.bezierCurveTo(tw - 6, -40, tw + 4, -100, tw, -168);
      ctx.bezierCurveTo(30, -182, -30, -182, -tw, -168);
      ctx.closePath();
    },
    () => { ctx.beginPath(); ctx.rect(18, -200, 90, 230); },
    shirt, shirtShade, lineCol, outlineWidth
  );

  if (tie) {
    ctx.fillStyle = tie;
    ctx.beginPath();
    ctx.moveTo(-8, -168); ctx.lineTo(8, -168); ctx.lineTo(12, -60); ctx.lineTo(0, -44); ctx.lineTo(-12, -60);
    ctx.closePath(); ctx.fill();
    if (outlineWidth > 0 && lineCol) { ctx.strokeStyle = lineCol; ctx.lineWidth = outlineWidth; ctx.stroke(); }
  }
  if (jacket) {
    _shadeShape(
      ctx,
      () => {
        ctx.beginPath();
        ctx.moveTo(-tw - 2, -166); ctx.bezierCurveTo(-tw - 6, -100, -tw + 4, -40, -tw + 8, 10);
        ctx.lineTo(-14, 10); ctx.lineTo(-16, -70); ctx.lineTo(-26, -170); ctx.closePath();
      },
      () => { ctx.beginPath(); ctx.rect(0, 0, 0, 0); },
      jacket, jacketShade, lineCol, outlineWidth
    );
    _shadeShape(
      ctx,
      () => {
        ctx.beginPath();
        ctx.moveTo(tw + 2, -166); ctx.bezierCurveTo(tw + 6, -100, tw - 4, -40, tw - 8, 10);
        ctx.lineTo(14, 10); ctx.lineTo(16, -70); ctx.lineTo(26, -170); ctx.closePath();
      },
      () => { ctx.beginPath(); ctx.rect(0, -200, 90, 230); },
      jacket, jacketShade, lineCol, outlineWidth
    );
  }
  // Belt + Neck + Optional Bandana
  ctx.fillStyle = '#3A2A22';
  roundRectPath(ctx, -tw + 8, -4, 2 * tw - 16, 14, 3); ctx.fill();
  ctx.fillStyle = skinShade;
  roundRectPath(ctx, -15, -194, 30, 30, 8); ctx.fill();
  if (bandana) {
    ctx.fillStyle = bandana;
    ctx.beginPath(); ctx.moveTo(-32, -176); ctx.lineTo(32, -176); ctx.lineTo(0, -142); ctx.closePath(); ctx.fill();
    roundRectPath(ctx, -34, -184, 68, 15, 7); ctx.fill();
  }

  // Head
  ctx.save();
  ctx.translate(0, -238 + bob * 0.5);
  ctx.rotate(Math.sin(t * 0.9 + ph) * 0.025 + ex.tilt * 0.06);

  if (hairStyle === 'bun') {
    ctx.fillStyle = hairCol;
    ctx.beginPath(); ctx.arc(0, -64, 22, 0, Math.PI * 2); ctx.fill();
  } else if (hairStyle === 'long') {
    ctx.fillStyle = hairCol;
    roundRectPath(ctx, -46, -48, 92, 118, 40); ctx.fill();
  }

  for (const s of [-1, 1]) {
    ctx.save(); ctx.translate(s * 38, 4); ctx.scale(0.6, 1);
    ctx.fillStyle = s === 1 ? skinShade : skin;
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  const headPath = () => {
    ctx.beginPath();
    ctx.moveTo(-38, -30);
    if (female) {
      ctx.bezierCurveTo(-40, 10, -32, 36, -12, 50);
      ctx.bezierCurveTo(-4, 55, 4, 55, 12, 50);
      ctx.bezierCurveTo(32, 36, 40, 10, 37, -30);
    } else {
      ctx.bezierCurveTo(-42, 10, -36, 34, -16, 52);
      ctx.bezierCurveTo(-6, 60, 6, 60, 16, 52);
      ctx.bezierCurveTo(36, 34, 42, 10, 38, -30);
    }
    ctx.bezierCurveTo(30, -62, -30, -62, -38, -30);
    ctx.closePath();
  };
  _shadeShape(
    ctx, headPath,
    () => {
      ctx.beginPath();
      ctx.moveTo(14, -70); ctx.bezierCurveTo(30, 0, 30, 30, 8, 70);
      ctx.lineTo(60, 70); ctx.lineTo(60, -70); ctx.closePath();
    },
    skin, skinShade, lineCol, outlineWidth
  );

  if (stubble) {
    ctx.save(); headPath(); ctx.clip();
    ctx.fillStyle = 'rgba(52, 36, 28, 0.35)';
    ctx.beginPath();
    ctx.moveTo(-40, 12); ctx.bezierCurveTo(-30, 30, -20, 40, 0, 42);
    ctx.bezierCurveTo(20, 40, 30, 30, 40, 12); ctx.lineTo(40, 70); ctx.lineTo(-40, 70); ctx.closePath();
    ctx.fill(); ctx.restore();
  }
  if (mustache) {
    ctx.strokeStyle = hairCol; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-20, 26); ctx.bezierCurveTo(-10, 18, 10, 18, 20, 26); ctx.stroke();
  }
  ctx.fillStyle = skinShade;
  ctx.beginPath(); ctx.moveTo(2, -6); ctx.lineTo(10, 14); ctx.lineTo(-2, 16); ctx.closePath(); ctx.fill();

  for (const s of [-1, 1]) {
    const ex_ = s * 16;
    if (blink) {
      ctx.fillStyle = hairCol;
      roundRectPath(ctx, ex_ - 8, -7, 16, 3.2, 1.5); ctx.fill();
    } else {
      ctx.save(); ctx.translate(ex_, -6); ctx.scale(1.4, 1);
      ctx.fillStyle = '#FAF2E6'; ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#1E1410'; ctx.beginPath(); ctx.arc(ex_ + 1.5 + ex.look, -6, 3.6, 0, Math.PI * 2); ctx.fill();
    }
    const b = ex.brow;
    const inner = b > 0 ? b : b * 0.4;
    const outer = b > 0 ? 0 : b;
    const by = -21;
    const xIn = ex_ - s * 11, xOut = ex_ + s * 12;
    const bThick = female ? 4.5 : 6.2;
    ctx.fillStyle = hairCol;
    ctx.beginPath();
    ctx.moveTo(xOut, by + outer * 0.6 - bThick * 0.5);
    ctx.lineTo(xIn, by + inner * 0.6 + (b > 0 ? 2 : b < 0 ? -2 : 0) - bThick * 0.5);
    ctx.lineTo(xIn, by + inner * 0.6 + (b > 0 ? 2 : b < 0 ? -2 : 0) + bThick * 0.5);
    ctx.lineTo(xOut, by + outer * 0.6 + bThick * 0.5);
    ctx.closePath();
    ctx.fill();
  }
  if (glasses) {
    ctx.strokeStyle = 'rgba(42, 32, 28, 0.72)'; ctx.lineWidth = 2.2;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 16, -6, 11, 0, Math.PI * 2); ctx.stroke(); }
  }
  if (mouthOpen > 0.12 || ex.mouthO) {
    const mh = mouthOpen > 0.12 ? 4 + mouthOpen * 8 : 7;
    ctx.save(); ctx.translate(0, 35); ctx.scale(0.95, 1);
    ctx.fillStyle = '#4B1918'; ctx.beginPath(); ctx.ellipse(0, 0, 8.5, mh, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  } else {
    ctx.fillStyle = '#6A3024';
    ctx.beginPath();
    ctx.moveTo(-10, 34);
    ctx.bezierCurveTo(-4, 34 + ex.smile, 4, 34 + ex.smile, 10, 34);
    ctx.bezierCurveTo(4, 37.5 + ex.smile, -4, 37.5 + ex.smile, -10, 34);
    ctx.closePath();
    ctx.fill();
  }

  // Hair cap
  _shadeShape(
    ctx,
    () => {
      ctx.beginPath();
      ctx.moveTo(-41, -14); ctx.bezierCurveTo(-46, -64, 46, -72, 41, -14);
      ctx.bezierCurveTo(30, -36, -10, -44, -36, -26); ctx.closePath();
    },
    () => { ctx.beginPath(); ctx.rect(14, -80, 40, 80); },
    hairCol, hairCol, lineCol, outlineWidth
  );

  if (stetson) {
    ctx.save(); ctx.translate(0, -38);
    ctx.fillStyle = stetson;
    ctx.beginPath();
    ctx.moveTo(-34, 0); ctx.bezierCurveTo(-36, -40, -26, -62, 0, -54);
    ctx.bezierCurveTo(26, -62, 36, -40, 34, 0); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-86, -2); ctx.bezierCurveTo(-60, 12, 60, 12, 86, -2);
    ctx.bezierCurveTo(92, 8, 70, 16, 0, 18); ctx.bezierCurveTo(-70, 16, -92, 8, -86, -2);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  if (p.bothFront) _cutoutArm(ctx, -52 * wid, -150, p.ba1, p.ba2, sleeve, sleeveShade, skin, lineCol, outlineWidth);
  _cutoutArm(ctx, 52 * wid, -150, p.fa1, p.fa2, sleeve, sleeveShade, skin, lineCol, outlineWidth);

  ctx.restore();
  ctx.restore();
}

/**
 * Typewriter Speech or Thought Bubble anchored to character head with backOut pop.
 */
export function drawTypewriterBubble(ctx, lt, t0, t1, x, y, txt, {
  tipX = null, tipY = null, size = 32, maxw = 580, think = false, rot = -0.02,
} = {}) {
  if (lt < t0 || lt > t1 + 0.01) return;
  const s = backOut((lt - t0) / 0.3) * (1 - ease.inOut(clamp((lt - (t1 - 0.2)) / 0.2)));
  if (s <= 0.01) return;
  ctx.save();
  ctx.font = `700 ${size}px ${SANS}`;
  const words = txt.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = (cur ? `${cur} ${w}` : w);
    if (ctx.measureText(test).width > maxw && cur) { lines.push(cur); cur = w; }
    else cur = test;
  }
  if (cur) lines.push(cur);
  const lw = Math.max(...lines.map((l) => ctx.measureText(l).width));
  const bw = lw + 80, bh = lines.length * size * 1.3 + 46;
  const nch = Math.floor(txt.length * clamp((lt - t0) / Math.min(1.2, (t1 - t0) * 0.4)));

  ctx.translate(x, y);
  ctx.scale(Math.max(s, 0.001), Math.max(s, 0.001));
  ctx.rotate(rot);

  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  roundRectPath(ctx, -bw / 2 + 6, -bh / 2 + 8, bw, bh, Math.min(bh / 2, 45));
  ctx.fill();

  if (think && tipX !== null && tipY !== null) {
    [16, 11, 7].forEach((r, i) => {
      const fx = lerp(0, tipX - x, 0.45 + i * 0.2);
      const fy = lerp(bh / 2, tipY - y, 0.45 + i * 0.2);
      ctx.fillStyle = '#FCFBF7'; ctx.strokeStyle = '#2B1C17'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(fx, fy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });
  } else if (tipX !== null && tipY !== null) {
    const dx = clamp((tipX - x) * 0.3, -bw / 2 + 50, bw / 2 - 80);
    ctx.fillStyle = '#FCFBF7'; ctx.strokeStyle = '#2B1C17'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(dx - 24, bh / 2 - 6); ctx.lineTo(tipX - x, tipY - y); ctx.lineTo(dx + 24, bh / 2 - 6);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }

  ctx.fillStyle = '#FCFBF7'; ctx.strokeStyle = '#2B1C17'; ctx.lineWidth = 4;
  roundRectPath(ctx, -bw / 2, -bh / 2, bw, bh, Math.min(bh / 2, 45));
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#2B1C17';
  ctx.textAlign = 'left';
  let shown = 0;
  lines.forEach((line, i) => {
    const part = line.slice(0, Math.max(0, nch - shown));
    shown += line.length + 1;
    ctx.fillText(part, -lw / 2, -bh / 2 + 23 + size * 0.95 + i * size * 1.3);
  });
  ctx.restore();
}

export function drawStarRating(ctx, lt, t0, x, y, label = 'RATING', starsCount = 5) {
  if (lt < t0) return;
  const a = clamp((lt - t0) / 0.25);
  ctx.save();
  ctx.fillStyle = `rgba(255,255,255,${a})`;
  ctx.font = `900 34px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText(label, x, y);
  for (let i = 0; i < starsCount; i++) {
    const s = backOut((lt - t0 - 0.25 - i * 0.12) / 0.25);
    if (s <= 0.01) continue;
    ctx.save();
    ctx.translate(x - 96 + i * 48, y + 44);
    ctx.scale(Math.max(s, 0.001), Math.max(s, 0.001));
    ctx.fillStyle = '#F6C844'; ctx.strokeStyle = '#2B1C17'; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const r = k % 2 === 0 ? 20 : 9;
      const ang = -Math.PI / 2 + (k * Math.PI) / 5;
      if (k === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
      else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

export function drawAnimatedCounter(ctx, t, t0, t1, x, y, a, b, prefix = '$', size = 88, col = '#FFD95A') {
  if (t < t0) return;
  const v = Math.floor(lerp(a, b, ease.inOut(clamp((t - t0) / Math.max(0.5, (t1 - t0) * 0.6)))));
  const s = backOut((t - t0) / 0.28);
  const txt = `${prefix}${v.toLocaleString('en-US')}`;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(Math.max(s, 0.001), Math.max(s, 0.001));
  ctx.font = `900 ${size}px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillText(txt, 5, 7);
  ctx.fillStyle = col; ctx.fillText(txt, 0, 0);
  ctx.restore();
}
