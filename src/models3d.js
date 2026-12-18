// Articulated 3D Gothic Pixel-Horror Models for The Dead Signal
import * as THREE from "../vendor/three.module.min.js";

// Shared material library for performance & consistent gothic shading
export function createMaterials(stoneTex, crtAnim) {
  return {
    stone: new THREE.MeshStandardMaterial({
      map: stoneTex,
      color: 0x9aa8be,
      roughness: 0.86,
      metalness: 0.05,
    }),
    stoneBright: new THREE.MeshStandardMaterial({
      map: stoneTex,
      color: 0xbac8de,
      roughness: 0.78,
      metalness: 0.06,
    }),
    iron: new THREE.MeshStandardMaterial({
      color: 0x151821,
      roughness: 0.45,
      metalness: 0.65,
    }),
    wood: new THREE.MeshStandardMaterial({
      color: 0x2c2220,
      roughness: 0.92,
      metalness: 0.02,
    }),
    bark: new THREE.MeshStandardMaterial({
      color: 0x18151a,
      roughness: 0.95,
      metalness: 0.02,
    }),
    tendril: new THREE.MeshStandardMaterial({
      color: 0x120f17,
      roughness: 0.35,
      metalness: 0.15,
    }),
    tendrilBurn: new THREE.MeshStandardMaterial({
      color: 0x451b08,
      emissive: 0xff7b14,
      emissiveIntensity: 1.4,
      roughness: 0.5,
    }),
    crtCase: new THREE.MeshStandardMaterial({
      color: 0x252a36,
      roughness: 0.75,
      metalness: 0.15,
    }),
    crtStatic: new THREE.MeshStandardMaterial({
      map: crtAnim.staticSet.tex,
      emissive: 0x8da2c7,
      emissiveMap: crtAnim.staticSet.tex,
      emissiveIntensity: 0.95,
      roughness: 0.25,
    }),
    crtEye: new THREE.MeshStandardMaterial({
      map: crtAnim.eyeSet.tex,
      emissive: 0xffb338,
      emissiveMap: crtAnim.eyeSet.tex,
      emissiveIntensity: 1.25,
      roughness: 0.2,
    }),
    crtTuned: new THREE.MeshStandardMaterial({
      map: crtAnim.tunedSet.tex,
      emissive: 0xffbd42,
      emissiveMap: crtAnim.tunedSet.tex,
      emissiveIntensity: 1.6,
      roughness: 0.18,
    }),
    amberGlow: new THREE.MeshStandardMaterial({
      color: 0xffb838,
      emissive: 0xff9a1a,
      emissiveIntensity: 2.0,
      roughness: 0.2,
    }),
    cathedralDark: new THREE.MeshStandardMaterial({
      color: 0x141824,
      roughness: 0.9,
      metalness: 0.08,
    }),
    autumnLeaves: [
      new THREE.MeshStandardMaterial({ color: 0x5c3832, roughness: 0.88 }),
      new THREE.MeshStandardMaterial({ color: 0x76493f, roughness: 0.85 }),
      new THREE.MeshStandardMaterial({ color: 0x452925, roughness: 0.92 }),
    ],
  };
}

