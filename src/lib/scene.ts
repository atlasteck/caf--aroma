/* ==========================================================================
   CAFÉ AROMA — 3D Scene
   A cup on a saucer, coffee pouring from above in a slow ribbon, splashing
   into the surface, steam rising. Built with Three.js.

   Everything is hand-rolled: no external 3D models or textures.
   ========================================================================== */

import * as THREE from 'three';

export interface SceneOptions {
  canvas: HTMLCanvasElement;
  /** Reduce visual load on low-power devices */
  quality?: 'high' | 'medium' | 'low';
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

export function createScene({ canvas, quality = 'high' }: SceneOptions) {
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
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 2.35, 5.4);
  camera.lookAt(0, 0.75, 0);

  /* ============================================================
     LIGHTING — warm key from the amber brand, cool fill
     ============================================================ */
  const ambient = new THREE.AmbientLight(0x3d2418, 1.4);
  scene.add(ambient);

  const key = new THREE.DirectionalLight(0xffb066, 3.4);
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

  const rim = new THREE.DirectionalLight(0xfe750a, 2.2);
  rim.position.set(4, 2.5, -3.5);
  scene.add(rim);

  const fill = new THREE.DirectionalLight(0x8fa8c8, 0.55);
  fill.position.set(3, 2, 5);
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
    roughness: 0.32,
    metalness: 0.0,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
    sheen: 0.4,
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

  /* ===== Handle — a torus arc, rotated to sit on the side ===== */
  const handleGeometry = new THREE.TorusGeometry(0.36, 0.075, 20, 64, Math.PI * 1.42);
  const handle = new THREE.Mesh(
    handleGeometry,
    new THREE.MeshPhysicalMaterial({
      color: PALETTE.ceramic,
      roughness: 0.32,
      clearcoat: 0.8,
      clearcoatRoughness: 0.15,
    })
  );
  handle.position.set(0.94, 0.6, 0);
  handle.rotation.set(Math.PI / 2, 0, -0.35);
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

  const streamGeometry = new THREE.CylinderGeometry(0.035, 0.075, streamHeight, 24, 32, true);
  const streamMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x8a4a1e,
    roughness: 0.15,
    metalness: 0,
    transmission: 0.25,
    thickness: 0.4,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    emissive: new THREE.Color(0x3a1808),
    emissiveIntensity: 0.35,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.94,
  });

  const stream = new THREE.Mesh(streamGeometry, streamMaterial);
  stream.position.set(0, streamBottom + streamHeight / 2, 0);
  streamGroup.add(stream);

  /* ===== The source — a spout/kettle bottom just out of frame ===== */
  const spoutGeometry = new THREE.CylinderGeometry(0.28, 0.14, 0.55, 32, 1, true);
  const spout = new THREE.Mesh(
    spoutGeometry,
    new THREE.MeshPhysicalMaterial({
      color: 0x2a2a2e,
      roughness: 0.28,
      metalness: 0.9,
      side: THREE.DoubleSide,
    })
  );
  spout.position.set(0, streamTop + 0.28, 0);
  streamGroup.add(spout);

  /* ============================================================
     SPLASH PARTICLES
     Small droplets that fly up and fall back when the stream lands.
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
    size: 0.045,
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
    gradient.addColorStop(0, 'rgba(255,255,255,0.9)');
    gradient.addColorStop(0.4, 'rgba(255,255,255,0.35)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  })();

  const steamCount = quality === 'low' ? 14 : quality === 'medium' ? 22 : 32;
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
        blending: THREE.AdditiveBlending,
      })
    );

    const scale = 0.5 + Math.random() * 0.75;
    sprite.scale.set(scale, scale, 1);
    sprite.position.set(
      (Math.random() - 0.5) * 0.55,
      1.0 + Math.random() * 0.4,
      (Math.random() - 0.5) * 0.55
    );

    steamGroup.add(sprite);
    steamParticles.push({
      sprite,
      speed: 0.22 + Math.random() * 0.22,
      sway: 0.1 + Math.random() * 0.16,
      phase: Math.random() * Math.PI * 2,
      baseY: 1.0,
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

  const onPointerMove = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    pointerX = (event.clientX - rect.left) / rect.width - 0.5;
    pointerY = (event.clientY - rect.top) / rect.height - 0.5;
  };

  const onPointerLeave = () => {
    pointerX = 0;
    pointerY = 0;
  };

  canvas.addEventListener('pointermove', onPointerMove);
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

    // Pull the camera back on narrow screens so the cup always fits
    const isNarrow = width < 640;
    camera.position.z = isNarrow ? 6.6 : 5.4;
    camera.position.y = isNarrow ? 2.5 : 2.35;
    camera.fov = isNarrow ? 40 : 34;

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
      const speed = 0.9 + Math.random() * 1.5;

      splashPositions[index * 3] = Math.cos(angle) * 0.08;
      splashPositions[index * 3 + 1] = 0;
      splashPositions[index * 3 + 2] = Math.sin(angle) * 0.08;

      splashVelocities[index * 3] = Math.cos(angle) * speed * 0.55;
      splashVelocities[index * 3 + 1] = 1.3 + Math.random() * 1.4;
      splashVelocities[index * 3 + 2] = Math.sin(angle) * speed * 0.55;

      splashLife[index] = 1;
    }
  };

  const updateSplash = (delta: number) => {
    for (let i = 0; i < splashCount; i++) {
      if (splashLife[i] <= 0) continue;

      splashLife[i] -= delta * 1.5;
      const i3 = i * 3;

      splashVelocities[i3 + 1] -= 9.8 * delta;
      splashPositions[i3] += splashVelocities[i3] * delta;
      splashPositions[i3 + 1] += splashVelocities[i3 + 1] * delta;
      splashPositions[i3 + 2] += splashVelocities[i3 + 2] * delta;

      // Bounce off the liquid surface
      if (splashPositions[i3 + 1] < 0 && splashVelocities[i3 + 1] < 0) {
        splashPositions[i3 + 1] = 0;
        splashVelocities[i3 + 1] *= -0.32;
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

      const life = (p.sprite.position.y - p.baseY) / 2.2;
      p.sprite.material.opacity = Math.max(0, Math.sin(life * Math.PI) * 0.28);

      if (p.sprite.position.y > p.baseY + 2.2) {
        p.sprite.position.y = p.baseY;
        p.sprite.position.x = (Math.random() - 0.5) * 0.55;
        p.sprite.position.z = (Math.random() - 0.5) * 0.55;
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

    // Mouse-driven rotation, damped
    targetRotation = pointerX * 0.5;
    currentRotation += (targetRotation - currentRotation) * 0.045;
    cupGroup.rotation.y = currentRotation;
    cupGroup.rotation.x = -pointerY * 0.12;

    // The whole scene breathes slightly
    cupGroup.position.y = Math.sin(elapsed * 0.7) * 0.012;

    // Stream wobble — the pour is alive, not rigid
    stream.rotation.z = Math.sin(elapsed * 2.4) * 0.025;
    stream.position.x = Math.sin(elapsed * 1.6) * 0.012;

    // Spawn splash droplets at the impact point
    splashTimer -= delta;
    if (splashTimer <= 0) {
      splashTimer = 0.06;
      spawnSplash();
    }

    updateSplash(delta);
    updateSteam(delta);
    updateRipple(delta);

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

    scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(material)) material.forEach((m) => m.dispose());
      else material?.dispose();
    });

    steamTexture.dispose();
    renderer.dispose();
  };

  return { destroy, renderer, scene, camera };
}
