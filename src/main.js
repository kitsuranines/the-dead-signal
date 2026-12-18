// THE DEAD SIGNAL — Main Game Loop, Combat, Lighting & State Management (Three.js Pixelated-3D)
import { dist, clamp } from "./iso.js";
import { SoundEngine } from "./audio.js";
import { createWorld, createEnemy, getZoneName, isWalkable } from "./world.js";
import { ShrineTuner } from "./tuner.js";
import { GameRenderer3D } from "./renderer3d.js";

const canvas = document.getElementById("game-canvas");
const renderer3d = new GameRenderer3D(canvas);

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

let mode = "title"; // "title" | "playing" | "dead" | "victory"
let world = createWorld();
let time = 0;
let hitstop = 0;
let shakeMag = 0;
let loreTimer = 0;
let projIdCounter = 1;
let stats = { kills: 0, foxfires: 0, timeSec: 0 };

let player = null;
let particles = [];
let projectiles = [];

const keys = new Set();
const mouse = { clientX: 0, clientY: 0, active: false };

function resetGame() {
  world = createWorld();
  renderer3d.buildWorld(world);
  particles = [];
  projectiles = [];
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
    moving: false,
    walkTime: 0,
    stepTimer: 0,
    kickStage: 0,
    kickTimer: 0,
    kickCooldown: 0,
    comboResetTimer: 0,
    castTimer: 0,
    castCooldown: 0,
    dodgeTimer: 0,
    dodgeCooldown: 0,
    dodgeDx: 0,
    dodgeDy: 0,
    invulnTimer: 0,
    hurtFlash: 0,
  };

  renderer3d.camTarget.set(player.x, 0.6, player.y);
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

    for (const e of world.enemies) {
      const d = dist(player.x, player.y, e.x, e.y);
      if (d < 3.2 && d > 0.01) {
        e.vx += ((e.x - player.x) / d) * 4.5;
        e.vy += ((e.y - player.y) / d) * 4.5;
        e.state = "stagger";
        e.stateTimer = 0.5;
      }
    }

    for (const sp of shrine.ambushSpawns) {
      const enemy = createEnemy(sp.type, sp.x, sp.y);
      enemy.alerted = true;
      world.enemies.push(enemy);
      spawnParticles(sp.x, sp.y, 12, "#7f8fad", 1.5, 0.6, 4);
    }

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
  onCancel: () => {},
});

function getAimWorldDir() {
  if (mouse.active) {
    const mw = renderer3d.screenToGround(mouse.clientX, mouse.clientY);
    if (mw) {
      const dx = mw.x - player.x;
      const dy = mw.y - player.y;
      const len = Math.hypot(dx, dy);
      if (len > 0.08) return { dx: dx / len, dy: dy / len };
    }
  }
  return { dx: player.facingX, dy: player.facingY };
}

function triggerKick() {
  if (mode !== "playing" || tuner.active) return;
  if (player.kickCooldown > 0 || player.dodgeTimer > 0) return;

  const aim = getAimWorldDir();
  player.facingX = aim.dx;
  player.facingY = aim.dy;

  player.kickStage = player.comboResetTimer > 0 ? (player.kickStage % 3) + 1 : 1;
  player.kickTimer = player.kickStage === 3 ? 0.24 : 0.17;
  player.kickCooldown = player.kickStage === 3 ? 0.34 : 0.2;
  player.comboResetTimer = 0.68;

  const lunge = player.kickStage === 3 ? 2.4 : 1.3;
  const nx = player.x + aim.dx * lunge * 0.14;
  const ny = player.y + aim.dy * lunge * 0.14;
  if (isWalkable(world, nx, ny)) {
    player.x = nx;
    player.y = ny;
  }

  const reach = player.kickStage === 3 ? 1.9 : 1.6;
  const dmg = player.kickStage === 3 ? 26 : player.kickStage === 2 ? 16 : 12;
  const knock = player.kickStage === 3 ? 6.2 : 3.4;
  let hitAny = false;

  for (const e of world.enemies) {
    const dx = e.x - player.x;
    const dy = e.y - player.y;
    const d = Math.hypot(dx, dy);
    if (d <= reach + e.radius) {
      const dot = d > 0.01 ? (dx / d) * aim.dx + (dy / d) * aim.dy : 1;
      if (dot > (player.kickStage === 3 ? -0.15 : 0.2)) {
        hitAny = true;
        damageEnemy(e, dmg, (dx / (d || 1)) * knock, (dy / (d || 1)) * knock, false);
      }
    }
  }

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
    player.fire = Math.min(player.maxFire, player.fire + (player.kickStage === 3 ? 16 : 10));
  }
}

