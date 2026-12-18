// THE DEAD SIGNAL — Main Game Loop, Combat, Lighting & State Management
import {
  CANVAS_W, CANVAS_H, worldToScreen, screenToWorld,
  dist, clamp, lerp, worldDirToScreenAngle, screenAngleToDir8
} from "./iso.js";
import { SoundEngine } from "./audio.js";
import { createWorld, createEnemy, getZoneName, isWalkable, MAP_SIZE } from "./world.js";
import {
  drawTile, drawCathedralBackdrop, drawCathedralGate, drawShrine,
  drawProp, drawBarrier, drawNines, drawEnemy
} from "./sprites.js";
import { ShrineTuner } from "./tuner.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
ctx.imageSmoothingEnabled = false;

// Offscreen lighting canvas for dynamic fog/darkness & Foxfire illumination
const lightCanvas = document.createElement("canvas");
lightCanvas.width = CANVAS_W;
lightCanvas.height = CANVAS_H;
const lctx = lightCanvas.getContext("2d");

// UI elements
const hudEl = document.getElementById("hud");
const hpFill = document.getElementById("hp-fill");
const fireFill = document.getElementById("fire-fill");
const zoneBanner = document.getElementById("zone-banner");
const shrineText = document.getElementById("shrine-text");
const sealEls = [0, 1, 2].map((i) => document.getElementById(`seal-${i}`));
const interactPrompt = document.getElementById("interact-prompt");
const loreToast = document.getElementById("lore-toast");
const crtOverlay = document.getElementById("crt-overlay");
const btnCrt = document.getElementById("btn-crt");
const btnMute = document.getElementById("btn-mute");

const titleScreen = document.getElementById("title-screen");
const deathScreen = document.getElementById("death-screen");
const victoryScreen = document.getElementById("victory-screen");
const victoryStats = document.getElementById("victory-stats");

const sound = new SoundEngine();

// Game state
let mode = "title"; // "title" | "playing" | "dead" | "victory"
let world = createWorld();
let time = 0;
let hitstop = 0;
let shakeMag = 0;
let loreTimer = 0;
let stats = { kills: 0, foxfires: 0, timeSec: 0 };

let player = null;
let camX = 0;
let camY = 0;
let particles = [];
let projectiles = [];
let afterimages = [];
let fogWisps = [];

const keys = new Set();
const mouse = { sx: CANVAS_W * 0.5, sy: CANVAS_H * 0.5, active: false };

function initFog() {
  fogWisps = [];
  for (let i = 0; i < 18; i++) {
    fogWisps.push({
      x: Math.random() * CANVAS_W,
      y: Math.random() * CANVAS_H,
      w: 55 + Math.random() * 90,
      h: 12 + Math.random() * 18,
      speed: 4 + Math.random() * 7,
      alpha: 0.04 + Math.random() * 0.06,
    });
  }
}

function resetGame() {
  world = createWorld();
  particles = [];
  projectiles = [];
  afterimages = [];
  stats = { kills: 0, foxfires: 0, timeSec: 0 };
  hitstop = 0;
  shakeMag = 0;
  loreTimer = 0;
  loreToast.classList.add("hidden");

  player = {
    x: 28.5,
    y: 28.5,
    vx: 0,
    vy: 0,
    hp: 100,
    maxHp: 100,
    fire: 100,
    maxFire: 100,
    facingX: -0.707,
    facingY: -0.707,
    dir8: 6, // Facing North toward Cathedral
    moving: false,
    walkTime: 0,
    stepTimer: 0,
    // Kick combo state
    kickStage: 0, // 1, 2, 3
    kickTimer: 0,
    kickCooldown: 0,
    comboResetTimer: 0,
    // Foxfire cast
    castTimer: 0,
    castCooldown: 0,
    // Dodge
    dodgeTimer: 0,
    dodgeCooldown: 0,
    dodgeDx: 0,
    dodgeDy: 0,
    invulnTimer: 0,
    hurtFlash: 0,
  };

  const pScr = worldToScreen(player.x, player.y, 0, 0);
  camX = pScr.x - CANVAS_W * 0.5;
  camY = pScr.y - CANVAS_H * 0.5;

  updateHUD();
}

function showLore(text, duration = 5.5) {
  loreToast.textContent = text;
  loreToast.classList.remove("hidden");
  loreTimer = duration;
}

function spawnParticles(wx, wy, count, color, speed = 1.6, life = 0.45, zStart = 8) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = (0.3 + Math.random() * 0.7) * speed;
    particles.push({
      x: wx,
      y: wy,
      z: zStart + Math.random() * 6,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      vz: 10 + Math.random() * 18,
      life,
      maxLife: life,
      color,
      size: Math.random() > 0.55 ? 2 : 1,
    });
  }
}

