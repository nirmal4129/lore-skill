/**
 * Rough Cinematic Lore-Cartoon Template with Proper Text Motion Graphics:
 * Thick slightly irregular black outlines, flat matte colors, pale paper-white skin where appropriate,
 * simplified geometric costumes/environments, muted palette + single accent,
 * zero watermarks/logos/random text, SWISS_EASE clip-reveals & word-locked kinetic typography.
 */
import {
  applyCamera,
  drawAdultCelRig,
  drawChapterCard,
  drawChibiRig,
  drawDashedDisappearItem,
  drawDoorwayLightAndShadow,
  drawRoughInkShape,
  drawToDoScroll,
  drawWoodenCrib,
  lerp,
  loadWordClock,
  prog,
  seededRand,
} from './lore_canvas_lib.js';
import {
  SWISS_EASE,
  drawClipRevealText,
  drawKineticWordLine,
  drawLightSweepMask,
} from './motion_graphics_lib.js';

await Promise.all([...document.fonts].map((f) => f.load()));
await document.fonts.ready;
const WORDS = await loadWordClock('./data/words.json');

const cv = document.getElementById('stage');
const ctx = cv.getContext('2d');
const W = 1920, H = 1080;

function drawBattlefieldEnv(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#D4D6D0');
  g.addColorStop(0.65, '#868A82');
  g.addColorStop(1, '#2D2E2A');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  const ridgePts = [[0, 740]];
  for (let x = 0; x <= W; x += 220) ridgePts.push([x, 420 + seededRand(x * 0.1) * 180]);
  ridgePts.push([W, 740]);
  drawRoughInkShape(ctx, ridgePts, {
    fill: '#383A35', inkColor: '#121214', lineWidth: 4.2, wobble: 2.0, seed: 3,
  });

  for (const [idx, px] of [180, 1620].entries()) {
    drawRoughInkShape(ctx, [[px, 160], [px + 110, 160], [px + 110, 840], [px, 840]], {
      fill: '#2B2C28', shade: '#1D1E1B',
      shadeFn: (c) => { c.beginPath(); c.rect(px + 65, 160, 50, 680); },
      inkColor: '#121214', lineWidth: 4.5, wobble: 1.8, seed: 10 + idx,
    });
  }

  // Single story-specific accent (amber flames)
  for (let i = 0; i < 16; i++) {
    const fx = i * 125;
    const fh = 95 + Math.sin(t * 7 + i) * 28;
    drawRoughInkShape(ctx, [[fx - 34, 840], [fx + Math.sin(t * 9 + i) * 14, 840 - fh], [fx + 44, 840]], {
      fill: i % 2 === 0 ? '#E88824' : '#F5B841', inkColor: '#121214', lineWidth: 3.0, wobble: 1.2, seed: 30 + i,
    });
  }

  drawRoughInkShape(ctx, [[-10, 825], [W + 10, 825], [W + 10, H + 10], [-10, H + 10]], {
    fill: '#252320', inkColor: '#121214', lineWidth: 4.5, wobble: 1.8, seed: 77,
  });
}