// =========================================================
// NINES — Tall, Slender Articulated 3D Protagonist (Ref #2)
// =========================================================
export function createNinesModel() {
  const root = new THREE.Group();

  const latexMat = new THREE.MeshStandardMaterial({
    color: 0x12141c,
    roughness: 0.18,
    metalness: 0.28,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf2cfc2,
    roughness: 0.65,
  });
  const furMat = new THREE.MeshStandardMaterial({
    color: 0xedf1f7,
    roughness: 0.82,
  });
  const blackTipMat = new THREE.MeshStandardMaterial({
    color: 0x13151e,
    roughness: 0.72,
  });
  const amberEyeMat = new THREE.MeshStandardMaterial({
    color: 0xffb830,
    emissive: 0xff9914,
    emissiveIntensity: 1.5,
  });
  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e8,
    roughness: 0.25,
    metalness: 0.85,
  });
  const whiteTrimMat = new THREE.MeshStandardMaterial({
    color: 0xe6ecf5,
    roughness: 0.5,
  });

  const bodyRig = new THREE.Group();
  root.add(bodyRig);

  // Pelvis / Hips (height ~0.92)
  const pelvis = new THREE.Group();
  pelvis.position.y = 0.92;
  bodyRig.add(pelvis);

  const hipMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.22, 10), latexMat);
  hipMesh.scale.set(1.15, 1, 0.82);
  hipMesh.castShadow = true;
  pelvis.add(hipMesh);

  // Helper to build articulated slender leg + cute one-eyed demon slipper
  function makeLeg(side) {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.1, -0.06, 0);

    // Thigh
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.062, 0.44, 8), latexMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    legPivot.add(thigh);

    // Left thigh heart garter
    if (side < 0) {
      const garter = new THREE.Mesh(new THREE.TorusGeometry(0.073, 0.012, 6, 12), silverMat);
      garter.rotation.x = Math.PI * 0.5;
      garter.position.y = -0.24;
      legPivot.add(garter);
    }

    // Lower leg / Shin
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.044, 0.44, 8), latexMat);
    shin.position.y = -0.64;
    shin.castShadow = true;
    legPivot.add(shin);

    // One-eyed Demon Slipper!
    const slipper = new THREE.Group();
    slipper.position.set(0, -0.84, 0.05);
    const slipBody = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.22), blackTipMat);
    slipBody.castShadow = true;
    slipper.add(slipBody);
    // White zig-zag teeth stripe at front bottom
    const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.122, 0.025, 0.06), whiteTrimMat);
    teeth.position.set(0, -0.028, 0.085);
    slipper.add(teeth);
    // Glowing amber eye on front of slipper
    const slipEye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), amberEyeMat);
    slipEye.position.set(0, 0.012, 0.105);
    slipper.add(slipEye);
    // Tiny horns
    for (const hs of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.045, 5), amberEyeMat);
      horn.position.set(hs * 0.036, 0.058, 0.06);
      slipper.add(horn);
    }
    legPivot.add(slipper);

    return legPivot;
  }

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  pelvis.add(leftLeg, rightLeg);

  // Torso (slender sleeveless glossy black bodysuit)
  const torso = new THREE.Group();
  torso.position.y = 0.08;
  pelvis.add(torso);

  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.115, 0.26, 10), latexMat);
  waist.scale.set(1.08, 1, 0.78);
  waist.position.y = 0.13;
  waist.castShadow = true;
  torso.add(waist);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.145, 0.22, 10), latexMat);
  chest.scale.set(1.12, 1, 0.85);
  chest.position.y = 0.34;
  chest.castShadow = true;
  torso.add(chest);

  // High collar + tiny white tie accent
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.07, 0.08, 8), latexMat);
  collar.position.y = 0.48;
  torso.add(collar);
  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.05, 0.02), whiteTrimMat);
  tie.position.set(0, 0.45, 0.07);
  torso.add(tie);

  // Bare pale shoulders + articulated arms with long glossy black fingerless gloves
  function makeArm(side) {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.175, 0.42, 0);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), skinMat);
    armPivot.add(shoulder);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.038, 0.22, 7), skinMat);
    upperArm.position.y = -0.11;
    upperArm.castShadow = true;
    armPivot.add(upperArm);

    const glove = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.032, 0.34, 7), latexMat);
    glove.position.y = -0.37;
    glove.castShadow = true;
    armPivot.add(glove);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), skinMat);
    hand.position.y = -0.55;
    armPivot.add(hand);

    return armPivot;
  }

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  torso.add(leftArm, rightArm);

  // Glowing Foxfire palm orb (hidden unless casting)
  const handFlame = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffc84a })
  );
  handFlame.position.set(0, -0.56, 0.06);
  handFlame.visible = false;
  rightArm.add(handFlame);

  // Head Group (white fluffy bob, black streak, amber eyes, tall black-tipped pierced fox ears)
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.62;
  torso.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 10), skinMat);
  head.scale.set(0.96, 1.02, 0.94);
  head.castShadow = true;
  headGroup.add(head);

  // Glowing amber eyes
  for (const es of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.03, 0.02), amberEyeMat);
    eye.position.set(es * 0.056, -0.01, 0.142);
    headGroup.add(eye);
  }

  // White fluffy bob hair (layered volume + bangs + flared side tufts)
  const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.175, 12, 10), furMat);
  hairTop.position.set(0, 0.03, -0.015);
  hairTop.scale.set(1.08, 0.96, 1.05);
  hairTop.castShadow = true;
  headGroup.add(hairTop);

  // Flared bob sides & back fluff
  for (const hs of [-1, 1]) {
    const sideBob = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.24, 7), furMat);
    sideBob.position.set(hs * 0.145, -0.04, 0.0);
    sideBob.rotation.z = hs * 0.28;
    sideBob.castShadow = true;
    headGroup.add(sideBob);
  }
  const backBob = new THREE.Mesh(new THREE.SphereGeometry(0.165, 10, 8), furMat);
  backBob.position.set(0, -0.035, -0.075);
  backBob.scale.set(1.16, 0.88, 0.85);
  backBob.castShadow = true;
  headGroup.add(backBob);

  // Signature black forehead streak & dark hair clip
  const streak = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.12, 0.035), blackTipMat);
  streak.position.set(-0.015, 0.06, 0.155);
  streak.rotation.z = 0.12;
  headGroup.add(streak);

  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.014, 0.02), blackTipMat);
  clip.position.set(0.095, 0.055, 0.13);
  clip.rotation.z = -0.5;
  headGroup.add(clip);

  // Tall fluffy white fox ears with black tips & silver piercing rings!
  for (const es of [-1, 1]) {
    const earGroup = new THREE.Group();
    earGroup.position.set(es * 0.1, 0.155, 0.0);
    earGroup.rotation.z = -es * 0.18;
    earGroup.rotation.x = 0.08;

    const earBase = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 6), furMat);
    earBase.position.y = 0.07;
    earBase.castShadow = true;
    earGroup.add(earBase);

    const earTip = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.14, 6), blackTipMat);
    earTip.position.y = 0.18;
    earTip.castShadow = true;
    earGroup.add(earTip);

    // Silver ear piercings on outer rim
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.005, 5, 8), silverMat);
    ring.position.set(es * 0.048, 0.12, 0.01);
    ring.rotation.y = Math.PI * 0.5;
    earGroup.add(ring);

    headGroup.add(earGroup);
  }

  // Big Billowing Multi-Segment Fluffy White Fox Tail!
  const tailSegments = [];
  let tailParent = pelvis;
  const segSizes = [
    [0.09, 0.24],
    [0.14, 0.28],
    [0.17, 0.30],
    [0.11, 0.26],
  ];
  segSizes.forEach(([r, len], idx) => {
    const seg = new THREE.Group();
    if (idx === 0) {
      seg.position.set(0, -0.04, -0.14);
      seg.rotation.x = -0.55;
    } else {
      seg.position.set(0, 0, -segSizes[idx - 1][1] * 0.85);
      seg.rotation.x = idx === 3 ? 0.35 : 0.18;
    }
    const puff = new THREE.Mesh(
      idx === 3 ? new THREE.ConeGeometry(r, len, 8) : new THREE.SphereGeometry(r, 8, 8),
      furMat
    );
    if (idx === 3) {
      puff.rotation.x = -Math.PI * 0.5;
      puff.position.z = -len * 0.45;
    } else {
      puff.scale.set(1, 0.92, len / (r * 1.6));
      puff.position.z = -len * 0.4;
    }
    puff.castShadow = true;
    seg.add(puff);
    tailParent.add(seg);
    tailSegments.push(seg);
    tailParent = seg;
  });

  // Dynamic Kick Arc Slash Mesh
  const kickArcMat = new THREE.MeshBasicMaterial({
    color: 0xffd269,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
  });
  const kickArc = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 1.15, 16, 1, -Math.PI * 0.42, Math.PI * 0.85),
    kickArcMat
  );
  kickArc.rotation.x = -Math.PI * 0.5;
  kickArc.position.y = 0.88;
  root.add(kickArc);

  return {
    root,
    bodyRig,
    pelvis,
    torso,
    headGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    handFlame,
    tailSegments,
    kickArc,
    kickArcMat,
  };
}