// Shrine Tuner setup
const tuner = new ShrineTuner({
  modal: document.getElementById("tuner-modal"),
  canvas: document.getElementById("tuner-canvas"),
  slider: document.getElementById("tuner-slider"),
  titleEl: document.getElementById("tuner-title"),
  freqEl: document.getElementById("tuner-freq"),
  lockFillEl: document.getElementById("tuner-lock-fill"),
  sound,
  onComplete: (shrine) => {
    shrine.tuned = true;
    sound.playShrineTuned();
    shakeMag = Math.max(shakeMag, 4.5);
    spawnParticles(shrine.x, shrine.y, 26, "#ffd166", 2.4, 0.8, 18);
    showLore(shrine.lore, 7.0);

    // Push nearby enemies back slightly so player isn't insta-hit closing modal
    for (const e of world.enemies) {
      const d = dist(player.x, player.y, e.x, e.y);
      if (d < 3.2 && d > 0.01) {
        e.vx += ((e.x - player.x) / d) * 4.5;
        e.vy += ((e.y - player.y) / d) * 4.5;
        e.state = "stagger";
        e.stateTimer = 0.5;
      }
    }

    // Wake ambush creatures drawn by the broadcast static!
    for (const sp of shrine.ambushSpawns) {
      const enemy = createEnemy(sp.type, sp.x, sp.y);
      enemy.alerted = true;
      world.enemies.push(enemy);
      spawnParticles(sp.x, sp.y, 12, "#7f8fad", 1.5, 0.6, 4);
    }

    // Check if all 3 shrines are tuned
    const tunedCount = world.shrines.filter((s) => s.tuned).length;
    if (tunedCount === 3 && !world.gateUnlocked) {
      world.gateUnlocked = true;
      sound.playGateUnseal();
      shakeMag = 7;
      setTimeout(() => {
        if (mode === "playing") {
          showLore("ALL THREE AMBER SEALS OPENED. THE CATHEDRAL GATE TO THE NORTH HAS UNSEALED.", 6.5);
        }
      }, 2600);
    }
    updateHUD();
  },
  onCancel: () => {
    // Nothing extra needed
  },
});

// --- INPUT HANDLING ---
function getAimWorldDir() {
  if (mouse.active) {
    const mw = screenToWorld(mouse.sx, mouse.sy, camX, camY);
    const dx = mw.x - player.x;
    const dy = mw.y - player.y;
    const len = Math.hypot(dx, dy);
    if (len > 0.05) return { dx: dx / len, dy: dy / len };
  }
  return { dx: player.facingX, dy: player.facingY };
}

function triggerKick() {
  if (mode !== "playing" || tuner.active) return;
  if (player.kickCooldown > 0 || player.dodgeTimer > 0) return;

  const aim = getAimWorldDir();
  player.facingX = aim.dx;
  player.facingY = aim.dy;
  player.dir8 = screenAngleToDir8(worldDirToScreenAngle(aim.dx, aim.dy));

  player.kickStage = player.comboResetTimer > 0 ? (player.kickStage % 3) + 1 : 1;
  player.kickTimer = player.kickStage === 3 ? 0.24 : 0.17;
  player.kickCooldown = player.kickStage === 3 ? 0.34 : 0.2;
  player.comboResetTimer = 0.68;

  // Small forward lunge into kick
  const lunge = player.kickStage === 3 ? 2.4 : 1.3;
  const nx = player.x + aim.dx * lunge * 0.14;
  const ny = player.y + aim.dy * lunge * 0.14;
  if (isWalkable(world, nx, ny)) {
    player.x = nx;
    player.y = ny;
  }

  // Hit detection arc
  const reach = player.kickStage === 3 ? 1.85 : 1.55;
  const dmg = player.kickStage === 3 ? 26 : player.kickStage === 2 ? 16 : 12;
  const knock = player.kickStage === 3 ? 6.2 : 3.4;
  let hitAny = false;

  for (const e of world.enemies) {
    const dx = e.x - player.x;
    const dy = e.y - player.y;
    const d = Math.hypot(dx, dy);
    if (d <= reach + e.radius) {
      const dot = d > 0.01 ? (dx / d) * aim.dx + (dy / d) * aim.dy : 1;
      if (dot > (player.kickStage === 3 ? -0.15 : 0.22)) {
        hitAny = true;
        damageEnemy(e, dmg, (dx / (d || 1)) * knock, (dy / (d || 1)) * knock, false);
      }
    }
  }

  // Dust & impact sparks
  spawnParticles(
    player.x + aim.dx * 0.85,
    player.y + aim.dy * 0.85,
    hitAny ? 10 : 4,
    hitAny ? "#ffd166" : "#8b98b0",
    hitAny ? 2.2 : 1.1,
    0.32,
    10
  );

  sound.playKick(player.kickStage, hitAny);
  if (hitAny) {
    hitstop = player.kickStage === 3 ? 0.055 : 0.032;
    shakeMag = Math.max(shakeMag, player.kickStage === 3 ? 4.2 : 2.1);
    // Landing kicks recharges Foxfire faster!
    player.fire = Math.min(player.maxFire, player.fire + (player.kickStage === 3 ? 16 : 10));
  }
}

