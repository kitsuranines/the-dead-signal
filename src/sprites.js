// Pixel-art isometric rendering for The Dead Signal (480x270 crisp pixel canvas)
import { TILE_W, TILE_H, hash2D } from "./iso.js";

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

// Draw an isometric ground diamond tile
export function drawTile(ctx, sx, sy, type, tx, ty, time) {
  const hw = TILE_W * 0.5;
  const hh = TILE_H * 0.5;
  const h = hash2D(tx, ty);

  let fill = "#161b26";
  let edge = "#10141d";
  if (type === 1) {
    fill = h > 0.55 ? "#191e2a" : h > 0.25 ? "#161a24" : "#1c1f29";
    edge = "#11151e";
  } else if (type === 2) {
    // Wet reflective puddle
    fill = "#182334";
    edge = "#131b28";
  } else if (type === 3) {
    // Cracked gothic courtyard flagstone
    fill = h > 0.6 ? "#272f40" : h > 0.3 ? "#222938" : "#2b3345";
    edge = "#161b26";
  } else if (type === 4) {
    // Elevated cathedral marble
    fill = h > 0.5 ? "#30394d" : "#2a3244";
    edge = "#1c2230";
  }

  ctx.beginPath();
  ctx.moveTo(Math.round(sx), Math.round(sy - hh));
  ctx.lineTo(Math.round(sx + hw), Math.round(sy));
  ctx.lineTo(Math.round(sx), Math.round(sy + hh));
  ctx.lineTo(Math.round(sx - hw), Math.round(sy));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Texture speckles & wet reflections
  if (type === 1 && h > 0.78) {
    px(ctx, sx - 5 + (h * 9) % 8, sy - 1, 2, 1, "#252b3b");
  } else if (type === 2) {
    // Subtle shimmering puddle glint
    const shimmer = Math.sin(time * 2.2 + tx * 1.7 + ty * 2.3) * 0.5 + 0.5;
    px(ctx, sx - 6, sy - 1, 7, 1, shimmer > 0.5 ? "#364b6b" : "#26364f");
    px(ctx, sx - 2, sy + 2, 5, 1, "#223147");
    if (shimmer > 0.82) {
      px(ctx, sx + 2, sy - 2, 3, 1, "#5c7599");
    }
  } else if (type === 3 && h > 0.7) {
    // Flagstone crack
    px(ctx, sx - 4, sy, 6, 1, "#181d29");
    px(ctx, sx + 1, sy + 1, 3, 1, "#181d29");
  } else if (type === 4) {
    // Subtle warm cathedral reflection
    if (h > 0.65) px(ctx, sx - 3, sy - 1, 6, 1, "#3d465c");
  }
}