export function animateNines(rig, player, time) {
  const moving = player.moving;
  const wc = player.walkTime * 11;

  // Smooth facing rotation (0 = +Z)
  const targetYaw = Math.atan2(player.facingX, player.facingY);
  let diff = targetYaw - rig.root.rotation.y;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  rig.root.rotation.y += diff * 0.28;

  // Reset base transforms
  rig.bodyRig.rotation.set(0, 0, 0);
  rig.pelvis.position.y = 0.92 + (moving ? Math.abs(Math.sin(wc)) * 0.05 : Math.sin(time * 3) * 0.015);
  rig.torso.rotation.set(moving ? 0.09 : 0, 0, 0);
  rig.leftLeg.rotation.set(0, 0, 0);
  rig.rightLeg.rotation.set(0, 0, 0);
  rig.leftArm.rotation.set(0, 0, 0.14);
  rig.rightArm.rotation.set(0, 0, -0.14);
  rig.handFlame.visible = false;

  // Kick Combo Animation!
  if (player.kickTimer > 0) {
    const stage = player.kickStage;
    const t = Math.min(1, player.kickTimer / (stage === 3 ? 0.24 : 0.17));
    if (stage === 1) {
      // High snap kick (right leg)
      rig.rightLeg.rotation.x = -1.45 * Math.sin(t * Math.PI);
      rig.torso.rotation.x = -0.22;
      rig.leftArm.rotation.x = 0.6;
      rig.rightArm.rotation.x = -0.5;
    } else if (stage === 2) {
      // Side thrust kick (left leg)
      rig.bodyRig.rotation.y = 0.55;
      rig.leftLeg.rotation.x = -1.35 * Math.sin(t * Math.PI);
      rig.leftLeg.rotation.z = -0.35;
      rig.torso.rotation.z = 0.22;
    } else {
      // Stage 3: Full 360 spinning heel kick!
      rig.bodyRig.rotation.y = (1 - t) * Math.PI * 2;
      rig.rightLeg.rotation.x = -1.55;
      rig.torso.rotation.x = -0.25;
      rig.leftArm.rotation.z = 0.85;
      rig.rightArm.rotation.z = -0.85;
    }
    rig.kickArcMat.opacity = t * (stage === 3 ? 0.85 : 0.58);
    rig.kickArcMat.color.setHex(stage === 3 ? 0xffbe42 : 0xd6e4ff);
    rig.kickArc.rotation.z = (1 - t) * (stage === 3 ? 3.2 : 1.4);
  } else {
    rig.kickArcMat.opacity = 0;

    // Walk / Idle cycle
    if (moving) {
      const s = Math.sin(wc);
      rig.leftLeg.rotation.x = s * 0.68;
      rig.rightLeg.rotation.x = -s * 0.68;
      rig.leftArm.rotation.x = -s * 0.52;
      rig.rightArm.rotation.x = s * 0.52;
    } else {
      rig.leftArm.rotation.z = 0.12 + Math.sin(time * 2.2) * 0.03;
      rig.rightArm.rotation.z = -0.12 - Math.sin(time * 2.2) * 0.03;
    }
  }

  // Foxfire Conjure & Throw stance
  if (player.castTimer > 0) {
    rig.rightArm.rotation.x = -1.45;
    rig.rightArm.rotation.z = -0.18;
    rig.torso.rotation.y = -0.22;
    rig.handFlame.visible = true;
    const pulse = 0.9 + Math.sin(time * 35) * 0.25;
    rig.handFlame.scale.setScalar(pulse);
  }

  // Dodge lean
  if (player.dodgeTimer > 0) {
    rig.torso.rotation.x = 0.42;
    rig.pelvis.position.y = 0.84;
  }

  // Tail smooth billowing sway
  rig.tailSegments.forEach((seg, i) => {
    const speed = moving ? 7.5 : 3.2;
    seg.rotation.y = Math.sin(time * speed - i * 0.75) * (moving ? 0.28 : 0.14);
  });
}

