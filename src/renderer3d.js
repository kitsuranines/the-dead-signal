// Three.js Orthographic Pixelated-3D Gothic Horror Renderer (Signalis / Crow Country aesthetic)
import * as THREE from "../vendor/three.module.min.js";
import { createGroundTextures, createStoneTexture, CRTTextureAnimator } from "./textures3d.js";
import {
  createMaterials, createNinesModel, animateNines,
  createWeepingStatue, animateStatueTendrils,
  createStonePillar, createWroughtIronFence,
  createAutumnTree, createCableTree, createCRTStack,
  createShrineModel, createCathedralGate, createSimpleProp,
  createBarrierModel, createEnemyModel
} from "./models3d.js";

export const PIXEL_W = 512;
export const PIXEL_H = 288;

const POST_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// Subtle PS1/Signalis 4x4 Bayer dithering + color quantization + cool gothic vignette
const POST_FRAG = `
  uniform sampler2D tDiffuse;
  uniform vec2 uRes;
  varying vec2 vUv;

  float bayer4(vec2 p) {
    int x = int(mod(p.x, 4.0));
    int y = int(mod(p.y, 4.0));
    int idx = y * 4 + x;
    if (idx == 0) return 0.0 / 16.0;
    if (idx == 1) return 8.0 / 16.0;
    if (idx == 2) return 2.0 / 16.0;
    if (idx == 3) return 10.0 / 16.0;
    if (idx == 4) return 12.0 / 16.0;
    if (idx == 5) return 4.0 / 16.0;
    if (idx == 6) return 14.0 / 16.0;
    if (idx == 7) return 6.0 / 16.0;
    if (idx == 8) return 3.0 / 16.0;
    if (idx == 9) return 11.0 / 16.0;
    if (idx == 10) return 1.0 / 16.0;
    if (idx == 11) return 9.0 / 16.0;
    if (idx == 12) return 15.0 / 16.0;
    if (idx == 13) return 7.0 / 16.0;
    if (idx == 14) return 13.0 / 16.0;
    return 5.0 / 16.0;
  }

  void main() {
    vec2 pix = floor(vUv * uRes);
    vec2 uv = (pix + 0.5) / uRes;
    vec3 col = texture2D(tDiffuse, uv).rgb;

    // ACES-like soft filimic curve + proper linear -> sRGB gamma encoding!
    col = col / (col + vec3(0.55));
    col = pow(max(col, vec3(0.0)), vec3(1.0 / 2.2));

    // Gentle ordered Bayer dithering & PS1/Signalis color quantization
    float d = (bayer4(pix) - 0.5) / 32.0;
    col = floor((col + d) * 34.0 + 0.5) / 34.0;

    // Soft gothic vignette (keeps full-scene moonlight rich & readable)
    vec2 vc = vUv - 0.5;
    float vig = 1.0 - dot(vc, vc) * 0.34;
    col *= clamp(vig, 0.68, 1.0);

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

export class GameRenderer3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: "high-performance",
    });
    this.renderer.setSize(PIXEL_W, PIXEL_H, false);
    this.renderer.setPixelRatio(1);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;

    // Low-res offscreen render target for crisp pixelated-3D pass
    this.rt = new THREE.WebGLRenderTarget(PIXEL_W, PIXEL_H, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
    });

    this.postScene = new THREE.Scene();
    this.postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.postMat = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: this.rt.texture },
        uRes: { value: new THREE.Vector2(PIXEL_W, PIXEL_H) },
      },
      vertexShader: POST_VERT,
      fragmentShader: POST_FRAG,
    });
    this.postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.postMat));

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x181d2b);
    this.scene.fog = new THREE.FogExp2(0x181d2b, 0.014);

    // Isometric Orthographic Camera (tall, crisp gothic perspective matching Ref #1!)
    const aspect = PIXEL_W / PIXEL_H;
    const frustumH = 7.6;
    this.camera = new THREE.OrthographicCamera(
      -frustumH * aspect * 0.5,
      frustumH * aspect * 0.5,
      frustumH * 0.5,
      -frustumH * 0.5,
      0.5,
      120
    );

    this.raycaster = new THREE.Raycaster();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    // Shared procedural textures & materials
    this.crtAnim = new CRTTextureAnimator();
    this.groundTex = createGroundTextures();
    this.stoneTex = createStoneTexture();
    this.mats = createMaterials(this.stoneTex, this.crtAnim);

    this._setupLights();

    // Scene containers
    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);
    this.dynamicGroup = new THREE.Group();
    this.scene.add(this.dynamicGroup);

    // Nines character rig
    this.nines = createNinesModel();
    this.scene.add(this.nines.root);

    // Subtle cool moonlit aura + dynamic Foxfire casting glow on Nines
    this.ninesLight = new THREE.PointLight(0x88a8d4, 0.55, 6.5, 1.5);
    this.ninesLight.position.set(0, 1.6, 0);
    this.nines.root.add(this.ninesLight);

    // Dynamic entity maps
    this.statues = [];
    this.braziers = [];
    this.shrineViews = new Map();
    this.barrierViews = new Map();
    this.enemyViews = new Map();
    this.projViews = new Map();
    this.particleMeshes = [];
    this.gateView = null;

    this.camTarget = new THREE.Vector3(17, 0.6, 17);
  }

  _setupLights() {
    // Full-scene cool slate-blue moonlight fill (NO pitch-black choke!)
    const hemi = new THREE.HemisphereLight(0x8eaad1, 0x262d40, 1.65);
    this.scene.add(hemi);

    // Primary crisp moonlight with real soft shadow map
    this.moonLight = new THREE.DirectionalLight(0xbcd4f2, 2.35);
    this.moonLight.castShadow = true;
    this.moonLight.shadow.mapSize.width = 1024;
    this.moonLight.shadow.mapSize.height = 1024;
    this.moonLight.shadow.camera.near = 2;
    this.moonLight.shadow.camera.far = 60;
    const d = 15;
    this.moonLight.shadow.camera.left = -d;
    this.moonLight.shadow.camera.right = d;
    this.moonLight.shadow.camera.top = d;
    this.moonLight.shadow.camera.bottom = -d;
    this.moonLight.shadow.bias = -0.0012;
    this.scene.add(this.moonLight);
    this.scene.add(this.moonLight.target);

    // Subtle cool-indigo rim fill from opposite angle so dark silhouettes still read cleanly
    const rim = new THREE.DirectionalLight(0x61769e, 0.72);
    rim.position.set(-14, 10, -16);
    this.scene.add(rim);
  }

  buildWorld(world) {
    // Clear previous world objects
    while (this.worldGroup.children.length > 0) {
      this.worldGroup.remove(this.worldGroup.children[0]);
    }
    this.statues = [];
    this.braziers = [];
    this.shrineViews.clear();
    this.barrierViews.clear();
    this.enemyViews.clear();
    this.projViews.clear();
    while (this.dynamicGroup.children.length > 0) {
      this.dynamicGroup.remove(this.dynamicGroup.children[0]);
    }

    // 1. Seamless organic mottled wet ground & moonlit puddles (NO diamond grid!)
    const groundMat = new THREE.MeshStandardMaterial({
      map: this.groundTex.map,
      roughnessMap: this.groundTex.roughnessMap,
      bumpMap: this.groundTex.bumpMap,
      bumpScale: 0.08,
      roughness: 0.92,
      metalness: 0.14,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), groundMat);
    ground.rotation.x = -Math.PI * 0.5;
    ground.position.set(18, 0, 18);
    ground.receiveShadow = true;
    this.worldGroup.add(ground);

    // Subtle gothic flagstone courtyard & cathedral steps slabs (blended into puddles)
    const slabMat = new THREE.MeshStandardMaterial({
      map: this.stoneTex,
      color: 0x4f5c73,
      roughness: 0.72,
      metalness: 0.08,
      transparent: true,
      opacity: 0.52,
    });
    const plaza = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.04, 10.5), slabMat);
    plaza.position.set(16.5, 0.01, 16.5);
    plaza.rotation.y = Math.PI * 0.25;
    plaza.receiveShadow = true;
    this.worldGroup.add(plaza);

    const steps = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.12, 6.8), slabMat);
    steps.position.set(7.5, 0.05, 7.5);
    steps.rotation.y = Math.PI * 0.25;
    steps.receiveShadow = true;
    this.worldGroup.add(steps);

    // 2. Props
    for (const p of world.props) {
      if (p.type === "cathedral_gate") {
        this.gateView = createCathedralGate(this.mats);
        this.gateView.group.position.set(p.x, 0, p.y);
        this.worldGroup.add(this.gateView.group);
      } else if (p.type === "weeping_statue") {
        const st = createWeepingStatue(this.mats);
        st.group.position.set(p.x, 0, p.y);
        st.group.rotation.y = Math.PI * 0.25; // Face SE toward viewer/Nines!
        this.worldGroup.add(st.group);
        this.statues.push(st);
      } else if (p.type === "pillar") {
        const m = createStonePillar(this.mats);
        m.position.set(p.x, 0, p.y);
        m.rotation.y = Math.PI * 0.25;
        this.worldGroup.add(m);
      } else if (p.type === "fence_ne" || p.type === "fence_nw") {
        const rot = p.type === "fence_ne" ? -Math.PI * 0.25 : Math.PI * 0.25;
        const m = createWroughtIronFence(this.mats, rot);
        m.position.set(p.x, 0, p.y);
        this.worldGroup.add(m);
      } else if (p.type === "autumn_tree") {
        const m = createAutumnTree(this.mats, p.x * 3 + p.y);
        m.position.set(p.x, 0, p.y);
        this.worldGroup.add(m);
      } else if (p.type === "cable_tree") {
        const m = createCableTree(this.mats, p.x * 2 + p.y);
        m.position.set(p.x, 0, p.y);
        this.worldGroup.add(m);
      } else if (p.type === "crt_stack") {
        const m = createCRTStack(this.mats, p.hasEye, p.seed || 0);
        m.position.set(p.x, 0, p.y);
        this.worldGroup.add(m);
      } else {
        const m = createSimpleProp(p.type, this.mats);
        m.position.set(p.x, 0, p.y);
        this.worldGroup.add(m);
        if (p.type === "brazier") this.braziers.push(m);
      }
    }

    // 3. Shrines
    for (const sh of world.shrines) {
      const sv = createShrineModel(this.mats);
      sv.group.position.set(sh.x, 0, sh.y);
      this.worldGroup.add(sv.group);
      this.shrineViews.set(sh.id, sv);
    }

    // 4. Burnable Tendril Barriers
    for (const b of world.barriers) {
      const bv = createBarrierModel(this.mats);
      bv.group.position.set(b.x, 0, b.y);
      bv.group.rotation.y = Math.PI * 0.25;
      this.worldGroup.add(bv.group);
      this.barrierViews.set(b.id, bv);
    }

    // 5. Overhead sagging catenary cables
    const cableMat = new THREE.LineBasicMaterial({ color: 0x0e1118 });
    for (const c of world.cables) {
      const p0 = new THREE.Vector3(c.ax, 3.3, c.ay);
      const p2 = new THREE.Vector3(c.bx, 3.3, c.by);
      const p1 = new THREE.Vector3((c.ax + c.bx) * 0.5, 2.35, (c.ay + c.by) * 0.5);
      const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
      const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(12));
      this.worldGroup.add(new THREE.Line(geo, cableMat));
    }
  }

  // Raycast mouse screen coordinates (0..1 NDC) onto y=0 world plane
  screenToGround(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera({ x: ndcX, y: ndcY }, this.camera);
    const hit = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this.groundPlane, hit)) {
      return { x: hit.x, y: hit.z };
    }
    return null;
  }

  syncAndRender(world, player, projectiles, particles, mode, time, dt, shakeMag) {
    this.crtAnim.update(dt, time);

    // 1. Update camera target & moonlight shadow frustum
    let tx = 16.8;
    let tz = 16.8;
    if (mode === "title") {
      tx = 16.8 + Math.sin(time * 0.25) * 1.4;
      tz = 16.8 + Math.cos(time * 0.2) * 1.2;
    } else if (player) {
      tx = player.x;
      tz = player.y;
    }
    const lerpF = 1 - Math.exp(-7.5 * dt);
    this.camTarget.x += (tx - this.camTarget.x) * lerpF;
    this.camTarget.z += (tz - this.camTarget.z) * lerpF;

    const sx = shakeMag > 0 ? (Math.random() - 0.5) * shakeMag * 0.12 : 0;
    const sz = shakeMag > 0 ? (Math.random() - 0.5) * shakeMag * 0.12 : 0;

    this.camera.position.set(
      this.camTarget.x + 17 + sx,
      16.5,
      this.camTarget.z + 17 + sz
    );
    this.camera.lookAt(this.camTarget.x + sx, 0.75, this.camTarget.z + sz);

    // Move directional moonlight shadow box with player
    this.moonLight.position.set(this.camTarget.x - 10, 22, this.camTarget.z + 8);
    this.moonLight.target.position.set(this.camTarget.x, 0, this.camTarget.z);
    this.moonLight.target.updateMatrixWorld();

    // 2. Animate Nines
    if (player && mode !== "title") {
      this.nines.root.visible = true;
      this.nines.root.position.set(player.x, 0, player.y);
      animateNines(this.nines, player, time);
      // Warm orange burst on Nines' light while casting Foxfire!
      if (player.castTimer > 0) {
        this.ninesLight.color.setHex(0xffa62b);
        this.ninesLight.intensity = 3.2;
      } else {
        this.ninesLight.color.setHex(0x88a8d4);
        this.ninesLight.intensity = 0.55;
      }
    } else {
      this.nines.root.visible = false;
    }

    // 3. Animate Weeping Statue Tendrils & Braziers
    for (const st of this.statues) animateStatueTendrils(st, time);
    for (const br of this.braziers) {
      if (br.userData.flame) {
        br.userData.flame.rotation.y = time * 4;
        const sc = 0.88 + Math.sin(time * 12 + br.position.x) * 0.18;
        br.userData.flame.scale.set(sc, sc * 1.35, sc);
      }
    }

    // 4. Sync Shrines
    for (const sh of world.shrines) {
      const sv = this.shrineViews.get(sh.id);
      if (!sv) continue;
      if (sh.tuned) {
        sv.ringMat.color.setHex(0xffbe42);
        sv.ringMat.opacity = 0.82;
        sv.mainScreen.material = this.mats.crtTuned;
        sv.light.intensity = 2.8 + Math.sin(time * 4) * 0.4;
      } else {
        sv.light.intensity = 1.3 + Math.sin(time * 9 + sh.id) * 0.35;
      }
    }

    // 5. Sync Cathedral Gate
    if (this.gateView) {
      const slide = world.gateOpenAnim * 1.25;
      this.gateView.leftDoor.position.x = -0.66 - slide;
      this.gateView.rightDoor.position.x = 0.66 + slide;
      world.shrines.forEach((sh, i) => {
        this.gateView.seals[i].emissiveIntensity = sh.tuned ? 2.4 : 0;
      });
      this.gateView.gateLight.intensity = world.gateUnlocked ? 4.2 : 1.8;
    }

    // 6. Sync Burnable Tendril Barriers
    for (const b of world.barriers) {
      const bv = this.barrierViews.get(b.id);
      if (!bv) continue;
      bv.group.visible = !b.burned;
      if (!b.burned && b.burnTimer > 0) {
        bv.meshes.forEach((m) => {
          m.material = this.mats.tendrilBurn;
          m.scale.y = Math.max(0.1, b.burnTimer / 0.65);
        });
      }
    }

    // 7. Sync 3D Enemies
    const activeEnemyIds = new Set();
    for (const e of world.enemies) {
      activeEnemyIds.add(e.id);
      let ev = this.enemyViews.get(e.id);
      if (!ev) {
        ev = createEnemyModel(e.type, this.mats);
        this.dynamicGroup.add(ev.root);
        this.enemyViews.set(e.id, ev);
      }
      ev.root.position.set(e.x, 0, e.y);
      if (player) {
        ev.root.rotation.y = Math.atan2(player.x - e.x, player.y - e.y);
      }
      if (e.type === "crawler") {
        ev.core.position.y = 0.58 + Math.sin(time * 5 + e.animPhase) * 0.08;
        ev.core.material = e.burnTimer > 0 ? this.mats.tendrilBurn : this.mats.tendril;
        ev.eyeMat.color.setHex(e.state === "telegraph" ? 0xff4433 : 0xffd166);
        ev.tendrils.forEach((t, idx) => {
          t.rotation.z = Math.sin(time * 7 + idx + e.animPhase) * 0.25;
        });
      } else {
        ev.headBox.rotation.z = Math.sin(time * 9 + e.animPhase) * 0.08;
        ev.arms.forEach((a, idx) => {
          a.rotation.x = Math.sin(time * 5 + idx * 2) * 0.35;
        });
        ev.ringMat.opacity = e.state === "telegraph" ? 0.85 : 0;
      }
    }
    for (const [id, ev] of this.enemyViews.entries()) {
      if (!activeEnemyIds.has(id)) {
        this.dynamicGroup.remove(ev.root);
        this.enemyViews.delete(id);
      }
    }

    // 8. Sync Foxfire Projectiles (with real blazing orange PointLight!)
    const activeProjIds = new Set();
    for (const p of projectiles) {
      activeProjIds.add(p.id);
      let pv = this.projViews.get(p.id);
      if (!pv) {
        const g = new THREE.Group();
        const core = new THREE.Mesh(
          new THREE.SphereGeometry(0.22, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xfff0b3 })
        );
        const halo = new THREE.Mesh(
          new THREE.SphereGeometry(0.36, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xff8c1a, transparent: true, opacity: 0.72 })
        );
        const light = new THREE.PointLight(0xff981a, 5.2, 11, 1.4);
        g.add(core, halo, light);
        this.dynamicGroup.add(g);
        pv = { g, halo };
        this.projViews.set(p.id, pv);
      }
      pv.g.position.set(p.x, 0.95, p.y);
      const sc = 0.9 + Math.sin(time * 28 + p.id) * 0.18;
      pv.halo.scale.setScalar(sc);
    }
    for (const [id, pv] of this.projViews.entries()) {
      if (!activeProjIds.has(id)) {
        this.dynamicGroup.remove(pv.g);
        this.projViews.delete(id);
      }
    }

    // 9. Sync Lightweight 3D Spark/Ember Particles
    while (this.particleMeshes.length < particles.length) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.09, 0.09),
        new THREE.MeshBasicMaterial({ color: 0xffae2b })
      );
      this.dynamicGroup.add(m);
      this.particleMeshes.push(m);
    }
    for (let i = 0; i < this.particleMeshes.length; i++) {
      const m = this.particleMeshes[i];
      if (i < particles.length) {
        const p = particles[i];
        m.visible = true;
        m.position.set(p.x, p.z * 0.08, p.y);
        m.material.color.set(p.color);
        const sc = Math.max(0.2, p.life / p.maxLife);
        m.scale.setScalar(sc * (p.size === 2 ? 1.45 : 0.95));
      } else {
        m.visible = false;
      }
    }

    // Render 3D scene to low-res pixel buffer -> blit with PS1 Bayer dither pass!
    this.renderer.setRenderTarget(this.rt);
    this.renderer.render(this.scene, this.camera);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.postScene, this.postCam);
  }
}
