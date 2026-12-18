// Hand-crafted connected isometric world: The Static Hollow
import { dist, hash2D } from "./iso.js";

export const MAP_SIZE = 36;

// Tile types:
// 0 = void / deep impassable mire
// 1 = mud / damp hollow earth
// 2 = puddle / shallow reflective water (walkable)
// 3 = cracked stone path / courtyard flagstone
// 4 = cathedral marble / elevated steps
export function createWorld() {
  const tiles = Array.from({ length: MAP_SIZE }, () => new Uint8Array(MAP_SIZE));

  for (let y = 0; y < MAP_SIZE; y++) {
    for (let x = 0; x < MAP_SIZE; x++) {
      // Base playable diamond boundary
      const sum = x + y;
      const diff = Math.abs(x - y);

      let t = 0;
      // Main playable corridor & clearings
      if (sum >= 10 && sum <= 62 && diff <= 13) {
        t = 1; // mud
      }
      // Trim outer corners slightly for organic island feel
      if (x < 2 || y < 2 || x > MAP_SIZE - 3 || y > MAP_SIZE - 3) {
        t = 0;
      }

      // Zone 3: Cathedral Steps & Plaza (north)
      if (t !== 0 && sum >= 9 && sum <= 21 && diff <= 6) {
        t = 4;
      }

      // Zone 2: Graveyard Courtyard flagstones
      if (t !== 0 && sum >= 22 && sum <= 43 && diff <= 9) {
        // Central stone plaza + cross paths
        if (diff <= 5 || (Math.abs(sum - 33) <= 3 && diff <= 10)) {
          t = 3;
        }
      }

      // Stone trail connecting Mire -> Courtyard -> Cathedral
      if (t !== 0 && diff <= 1.8 && sum >= 12 && sum <= 58) {
        t = sum <= 21 ? 4 : 3;
      }

      // Branch paths to the 3 shrines
      if (t !== 0) {
        // Shrine 1 path (west-south: 23, 30)
        if (dist(x, y, 23, 30) < 3.4) t = 1;
        // Shrine 2 path (east: 21, 13)
        if (dist(x, y, 21, 13) < 3.5) t = 3;
        // Shrine 3 path (west-north: 11, 22)
        if (dist(x, y, 11, 22) < 3.5) t = 1;
      }

      // Organic puddles in mud & cracked courtyard edges
      if (t === 1) {
        const h = hash2D(x * 3 + 7, y * 5 + 11);
        if (h > 0.72 && dist(x, y, 28.5, 28.5) > 2.2) {
          t = 2;
        }
      } else if (t === 3) {
        const h = hash2D(x * 7 + 3, y * 11 + 5);
        if (h > 0.88 && diff > 1.5) {
          t = 2;
        }
      }

      tiles[y][x] = t;
    }
  }

  // Ensure key areas are always solid & walkable
  const clearWalkable = [
    [28, 28], [29, 29], [27, 27],
    [23, 30], [21, 13], [11, 22],
    [6, 6], [7, 7], [8, 8],
  ];
  for (const [cx, cy] of clearWalkable) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx >= 2 && ny >= 2 && nx < MAP_SIZE - 2 && ny < MAP_SIZE - 2) {
          if (tiles[ny][nx] === 0) tiles[ny][nx] = 1;
        }
      }
    }
  }

  // Static & interactive props
  const props = [];
  const addProp = (type, x, y, extra = {}) => {
    props.push({
      id: `${type}_${props.length}`,
      type,
      x,
      y,
      radius: extra.radius ?? 0.55,
      solid: extra.solid ?? true,
      ...extra,
    });
  };

  // --- CATHEDRAL GATE & STEPS ---
  addProp("cathedral_gate", 5.8, 5.8, { radius: 1.1, solid: false });
  addProp("pillar", 8.2, 5.2, { radius: 0.45 });
  addProp("pillar", 5.2, 8.2, { radius: 0.45 });
  addProp("brazier", 9.5, 6.8, { radius: 0.38 });
  addProp("brazier", 6.8, 9.5, { radius: 0.38 });
  addProp("brazier", 12.2, 9.5, { radius: 0.38 });
  addProp("brazier", 9.5, 12.2, { radius: 0.38 });

  // --- WROUGHT-IRON GRAVEYARD FENCES & PILLARS ---
  // North courtyard fence flanking steps
  addProp("pillar", 13.5, 10.5, { radius: 0.42 });
  addProp("pillar", 10.5, 13.5, { radius: 0.42 });
  for (let i = 1; i <= 3; i++) {
    addProp("fence_ne", 13.5 + i * 1.1, 10.5 - i * 1.1, { radius: 0.35 });
    addProp("fence_ne", 10.5 - i * 1.1, 13.5 + i * 1.1, { radius: 0.35 });
  }
  // South courtyard entrance pillars & fences
  addProp("pillar", 21.8, 18.8, { radius: 0.42 });
  addProp("pillar", 18.8, 21.8, { radius: 0.42 });
  for (let i = 1; i <= 3; i++) {
    addProp("fence_ne", 21.8 + i * 1.1, 18.8 - i * 1.1, { radius: 0.35 });
    addProp("fence_ne", 18.8 - i * 1.1, 21.8 + i * 1.1, { radius: 0.35 });
  }
  // East & West fence runs
  for (let i = 0; i < 4; i++) {
    addProp("fence_nw", 23.2 - i * 1.5, 14.5 - i * 1.5, { radius: 0.35 });
    addProp("fence_nw", 14.5 - i * 1.5, 23.2 - i * 1.5, { radius: 0.35 });
  }

  // --- WEEPING STONE STATUES (with animated tendrils, like Ref #1) ---
  addProp("weeping_statue", 16.5, 16.5, {
    radius: 0.72,
    lore: "A weeping marble saint choked in black cables. Wet tendrils coil out of her lap whenever the static rises.",
  });
  addProp("weeping_statue", 18.8, 12.6, {
    radius: 0.72,
    lore: "Carved into the plinth: 'THE SPIRE STILL BROADCASTS LONG AFTER THE SIGNAL DIES.'",
  });
  addProp("weeping_statue", 13.2, 19.2, {
    radius: 0.72,
    lore: "Cold rain pools in the statue's stone palms, rippling in time with a heartbeat under the mud.",
  });

  // --- GRAVESTONES & WOODEN CROSSES ---
  const graves = [
    [15.2, 13.0], [13.8, 14.8], [18.5, 15.8], [15.5, 18.8],
    [20.2, 16.4], [16.8, 20.4], [12.4, 16.8], [17.0, 11.8],
  ];
  graves.forEach(([gx, gy], idx) => {
    addProp(idx % 2 === 0 ? "cross" : "gravestone", gx, gy, { radius: 0.28 });
  });

  // --- CRT STACKS (with glowing static + amber slit eyes, like Ref #3) ---
  const crtStacks = [
    [26.2, 29.8], [30.2, 26.8], [24.6, 26.4], [28.4, 24.4],
    [21.4, 28.6], [25.2, 31.8], [19.5, 24.2], [23.8, 16.0],
    [19.2, 10.6], [10.4, 19.2], [12.6, 24.2], [8.8, 13.4],
    [13.4, 8.8], [26.8, 22.0],
  ];
  crtStacks.forEach(([cx, cy], idx) => {
    addProp("crt_stack", cx, cy, {
      radius: 0.62,
      hasEye: idx % 2 === 0,
      seed: idx * 17.3,
    });
  });

  // --- DEAD TREES (Cable-draped Mire Trees + Autumn Courtyard Trees) ---
  const trees = [
    [31.2, 29.5, "cable_tree"], [27.0, 32.2, "cable_tree"], [22.2, 32.0, "cable_tree"],
    [31.5, 24.2, "cable_tree"], [25.8, 21.2, "cable_tree"], [20.5, 26.2, "cable_tree"],
    [14.2, 25.0, "cable_tree"], [9.5, 24.2, "cable_tree"], [8.5, 20.5, "cable_tree"],
    [17.5, 19.2, "autumn_tree"], [14.0, 12.2, "autumn_tree"], [22.5, 11.2, "autumn_tree"],
    [11.2, 15.2, "autumn_tree"], [10.5, 9.2, "autumn_tree"], [8.2, 10.8, "autumn_tree"],
  ];
  trees.forEach(([tx, ty, kind]) => {
    addProp(kind, tx, ty, { radius: 0.55 });
  });

  // --- LORE INSPECTABLES ---
  addProp("lore_tv", 26.8, 27.6, {
    radius: 0.45,
    lore: "A cracked CRT half-buried in mud. Faint text flickers across the glass: 'THREE SHRINES. ONE FREQUENCY. DO NOT LET THE STATIC HEAR YOU.'",
  });
  addProp("lore_tv", 17.8, 18.2, {
    radius: 0.45,
    lore: "A dead broadcast log loops through white noise: 'Foxfire burns the black roots. Kicks break the husks. Follow the amber eyes north.'",
  });

  // --- BURNABLE TENDRIL BARRIERS (ignited by Foxfire!) ---
  const barriers = [
    {
      id: "barrier_mire",
      x: 22.8,
      y: 26.6,
      radius: 0.95,
      burned: false,
      burnTimer: 0,
      hint: "Thick black tendrils choke this shortcut. Foxfire (RMB / K / F) could burn them away.",
    },
    {
      id: "barrier_grove",
      x: 13.6,
      y: 21.8,
      radius: 0.95,
      burned: false,
      burnTimer: 0,
      hint: "Writhing cable-tendrils block the west grove. Burn them with Foxfire!",
    },
  ];

  // --- 3 CURSED CRT BROADCAST SHRINES ---
  const shrines = [
    {
      id: 0,
      name: "SHRINE I — THE SUNKEN MIRE",
      x: 23.0,
      y: 30.0,
      radius: 0.85,
      targetFreq: 68.5, // 0..100 slider scale
      tuned: false,
      lore: "MEMORY FRAGMENT I: 'The Hollow catches every signal no one answered. Every screen remembers the voice that left it behind.'",
      ambushSpawns: [
        { type: "crawler", x: 25.5, y: 29.0 },
        { type: "crawler", x: 22.2, y: 27.6 },
      ],
    },
    {
      id: 1,
      name: "SHRINE II — THE WEEPING STONE",
      x: 21.0,
      y: 13.0,
      radius: 0.85,
      targetFreq: 34.0,
      tuned: false,
      lore: "MEMORY FRAGMENT II: 'Beneath the iron fence, the stone saints listen to Channel Zero. Their tears are liquid static.'",
      ambushSpawns: [
        { type: "crawler", x: 18.8, y: 14.5 },
        { type: "husk", x: 22.0, y: 15.6 },
      ],
    },
    {
      id: 2,
      name: "SHRINE III — THE CABLE GROVE",
      x: 11.0,
      y: 22.0,
      radius: 0.85,
      targetFreq: 82.0,
      tuned: false,
      lore: "MEMORY FRAGMENT III: 'The Cathedral Spire does not pray—it transmits. Three amber eyes open, and the Hollow knows your name.'",
      ambushSpawns: [
        { type: "crawler", x: 12.8, y: 20.0 },
        { type: "husk", x: 13.4, y: 23.6 },
        { type: "crawler", x: 9.8, y: 19.6 },
      ],
    },
  ];

  // --- INITIAL ROAMING ENEMIES ---
  const enemies = [
    createEnemy("crawler", 24.4, 24.8),
    createEnemy("crawler", 19.2, 18.0),
    createEnemy("husk", 16.0, 14.5),
    createEnemy("crawler", 14.5, 17.5),
    createEnemy("husk", 12.2, 18.2),
  ];

  // Overhead hanging cables between pairs of trees/pillars for moody silhouette
  const cables = [
    { ax: 31.2, ay: 29.5, bx: 27.0, by: 32.2, sag: 18 },
    { ax: 27.0, ay: 32.2, bx: 22.2, by: 32.0, sag: 16 },
    { ax: 25.8, ay: 21.2, bx: 20.5, by: 26.2, sag: 20 },
    { ax: 14.2, ay: 25.0, bx: 9.5, by: 24.2, sag: 15 },
    { ax: 13.5, ay: 10.5, bx: 10.5, by: 13.5, sag: 14 },
    { ax: 8.2, ay: 5.2, bx: 5.2, by: 8.2, sag: 16 },
  ];

  return {
    tiles,
    props,
    barriers,
    shrines,
    enemies,
    cables,
    gateUnlocked: false,
    gateOpenAnim: 0,
  };
}