// =========================================================
// WEEPING STONE STATUE WITH ANIMATED SINUOUS TENDRILS (Ref #1)
// =========================================================
export function createWeepingStatue(mats) {
  const group = new THREE.Group();

  // Weathered stepped stone plinth
  const base1 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.28, 1.5), mats.stone);
  base1.position.y = 0.14;
  base1.castShadow = base1.receiveShadow = true;
  group.add(base1);

  const base2 = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.46, 1.18), mats.stone);
  base2.position.y = 0.51;
  base2.castShadow = base2.receiveShadow = true;
  group.add(base2);

  // Draped weeping stone figure (brighter upper stone catches cool moonlight!)
  const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.52, 1.15, 9), mats.stone);
  robe.position.y = 1.3;
  robe.castShadow = robe.receiveShadow = true;
  group.add(robe);

  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), mats.stoneBright);
  shoulders.position.set(0, 1.85, 0.04);
  shoulders.scale.set(1.15, 0.75, 0.85);
  shoulders.castShadow = true;
  group.add(shoulders);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), mats.stoneBright);
  head.position.set(0, 2.18, 0.12);
  head.castShadow = true;
  group.add(head);

  // Dark ooze core in her lap
  const oozeCore = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 8), mats.tendril);
  oozeCore.position.set(0, 1.25, 0.38);
  oozeCore.scale.set(1.1, 0.9, 0.85);
  group.add(oozeCore);

  // 9 Long, thin, sinuous animated tendrils coiling out across the wet ground!
  const tendrils = [];
  for (let i = 0; i < 9; i++) {
    const angle = -1.2 + (i / 8) * 2.4;
    const tRoot = new THREE.Group();
    tRoot.position.set(Math.sin(angle) * 0.22, 1.18 - (i % 3) * 0.1, 0.38);
    tRoot.rotation.y = angle;
    group.add(tRoot);

    const segs = [];
    let parent = tRoot;
    const segCount = 5;
    for (let s = 0; s < segCount; s++) {
      const seg = new THREE.Group();
      const len = 0.42;
      const rTop = 0.042 * (1 - s / (segCount + 0.5));
      const rBot = 0.032 * (1 - (s + 0.7) / (segCount + 0.5));
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rBot, rTop, len, 5), mats.tendril);
      mesh.rotation.x = Math.PI * 0.5;
      mesh.position.z = len * 0.5;
      mesh.castShadow = true;
      seg.add(mesh);

      if (s === 0) {
        seg.rotation.x = 0.62;
      } else {
        seg.position.z = len;
        seg.rotation.x = s === 1 ? -0.18 : -0.12;
      }
      parent.add(seg);
      segs.push(seg);
      parent = seg;
    }
    tendrils.push({ segs, phase: i * 0.95 });
  }

  return { group, tendrils };
}