function triggerFoxfire() {
  if (mode !== "playing" || tuner.active) return;
  if (player.castCooldown > 0 || player.fire < 28) return;

  const aim = getAimWorldDir();
  player.facingX = aim.dx;
  player.facingY = aim.dy;

  player.fire = Math.max(0, player.fire - 28);
  player.castTimer = 0.26;
  player.castCooldown = 0.42;
  stats.foxfires++;

  projectiles.push({
    id: projIdCounter++,
    x: player.x + aim.dx * 0.6,
    y: player.y + aim.dy * 0.6,
    vx: aim.dx * 8.4,
    vy: aim.dy * 8.4,
    life: 1.35,
    radius: 0.36,
  });

  sound.playFoxfireCast();
  spawnParticles(player.x + aim.dx * 0.55, player.y + aim.dy * 0.55, 10, "#ffae2b", 1.8, 0.35, 14);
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
  spawnParticles(player.x, player.y, 9, "#9bb0d4", 1.5, 0.35, 8);
}

function findNearestInteractable() {
  if (!player) return null;
  for (const s of world.shrines) {
    if (!s.tuned && dist(player.x, player.y, s.x, s.y) < 1.95) {
      return { kind: "shrine", target: s, label: `[E] TUNE ${s.name}` };
    }
  }
  for (const b of world.barriers) {
    if (!b.burned && dist(player.x, player.y, b.x, b.y) < 1.9) {
      return { kind: "barrier", target: b, label: "[E] INSPECT TENDRIL BARRIER" };
    }
  }
  for (const p of world.props) {
    if (p.lore && dist(player.x, player.y, p.x, p.y) < 1.95) {
      return { kind: "lore", target: p, label: "[E] INSPECT" };
    }
  }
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
    for (const e of world.enemies) {
      if (dist(e.x, e.y, hit.target.x, hit.target.y) < 8.5) e.alerted = true;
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

function getMoveInput() {
  let sx = 0;
  let sy = 0;
  if (keys.has("KeyW") || keys.has("ArrowUp")) sy -= 1;
  if (keys.has("KeyS") || keys.has("ArrowDown")) sy += 1;
  if (keys.has("KeyA") || keys.has("ArrowLeft")) sx -= 1;
  if (keys.has("KeyD") || keys.has("ArrowRight")) sx += 1;
  if (sx === 0 && sy === 0) return { x: 0, y: 0 };
  const wx = sx + sy;
  const wy = sy - sx;
  const len = Math.hypot(wx, wy) || 1;
  return { x: wx / len, y: wy / len };
}

function update(dt) {
  time += dt;

  if (mode !== "playing") return;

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
  if (tuner.active) tuner.update(dt);

  if (world.gateUnlocked && world.gateOpenAnim < 1) {
    world.gateOpenAnim = Math.min(1, world.gateOpenAnim + dt * 0.7);
  }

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
    if (Math.random() < 0.5) spawnParticles(player.x, player.y, 1, "#9bb0d4", 0.5, 0.25, 10);
  } else if (!tuner.active) {
    const mv = getMoveInput();
    const speed = player.kickTimer > 0 ? 1.8 : 4.25;
    moveX = mv.x * speed;
    moveY = mv.y * speed;
    player.moving = Math.hypot(mv.x, mv.y) > 0.05;
    if (player.moving && player.kickTimer <= 0 && player.castTimer <= 0) {
      player.facingX = mv.x;
      player.facingY = mv.y;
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

  const totalVx = moveX + player.vx;
  const totalVy = moveY + player.vy;
  player.vx *= Math.pow(0.001, dt);
  player.vy *= Math.pow(0.001, dt);

  const nx = player.x + totalVx * dt;
  if (isWalkable(world, nx, player.y)) player.x = nx;
  const ny = player.y + totalVy * dt;
  if (isWalkable(world, player.x, ny)) player.y = ny;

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

  // Foxfire projectiles
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;

    if (Math.random() < 0.75) {
      spawnParticles(p.x, p.y, 1, Math.random() > 0.4 ? "#ffae2b" : "#fff0b3", 0.7, 0.28, 12);
    }

    let explode = p.life <= 0;
    for (const b of world.barriers) {
      if (!b.burned && dist(p.x, p.y, b.x, b.y) < b.radius + 0.45) {
        b.burnTimer = 0.65;
        explode = true;
        showLore("The Foxfire catches! The dark tendrils shrivel into ash.", 3.5);
      }
    }
    for (const e of world.enemies) {
      if (dist(p.x, p.y, e.x, e.y) < e.radius + p.radius + 0.2) {
        explode = true;
        break;
      }
    }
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

  // Enemy AI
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
          sound.playStaticBurst();
          spawnParticles(e.x, e.y, 18, "#ffd166", 3.2, 0.4, 16);
          if (dToP < 2.25) damagePlayer(20, e.x, e.y);
          e.state = "recover";
          e.stateTimer = 0.85;
        } else {
          e.vx = dx * 6.8;
          e.vy = dy * 6.8;
          e.stateTimer = 0.26;
        }
      }
    } else if (e.state === "attack") {
      e.stateTimer -= dt;
      if (dToP < 1.05) damagePlayer(14, e.x, e.y);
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

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z = Math.max(0, p.z + p.vz * dt);
    p.vz -= 42 * dt;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }

  let nearestUntuned = 99;
  for (const s of world.shrines) {
    if (!s.tuned) nearestUntuned = Math.min(nearestUntuned, dist(player.x, player.y, s.x, s.y));
  }
  const staticLevel = tuner.active ? 0.95 : clamp(1 - nearestUntuned / 7.5, 0, 0.72);
  sound.setStaticProximity(staticLevel);

  updateHUD();
}