function triggerFoxfire() {
  if (mode !== "playing" || tuner.active) return;
  if (player.castCooldown > 0 || player.fire < 28) return;

  const aim = getAimWorldDir();
  player.facingX = aim.dx;
  player.facingY = aim.dy;
  player.dir8 = screenAngleToDir8(worldDirToScreenAngle(aim.dx, aim.dy));

  player.fire = Math.max(0, player.fire - 28);
  player.castTimer = 0.22;
  player.castCooldown = 0.42;
  stats.foxfires++;

  projectiles.push({
    x: player.x + aim.dx * 0.55,
    y: player.y + aim.dy * 0.55,
    vx: aim.dx * 8.4,
    vy: aim.dy * 8.4,
    life: 1.35,
    radius: 0.36,
  });

  sound.playFoxfireCast();
  spawnParticles(player.x + aim.dx * 0.5, player.y + aim.dy * 0.5, 9, "#ffae2b", 1.8, 0.35, 14);
}

function triggerDodge() {
  if (mode !== "playing" || tuner.active) return;
  if (player.dodgeCooldown > 0 || player.dodgeTimer > 0) return;

  const mv = getMoveInput();
  let dx = mv.x;
  let dy = mv.y;
  if (Math.hypot(dx, dy) < 0.05) {
    dx = player.facingX;
    dy = player.facingY;
  }
  const len = Math.hypot(dx, dy) || 1;
  player.dodgeDx = dx / len;
  player.dodgeDy = dy / len;
  player.dodgeTimer = 0.2;
  player.dodgeCooldown = 0.62;
  player.invulnTimer = 0.28;
  sound.playDodge();
  spawnParticles(player.x, player.y, 7, "#9bb0d4", 1.4, 0.35, 6);
}

function findNearestInteractable() {
  if (!player) return null;
  // 1. Untuned Shrine
  for (const s of world.shrines) {
    if (!s.tuned && dist(player.x, player.y, s.x, s.y) < 1.95) {
      return { kind: "shrine", target: s, label: `[E] TUNE ${s.name}` };
    }
  }
  // 2. Burnable tendril barrier hint
  for (const b of world.barriers) {
    if (!b.burned && dist(player.x, player.y, b.x, b.y) < 1.9) {
      return { kind: "barrier", target: b, label: "[E] INSPECT TENDRIL BARRIER" };
    }
  }
  // 3. Lore props (TVs, statues)
  for (const p of world.props) {
    if (p.lore && dist(player.x, player.y, p.x, p.y) < 1.85) {
      return { kind: "lore", target: p, label: "[E] INSPECT" };
    }
  }
  // 4. Sealed Cathedral Gate
  if (!world.gateUnlocked && dist(player.x, player.y, 5.8, 5.8) < 2.4) {
    const left = world.shrines.filter((s) => !s.tuned).length;
    return {
      kind: "gate",
      target: null,
      label: `SEALED CATHEDRAL GATE — ${left} AMBER SEAL${left === 1 ? "" : "S"} REMAINING`,
    };
  }
  return null;
}

function triggerInteract() {
  if (mode !== "playing" || tuner.active) return;
  const hit = findNearestInteractable();
  if (!hit) return;
  if (hit.kind === "shrine") {
    tuner.open(hit.target);
    // Alert nearby enemies when shrine static spikes
    for (const e of world.enemies) {
      if (dist(e.x, e.y, hit.target.x, hit.target.y) < 8.5) {
        e.alerted = true;
      }
    }
  } else if (hit.kind === "barrier") {
    showLore(hit.target.hint, 4.5);
  } else if (hit.kind === "lore") {
    showLore(hit.target.lore, 5.5);
  } else if (hit.kind === "gate") {
    showLore("Three dormant amber eyes line the stone arch. Tune the three cursed CRT shrines in the Hollow to unseal the Cathedral.", 5.0);
  }
}

function damageEnemy(e, dmg, kx, ky, fromFire) {
  e.hp -= dmg;
  e.hitFlash = 0.14;
  e.alerted = true;
  e.vx += kx;
  e.vy += ky;
  if (fromFire) {
    e.burnTimer = 2.6;
    e.state = "stagger";
    e.stateTimer = 0.42;
  } else if (e.state !== "attack") {
    e.state = "stagger";
    e.stateTimer = 0.24;
  }
  if (e.hp <= 0) {
    stats.kills++;
    spawnParticles(e.x, e.y, 18, fromFire ? "#ff9e1b" : "#9aa8c7", 2.6, 0.55, 12);
  }
}

function damagePlayer(amount, fromX, fromY) {
  if (player.invulnTimer > 0 || mode !== "playing") return;
  if (tuner.active) tuner.close(true);
  player.hp = Math.max(0, player.hp - amount);
  player.invulnTimer = 0.72;
  player.hurtFlash = 0.45;
  shakeMag = Math.max(shakeMag, 5.5);
  sound.playHurt();

  const dx = player.x - fromX;
  const dy = player.y - fromY;
  const d = Math.hypot(dx, dy) || 1;
  player.vx += (dx / d) * 4.5;
  player.vy += (dy / d) * 4.5;
  spawnParticles(player.x, player.y, 10, "#d93b4b", 2.0, 0.4, 12);

  if (player.hp <= 0) {
    mode = "dead";
    hudEl.classList.add("hidden");
    deathScreen.classList.remove("hidden");
    sound.setStaticProximity(0.8);
  }
  updateHUD();
}