export function animateStatueTendrils(statue, time) {
  for (const t of statue.tendrils) {
    t.segs.forEach((seg, idx) => {
      seg.rotation.y = Math.sin(time * 2.1 + t.phase - idx * 0.65) * (0.16 + idx * 0.04);
    });
  }
}

// =========================================================
// GOTHIC STONE PILLAR, WROUGHT-IRON FENCE & TREES (Ref #1 & #3)
// =========================================================
export function createStonePillar(mats) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.42, 0.92), mats.stone);
  base.position.y = 0.21;
  base.castShadow = base.receiveShadow = true;
  g.add(base);

  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.35, 0.68), mats.stone);
  shaft.position.y = 1.58;
  shaft.castShadow = shaft.receiveShadow = true;
  g.add(shaft);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.24, 0.94), mats.stoneBright);
  cap.position.y = 2.84;
  cap.castShadow = cap.receiveShadow = true;
  g.add(cap);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), mats.stoneBright);
  finial.position.y = 3.08;
  finial.castShadow = true;
  g.add(finial);
  return g;
}

export function createWroughtIronFence(mats, rotY = 0) {
  const g = new THREE.Group();
  g.rotation.y = rotY;

  const curb = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.24, 0.28), mats.stone);
  curb.position.y = 0.12;
  curb.receiveShadow = curb.castShadow = true;
  g.add(curb);

  // Top & bottom iron rails
  for (const ry of [0.48, 1.82]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.06, 0.06), mats.iron);
    rail.position.y = ry;
    rail.castShadow = true;
    g.add(rail);
  }

  // Slender vertical wrought-iron bars with spearhead finials
  for (let i = -3; i <= 3; i++) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.85, 5), mats.iron);
    bar.position.set(i * 0.23, 1.15, 0);
    bar.castShadow = true;
    g.add(bar);

    const spear = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.18, 4), mats.iron);
    spear.position.set(i * 0.23, 2.15, 0);
    g.add(spear);
  }
  return g;
}