// Looming Gothic Cathedral Backdrop in the north mist (Ref #3)
export function drawCathedralBackdrop(ctx, anchorX, anchorY, time, sealsLit) {
  const x = Math.round(anchorX);
  const y = Math.round(anchorY - 12);

  ctx.save();
  // Distant misty glow behind cathedral
  const glowIntensity = 0.14 + sealsLit * 0.08 + Math.sin(time * 1.5) * 0.02;
  const grad = ctx.createRadialGradient(x, y - 55, 8, x, y - 55, 115);
  grad.addColorStop(0, `rgba(255, 186, 74, ${glowIntensity})`);
  grad.addColorStop(0.6, "rgba(48, 56, 78, 0.08)");
  grad.addColorStop(1, "rgba(8, 10, 16, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(x - 130, y - 165, 260, 180);

  // Main silhouette body
  px(ctx, x - 68, y - 92, 136, 92, "#0c0f17");
  px(ctx, x - 48, y - 118, 96, 118, "#0f131d");

  // Tall gothic spires & flying buttresses
  const spires = [
    [-64, 108, 10], [-44, 136, 12], [-22, 152, 14],
    [0, 174, 18], [22, 152, 14], [44, 136, 12], [64, 108, 10],
  ];
  for (const [ox, h, w] of spires) {
    ctx.fillStyle = "#111520";
    ctx.beginPath();
    ctx.moveTo(x + ox - w * 0.5, y - 50);
    ctx.lineTo(x + ox, y - h);
    ctx.lineTo(x + ox + w * 0.5, y - 50);
    ctx.closePath();
    ctx.fill();
    // Spire highlight
    px(ctx, x + ox, y - h, 1, h - 52, "#1f2638");
  }

  // Arched bridges / buttresses
  ctx.fillStyle = "#131824";
  ctx.fillRect(x - 95, y - 62, 32, 6);
  ctx.fillRect(x + 63, y - 62, 32, 6);
  ctx.fillRect(x - 90, y - 62, 5, 58);
  ctx.fillRect(x + 85, y - 62, 5, 58);

  // Warm golden stained-glass Rose Window & tall lancet windows
  const winGlow = sealsLit === 3 ? "#ffd573" : "#c78b36";
  const winCore = sealsLit === 3 ? "#fff4c7" : "#f0b654";

  // Rose window
  ctx.fillStyle = winGlow;
  ctx.beginPath();
  ctx.arc(x, y - 92, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#131722";
  ctx.fillRect(x - 11, y - 93, 22, 2);
  ctx.fillRect(x - 1, y - 103, 2, 22);
  ctx.fillStyle = winCore;
  ctx.fillRect(x - 3, y - 95, 6, 6);

  // Tall gothic lancet windows
  for (const wx of [-22, -10, 0, 10, 22]) {
    const wh = wx === 0 ? 34 : Math.abs(wx) === 10 ? 28 : 22;
    px(ctx, x + wx - 2, y - 46 - wh, 4, wh, winGlow);
    px(ctx, x + wx - 1, y - 44 - wh, 2, wh - 4, winCore);
  }
  ctx.restore();
}

// Draw the Cathedral Gate with 3 Amber Eye Seals
export function drawCathedralGate(ctx, sx, sy, time, tunedList, unlocked, openAnim) {
  const x = Math.round(sx);
  const y = Math.round(sy);

  // Stone arch pillars
  px(ctx, x - 30, y - 54, 12, 56, "#252c3d");
  px(ctx, x - 29, y - 54, 3, 56, "#3a445c");
  px(ctx, x + 18, y - 54, 12, 56, "#252c3d");
  px(ctx, x + 19, y - 54, 3, 56, "#3a445c");
  // Arch lintel
  px(ctx, x - 33, y - 60, 66, 9, "#2d354a");
  px(ctx, x - 31, y - 60, 62, 2, "#46526e");

  // Golden gateway interior light when unlocked
  if (unlocked) {
    const pulse = 0.55 + Math.sin(time * 3.2) * 0.15;
    ctx.save();
    ctx.globalAlpha = pulse;
    px(ctx, x - 18, y - 51, 36, 52, "#ffae2b");
    px(ctx, x - 11, y - 48, 22, 48, "#fff0bd");
    ctx.restore();
  } else {
    px(ctx, x - 18, y - 51, 36, 52, "#090b12");
  }

  // Wrought-iron gate doors (slide open when unlocked)
  const slide = Math.round(openAnim * 16);
  // Left door
  px(ctx, x - 18 - slide, y - 50, 17, 50, "rgba(10,12,18,0.85)");
  for (let i = 0; i < 4; i++) {
    px(ctx, x - 16 - slide + i * 4, y - 50, 2, 50, "#1c2230");
  }
  // Right door
  px(ctx, x + 1 + slide, y - 50, 17, 50, "rgba(10,12,18,0.85)");
  for (let i = 0; i < 4; i++) {
    px(ctx, x + 3 + slide + i * 4, y - 50, 2, 50, "#1c2230");
  }

  // Three Amber Eye Seals along the stone lintel
  const sealXs = [-16, 0, 16];
  sealXs.forEach((ox, idx) => {
    const lit = tunedList[idx];
    px(ctx, x + ox - 3, y - 58, 6, 6, lit ? "#ff9e1b" : "#151924");
    if (lit) {
      px(ctx, x + ox - 2, y - 57, 4, 4, "#fff2c2");
      px(ctx, x + ox, y - 57, 1, 4, "#240d02");
    }
  });
}

// Draw a CRT TV Box (helper for CRT stacks & Shrines)
function drawSingleCRT(ctx, x, y, w, h, time, seed, hasEye, tuned = false) {
  // Outer casing
  px(ctx, x, y, w, h, "#1e222e");
  px(ctx, x, y, w, 1, "#353c4f");
  px(ctx, x, y, 1, h, "#2d3345");
  px(ctx, x + w - 1, y, 1, h, "#0e1017");

  // Screen glass
  const sw = w - 4;
  const sh = h - 4;
  const sx = x + 2;
  const sy = y + 2;
  px(ctx, sx, sy, sw, sh, tuned ? "#21160a" : "#121620");

  // Animated static pixels
  const frame = Math.floor(time * 14 + seed);
  for (let py = 0; py < sh; py += 2) {
    for (let pxo = 0; pxo < sw; pxo += 2) {
      const n = hash2D(pxo + frame * 7, py + Math.floor(seed) * 13);
      if (n > 0.68) {
        px(ctx, sx + pxo, sy + py, 1, 1, tuned ? "#c98b32" : n > 0.88 ? "#c5d1e8" : "#5e6a82");
      }
    }
  }

  // Golden-amber vertical slit eye
  if (hasEye || tuned) {
    const blink = !tuned && Math.sin(time * 1.4 + seed) > 0.95;
    if (!blink) {
      const cx = sx + Math.floor(sw * 0.5);
      const cy = sy + Math.floor(sh * 0.5);
      px(ctx, cx - 2, cy - 3, 5, 7, "#ff991a");
      px(ctx, cx - 1, cy - 2, 3, 5, "#ffe9a8");
      px(ctx, cx, cy - 2, 1, 5, "#1a0a02");
    }
  }
}

// Draw a multi-TV CRT stack prop (Ref #3)
export function drawCRTStack(ctx, sx, sy, time, prop) {
  const x = Math.round(sx);
  const y = Math.round(sy);
  // Muddy shadow
  px(ctx, x - 13, y - 2, 26, 6, "rgba(4,6,10,0.65)");
  drawSingleCRT(ctx, x - 12, y - 13, 14, 12, time, prop.seed + 1, false);
  drawSingleCRT(ctx, x + 1, y - 11, 12, 10, time, prop.seed + 2, false);
  drawSingleCRT(ctx, x - 7, y - 23, 15, 12, time, prop.seed + 3, prop.hasEye);
}

// Draw a Cursed CRT Broadcast Shrine
export function drawShrine(ctx, sx, sy, time, shrine) {
  const x = Math.round(sx);
  const y = Math.round(sy);

  // Ground ritual ring
  ctx.save();
  ctx.strokeStyle = shrine.tuned ? "rgba(255, 180, 48, 0.72)" : "rgba(116, 138, 178, 0.35)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(x, y + 1, 19, 9, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Stone altar base
  px(ctx, x - 14, y - 6, 28, 8, "#222938");
  px(ctx, x - 13, y - 6, 26, 2, "#39445c");

  // Stacked cursed CRTs
  drawSingleCRT(ctx, x - 13, y - 18, 13, 12, time, shrine.id * 11 + 1, false, shrine.tuned);
  drawSingleCRT(ctx, x + 1, y - 18, 13, 12, time, shrine.id * 11 + 2, false, shrine.tuned);
  drawSingleCRT(ctx, x - 9, y - 33, 18, 15, time, shrine.id * 11 + 3, true, shrine.tuned);

  // Antennae / tangled cables on top
  px(ctx, x - 4, y - 40, 1, 7, "#3a4256");
  px(ctx, x + 4, y - 39, 1, 6, "#3a4256");
  if (shrine.tuned) {
    const bob = Math.sin(time * 4) * 2;
    px(ctx, x - 1, y - 44 + bob, 3, 3, "#ffd166");
  }
}

// Draw Weeping Gothic Stone Statue oozing animated dark tendrils (Ref #1)
export function drawWeepingStatue(ctx, sx, sy, time, seed = 0) {
  const x = Math.round(sx);
  const y = Math.round(sy);

  // Shadow & dark ooze pool
  ctx.fillStyle = "rgba(5, 7, 12, 0.78)";
  ctx.beginPath();
  ctx.ellipse(x, y + 2, 16, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pedestal
  px(ctx, x - 10, y - 8, 20, 10, "#2d3546");
  px(ctx, x - 9, y - 8, 6, 10, "#434f66");
  px(ctx, x - 12, y - 10, 24, 3, "#3b465c");

  // Draped weeping gothic figure
  px(ctx, x - 7, y - 28, 14, 18, "#3e495e");
  px(ctx, x - 6, y - 28, 5, 18, "#596782");
  // Hooded head
  px(ctx, x - 4, y - 35, 9, 8, "#4c5973");
  px(ctx, x - 3, y - 35, 4, 6, "#6f7f9e");
  px(ctx, x - 1, y - 32, 3, 3, "#1a202e");

  // Animated writhing black tendrils oozing from statue lap (Ref #1!)
  ctx.strokeStyle = "#0e0c14";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) {
    const angle = -0.5 + (i / 5) * 3.8;
    const len = 10 + (i % 3) * 4;
    const sway = Math.sin(time * 2.4 + i * 1.3 + seed) * 3.5;
    ctx.beginPath();
    ctx.moveTo(x + (i - 2.5) * 1.8, y - 14);
    ctx.quadraticCurveTo(
      x + Math.cos(angle) * len * 0.6 + sway,
      y - 6,
      x + Math.cos(angle) * len + sway * 1.2,
      y + 3 + Math.sin(angle) * 4
    );
    ctx.stroke();
  }
}

// Draw Wrought-Iron Fences, Stone Pillars, Gravestones, Braziers, Trees
export function drawProp(ctx, sx, sy, prop, time) {
  const x = Math.round(sx);
  const y = Math.round(sy);

  switch (prop.type) {
    case "crt_stack":
      drawCRTStack(ctx, x, y, time, prop);
      break;
    case "weeping_statue":
      drawWeepingStatue(ctx, x, y, time, prop.x + prop.y);
      break;
    case "pillar":
      px(ctx, x - 6, y - 32, 12, 34, "#2d3547");
      px(ctx, x - 5, y - 32, 4, 34, "#4b5770");
      px(ctx, x - 8, y - 35, 16, 4, "#3e485e");
      px(ctx, x - 7, y - 2, 14, 4, "#212736");
      break;
    case "fence_ne":
    case "fence_nw": {
      const dir = prop.type === "fence_ne" ? 1 : -1;
      for (let i = -2; i <= 2; i++) {
        const fx = x + i * 4;
        const fy = y + i * 2 * dir;
        px(ctx, fx, fy - 18, 1, 18, "#0f121a");
        px(ctx, fx, fy - 19, 1, 2, "#353e52"); // spear tip
      }
      ctx.strokeStyle = "#161b26";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x - 9, y - 14 - 4 * dir);
      ctx.lineTo(x + 9, y - 14 + 4 * dir);
      ctx.moveTo(x - 9, y - 5 - 4 * dir);
      ctx.lineTo(x + 9, y - 5 + 4 * dir);
      ctx.stroke();
      break;
    }
    case "cross":
      px(ctx, x - 1, y - 16, 3, 17, "#2e2420");
      px(ctx, x - 5, y - 12, 11, 2, "#3a2d27");
      px(ctx, x - 1, y - 16, 1, 16, "#4d3d35");
      break;
    case "gravestone":
      px(ctx, x - 5, y - 13, 10, 14, "#343d52");
      px(ctx, x - 4, y - 15, 8, 2, "#46526b");
      px(ctx, x - 3, y - 10, 6, 1, "#1e2433");
      px(ctx, x - 2, y - 7, 4, 1, "#1e2433");
      break;
    case "brazier": {
      px(ctx, x - 4, y - 12, 8, 13, "#1b202c");
      px(ctx, x - 6, y - 15, 12, 4, "#2c3447");
      // Flickering amber flame
      const fl = Math.sin(time * 9 + prop.x * 3) * 2;
      px(ctx, x - 3, y - 20 - fl * 0.5, 6, 6, "#e87817");
      px(ctx, x - 2, y - 22 - fl, 4, 5, "#ffbd38");
      px(ctx, x - 1, y - 19, 2, 3, "#fff4c7");
      break;
    }
    case "lore_tv":
      drawSingleCRT(ctx, x - 7, y - 10, 14, 11, time, prop.x * 9, true, false);
      break;
    case "cable_tree": {
      // Gnarled black dead tree with hanging cables (Ref #3)
      px(ctx, x - 4, y - 42, 8, 44, "#0d1017");
      px(ctx, x - 3, y - 42, 2, 42, "#1c2230");
      // Roots
      px(ctx, x - 9, y - 2, 6, 3, "#0d1017");
      px(ctx, x + 3, y - 1, 6, 3, "#0d1017");
      // Twisted branches
      ctx.strokeStyle = "#0e111a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y - 34);
      ctx.lineTo(x - 16, y - 48);
      ctx.moveTo(x, y - 38);
      ctx.lineTo(x + 15, y - 52);
      ctx.moveTo(x - 6, y - 40);
      ctx.lineTo(x - 12, y - 56);
      ctx.stroke();
      // Hanging cables swaying subtly
      ctx.strokeStyle = "#1a1f2b";
      ctx.lineWidth = 1;
      const sway = Math.sin(time * 1.4 + prop.x) * 1.5;
      ctx.beginPath();
      ctx.moveTo(x - 12, y - 45);
      ctx.quadraticCurveTo(x - 14 + sway, y - 24, x - 11, y - 12);
      ctx.moveTo(x + 11, y - 47);
      ctx.quadraticCurveTo(x + 13 + sway, y - 28, x + 9, y - 15);
      ctx.stroke();
      break;
    }
    case "autumn_tree": {
      // Dead/muted rust-autumn gothic tree (Ref #1)
      px(ctx, x - 4, y - 38, 7, 40, "#1d1a20");
      px(ctx, x - 3, y - 38, 2, 38, "#302a33");
      const puffs = [
        [-11, -44, 14, 10, "#4a2e28"],
        [2, -46, 15, 11, "#5c3930"],
        [-5, -53, 16, 11, "#6b4338"],
        [-14, -37, 11, 8, "#3b2420"],
        [7, -38, 11, 8, "#472c26"],
      ];
      for (const [ox, oy, w, h, col] of puffs) {
        px(ctx, x + ox, y + oy, w, h, col);
        px(ctx, x + ox + 2, y + oy + 1, w - 4, 2, "#805245");
      }
      break;
    }
  }
}

// Draw burnable dark tendril barrier
export function drawBarrier(ctx, sx, sy, barrier, time) {
  if (barrier.burned) return;
  const x = Math.round(sx);
  const y = Math.round(sy);
  const burning = barrier.burnTimer > 0;

  ctx.save();
  for (let i = -3; i <= 3; i++) {
    const sway = Math.sin(time * 3.5 + i * 1.1) * 2.5;
    px(ctx, x + i * 4 - 2, y - 22 + Math.abs(i) * 2, 4, 22 - Math.abs(i) * 2, burning ? "#3d1b0a" : "#0e0c14");
    px(ctx, x + i * 4 - 1 + sway, y - 26 + Math.abs(i) * 2, 2, 8, burning ? "#ff8c1a" : "#221d30");
  }
  if (burning) {
    px(ctx, x - 10, y - 18, 20, 12, "rgba(255, 155, 32, 0.72)");
    px(ctx, x - 6, y - 22, 12, 10, "rgba(255, 232, 155, 0.85)");
  }
  ctx.restore();
}

// Draw Nines — recognizable isometric pixel-art sprite (Ref #2)
export function drawNines(ctx, sx, sy, player, time) {
  const x = Math.round(sx);
  const y = Math.round(sy);

  // Facing info: dir8 -> 0:E, 1:SE, 2:S, 3:SW, 4:W, 5:NW, 6:N, 7:NE
  const dir = player.dir8;
  const facingBack = dir === 5 || dir === 6 || dir === 7;
  const facingLeft = dir === 3 || dir === 4 || dir === 5;
  const flip = facingLeft ? -1 : 1;

  const moving = player.moving;
  const walkCycle = moving ? Math.sin(player.walkTime * 11) : 0;
  const breath = Math.sin(time * 3.2) * 0.6;
  const bob = moving ? Math.abs(walkCycle) * -1.8 : breath;

  // Dodge phantom glow
  if (player.dodgeTimer > 0) {
    ctx.save();
    ctx.globalAlpha = 0.45;
    px(ctx, x - 5, y - 28, 10, 26, "#8fa8d6");
    ctx.restore();
  }

  // Ground shadow
  ctx.fillStyle = "rgba(4, 6, 10, 0.68)";
  ctx.beginPath();
  ctx.ellipse(x, y + 1, 8, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  const isHurt = player.hurtFlash > 0 && Math.floor(time * 30) % 2 === 0;
  const whiteFur = isHurt ? "#ffd6d6" : "#edf1f7";
  const furShade = isHurt ? "#d99a9a" : "#bcc6d9";
  const suitBlack = isHurt ? "#52252c" : "#11131a";
  const suitShine = "#434c63";
  const skin = "#f2cfc2";

  // Helper to draw her big fluffy white tail
  const drawTail = () => {
    const tailSway = Math.sin(time * 4.2 + (moving ? player.walkTime * 5 : 0)) * 2.2;
    const tx = x - flip * 7;
    const ty = y - 10 + bob;
    px(ctx, tx - (flip > 0 ? 7 : 0), ty - 2 + tailSway * 0.4, 8, 6, furShade);
    px(ctx, tx - (flip > 0 ? 9 : -1), ty - 5 + tailSway, 9, 6, whiteFur);
    px(ctx, tx - (flip > 0 ? 10 : -3), ty - 7 + tailSway, 6, 4, whiteFur);
  };

  // Tail behind when facing front/side
  if (!facingBack) drawTail();

  // --- LEGS & DEMON SLIPPERS ---
  const kickActive = player.kickTimer > 0;
  const legSwing = moving ? walkCycle * 3.2 : 0;

  if (kickActive) {
    // Dynamic kick pose!
    const stage = player.kickStage; // 1: snap, 2: side, 3: spinning heel
    // Planted leg
    px(ctx, x - flip * 2, y - 10, 3, 9, suitBlack);
    px(ctx, x - flip * 3, y - 2, 5, 3, "#101218"); // demon slipper
    px(ctx, x - flip * 1, y - 1, 1, 1, "#ff991a"); // slipper amber eye

    // Extended kicking leg
    const kx = x + flip * (stage === 3 ? 11 : 9);
    const ky = y - (stage === 3 ? 14 : stage === 2 ? 12 : 10);
    ctx.strokeStyle = suitBlack;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y - 10);
    ctx.lineTo(kx, ky);
    ctx.stroke();
    // Specular highlight on kicking leg
    px(ctx, x + flip * 4, y - 11, 3, 1, suitShine);
    // Kicking demon slipper
    px(ctx, kx - 2, ky - 2, 5, 4, "#0e1017");
    px(ctx, kx, ky - 1, 2, 1, "#ffae2b");

    // Snappy kick arc smear
    ctx.save();
    ctx.strokeStyle = stage === 3 ? "rgba(255, 196, 82, 0.85)" : "rgba(220, 232, 255, 0.72)";
    ctx.lineWidth = stage === 3 ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.arc(x, y - 12, stage === 3 ? 14 : 11, flip > 0 ? -0.9 : Math.PI - 0.8, flip > 0 ? 0.8 : Math.PI + 0.9);
    ctx.stroke();
    ctx.restore();
  } else {
    // Left & right legs in shiny black bodysuit
    const lOff = Math.round(legSwing);
    const rOff = Math.round(-legSwing);
    // Back leg
    px(ctx, x - 3, y - 10 + bob * 0.3, 3, 9, suitBlack);
    px(ctx, x - 4, y - 2 + lOff * 0.25, 4, 3, "#0d0f14");
    px(ctx, x - 3, y - 1 + lOff * 0.25, 1, 1, "#ff9d1c"); // demon slipper eye
    // Front leg
    px(ctx, x + 1, y - 10 + bob * 0.3, 3, 9, suitBlack);
    px(ctx, x + 2, y - 9 + bob * 0.3, 1, 5, suitShine); // latex shine
    px(ctx, x + 1, y - 7 + bob * 0.3, 3, 1, "#7d88a3"); // heart garter glint
    px(ctx, x + 1, y - 2 + rOff * 0.25, 4, 3, "#0d0f14");
    px(ctx, x + 3, y - 1 + rOff * 0.25, 1, 1, "#ff9d1c"); // demon slipper eye
  }

  // --- TORSO (Shiny black sleeveless bodysuit + pale shoulders) ---
  const ty = Math.round(y - 20 + bob);
  px(ctx, x - 4, ty, 8, 11, suitBlack);
  px(ctx, x - 2, ty + 2, 2, 6, suitShine); // glossy highlight
  // Bare shoulders + long black fingerless gloves
  px(ctx, x - 5, ty + 1, 2, 3, skin);
  px(ctx, x + 4, ty + 1, 2, 3, skin);
  // Collar & tiny white tie accent
  px(ctx, x - 2, ty - 1, 4, 2, "#191d29");
  if (!facingBack) px(ctx, x - 1, ty, 2, 1, "#dfe6f2");

  // Arms (raised when conjuring Foxfire!)
  if (player.castTimer > 0) {
    px(ctx, x + flip * 4, ty - 2, 5, 2, "#141822");
    // Blazing foxfire glow in hand
    px(ctx, x + flip * 9 - 2, ty - 4, 5, 5, "#ff991a");
    px(ctx, x + flip * 9 - 1, ty - 3, 3, 3, "#fff1bd");
  } else {
    px(ctx, x - 6, ty + 4, 2, 6, "#141822");
    px(ctx, x + 5, ty + 4, 2, 6, "#141822");
  }

  // --- HEAD: White fluffy bob hair, black streak, amber eyes, tall black-tipped fox ears ---
  const hy = ty - 9;
  // Back/side fluffy white hair bob
  px(ctx, x - 6, hy + 1, 12, 8, furShade);
  px(ctx, x - 5, hy, 10, 8, whiteFur);
  // Fluffy side tufts
  px(ctx, x - 7, hy + 4, 2, 4, whiteFur);
  px(ctx, x + 5, hy + 4, 2, 4, whiteFur);

  if (!facingBack) {
    // Face
    px(ctx, x - 3, hy + 3, 7, 5, skin);
    // Glowing amber eyes
    const eyeShift = dir === 0 || dir === 1 ? 1 : dir === 4 || dir === 3 ? -1 : 0;
    px(ctx, x - 2 + eyeShift, hy + 5, 2, 2, "#ffaa24");
    px(ctx, x + 1 + eyeShift, hy + 5, 2, 2, "#ffaa24");
    px(ctx, x - 2 + eyeShift, hy + 5, 1, 1, "#fff2bd");
    px(ctx, x + 1 + eyeShift, hy + 5, 1, 1, "#fff2bd");
    // Signature black hair streak on bangs + hair clip
    px(ctx, x - 1, hy + 1, 2, 3, "#141720");
    px(ctx, x + 3, hy + 2, 1, 1, "#1e2330");
  } else {
    // Back of bob hair shading
    px(ctx, x - 4, hy + 2, 8, 5, whiteFur);
    px(ctx, x - 3, hy + 6, 6, 2, furShade);
  }

  // Tall fluffy white fox ears with black tips & silver piercing glints
  // Left ear
  px(ctx, x - 5, hy - 5, 3, 6, whiteFur);
  px(ctx, x - 5, hy - 6, 3, 3, "#12151e"); // black tip
  px(ctx, x - 6, hy - 4, 1, 1, "#9aa8c2"); // ear piercing
  // Right ear
  px(ctx, x + 3, hy - 5, 3, 6, whiteFur);
  px(ctx, x + 3, hy - 6, 3, 3, "#12151e"); // black tip
  px(ctx, x + 6, hy - 4, 1, 1, "#9aa8c2"); // ear piercing

  // Tail in front when facing North/away
  if (facingBack) drawTail();
}

// Draw Enemies: Tendril Crawler & Static Husk
export function drawEnemy(ctx, sx, sy, e, time) {
  const x = Math.round(sx);
  const y = Math.round(sy);
  const flash = e.hitFlash > 0;
  const burning = e.burnTimer > 0;

  // Ground shadow
  ctx.fillStyle = "rgba(4, 6, 10, 0.72)";
  ctx.beginPath();
  ctx.ellipse(x, y + 1, 9, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  if (e.type === "crawler") {
    // Oozing multi-tendril dark horror (Ref #1)
    const bob = Math.sin(time * 5 + e.animPhase) * 1.5;
    ctx.strokeStyle = flash ? "#f0f4ff" : burning ? "#ff8c1a" : "#110f1a";
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + time * 1.8;
      const sway = Math.sin(time * 6 + i * 1.4 + e.animPhase) * 3;
      ctx.beginPath();
      ctx.moveTo(x, y - 9 + bob);
      ctx.quadraticCurveTo(
        x + Math.cos(a) * 8 + sway,
        y - 4,
        x + Math.cos(a) * 13 + sway,
        y + 2 + Math.sin(a) * 4
      );
      ctx.stroke();
    }
    // Dark pulsing core
    px(ctx, x - 6, y - 16 + bob, 12, 11, flash ? "#ffffff" : "#171421");
    px(ctx, x - 4, y - 18 + bob, 8, 4, flash ? "#ffffff" : "#272236");
    // Telegraph glow / eerie pale eye
    const eyeCol = e.state === "telegraph" ? "#ff523b" : "#ffd166";
    px(ctx, x - 2, y - 13 + bob, 4, 3, eyeCol);
    px(ctx, x, y - 13 + bob, 1, 3, "#140804");
  } else {
    // Static Husk: tall gothic silhouette with flickering CRT TV head
    const sway = Math.sin(time * 3.5 + e.animPhase) * 1.2;
    const bodyCol = flash ? "#ffffff" : "#131722";
    px(ctx, x - 4, y - 22, 8, 22, bodyCol);
    px(ctx, x - 7, y - 19, 3, 12, "#191e2e");
    px(ctx, x + 4, y - 19, 3, 12, "#191e2e");

    // CRT Head
    const hx = x - 6 + Math.round(sway);
    const hy = y - 33;
    px(ctx, hx, hy, 12, 11, flash ? "#ffffff" : "#252b3b");
    const isTelegraph = e.state === "telegraph";
    px(ctx, hx + 2, hy + 2, 8, 7, isTelegraph ? "#ffcf66" : "#151a26");
    if (!isTelegraph) {
      // Flickering static face
      const f = Math.floor(time * 16 + e.id);
      for (let i = 0; i < 6; i++) {
        const rx = Math.floor(hash2D(i + f, e.id) * 7);
        const ry = Math.floor(hash2D(e.id, i + f) * 6);
        px(ctx, hx + 2 + rx, hy + 2 + ry, 1, 1, "#c8d6f0");
      }
      px(ctx, hx + 5, hy + 4, 2, 3, "#ff9d1c");
    } else {
      // Telegraph ring around Husk
      ctx.save();
      ctx.strokeStyle = "rgba(255, 196, 82, 0.8)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(x, y, 22, 11, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Burning foxfire embers on enemy
  if (burning) {
    const fl = Math.sin(time * 18 + e.id) * 2;
    px(ctx, x - 3, y - 16 + fl, 3, 4, "#ff8c1a");
    px(ctx, x + 1, y - 19 - fl, 3, 4, "#ffd166");
  }

  // Minimal HP bar when damaged
  if (e.hp < e.maxHp) {
    const bw = 16;
    const ratio = Math.max(0, e.hp / e.maxHp);
    px(ctx, x - bw * 0.5, y - (e.type === "husk" ? 39 : 24), bw, 2, "#0d0f17");
    px(ctx, x - bw * 0.5, y - (e.type === "husk" ? 39 : 24), Math.round(bw * ratio), 2, "#d94a58");
  }
}