function updateHUD() {
  if (!player) return;
  hpFill.style.width = `${Math.max(0, (player.hp / player.maxHp) * 100)}%`;
  fireFill.style.width = `${Math.max(0, (player.fire / player.maxFire) * 100)}%`;
  zoneBanner.textContent = getZoneName(player.x, player.y);

  const tunedCount = world.shrines.filter((s) => s.tuned).length;
  shrineText.textContent = `${tunedCount} / 3 SIGNALS`;
  world.shrines.forEach((s, i) => sealEls[i].classList.toggle("lit", s.tuned));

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

// Event listeners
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
  mouse.clientX = e.clientX;
  mouse.clientY = e.clientY;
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

window.__DEAD_SIGNAL__ = {
  getState: () => ({
    mode,
    player: player ? { x: player.x, y: player.y, hp: player.hp, fire: player.fire, kickStage: player.kickStage } : null,
    enemies: world.enemies.length,
    shrinesTuned: world.shrines.filter((s) => s.tuned).length,
    gateUnlocked: world.gateUnlocked,
    projectiles: projectiles.length,
  }),
  teleport: (x, y) => {
    if (!player) return;
    player.x = x;
    player.y = y;
    renderer3d.camTarget.set(x, 0.6, y);
  },
};

resetGame();

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  renderer3d.syncAndRender(world, player, projectiles, particles, mode, time, dt, shakeMag);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