export function createAutumnTree(mats, seed = 0) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 2.8, 7), mats.bark);
  trunk.position.y = 1.4;
  trunk.rotation.z = Math.sin(seed) * 0.08;
  trunk.castShadow = trunk.receiveShadow = true;
  g.add(trunk);

  // Spreading branches & rich muted autumn foliage clusters (Ref #1 top-left!)
  const clusters = [
    [0, 3.2, 0, 1.05, 0],
    [-0.75, 2.8, 0.45, 0.85, 1],
    [0.72, 2.9, -0.35, 0.9, 2],
    [0.25, 3.65, 0.35, 0.82, 1],
    [-0.55, 3.45, -0.5, 0.78, 0],
    [0.55, 2.55, 0.6, 0.72, 2],
  ];
  for (const [cx, cy, cz, r, mIdx] of clusters) {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mats.autumnLeaves[mIdx]);
    puff.position.set(cx, cy, cz);
    puff.scale.set(1.15, 0.78, 1.1);
    puff.castShadow = true;
    g.add(puff);
  }
  return g;
}

export function createCableTree(mats, seed = 0) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.32, 3.4, 7), mats.bark);
  trunk.position.y = 1.7;
  trunk.rotation.z = Math.sin(seed) * 0.1;
  trunk.castShadow = true;
  g.add(trunk);

  const branches = [
    [-0.6, 2.8, 0.3, 0.9],
    [0.7, 3.1, -0.2, -0.8],
    [-0.2, 3.4, -0.6, 0.4],
  ];
  for (const [bx, by, bz, rz] of branches) {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.11, 1.5, 5), mats.bark);
    br.position.set(bx, by, bz);
    br.rotation.z = rz;
    br.castShadow = true;
    g.add(br);
  }
  return g;
}

export function createCRTBox(mats, w, h, d, screenMat) {
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.crtCase);
  box.castShadow = box.receiveShadow = true;
  g.add(box);

  const screen = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.78, h * 0.74), screenMat);
  screen.position.z = d * 0.5 + 0.01;
  g.add(screen);
  return g;
}

export function createCRTStack(mats, hasEye, seed = 0) {
  const g = new THREE.Group();
  const tv1 = createCRTBox(mats, 0.72, 0.58, 0.62, mats.crtStatic);
  tv1.position.set(-0.28, 0.29, 0.1);
  tv1.rotation.y = 0.45 + (seed % 0.4);
  g.add(tv1);

  const tv2 = createCRTBox(mats, 0.66, 0.52, 0.58, mats.crtStatic);
  tv2.position.set(0.32, 0.26, -0.08);
  tv2.rotation.y = 0.95;
  g.add(tv2);

  const tv3 = createCRTBox(mats, 0.76, 0.62, 0.64, hasEye ? mats.crtEye : mats.crtStatic);
  tv3.position.set(0.02, 0.86, 0.02);
  tv3.rotation.y = 0.72;
  tv3.rotation.z = 0.05;
  g.add(tv3);
  return g;
}

