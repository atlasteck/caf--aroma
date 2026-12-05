/* ==========================================================================
   CAFÉ AROMA — 3D Scene
   A cup on a saucer, coffee pouring from above in a slow ribbon, splashing
   into the surface, steam rising. Built with Three.js.

   Everything is hand-rolled: no external 3D models or textures.
   ========================================================================== */

import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface SceneOptions {
  canvas: HTMLCanvasElement;
  /** Reduce visual load on low-power devices */
  quality?: 'high' | 'medium' | 'low';
  /** Honor prefers-reduced-motion: no auto-rotate, no sway */
  reducedMotion?: boolean;
}

const PALETTE = {
  ceramic: 0xf2ece2,
  ceramicShade: 0xd8cfc0,
  coffee: 0x3b1d0e,
  coffeeLight: 0x6b3a1a,
  crema: 0xb4793c,
  saucer: 0xe8e0d4,
  amber: 0xfe750a,
  steam: 0xffffff,
};

/** Points on the cup's cross-section, revolved to make the vessel. */
function buildCupProfile() {
  const pts: THREE.Vector2[] = [];

  // Outer wall, from the base up and over the rim
  const outer: Array<[number, number]> = [
    [0.0, 0.0],
    [0.62, 0.0],
    [0.7, 0.02],
    [0.74, 0.09],
    [0.78, 0.24],
    [0.83, 0.45],
    [0.88, 0.68],
    [0.93, 0.86],
    [0.96, 0.96],
    [0.965, 1.0],
  ];

  // Rim lip (small inward curl)
  outer.push([0.945, 1.03]);
  outer.push([0.9, 1.035]);

  // Inner wall going back down
  const inner: Array<[number, number]> = [
    [0.885, 1.02],
    [0.885, 0.95],
    [0.87, 0.82],
    [0.82, 0.6],
    [0.76, 0.36],
    [0.7, 0.16],
    [0.66, 0.08],
    [0.0, 0.06],
  ];

  pts.push(...outer.map(([x, y]) => new THREE.Vector2(x, y)));
  pts.push(...inner.map(([x, y]) => new THREE.Vector2(x, y)));

  return pts;
}

function buildSaucerProfile() {
  const pts: Array<[number, number]> = [
    [0.0, 0.0],
    [0.2, 0.0],
    [0.55, 0.005],
    [0.95, 0.03],
    [1.25, 0.075],
    [1.42, 0.13],
    [1.46, 0.155],
    [1.4, 0.16],
    [1.2, 0.115],
    [0.9, 0.075],
    [0.62, 0.055],
    [0.0, 0.05],
  ];
  return pts.map(([x, y]) => new THREE.Vector2(x, y));
}