let enemyIdCounter = 1;
export function createEnemy(type, x, y) {
  const isHusk = type === "husk";
  return {
    id: enemyIdCounter++,
    type,
    x,
    y,
    vx: 0,
    vy: 0,
    hp: isHusk ? 65 : 42,
    maxHp: isHusk ? 65 : 42,
    radius: isHusk ? 0.42 : 0.4,
    speed: isHusk ? 1.85 : 2.55,
    state: "idle", // idle, chase, telegraph, attack, recover, stagger
    stateTimer: 0,
    hitFlash: 0,
    burnTimer: 0,
    facingX: 0,
    facingY: 1,
    animPhase: Math.random() * Math.PI * 2,
    alerted: false,
  };
}

export function getZoneName(x, y) {
  const sum = x + y;
  if (sum < 20) return "CATHEDRAL STEPS — THE SEALED GATE";
  if (sum < 43) return "WROUGHT-IRON GRAVEYARD COURTYARD";
  return "THE CRT MIRE";
}

export function isWalkable(world, x, y, radius = 0.32) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  if (ix < 1 || iy < 1 || ix >= MAP_SIZE - 1 || iy >= MAP_SIZE - 1) return false;
  if (world.tiles[iy][ix] === 0) return false;

  // Check cardinal offsets around player footprint
  const pts = [
    [x + radius, y],
    [x - radius, y],
    [x, y + radius],
    [x, y - radius],
  ];
  for (const [px, py] of pts) {
    const gx = Math.floor(px);
    const gy = Math.floor(py);
    if (gx < 0 || gy < 0 || gx >= MAP_SIZE || gy >= MAP_SIZE) return false;
    if (world.tiles[gy][gx] === 0) return false;
  }

  // Gate collision when still sealed
  if (!world.gateUnlocked && dist(x, y, 5.8, 5.8) < 1.15 + radius) {
    return false;
  }

  // Solid props
  for (const p of world.props) {
    if (!p.solid) continue;
    if (dist(x, y, p.x, p.y) < p.radius + radius) return false;
  }

  // Shrines
  for (const s of world.shrines) {
    if (dist(x, y, s.x, s.y) < s.radius + radius) return false;
  }

  // Active tendril barriers
  for (const b of world.barriers) {
    if (!b.burned && dist(x, y, b.x, b.y) < b.radius + radius) return false;
  }

  return true;
}