export function createShrineModel(mats) {
  const g = new THREE.Group();

  // Ritual circle on ground
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x7b93bd,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.18, 24), ringMat);
  ring.rotation.x = -Math.PI * 0.5;
  ring.position.y = 0.03;
  g.add(ring);

  // Stone altar base
  const altar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.42, 1.3), mats.stone);
  altar.position.y = 0.21;
  altar.castShadow = altar.receiveShadow = true;
  g.add(altar);

  const tvL = createCRTBox(mats, 0.64, 0.54, 0.56, mats.crtStatic);
  tvL.position.set(-0.36, 0.69, 0.08);
  tvL.rotation.y = 0.52;
  g.add(tvL);

  const tvR = createCRTBox(mats, 0.64, 0.54, 0.56, mats.crtStatic);
  tvR.position.set(0.36, 0.69, -0.05);
  tvR.rotation.y = 0.92;
  g.add(tvR);

  const mainScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.58), mats.crtEye);
  const topBox = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.76, 0.76), mats.crtCase);
  topBox.castShadow = true;
  const topGroup = new THREE.Group();
  topGroup.add(topBox);
  mainScreen.position.z = 0.39;
  topGroup.add(mainScreen);
  topGroup.position.set(0, 1.34, 0);
  topGroup.rotation.y = Math.PI * 0.25;
  g.add(topGroup);

  // Warm amber shrine point light
  const light = new THREE.PointLight(0xffa024, 1.8, 7.5, 1.6);
  light.position.set(0, 1.5, 0.4);
  g.add(light);

  return { group: g, ringMat, mainScreen, light };
}

export function createCathedralGate(mats) {
  const g = new THREE.Group();
  g.rotation.y = Math.PI * 0.25; // Face SE toward player!

  // Massive gothic arch pillars
  for (const sx of [-1.75, 1.75]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.9, 4.6, 0.95), mats.stone);
    col.position.set(sx, 2.3, 0);
    col.castShadow = col.receiveShadow = true;
    g.add(col);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.4, 4), mats.stoneBright);
    spire.position.set(sx, 5.2, 0);
    spire.rotation.y = Math.PI * 0.25;
    g.add(spire);
  }

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.75, 1.05), mats.stoneBright);
  lintel.position.set(0, 4.45, 0);
  lintel.castShadow = true;
  g.add(lintel);

  // Sliding wrought-iron gate doors
  const makeDoor = () => {
    const d = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.3, 3.9, 0.14), mats.iron);
    frame.position.y = 1.95;
    d.add(frame);
    return d;
  };
  const leftDoor = makeDoor();
  leftDoor.position.x = -0.66;
  const rightDoor = makeDoor();
  rightDoor.position.x = 0.66;
  g.add(leftDoor, rightDoor);

  // 3 Amber Eye Seals along the stone lintel
  const seals = [];
  for (let i = 0; i < 3; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x262c3d,
      emissive: 0xffa624,
      emissiveIntensity: 0,
      roughness: 0.3,
    });
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), mat);
    eye.scale.set(0.7, 1.25, 0.4);
    eye.position.set((i - 1) * 0.95, 4.45, 0.52);
    g.add(eye);
    seals.push(mat);
  }

  // Towering Cathedral Facade looming behind the gate
  const facade = new THREE.Mesh(new THREE.BoxGeometry(11.5, 12, 2.4), mats.cathedralDark);
  facade.position.set(0, 6.0, -4.8);
  g.add(facade);

  for (const ox of [-4.2, -2.0, 0, 2.0, 4.2]) {
    const h = ox === 0 ? 7.5 : Math.abs(ox) === 2 ? 5.6 : 4.2;
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.9, h, 4), mats.cathedralDark);
    sp.position.set(ox, 12 + h * 0.42, -4.6);
    g.add(sp);
  }

  // Glowing golden stained-glass Rose Window
  const roseWindow = new THREE.Mesh(
    new THREE.CircleGeometry(1.55, 18),
    new THREE.MeshBasicMaterial({ color: 0xffc452 })
  );
  roseWindow.position.set(0, 8.2, -3.55);
  g.add(roseWindow);

  const gateLight = new THREE.PointLight(0xffb838, 2.2, 12, 1.4);
  gateLight.position.set(0, 3.2, 1.4);
  g.add(gateLight);

  return { group: g, leftDoor, rightDoor, seals, gateLight };
}