// Convert WASD / Arrows into isometric-aligned screen movement -> world movement
function getMoveInput() {
  let sx = 0;
  let sy = 0;
  if (keys.has("KeyW") || keys.has("ArrowUp")) sy -= 1;
  if (keys.has("KeyS") || keys.has("ArrowDown")) sy += 1;
  if (keys.has("KeyA") || keys.has("ArrowLeft")) sx -= 1;
  if (keys.has("KeyD") || keys.has("ArrowRight")) sx += 1;
  if (sx === 0 && sy === 0) return { x: 0, y: 0 };
  // Screen (sx, sy) -> World (wx = sx + sy, wy = sy - sx)
  const wx = sx + sy;
  const wy = sy - sx;
  const len = Math.hypot(wx, wy) || 1;
  return { x: wx / len, y: wy / len };
}

// --- UPDATE LOOP ---
function update(dt) {
  time += dt;

  // Drift fog continuously even on title screen
  for (const w of fogWisps) {
    w.x += w.speed * dt;
    if (w.x > CANVAS_W + w.w) w.x = -w.w;
  }

  if (mode !== "playing") {
    // Gentle atmospheric camera sway on title
    if (mode === "title") {
      const pScr = worldToScreen(17.5, 17.5, 0, 0);
      camX = pScr.x - CANVAS_W * 0.5 + Math.sin(time * 0.25) * 28;
      camY = pScr.y - CANVAS_H * 0.5 + Math.cos(time * 0.2) * 14;
    }
    return;
  }

  stats.timeSec += dt;

  if (loreTimer > 0) {
    loreTimer -= dt;
    if (loreTimer <= 0) loreToast.classList.add("hidden");
  }

  if (hitstop > 0) {
    hitstop -= dt;
    return;
  }

  if (shakeMag > 0) shakeMag = Math.max(0, shakeMag - dt * 18);

  if (tuner.active) {
    tuner.update(dt);
  }

  // Gate open animation
  if (world.gateUnlocked && world.gateOpenAnim < 1) {
    world.gateOpenAnim = Math.min(1, world.gateOpenAnim + dt * 0.7);
  }

  // --- PLAYER UPDATE ---
  player.fire = Math.min(player.maxFire, player.fire + dt * 8.5);
  if (player.kickTimer > 0) player.kickTimer -= dt;
  if (player.kickCooldown > 0) player.kickCooldown -= dt;
  if (player.comboResetTimer > 0) player.comboResetTimer -= dt;
  if (player.castTimer > 0) player.castTimer -= dt;
  if (player.castCooldown > 0) player.castCooldown -= dt;
  if (player.dodgeCooldown > 0) player.dodgeCooldown -= dt;
  if (player.invulnTimer > 0) player.invulnTimer -= dt;
  if (player.hurtFlash > 0) player.hurtFlash -= dt;

  let moveX = 0;
  let moveY = 0;
  if (player.dodgeTimer > 0) {
    player.dodgeTimer -= dt;
    moveX = player.dodgeDx * 9.2;
    moveY = player.dodgeDy * 9.2;
    if (Math.random() < 0.65) {
      afterimages.push({ x: player.x, y: player.y, dir8: player.dir8, life: 0.18 });
    }
  } else if (!tuner.active) {
    const mv = getMoveInput();
    const speed = player.kickTimer > 0 ? 1.8 : 4.25;
    moveX = mv.x * speed;
    moveY = mv.y * speed;
    player.moving = Math.hypot(mv.x, mv.y) > 0.05;
    if (player.moving && player.kickTimer <= 0 && player.castTimer <= 0) {
      player.facingX = mv.x;
      player.facingY = mv.y;
      player.dir8 = screenAngleToDir8(worldDirToScreenAngle(mv.x, mv.y));
      player.walkTime += dt;
      player.stepTimer -= dt;
      if (player.stepTimer <= 0) {
        const t = world.tiles[Math.floor(player.y)]?.[Math.floor(player.x)] ?? 1;
        sound.playFootstep(t === 3 || t === 4);
        player.stepTimer = 0.27;
      }
    }
  } else {
    player.moving = false;
  }

  // Apply velocity & knockback with axis-separated sliding collision
  const totalVx = moveX + player.vx;
  const totalVy = moveY + player.vy;
  player.vx *= Math.pow(0.001, dt);
  player.vy *= Math.pow(0.001, dt);

  const nx = player.x + totalVx * dt;
  if (isWalkable(world, nx, player.y)) player.x = nx;
  const ny = player.y + totalVy * dt;
  if (isWalkable(world, player.x, ny)) player.y = ny;

  // Victory check: stepping through the unlocked Cathedral Gate!
  if (world.gateUnlocked && dist(player.x, player.y, 5.6, 5.6) < 1.35) {
    mode = "victory";
    hudEl.classList.add("hidden");
    victoryScreen.classList.remove("hidden");
    const mins = Math.floor(stats.timeSec / 60);
    const secs = Math.floor(stats.timeSec % 60).toString().padStart(2, "0");
    victoryStats.textContent = `TIME ${mins}:${secs}  •  HORRORS BANISHED: ${stats.kills}  •  FOXFIRE CAST: ${stats.foxfires}`;
    sound.setStaticProximity(0.05);
    return;
  }

  // --- FOXFIRE PROJECTILES ---
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;

    // Ember trail
    if (Math.random() < 0.75) {
      spawnParticles(p.x, p.y, 1, Math.random() > 0.4 ? "#ffae2b" : "#fff0b3", 0.7, 0.28, 12);
    }

    let explode = p.life <= 0;

    // Check burnable Tendril Barriers!
    for (const b of world.barriers) {
      if (!b.burned && dist(p.x, p.y, b.x, b.y) < b.radius + 0.45) {
        b.burnTimer = 0.65;
        explode = true;
        showLore("The Foxfire catches! The dark tendrils shrivel into ash.", 3.5);
      }
    }

    // Check Enemies
    for (const e of world.enemies) {
      if (dist(p.x, p.y, e.x, e.y) < e.radius + p.radius + 0.2) {
        explode = true;
        break;
      }
    }

    // Check Solid Props
    if (!explode) {
      for (const prop of world.props) {
        if (prop.solid && dist(p.x, p.y, prop.x, prop.y) < prop.radius) {
          explode = true;
          break;
        }
      }
    }

    if (explode) {
      sound.playFoxfireBoom();
      shakeMag = Math.max(shakeMag, 3.6);
      spawnParticles(p.x, p.y, 20, "#ff991a", 3.0, 0.52, 12);
      spawnParticles(p.x, p.y, 10, "#fff2bd", 1.8, 0.35, 14);
      // Splash damage & burn
      for (const e of world.enemies) {
        const d = dist(p.x, p.y, e.x, e.y);
        if (d < 1.85) {
          const dx = (e.x - p.x) / (d || 1);
          const dy = (e.y - p.y) / (d || 1);
          damageEnemy(e, 34, dx * 4.5, dy * 4.5, true);
        }
      }
      projectiles.splice(i, 1);
    }
  }

  // Update burning barriers
  for (const b of world.barriers) {
    if (!b.burned && b.burnTimer > 0) {
      b.burnTimer -= dt;
      if (Math.random() < 0.6) spawnParticles(b.x, b.y, 2, "#ff991a", 1.8, 0.4, 14);
      if (b.burnTimer <= 0) {
        b.burned = true;
        spawnParticles(b.x, b.y, 22, "#ffae2b", 2.4, 0.6, 10);
      }
    }
  }

  // --- ENEMY AI ---
  for (let i = world.enemies.length - 1; i >= 0; i--) {
    const e = world.enemies[i];
    if (e.hp <= 0) {
      world.enemies.splice(i, 1);
      continue;
    }

    if (e.hitFlash > 0) e.hitFlash -= dt;
    if (e.burnTimer > 0) {
      e.burnTimer -= dt;
      e.hp -= dt * 7.5;
      if (Math.random() < 0.25) spawnParticles(e.x, e.y, 1, "#ff991a", 0.8, 0.3, 14);
    }

    const dToP = dist(e.x, e.y, player.x, player.y);
    const dx = (player.x - e.x) / (dToP || 1);
    const dy = (player.y - e.y) / (dToP || 1);

    if (dToP < 6.4) e.alerted = true;

    let moveEx = 0;
    let moveEy = 0;

    if (e.state === "stagger") {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) e.state = "chase";
    } else if (e.state === "telegraph") {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = "attack";
        if (e.type === "husk") {
          // Radial static shockwave burst
          sound.playStaticBurst();
          spawnParticles(e.x, e.y, 18, "#ffd166", 3.2, 0.4, 16);
          if (dToP < 2.25) damagePlayer(20, e.x, e.y);
          e.state = "recover";
          e.stateTimer = 0.85;
        } else {
          // Crawler lunge
          e.vx = dx * 6.8;
          e.vy = dy * 6.8;
          e.stateTimer = 0.26;
        }
      }
    } else if (e.state === "attack") {
      e.stateTimer -= dt;
      if (dToP < 1.05) {
        damagePlayer(14, e.x, e.y);
      }
      if (e.stateTimer <= 0) {
        e.state = "recover";
        e.stateTimer = 0.55;
      }
    } else if (e.state === "recover") {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) e.state = "chase";
    } else if (e.alerted) {
      e.state = "chase";
      const attackRange = e.type === "husk" ? 2.1 : 1.55;
      if (dToP < attackRange) {
        e.state = "telegraph";
        e.stateTimer = e.type === "husk" ? 0.65 : 0.42;
      } else {
        moveEx = dx * e.speed;
        moveEy = dy * e.speed;
      }
    }

    const evx = moveEx + e.vx;
    const evy = moveEy + e.vy;
    e.vx *= Math.pow(0.002, dt);
    e.vy *= Math.pow(0.002, dt);

    const enx = e.x + evx * dt;
    if (isWalkable(world, enx, e.y, 0.26)) e.x = enx;
    const eny = e.y + evy * dt;
    if (isWalkable(world, e.x, eny, 0.26)) e.y = eny;
  }

  // --- PARTICLES & AFTERIMAGES ---
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z = Math.max(0, p.z + p.vz * dt);
    p.vz -= 42 * dt;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
  for (let i = afterimages.length - 1; i >= 0; i--) {
    afterimages[i].life -= dt;
    if (afterimages[i].life <= 0) afterimages.splice(i, 1);
  }

  // Proximity CRT static audio level
  let nearestUntuned = 99;
  for (const s of world.shrines) {
    if (!s.tuned) nearestUntuned = Math.min(nearestUntuned, dist(player.x, player.y, s.x, s.y));
  }
  const staticLevel = tuner.active ? 0.95 : clamp(1 - nearestUntuned / 7.5, 0, 0.72);
  sound.setStaticProximity(staticLevel);

  // Smooth camera follow
  const targetScr = worldToScreen(player.x, player.y, 0, 0);
  const tCamX = targetScr.x - CANVAS_W * 0.5;
  const tCamY = targetScr.y - CANVAS_H * 0.5 - 12;
  camX = lerp(camX, tCamX, 1 - Math.exp(-7.5 * dt));
  camY = lerp(camY, tCamY, 1 - Math.exp(-7.5 * dt));

  updateHUD();
}

