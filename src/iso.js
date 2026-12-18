// Isometric projection & geometry helpers (2:1 diamond grid)
export const TILE_W = 32;
export const TILE_H = 16;
export const CANVAS_W = 480;
export const CANVAS_H = 270;

export function worldToScreen(wx, wy, camX = 0, camY = 0) {
  return {
    x: (wx - wy) * (TILE_W * 0.5) - camX + CANVAS_W * 0.5,
    y: (wx + wy) * (TILE_H * 0.5) - camY + CANVAS_H * 0.5,
  };
}

export function screenToWorld(sx, sy, camX = 0, camY = 0) {
  const ax = sx - CANVAS_W * 0.5 + camX;
  const ay = sy - CANVAS_H * 0.5 + camY;
  const halfW = TILE_W * 0.5;
  const halfH = TILE_H * 0.5;
  return {
    x: (ax / halfW + ay / halfH) * 0.5,
    y: (ay / halfH - ax / halfW) * 0.5,
  };
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

// Convert world-space direction vector (dx, dy) into screen-space angle
export function worldDirToScreenAngle(dx, dy) {
  const sx = (dx - dy) * (TILE_W * 0.5);
  const sy = (dx + dy) * (TILE_H * 0.5);
  return Math.atan2(sy, sx);
}

// Quantize screen-space direction to 8 directional indices:
// 0: E, 1: SE, 2: S, 3: SW, 4: W, 5: NW, 6: N, 7: NE
export function screenAngleToDir8(angle) {
  const oct = Math.round(angle / (Math.PI / 4));
  return ((oct % 8) + 8) % 8;
}

// Deterministic pseudo-random hash for tile variation
export function hash2D(x, y) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
