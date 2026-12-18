// Procedural high-detail gothic horror textures (wet puddles, weathered stone, live CRT static/eyes)
import * as THREE from "../vendor/three.module.min.js";

function hash2(x, y) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function smoothNoise(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x, y, octaves = 4) {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    val += smoothNoise(x * freq, y * freq) * amp;
    freq *= 2.02;
    amp *= 0.5;
  }
  return val;
}

// Organic mottled wet ground + irregular moonlit puddles (NO visible diamond grid!)
export function createGroundTextures() {
  const size = 512;
  const colorCanvas = document.createElement("canvas");
  const roughCanvas = document.createElement("canvas");
  const bumpCanvas = document.createElement("canvas");
  colorCanvas.width = roughCanvas.width = bumpCanvas.width = size;
  colorCanvas.height = roughCanvas.height = bumpCanvas.height = size;

  const cctx = colorCanvas.getContext("2d");
  const rctx = roughCanvas.getContext("2d");
  const bctx = bumpCanvas.getContext("2d");

  const cImg = cctx.createImageData(size, size);
  const rImg = rctx.createImageData(size, size);
  const bImg = bctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Seamless tiling via domain warp on [0..1]
      const u = x / size;
      const v = y / size;
      const wx = u * 8;
      const wy = v * 8;

      const base = fbm(wx, wy, 4);
      const fine = fbm(wx * 3.5 + 13.7, wy * 3.5 + 9.2, 3);
      const puddleMask = fbm(wx * 0.9 + 31.1, wy * 0.9 + 17.4, 4);
      const mossMask = fbm(wx * 1.4 + 5.2, wy * 1.4 + 41.8, 3);

      // Irregular reflective wet puddles (matches the cool moonlit puddles in reference!)
      const isPuddle = puddleMask > 0.57;
      const puddleEdge = Math.max(0, Math.min(1, (puddleMask - 0.53) / 0.08));

      // Base dark charcoal-slate soil / weathered stone
      let r = 34 + base * 24 + fine * 12;
      let g = 39 + base * 27 + fine * 13;
      let b = 52 + base * 34 + fine * 16;

      // Muted damp moss patches
      if (mossMask > 0.56 && !isPuddle) {
        const m = (mossMask - 0.56) * 2.1;
        r -= m * 6;
        g += m * 9;
        b -= m * 4;
      }

      // Cool slate-blue puddle tint & glossy reflection roughness
      let rough = 215 + fine * 30;
      let bump = 110 + base * 65 + fine * 55;

      if (puddleEdge > 0) {
        const pr = 78 + fine * 18;
        const pg = 98 + fine * 20;
        const pb = 128 + fine * 22;
        r = r + (pr - r) * puddleEdge * 0.72;
        g = g + (pg - g) * puddleEdge * 0.72;
        b = b + (pb - b) * puddleEdge * 0.72;
        rough = rough * (1 - puddleEdge) + 22 * puddleEdge; // smooth mirror-like water
        bump = bump * (1 - puddleEdge) + 128 * puddleEdge;  // flat water surface
      }

      const idx = (y * size + x) * 4;
      cImg.data[idx] = Math.max(0, Math.min(255, r));
      cImg.data[idx + 1] = Math.max(0, Math.min(255, g));
      cImg.data[idx + 2] = Math.max(0, Math.min(255, b));
      cImg.data[idx + 3] = 255;

      const rv = Math.max(0, Math.min(255, rough));
      rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rv;
      rImg.data[idx + 3] = 255;

      const bv = Math.max(0, Math.min(255, bump));
      bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = bv;
      bImg.data[idx + 3] = 255;
    }
  }

  cctx.putImageData(cImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);
  bctx.putImageData(bImg, 0, 0);

  const setup = (canvas, isColor) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(5, 5);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  return {
    map: setup(colorCanvas, true),
    roughnessMap: setup(roughCanvas, false),
    bumpMap: setup(bumpCanvas, false),
  };
}

// Weathered gothic stone texture for pillars, statues, pedestals & cathedral arches
export function createStoneTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n1 = fbm((x / size) * 7, (y / size) * 7, 4);
      const n2 = fbm((x / size) * 18 + 11, (y / size) * 18 + 3, 3);
      // Weathering & damp streaks near bottom
      const damp = Math.max(0, (y / size - 0.65) * 1.4);
      let r = (74 + n1 * 48 + n2 * 18) * (1 - damp * 0.35);
      let g = (84 + n1 * 52 + n2 * 20) * (1 - damp * 0.32);
      let b = (102 + n1 * 58 + n2 * 22) * (1 - damp * 0.28);

      const idx = (y * size + x) * 4;
      img.data[idx] = Math.min(255, r);
      img.data[idx + 1] = Math.min(255, g);
      img.data[idx + 2] = Math.min(255, b);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Subtle carved block mortar lines
  ctx.strokeStyle = "rgba(18, 22, 32, 0.38)";
  ctx.lineWidth = 2;
  for (let row = 0; row < 4; row++) {
    const yy = row * 64;
    ctx.beginPath();
    ctx.moveTo(0, yy);
    ctx.lineTo(size, yy);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Live animated CRT screen texture (static + optional golden-amber vertical slit eye)
export class CRTTextureAnimator {
  constructor() {
    this.staticSet = this._makeChannel(false, false);
    this.eyeSet = this._makeChannel(true, false);
    this.tunedSet = this._makeChannel(true, true);
    this.accum = 0;
  }

  _makeChannel(hasEye, tuned) {
    const canvas = document.createElement("canvas");
    canvas.width = 48;
    canvas.height = 36;
    const ctx = canvas.getContext("2d");
    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    return { canvas, ctx, tex, hasEye, tuned };
  }

  update(dt, time) {
    this.accum += dt;
    if (this.accum < 0.085) return; // ~12fps authentic CRT static flicker
    this.accum = 0;
    this._redraw(this.staticSet, time);
    this._redraw(this.eyeSet, time);
    this._redraw(this.tunedSet, time);
  }

  _redraw(ch, time) {
    const { ctx, canvas, hasEye, tuned, tex } = ch;
    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = tuned ? "#1c1208" : "#101520";
    ctx.fillRect(0, 0, w, h);

    // Static snow scanlines
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        const r = Math.random();
        if (r > 0.62) {
          ctx.fillStyle = tuned
            ? r > 0.85 ? "#ffcf6e" : "#8f5a1e"
            : r > 0.86 ? "#dce6f7" : "#5e6e8a";
          ctx.fillRect(x, y, 2, 1);
        }
      }
    }

    // Golden-amber vertical slit eye
    if (hasEye) {
      const blink = !tuned && Math.sin(time * 1.1) > 0.96;
      if (!blink) {
        const cx = w * 0.5;
        const cy = h * 0.5;
        const rx = tuned ? 10 : 8;
        const ry = tuned ? 13 : 11;
        ctx.fillStyle = "#ff9618";
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#fff1bd";
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * 0.6, ry * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#180802";
        ctx.fillRect(Math.round(cx - 1), Math.round(cy - ry * 0.72), 2, Math.round(ry * 1.44));
      }
    }

    tex.needsUpdate = true;
  }
}