export function createSimpleProp(type, mats) {
  const g = new THREE.Group();
  if (type === "cross") {
    const v = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.25, 0.12), mats.wood);
    v.position.y = 0.62;
    v.rotation.z = 0.08;
    v.castShadow = true;
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.12), mats.wood);
    h.position.y = 0.92;
    h.rotation.z = 0.08;
    h.castShadow = true;
    g.add(v, h);
  } else if (type === "gravestone") {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(0.64, 1.0, 0.18), mats.stone);
    slab.position.y = 0.5;
    slab.rotation.y = Math.PI * 0.25;
    slab.castShadow = slab.receiveShadow = true;
    g.add(slab);
  } else if (type === "brazier") {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.95, 7), mats.iron);
    stand.position.y = 0.48;
    stand.castShadow = true;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.22, 0.26, 8), mats.iron);
    bowl.position.y = 1.0;
    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), mats.amberGlow);
    flame.position.y = 1.28;
    const light = new THREE.PointLight(0xff9824, 1.6, 7.0, 1.6);
    light.position.y = 1.45;
    g.add(stand, bowl, flame, light);
    g.userData.flame = flame;
  } else if (type === "lore_tv") {
    const tv = createCRTBox(mats, 0.68, 0.54, 0.58, mats.crtEye);
    tv.position.y = 0.27;
    tv.rotation.y = Math.PI * 0.25;
    g.add(tv);
  }
  return g;
}

export function createBarrierModel(mats) {
  const g = new THREE.Group();
  const meshes = [];
  for (let i = -3; i <= 3; i++) {
    const h = 1.4 + (3 - Math.abs(i)) * 0.25;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.16, h, 6), mats.tendril);
    m.position.set(i * 0.24, h * 0.48, Math.sin(i * 1.4) * 0.22);
    m.rotation.z = i * 0.08;
    m.castShadow = true;
    g.add(m);
    meshes.push(m);
  }
  return { group: g, meshes };
}

// =========================================================
// 3D ENEMIES: TENDRIL CRAWLER & STATIC HUSK
// =========================================================
export function createEnemyModel(type, mats) {
  const root = new THREE.Group();

  if (type === "crawler") {
    const core = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 1), mats.tendril);
    core.position.y = 0.58;
    core.castShadow = true;
    root.add(core);

    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xffaa24,
      emissiveIntensity: 1.8,
    });
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), eyeMat);
    eye.position.set(0, 0.65, 0.36);
    root.add(eye);

    const tendrils = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const pivot = new THREE.Group();
      pivot.position.set(Math.cos(a) * 0.25, 0.48, Math.sin(a) * 0.25);
      pivot.rotation.y = -a;
      const leg = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.95, 5), mats.tendril);
      leg.rotation.z = -Math.PI * 0.38;
      leg.position.set(0.36, -0.18, 0);
      leg.castShadow = true;
      pivot.add(leg);
      root.add(pivot);
      tendrils.push(pivot);
    }

    return { root, core, eyeMat, tendrils, type };
  } else {
    // Static Husk: Tall gaunt silhouette with flickering CRT head
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 1.55, 8), mats.iron);
    body.position.y = 0.85;
    body.castShadow = true;
    root.add(body);

    const arms = [];
    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 1.15, 6), mats.iron);
      arm.position.set(s * 0.3, 1.05, 0.08);
      arm.rotation.z = s * 0.14;
      arm.castShadow = true;
      root.add(arm);
      arms.push(arm);
    }

    const headBox = createCRTBox(mats, 0.56, 0.46, 0.48, mats.crtEye);
    headBox.position.y = 1.88;
    root.add(headBox);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffcf66,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const telegraphRing = new THREE.Mesh(new THREE.RingGeometry(1.75, 2.05, 24), ringMat);
    telegraphRing.rotation.x = -Math.PI * 0.5;
    telegraphRing.position.y = 0.04;
    root.add(telegraphRing);

    return { root, body, headBox, arms, ringMat, type };
  }
}