export function createScene({ canvas, quality = 'high', reducedMotion = false }: SceneOptions) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: quality === 'high',
    alpha: true,
    powerPreference: 'high-performance',
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, quality === 'high' ? 2 : 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 2.15, 6.6);
  camera.lookAt(0, 0.72, 0);

  /* ============================================================
     ENVIRONMENT
     A procedural room, used only as a reflection source. Without it
     the glaze has nothing to catch and the cup reads as flat cardboard.
     ============================================================ */
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.55;
  pmrem.dispose();

  /* ============================================================
     LIGHTING — warm key from the amber brand, soft neutral fill
     ============================================================ */
  const ambient = new THREE.AmbientLight(0xffe0c0, 1.15);
  scene.add(ambient);

  const key = new THREE.DirectionalLight(0xfff0d8, 4.2);
  key.position.set(-3.5, 6, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 20;
  key.shadow.camera.left = -4;
  key.shadow.camera.right = 4;
  key.shadow.camera.top = 4;
  key.shadow.camera.bottom = -4;
  key.shadow.bias = -0.0012;
  scene.add(key);

  const rim = new THREE.DirectionalLight(0xfe750a, 2.6);
  rim.position.set(4, 2.5, -3.5);
  scene.add(rim);

  // Warm bounce from the table, not a cold blue — keeps the ceramic cream
  const fill = new THREE.DirectionalLight(0xffc98a, 1.0);
  fill.position.set(3.5, 1.5, 4.5);
  scene.add(fill);

  /* ============================================================
     GROUPING
     ============================================================ */
  const cupGroup = new THREE.Group();
  const streamGroup = new THREE.Group();
  scene.add(cupGroup, streamGroup);

  /* ============================================================
     THE CUP
     ============================================================ */
  const cupGeometry = new THREE.LatheGeometry(buildCupProfile(), 96);
  cupGeometry.computeVertexNormals();

  const cupMaterial = new THREE.MeshPhysicalMaterial({
    color: PALETTE.ceramic,
    roughness: 0.18,
    metalness: 0.0,
    // A glossy glaze is what makes a surface read as 3D — it carries the
    // specular highlight that tells the eye where the form curves away.
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.4,
    sheen: 0.5,
    sheenColor: new THREE.Color(0xffe9d0),
    side: THREE.DoubleSide,
  });

  const cup = new THREE.Mesh(cupGeometry, cupMaterial);
  cup.castShadow = true;
  cup.receiveShadow = true;
  cupGroup.add(cup);

  /* ===== Saucer ===== */
  const saucerGeometry = new THREE.LatheGeometry(buildSaucerProfile(), 96);
  saucerGeometry.computeVertexNormals();
  const saucer = new THREE.Mesh(
    saucerGeometry,
    new THREE.MeshPhysicalMaterial({
      color: PALETTE.saucer,
      roughness: 0.38,
      clearcoat: 0.7,
      clearcoatRoughness: 0.2,
      side: THREE.DoubleSide,
    })
  );
  saucer.position.y = -0.02;
  saucer.castShadow = true;
  saucer.receiveShadow = true;
  cupGroup.add(saucer);

  /* ===== Handle — a tube along a C-curve =====
     A partial Torus leaves open, chopped-off ends that read as broken.
     A TubeGeometry along a closed-ish curve gives real rounded caps. */
  const handleCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0.72, 0.78, 0),
      new THREE.Vector3(1.08, 0.72, 0),
      new THREE.Vector3(1.24, 0.46, 0),
      new THREE.Vector3(1.16, 0.2, 0),
      new THREE.Vector3(0.88, 0.14, 0),
      new THREE.Vector3(0.66, 0.2, 0),
    ],
    false,
    'catmullrom',
    0.4
  );
  const handleGeometry = new THREE.TubeGeometry(handleCurve, 72, 0.072, 14, false);
  const handle = new THREE.Mesh(
    handleGeometry,
    new THREE.MeshPhysicalMaterial({
      color: PALETTE.ceramic,
      roughness: 0.32,
      clearcoat: 0.8,
      clearcoatRoughness: 0.15,
    })
  );
  // The curve is already authored in cup-local space — no transform needed.
  handle.castShadow = true;
  cupGroup.add(handle);

  /* ===== Coffee surface inside the cup ===== */
  const liquidRadius = 0.78;
  const liquidGeometry = new THREE.CircleGeometry(liquidRadius, 96);
  liquidGeometry.rotateX(-Math.PI / 2);

  const liquidMaterial = new THREE.MeshPhysicalMaterial({
    color: PALETTE.coffee,
    roughness: 0.08,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    reflectivity: 1.0,
    envMapIntensity: 1.2,
  });

  const liquid = new THREE.Mesh(liquidGeometry, liquidMaterial);
  liquid.position.y = 0.72;
  liquid.receiveShadow = true;
  cupGroup.add(liquid);

  /* ===== Crema ring — the golden film on the surface ===== */
  const cremaGeometry = new THREE.RingGeometry(liquidRadius * 0.62, liquidRadius * 0.99, 96);
  cremaGeometry.rotateX(-Math.PI / 2);
  const crema = new THREE.Mesh(
    cremaGeometry,
    new THREE.MeshBasicMaterial({
      color: PALETTE.crema,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
    })
  );
  crema.position.y = 0.725;
  cupGroup.add(crema);

  /* ===== Ripples — concentric rings that expand on impact ===== */
  const rippleGeometry = new THREE.RingGeometry(0.9, 1.0, 64);
  rippleGeometry.rotateX(-Math.PI / 2);
  const rippleMaterial = new THREE.MeshBasicMaterial({
    color: PALETTE.crema,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
  });
  const ripple = new THREE.Mesh(rippleGeometry, rippleMaterial);
  ripple.position.y = 0.73;
  cupGroup.add(ripple);

  /* ============================================================
     THE POURING STREAM
     A tapered cylinder with a scrolling texture so it reads as moving liquid.
     ============================================================ */
  const streamTop = 3.15;
  const streamBottom = 0.74;
  const streamHeight = streamTop - streamBottom;

  // The stream is thin and translucent — it should read as liquid, not a rod.
  // Thickened (Dec 2026) so the pour reads as a real ribbon of coffee.
  const streamRadiusTop = 0.035;
  const streamRadiusBottom = 0.08;

  /* ===== The pouring stream =====
     A tube along a slightly curved path so the pour arcs like liquid,
     not a straight rod. Radius tapers toward the cup. */
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.16, streamTop + 0.35, 0.05),
    new THREE.Vector3(0.09, streamTop + 0.05, 0.03),
    new THREE.Vector3(0.015, streamTop - 0.35, 0.01),
    new THREE.Vector3(0.0, streamBottom + 0.02, 0.0),
  ]);

  const streamGeometry = new THREE.TubeGeometry(curve, 48, streamRadiusBottom, 12, false);
  // Taper the tube by hand — TubeGeometry has a constant radius
  {
    const pos = streamGeometry.attributes.position;
    const centers = curve.getSpacedPoints(48);
    for (let i = 0; i < pos.count; i++) {
      const t = Math.floor(i / 13) / 48;
      const center = centers[Math.min(centers.length - 1, Math.floor(t * 48))];
      const scale = THREE.MathUtils.lerp(streamRadiusTop, streamRadiusBottom, t * 1.15);
      const dx = pos.getX(i) - center.x;
      const dy = pos.getY(i) - center.y;
      const dz = pos.getZ(i) - center.z;
      const len = Math.hypot(dx, dy, dz) || 1;
      pos.setXYZ(i, center.x + (dx / len) * scale, center.y + (dy / len) * scale, center.z + (dz / len) * scale);
    }
    streamGeometry.computeVertexNormals();
  }

  const streamMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x9a5420,
    roughness: 0.05,
    metalness: 0,
    transmission: 0.8,
    thickness: 0.12,
    ior: 1.33,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    emissive: new THREE.Color(0xb35d1c),
    emissiveIntensity: 0.7,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85,
  });

  const stream = new THREE.Mesh(streamGeometry, streamMaterial);
  streamGroup.add(stream);

  /* ===== The source — a small dark spout, mostly out of frame ===== */
  const spoutGeometry = new THREE.CylinderGeometry(0.2, 0.06, 0.34, 28, 1, true);
  const spout = new THREE.Mesh(
    spoutGeometry,
    new THREE.MeshPhysicalMaterial({
      color: 0x2b2018,
      roughness: 0.35,
      metalness: 0.8,
      side: THREE.DoubleSide,
    })
  );
  spout.position.set(0.16, streamTop + 0.42, 0.05);
  spout.rotation.z = -0.12;
  streamGroup.add(spout);

  /* ============================================================
     SPLASH PARTICLES
     Small droplets that fly up and fall back when the stream lands.
     A mix: part of the splash stays near the impact point (so the
     pour still reads), and part is thrown OUTWARD from near the rim —
     those droplets clear the cup wall (radius ~0.96) and fall to the
     saucer / table instead of bouncing on the liquid.
     ============================================================ */
  const splashCount = quality === 'low' ? 60 : quality === 'medium' ? 110 : 170;
  const splashPositions = new Float32Array(splashCount * 3);
  const splashVelocities = new Float32Array(splashCount * 3);
  const splashLife = new Float32Array(splashCount);
  const splashSizes = new Float32Array(splashCount);

  const splashGeometry = new THREE.BufferGeometry();
  splashGeometry.setAttribute('position', new THREE.BufferAttribute(splashPositions, 3));
  splashGeometry.setAttribute('size', new THREE.BufferAttribute(splashSizes, 1));

  const splashMaterial = new THREE.PointsMaterial({
    color: 0x9a5a26,
    size: 0.06,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });

  const splash = new THREE.Points(splashGeometry, splashMaterial);
  splash.position.y = 0.74;
  cupGroup.add(splash);

  /* ============================================================
     STEAM — layered soft sprites drifting upward
     ============================================================ */
  const steamTexture = (() => {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, 'rgba(255,246,232,0.9)');
    gradient.addColorStop(0.3, 'rgba(255,236,212,0.4)');
    gradient.addColorStop(0.7, 'rgba(255,224,190,0.1)');
    gradient.addColorStop(1, 'rgba(255,220,180,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  })();

  const steamCount = quality === 'low' ? 10 : quality === 'medium' ? 16 : 22;
  const steamGroup = new THREE.Group();
  const steamParticles: Array<{
    sprite: THREE.Sprite;
    speed: number;
    sway: number;
    phase: number;
    baseY: number;
  }> = [];

  for (let i = 0; i < steamCount; i++) {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: steamTexture,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.NormalBlending,
      })
    );

    // Thin wisps rising from the surface, not smoke clouds
    const scale = 0.12 + Math.random() * 0.22;
    sprite.scale.set(scale, scale * 1.9, 1);
    sprite.position.set(
      (Math.random() - 0.5) * 0.45,
      1.05 + Math.random() * 0.2,
      (Math.random() - 0.5) * 0.45
    );

    steamGroup.add(sprite);
    steamParticles.push({
      sprite,
      speed: 0.26 + Math.random() * 0.24,
      sway: 0.06 + Math.random() * 0.12,
      phase: Math.random() * Math.PI * 2,
      baseY: 1.05,
    });
  }

  cupGroup.add(steamGroup);

  /* ============================================================
     SURFACE PARTICLES — ground coffee grounds scattered on saucer
     ============================================================ */
  const groundsCount = quality === 'low' ? 20 : 44;
  const groundsPositions = new Float32Array(groundsCount * 3);
  for (let i = 0; i < groundsCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 1.15 + Math.random() * 0.42;
    groundsPositions[i * 3] = Math.cos(angle) * radius;
    groundsPositions[i * 3 + 1] = 0.17;
    groundsPositions[i * 3 + 2] = Math.sin(angle) * radius;
  }
  const groundsGeometry = new THREE.BufferGeometry();
  groundsGeometry.setAttribute('position', new THREE.BufferAttribute(groundsPositions, 3));
  const grounds = new THREE.Points(
    groundsGeometry,
    new THREE.PointsMaterial({
      color: 0x3d2211,
      size: 0.032,
      transparent: true,
      opacity: 0.75,
      sizeAttenuation: true,
    })
  );
  cupGroup.add(grounds);

  /* ============================================================
     FALLING BEANS — whole coffee beans tumbling down around the cup
     Flattened spheres, dark roast brown, spinning as they fall in a
     loop. Added to the scene (NOT cupGroup) so they don't spin along
     when the cup is dragged. The static grounds on the saucer stay.
     ============================================================ */
  const beanCount = quality === 'low' ? 6 : quality === 'medium' ? 10 : 14;
  const beanGeometry = new THREE.SphereGeometry(0.09, 12, 10);
  const beanMaterial = new THREE.MeshStandardMaterial({
    color: 0x3d2211,
    roughness: 0.55,
    metalness: 0,
  });

  interface FallingBean {
    mesh: THREE.Mesh;
    fallSpeed: number;
    spinX: number;
    spinZ: number;
  }

  const resetBean = (bean: FallingBean, initial: boolean) => {
    const angle = Math.random() * Math.PI * 2;
    const radius = 1.2 + Math.random() * 1.0;
    bean.mesh.position.set(
      Math.cos(angle) * radius,
      // Spread the initial heights so the loop doesn't start in a line
      initial ? 0.2 + Math.random() * 3.8 : 3.4 + Math.random() * 0.8,
      Math.sin(angle) * radius
    );
    bean.mesh.rotation.set(
      Math.random() * Math.PI,
      Math.random() * Math.PI,
      Math.random() * Math.PI
    );
    bean.fallSpeed = 0.7 + Math.random() * 0.6;
    bean.spinX = (Math.random() - 0.5) * 4;
    bean.spinZ = (Math.random() - 0.5) * 4;
  };

  const fallingBeans: FallingBean[] = [];
  for (let i = 0; i < beanCount; i++) {
    const mesh = new THREE.Mesh(beanGeometry, beanMaterial);
    // Squashed sphere reads as a coffee bean
    mesh.scale.set(1, 0.55, 0.7);
    mesh.castShadow = true;
    scene.add(mesh);
    const bean: FallingBean = { mesh, fallSpeed: 0, spinX: 0, spinZ: 0 };
    resetBean(bean, true);
    fallingBeans.push(bean);
  }

  const updateBeans = (delta: number) => {
    for (const bean of fallingBeans) {
      bean.mesh.position.y -= bean.fallSpeed * delta;
      bean.mesh.rotation.x += bean.spinX * delta;
      bean.mesh.rotation.z += bean.spinZ * delta;
      if (bean.mesh.position.y <= 0.05) {
        resetBean(bean, false);
      }
    }
  };

  /* ============================================================
     GROUND — an invisible shadow catcher plane
     ============================================================ */
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.ShadowMaterial({ opacity: 0.4, color: 0x000000 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  scene.add(ground);

  /* ============================================================
     INTERACTION
     ============================================================ */
  let pointerX = 0;
  let pointerY = 0;
  let targetRotation = 0;
  let currentRotation = 0;
  let velocity = 0;
  // Last time the pointer moved / pressed — the cup auto-rotates only
  // after ~2.5s without any pointer activity.
  let lastPointerAt = performance.now();

  /* Two modes:
     - hover: the cup follows the cursor across a generous arc
     - drag:  the user spins it directly, with inertia on release */
  let dragging = false;
  let dragLastX = 0;
  let dragStartRotation = 0;
  let dragStartX = 0;
  let dragVelocity = 0;

  const onPointerMove = (event: PointerEvent) => {
    lastPointerAt = performance.now();
    const rect = canvas.getBoundingClientRect();

    if (dragging) {
      const dx = event.clientX - dragLastX;
      dragLastX = event.clientX;
      // ~0.012 rad per pixel — a full sweep across the stage is about half a turn
      dragVelocity = dx * 0.012;
      currentRotation += dragVelocity;
      targetRotation = currentRotation;
      pointerX = (event.clientX - rect.left) / rect.width - 0.5;
      pointerY = (event.clientY - rect.top) / rect.height - 0.5;
      return;
    }

    pointerX = (event.clientX - rect.left) / rect.width - 0.5;
    pointerY = (event.clientY - rect.top) / rect.height - 0.5;
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    lastPointerAt = performance.now();
    dragging = true;
    dragLastX = event.clientX;
    dragStartX = event.clientX;
    dragStartRotation = currentRotation;
    dragVelocity = 0;
    canvas.setPointerCapture?.(event.pointerId);
    canvas.style.cursor = 'grabbing';
  };

  const onPointerUp = (event: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    canvas.releasePointerCapture?.(event.pointerId);
    canvas.style.cursor = 'grab';
    // Hand the flick over to the inertia in the animation loop
    velocity = dragVelocity * 12;
  };

  const onPointerLeave = () => {
    if (dragging) return;
    pointerX = 0;
    pointerY = 0;
  };

  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('pointerleave', onPointerLeave);

  /* ============================================================
     RESIZE
     ============================================================ */
  const resize = () => {
    const parent = canvas.parentElement;
    if (!parent) return;
    const width = parent.clientWidth;
    const height = parent.clientHeight;
    if (width === 0 || height === 0) return;

    renderer.setSize(width, height, false);
    camera.aspect = width / height;

    /* Frame the cup for the actual viewport shape.
       On wide screens the stage is square-ish; on mobile it becomes 4:3,
       and on very tall/narrow ones the pour needs more vertical room.
       We pull the camera back and lower the target as the stage narrows. */
    const aspect = width / height;

    if (aspect < 0.9) {
      // Tall & narrow — pull back a lot, look higher to keep the spout
      camera.position.set(0, 2.6, 9.2);
      camera.fov = 38;
    } else if (aspect < 1.25) {
      // 4:3 — the mobile stage
      camera.position.set(0, 2.4, 7.6);
      camera.fov = 35;
    } else {
      // Square or wide — desktop
      camera.position.set(0, 2.15, 6.6);
      camera.fov = 32;
    }

    camera.lookAt(0, 0.72, 0);
    camera.updateProjectionMatrix();
  };

  const observer = new ResizeObserver(resize);
  if (canvas.parentElement) observer.observe(canvas.parentElement);
  resize();

  /* ============================================================
     ANIMATION LOOP
     ============================================================ */
  const clock = new THREE.Clock();
  let elapsed = 0;
  let rippleTimer = 0;
  let splashTimer = 0;
  let rafId = 0;
  let running = true;

  const spawnSplash = () => {
    const count = 2 + Math.floor(Math.random() * 3);
    for (let n = 0; n < count; n++) {
      const index = Math.floor(Math.random() * splashCount);
      const angle = Math.random() * Math.PI * 2;
      // ~55% of droplets are thrown outward from near the rim; the rest
      // stay at the impact point so the pour keeps reading.
      const outward = Math.random() < 0.55;

      if (outward) {
        const r0 = 0.6 + Math.random() * 0.25;
        const speed = 1.4 + Math.random() * 1.2;
        splashPositions[index * 3] = Math.cos(angle) * r0;
        splashPositions[index * 3 + 1] = 0;
        splashPositions[index * 3 + 2] = Math.sin(angle) * r0;

        splashVelocities[index * 3] = Math.cos(angle) * speed;
        splashVelocities[index * 3 + 1] = 1.2 + Math.random() * 1.3;
        splashVelocities[index * 3 + 2] = Math.sin(angle) * speed;

        // Outward droplets live longer — they have further to fall
        splashLife[index] = 1.6;
      } else {
        const speed = 0.9 + Math.random() * 1.5;
        splashPositions[index * 3] = Math.cos(angle) * 0.08;
        splashPositions[index * 3 + 1] = 0;
        splashPositions[index * 3 + 2] = Math.sin(angle) * 0.08;

        splashVelocities[index * 3] = Math.cos(angle) * speed * 0.55;
        splashVelocities[index * 3 + 1] = 1.3 + Math.random() * 1.4;
        splashVelocities[index * 3 + 2] = Math.sin(angle) * speed * 0.55;

        splashLife[index] = 1;
      }
    }
  };

  const updateSplash = (delta: number) => {
    // Cup rim radius (~0.96) and saucer/table level in splash-local
    // coords (the splash Points sit at y=0.74 inside cupGroup).
    const CUP_RADIUS = 0.96;
    const TABLE_Y = -0.72;

    for (let i = 0; i < splashCount; i++) {
      if (splashLife[i] <= 0) continue;

      splashLife[i] -= delta * 1.5;
      const i3 = i * 3;

      splashVelocities[i3 + 1] -= 9.8 * delta;
      splashPositions[i3] += splashVelocities[i3] * delta;
      splashPositions[i3 + 1] += splashVelocities[i3 + 1] * delta;
      splashPositions[i3 + 2] += splashVelocities[i3 + 2] * delta;

      const r = Math.hypot(splashPositions[i3], splashPositions[i3 + 2]);
      // Outside the cup wall the floor is the saucer/table, not the
      // liquid surface — droplets that clear the rim fall out and die
      // there (one small bounce at most).
      const floorY = r > CUP_RADIUS ? TABLE_Y : 0;
      if (splashPositions[i3 + 1] < floorY && splashVelocities[i3 + 1] < 0) {
        splashPositions[i3 + 1] = floorY;
        splashVelocities[i3 + 1] *= -0.32;
        if (floorY === TABLE_Y && Math.abs(splashVelocities[i3 + 1]) < 0.6) {
          splashLife[i] = 0;
        }
      }

      if (splashLife[i] <= 0) {
        splashPositions[i3 + 1] = -99;
      }
    }
    splashGeometry.attributes.position.needsUpdate = true;
  };

  const updateSteam = (delta: number) => {
    for (const p of steamParticles) {
      p.sprite.position.y += p.speed * delta;
      p.sprite.position.x += Math.sin(elapsed * 0.6 + p.phase) * p.sway * delta;

      const life = (p.sprite.position.y - p.baseY) / 1.6;
      p.sprite.material.opacity = Math.max(0, Math.sin(life * Math.PI) * 0.11);

      if (p.sprite.position.y > p.baseY + 1.6) {
        p.sprite.position.y = p.baseY;
        p.sprite.position.x = (Math.random() - 0.5) * 0.45;
        p.sprite.position.z = (Math.random() - 0.5) * 0.45;
      }
    }
  };

  const updateRipple = (delta: number) => {
    rippleTimer -= delta;
    if (rippleTimer <= 0) {
      rippleTimer = 0.9;
      ripple.scale.setScalar(0.15);
      rippleMaterial.opacity = 0.5;
    }

    const rippleLife = 1 - rippleTimer / 0.9;
    ripple.scale.setScalar(0.15 + rippleLife * 0.85);
    rippleMaterial.opacity = Math.max(0, 0.5 * (1 - rippleLife));

    // The surface itself breathes
    liquid.position.y = 0.72 + Math.sin(elapsed * 1.6) * 0.004;
    crema.position.y = liquid.position.y + 0.005;
    ripple.position.y = liquid.position.y + 0.006;
  };

  const render = () => {
    if (!running) return;
    rafId = requestAnimationFrame(render);

    const delta = Math.min(clock.getDelta(), 0.05);
    elapsed += delta;

    /* Rotation — hover-follow when the pointer is active, inertia when
       flicked, and a slow automatic turntable (~0.12 rad/s) when idle
       for ~2.5s. The hover arc is generous (about ±55°) so the cup
       visibly turns in depth instead of nudging sideways. */
    const idleMs = performance.now() - lastPointerAt;
    const autoRotate = !reducedMotion && !dragging && idleMs > 2500;
    if (!dragging) {
      if (autoRotate) {
        // Turntable: keep the hover lerp from fighting the spin
        currentRotation += 0.12 * delta;
        targetRotation = currentRotation;
      } else {
        targetRotation = pointerX * 1.9;
        currentRotation += (targetRotation - currentRotation) * 0.06;
      }
      velocity *= 0.94;
    } else {
      // Keep the spin alive during a drag
      velocity *= 0.9;
    }
    currentRotation += velocity * delta;

    cupGroup.rotation.y = currentRotation;
    cupGroup.rotation.x = -pointerY * 0.22;
    // A touch of tilt sells the volume — a bit more present now
    cupGroup.rotation.z = reducedMotion ? 0 : Math.sin(elapsed * 0.55) * 0.02;

    // The whole scene breathes slightly
    cupGroup.position.y = reducedMotion ? 0 : Math.sin(elapsed * 0.7) * 0.02;

    // Stream wobble — the pour is alive, not rigid
    stream.rotation.z = Math.sin(elapsed * 2.4) * 0.02;
    stream.position.x = Math.sin(elapsed * 1.6) * 0.008;

    // Spawn splash droplets at the impact point
    splashTimer -= delta;
    if (splashTimer <= 0) {
      splashTimer = 0.06;
      spawnSplash();
    }

    updateSplash(delta);
    updateSteam(delta);
    updateRipple(delta);
    updateBeans(delta);

    renderer.render(scene, camera);
  };

  render();

  /* ============================================================
     PAUSE WHEN HIDDEN — save battery and CPU
     ============================================================ */
  const onVisibilityChange = () => {
    if (document.hidden) {
      running = false;
      cancelAnimationFrame(rafId);
    } else {
      running = true;
      clock.getDelta();
      render();
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  /* ============================================================
     CLEANUP
     ============================================================ */
  const destroy = () => {
    running = false;
    cancelAnimationFrame(rafId);
    observer.disconnect();
    document.removeEventListener('visibilitychange', onVisibilityChange);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerleave', onPointerLeave);
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('pointercancel', onPointerUp);

    scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(material)) material.forEach((m) => m.dispose());
      else material?.dispose();
    });

    steamTexture.dispose();
    renderer.dispose();
    envRT.dispose();
  };

  return { destroy, renderer, scene, camera };
}