function updateHUD() {
  if (!player) return;
  hpFill.style.width = `${Math.max(0, (player.hp / player.maxHp) * 100)}%`;
  fireFill.style.width = `${Math.max(0, (player.fire / player.maxFire) * 100)}%`;
  zoneBanner.textContent = getZoneName(player.x, player.y);

  const tunedCount = world.shrines.filter((s) => s.tuned).length;
  shrineText.textContent = `${tunedCount} / 3 SIGNALS`;
  world.shrines.forEach((s, i) => {
    sealEls[i].classList.toggle("lit", s.tuned);
  });

  if (mode === "playing" && !tuner.active) {
    const inter = findNearestInteractable();
    if (inter) {
      interactPrompt.textContent = inter.label;
      interactPrompt.classList.remove("hidden");
    } else {
      interactPrompt.classList.add("hidden");
    }
  } else {
    interactPrompt.classList.add("hidden");
  }
}

// --- RENDER ---
function render() {
  const sxShake = shakeMag > 0 ? (Math.random() - 0.5) * shakeMag * 2 : 0;
  const syShake = shakeMag > 0 ? (Math.random() - 0.5) * shakeMag * 2 : 0;
  const rCamX = Math.round(camX + sxShake);
  const rCamY = Math.round(camY + syShake);

  // Sky / deep Hollow void gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  skyGrad.addColorStop(0, "#0b0e18");
  skyGrad.addColorStop(0.55, "#0e1320");
  skyGrad.addColorStop(1, "#07090f");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Looming Gothic Cathedral Backdrop anchored north of the gate
  const cathAnchor = worldToScreen(3.6, 3.6, rCamX, rCamY);
  const sealsLit = world.shrines.filter((s) => s.tuned).length;
  drawCathedralBackdrop(ctx, cathAnchor.x, cathAnchor.y + 18, time, sealsLit);

  // Isometric ground tiles
  for (let y = 0; y < MAP_SIZE; y++) {
    for (let x = 0; x < MAP_SIZE; x++) {
      const t = world.tiles[y][x];
      if (t === 0) continue;
      const s = worldToScreen(x + 0.5, y + 0.5, rCamX, rCamY);
      if (s.x < -36 || s.x > CANVAS_W + 36 || s.y < -24 || s.y > CANVAS_H + 24) continue;
      drawTile(ctx, s.x, s.y, t, x, y, time);
    }
  }

  // Collect all Y-sorted renderables
  const drawList = [];

  for (const p of world.props) {
    drawList.push({
      depth: p.x + p.y,
      draw: () => {
        const s = worldToScreen(p.x, p.y, rCamX, rCamY);
        if (s.x < -80 || s.x > CANVAS_W + 80 || s.y < -80 || s.y > CANVAS_H + 100) return;
        if (p.type === "cathedral_gate") {
          drawCathedralGate(
            ctx, s.x, s.y, time,
            world.shrines.map((sh) => sh.tuned),
            world.gateUnlocked,
            world.gateOpenAnim
          );
        } else {
          drawProp(ctx, s.x, s.y, p, time);
        }
      },
    });
  }

  for (const sObj of world.shrines) {
    drawList.push({
      depth: sObj.x + sObj.y,
      draw: () => {
        const s = worldToScreen(sObj.x, sObj.y, rCamX, rCamY);
        drawShrine(ctx, s.x, s.y, time, sObj);
      },
    });
  }

  for (const b of world.barriers) {
    if (b.burned) continue;
    drawList.push({
      depth: b.x + b.y,
      draw: () => {
        const s = worldToScreen(b.x, b.y, rCamX, rCamY);
        drawBarrier(ctx, s.x, s.y, b, time);
      },
    });
  }

  for (const e of world.enemies) {
    drawList.push({
      depth: e.x + e.y,
      draw: () => {
        const s = worldToScreen(e.x, e.y, rCamX, rCamY);
        drawEnemy(ctx, s.x, s.y, e, time);
      },
    });
  }

  // Dodge afterimages
  for (const a of afterimages) {
    drawList.push({
      depth: a.x + a.y - 0.05,
      draw: () => {
        const s = worldToScreen(a.x, a.y, rCamX, rCamY);
        ctx.save();
        ctx.globalAlpha = a.life * 2.2;
        ctx.fillStyle = "#b8cce8";
        ctx.fillRect(Math.round(s.x - 4), Math.round(s.y - 26), 8, 24);
        ctx.restore();
      },
    });
  }

  if (player && mode !== "title") {
    drawList.push({
      depth: player.x + player.y,
      draw: () => {
        const s = worldToScreen(player.x, player.y, rCamX, rCamY);
        drawNines(ctx, s.x, s.y, player, time);
      },
    });
  }

  // Foxfire projectiles
  for (const p of projectiles) {
    drawList.push({
      depth: p.x + p.y,
      draw: () => {
        const s = worldToScreen(p.x, p.y, rCamX, rCamY);
        const x = Math.round(s.x);
        const y = Math.round(s.y - 12);
        ctx.fillStyle = "#ff7b14";
        ctx.fillRect(x - 4, y - 4, 8, 8);
        ctx.fillStyle = "#ffc238";
        ctx.fillRect(x - 3, y - 3, 6, 6);
        ctx.fillStyle = "#fff6cf";
        ctx.fillRect(x - 1, y - 1, 3, 3);
      },
    });
  }

  drawList.sort((a, b) => a.depth - b.depth);
  for (const item of drawList) item.draw();

  // Particles
  for (const p of particles) {
    const s = worldToScreen(p.x, p.y, rCamX, rCamY);
    ctx.save();
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.fillRect(Math.round(s.x), Math.round(s.y - p.z), p.size, p.size);
    ctx.restore();
  }

  // Overhead swaying cables
  ctx.strokeStyle = "rgba(12, 15, 22, 0.85)";
  ctx.lineWidth = 1;
  for (const c of world.cables) {
    const a = worldToScreen(c.ax, c.ay, rCamX, rCamY);
    const b = worldToScreen(c.bx, c.by, rCamX, rCamY);
    const sway = Math.sin(time * 1.1 + c.ax) * 3;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y - 38);
    ctx.quadraticCurveTo((a.x + b.x) * 0.5 + sway, (a.y + b.y) * 0.5 - 38 + c.sag, b.x, b.y - 38);
    ctx.stroke();
  }

  // Drifting ground fog wisps
  for (const w of fogWisps) {
    ctx.fillStyle = `rgba(126, 146, 184, ${w.alpha})`;
    ctx.fillRect(Math.round(w.x), Math.round(w.y), Math.round(w.w), Math.round(w.h));
  }

  // --- DYNAMIC DARKNESS & AMBER POINT-LIGHT PASS ---
  lctx.globalCompositeOperation = "source-over";
  lctx.fillStyle = "rgba(5, 8, 16, 0.60)";
  lctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  lctx.globalCompositeOperation = "destination-out";
  const punchLight = (sx, sy, radius, strength = 1) => {
    if (sx < -radius || sx > CANVAS_W + radius || sy < -radius || sy > CANVAS_H + radius) return;
    const g = lctx.createRadialGradient(sx, sy, 2, sx, sy, radius);
    g.addColorStop(0, `rgba(0,0,0,${strength})`);
    g.addColorStop(0.55, `rgba(0,0,0,${strength * 0.45})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    lctx.fillStyle = g;
    lctx.beginPath();
    lctx.arc(sx, sy, radius, 0, Math.PI * 2);
    lctx.fill();
  };

  // Player ambient sight aura (+ bright burst while casting Foxfire)
  if (player && mode !== "title") {
    const ps = worldToScreen(player.x, player.y, rCamX, rCamY);
    punchLight(ps.x, ps.y - 12, player.castTimer > 0 ? 128 : 102, 0.97);
  }

  // CRT Stacks & Braziers
  for (const p of world.props) {
    if (p.type === "crt_stack" || p.type === "lore_tv" || p.type === "brazier" || p.type === "weeping_statue") {
      const s = worldToScreen(p.x, p.y, rCamX, rCamY);
      const flick = Math.sin(time * 8 + p.x * 5) * 4;
      punchLight(s.x, s.y - 14, (p.type === "brazier" ? 64 : 46) + flick, 0.85);
    }
  }

  // Shrines
  for (const sh of world.shrines) {
    const s = worldToScreen(sh.x, sh.y, rCamX, rCamY);
    punchLight(s.x, s.y - 18, sh.tuned ? 96 : 62, 0.95);
  }

  // Cathedral Gate glow
  const gs = worldToScreen(5.8, 5.8, rCamX, rCamY);
  punchLight(gs.x, gs.y - 26, world.gateUnlocked ? 135 : 75, 0.92);

  // Flying Foxfire orbs illuminate the fog dramatically!
  for (const fp of projectiles) {
    const s = worldToScreen(fp.x, fp.y, rCamX, rCamY);
    punchLight(s.x, s.y - 12, 92, 1);
  }

  ctx.drawImage(lightCanvas, 0, 0);

  // Subtle warm additive amber bloom over active Foxfire orbs & tuned shrines
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const fp of projectiles) {
    const s = worldToScreen(fp.x, fp.y, rCamX, rCamY);
    const g = ctx.createRadialGradient(s.x, s.y - 12, 2, s.x, s.y - 12, 42);
    g.addColorStop(0, "rgba(255, 178, 52, 0.36)");
    g.addColorStop(1, "rgba(255, 120, 20, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(s.x - 42, s.y - 54, 84, 84);
  }
  for (const sh of world.shrines) {
    if (!sh.tuned) continue;
    const s = worldToScreen(sh.x, sh.y, rCamX, rCamY);
    const g = ctx.createRadialGradient(s.x, s.y - 20, 2, s.x, s.y - 20, 38);
    g.addColorStop(0, "rgba(255, 184, 62, 0.24)");
    g.addColorStop(1, "rgba(255, 140, 20, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(s.x - 38, s.y - 58, 76, 76);
  }
  ctx.restore();
}

// --- EVENT LISTENERS ---
window.addEventListener("keydown", (e) => {
  sound.init();
  keys.add(e.code);

  if (tuner.active) {
    if (e.code === "KeyA" || e.code === "ArrowLeft") tuner.setKey("left", true);
    if (e.code === "KeyD" || e.code === "ArrowRight") tuner.setKey("right", true);
    if (e.code === "Escape") tuner.close(true);
    return;
  }

  if (e.code === "KeyJ" || e.code === "Space") {
    e.preventDefault();
    triggerKick();
  } else if (e.code === "KeyK" || e.code === "KeyF") {
    triggerFoxfire();
  } else if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
    triggerDodge();
  } else if (e.code === "KeyE") {
    triggerInteract();
  } else if (e.code === "KeyM") {
    toggleMute();
  } else if (e.code === "KeyC") {
    toggleCRT();
  }
});

window.addEventListener("keyup", (e) => {
  keys.delete(e.code);
  if (e.code === "KeyA" || e.code === "ArrowLeft") tuner.setKey("left", false);
  if (e.code === "KeyD" || e.code === "ArrowRight") tuner.setKey("right", false);
});

canvas.addEventListener("mousemove", (e) => {
  const rect = canvas.getBoundingClientRect();
  mouse.sx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
  mouse.sy = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
  mouse.active = true;
});

canvas.addEventListener("mousedown", (e) => {
  sound.init();
  if (mode !== "playing" || tuner.active) return;
  if (e.button === 0) triggerKick();
  if (e.button === 2) triggerFoxfire();
});

canvas.addEventListener("contextmenu", (e) => e.preventDefault());

function toggleCRT() {
  const on = crtOverlay.classList.toggle("crt-on");
  btnCrt.classList.toggle("off", !on);
}

function toggleMute() {
  sound.init();
  sound.setMuted(!sound.muted);
  btnMute.classList.toggle("off", sound.muted);
}

btnCrt.addEventListener("click", toggleCRT);
btnMute.addEventListener("click", toggleMute);

function startGame() {
  sound.init();
  resetGame();
  mode = "playing";
  titleScreen.classList.add("hidden");
  deathScreen.classList.add("hidden");
  victoryScreen.classList.add("hidden");
  hudEl.classList.remove("hidden");
  showLore("THE STATIC HOLLOW — Follow the amber eyes north. Tune all three CRT Shrines to unseal the Cathedral Gate.", 6.0);
}

document.getElementById("btn-play").addEventListener("click", startGame);
document.getElementById("btn-retry").addEventListener("click", startGame);
document.getElementById("btn-replay").addEventListener("click", startGame);

// Expose lightweight debug hook for automated verification
window.__DEAD_SIGNAL__ = {
  getState: () => ({
    mode,
    player: player ? { x: player.x, y: player.y, hp: player.hp, fire: player.fire, kickStage: player.kickStage } : null,
    enemies: world.enemies.length,
    shrinesTuned: world.shrines.filter((s) => s.tuned).length,
    gateUnlocked: world.gateUnlocked,
    projectiles: projectiles.length,
  }),
};

// Boot
initFog();
resetGame();

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
