/**
 * Reusable Three.js Cel-Shaded (OutlineEffect + MeshToonMaterial) Scene Helpers
 * for @Borninlore-style Hybrid 3D/2D Documentaries.
 */
import * as THREE from 'three';
import { OutlineEffect } from 'three/addons/effects/OutlineEffect.js';

export function makeToonGradient(steps = 3) {
  const data = new Uint8Array(steps * 4);
  for (let i = 0; i < steps; i++) {
    const v = steps === 2 ? (i === 0 ? 118 : 255) : (i === 0 ? 94 : i === 1 ? 186 : 255);
    data[i * 4 + 0] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, steps, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

export function createToonEngine(W = 1920, H = 1080) {
  const glCanvas = document.createElement('canvas');
  glCanvas.width = W;
  glCanvas.height = H;

  const renderer = new THREE.WebGLRenderer({
    canvas: glCanvas,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  });
  renderer.setSize(W, H, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const outlineEffect = new OutlineEffect(renderer, {
    defaultThickness: 0.0032,
    defaultColor: [0.05, 0.05, 0.07],
    defaultAlpha: 1.0,
    defaultKeepAlive: true,
  });
  outlineEffect.autoClear = true;

  const TOON_3 = makeToonGradient(3);
  const TOON_2 = makeToonGradient(2);

  function toonMat(color, {
    steps = 3, emissive = 0x000000, emissiveIntensity = 0,
    outline = true, thickness = 0.0032, side = THREE.FrontSide,
    map = null, transparent = false, opacity = 1,
  } = {}) {
    const m = new THREE.MeshToonMaterial({
      color,
      gradientMap: steps === 2 ? TOON_2 : TOON_3,
      emissive,
      emissiveIntensity,
      side,
      map,
      transparent,
      opacity,
    });
    m.userData.outlineParameters = {
      thickness: outline ? thickness : 0,
      color: [0.05, 0.05, 0.07],
      alpha: outline ? 1.0 : 0.0,
      visible: outline,
    };
    return m;
  }

  return { glCanvas, renderer, outlineEffect, toonMat, TOON_2, TOON_3 };
}

export function makeCanvasTex(cw, ch, drawFn) {
  const c = document.createElement('canvas');
  c.width = cw;
  c.height = ch;
  const g = c.getContext('2d');
  drawFn(g, cw, ch);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Invisible shadow-casting 4-pane window gobo for sunlight/moonlight sweeps across 3D desks.
 */
export function createWindowGobo(scene, { y = 7.6, rotY = 0.42 } = {}) {
  const windowGobo = new THREE.Group();
  const barMat = new THREE.MeshBasicMaterial({ color: 0x000000, colorWrite: false, depthWrite: false });
  // Critical: disable OutlineEffect inverted-hull outlines so the invisible gobo never draws grey bars!
  barMat.userData.outlineParameters = { visible: false, thickness: 0, alpha: 0 };
  for (const bx of [-4.5, 0, 4.5]) {
    const vbar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 9), barMat);
    vbar.position.set(bx, 0, 0);
    vbar.castShadow = true;
    windowGobo.add(vbar);
  }
  for (const bz of [-4.5, 0, 4.5]) {
    const hbar = new THREE.Mesh(new THREE.BoxGeometry(9, 0.2, 0.42), barMat);
    hbar.position.set(0, 0, bz);
    hbar.castShadow = true;
    windowGobo.add(hbar);
  }
  windowGobo.position.set(0, y, 0);
  windowGobo.rotation.y = rotY;
  scene.add(windowGobo);
  return windowGobo;
}