function drawCribScene(t, babyMood = 'angry', anger = false, sweat = false) {
  ctx.fillStyle = '#212936';
  ctx.fillRect(0, 0, W, H);

  drawRoughInkShape(ctx, [[-10, 760], [W + 10, 760], [W + 10, H + 10], [-10, H + 10]], {
    fill: '#382B22', inkColor: '#121214', lineWidth: 4, wobble: 1.5, seed: 5,
  });

  drawRoughInkShape(ctx, [[190, 140], [480, 140], [480, 470], [190, 470]], {
    fill: '#131822', inkColor: '#121214', lineWidth: 5, wobble: 1.6, seed: 8,
  });
  ctx.fillStyle = '#F2EFE6';
  ctx.strokeStyle = '#121214';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(380, 240, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawChibiRig(ctx, {
    x: 960, y: 595, scale: 1.4, t, pose: 'crib', mood: babyMood,
    skin: '#F2EDE4', swaddled: true, angerVein: anger, sweat, speaking: false,
  });
  drawWoodenCrib(ctx, 960, 650, 420);
}

window.renderFrame = function (t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);

  if (t < 3.4) {
    ctx.save();
    applyCamera(ctx, W, H, t, 0, 3.4, { zoomFrom: 1.0, zoomTo: 1.06, panX: [0, -24] });
    drawBattlefieldEnv(t);
    drawAdultCelRig(ctx, {
      x: 1220, y: 495, scale: 1.45, t, pose: 'walk', weapon: 'claw',
      skin: '#F2EDE4', skinShade: '#D2CBBF', speaking: false, rimColor: '#E88824',
    });
    ctx.restore();

    // Proper font, color & SWISS_EASE clip-reveal + metallic sweep (zero watermark)
    const tu = prog(t, 0.35, 0.72);
    if (tu > 0) {
      drawLightSweepMask(ctx, 90, 140, 740, 130, prog(t, 0.45, 1.25), (c) => {
        c.save();
        c.font = '900 68px "Cinzel", serif';
        c.lineWidth = 7;
        c.strokeStyle = 'rgba(14, 14, 16, 0.92)';
        c.strokeText('THE HERO', 110, 220);
        drawClipRevealText(c, 'THE HERO', 110, 220, tu, {
          font: '900 68px "Cinzel", serif', color: '#FFF8EC', letterSpacing: '0.06em', ease: SWISS_EASE,
        });
        c.restore();
      });
      ctx.strokeStyle = '#E88824';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(110, 238);
      ctx.lineTo(110 + 410 * SWISS_EASE(prog(t, 0.42, 0.82)), 238);
      ctx.stroke();
    }
    if (WORDS.length >= 6) {
      drawKineticWordLine(ctx, WORDS.slice(0, 6).map((w) => ({ word: w.w.toUpperCase(), t0: w.s, t1: w.e })), t, 110, 292, {
        font: '700 30px "Cinzel", serif', color: 'rgba(245, 240, 230, 0.4)', activeColor: '#FFF8EC', accentColor: '#F5B841', align: 'left', pillBg: null,
      });
    }
  } else if (t < 7.6) {
    drawBattlefieldEnv(t);
    drawToDoScroll(ctx, W, H, t, 3.4, "HERO'S TO-DO LIST", [
      { label: 'Survive the trials', sub: '(on Fenris)', showAt: 3.6, strikeAt: 4.3 },
      { label: 'Forge the weapon', sub: '(Trueclaw)', showAt: 4.7, strikeAt: 5.4 },
    ]);
    const fade = prog(t, 7.2, 7.6);
    if (fade > 0) {
      ctx.fillStyle = `rgba(10, 12, 18, ${fade * 0.92})`;
      ctx.fillRect(0, 0, W, H);
    }
  } else if (t < 13.5) {
    ctx.save();
    const zoomOut = lerp(1.32, 1.0, prog(t, 10.2, 11.4));
    applyCamera(ctx, W, H, t, 7.6, 13.5, { zoomFrom: zoomOut, zoomTo: zoomOut });
    drawCribScene(t, t > 11.3 ? 'shocked' : 'angry', t > 8.6 && t < 11.0, t > 11.3);
    drawDoorwayLightAndShadow(ctx, W, H, t, 10.3, 11.2);
    ctx.restore();
    drawDashedDisappearItem(ctx, 1340, 300, 96, t, 8.6, (c, x, y, s, a) => {
      c.save();
      c.globalAlpha = a;
      c.fillStyle = '#D4A847';
      c.strokeStyle = '#121214';
      c.lineWidth = 4;
      c.beginPath();
      c.arc(x, y, s * 0.4, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.restore();
    });
    drawClipRevealText(ctx, 'NO ARMOR.', 960, 395, prog(t, 8.6, 8.9), {
      font: '700 44px "Oswald", sans-serif', color: '#FFF6E5', align: 'center',
    });
  } else {
    drawChapterCard(ctx, W, H, t, 13.5, 16.0, 'CHAPTER I', 'The Beginning', '');
  }
};

window.READY = true;
window.renderFrame(0);
