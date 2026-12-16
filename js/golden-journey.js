import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js";

/*
  GlowUp Golden Journey
  Mounts inside the existing .stairway-art-frame.
  Optional realistic animated character:
  place a licensed, rigged GLB at images/golden-hero.glb.
  If absent, a procedural preview character is used.
*/
(() => {
  const frame = document.querySelector(".stairway-art-frame");
  if (!frame || frame.dataset.goldenJourneyReady === "1") return;
  frame.dataset.goldenJourneyReady = "1";

  const oldImg = frame.querySelector("img");
  const oldSvg = frame.querySelector("svg");
  if (oldImg) oldImg.style.display = "none";
  if (oldSvg) oldSvg.style.display = "none";

  const canvas = document.createElement("canvas");
  canvas.className = "golden-journey-canvas";
  canvas.setAttribute("aria-label", "انیمیشن سه‌بعدی مسیر موفقیت گلوآپ");
  frame.prepend(canvas);

  const controls = document.createElement("div");
  controls.className = "golden-journey-controls";
  controls.innerHTML = `
    <span class="gj-mode-label">فضای صحنه</span>
    <button type="button" data-mode="auto" aria-pressed="true">خودکار</button>
    <button type="button" data-mode="day" aria-pressed="false">روز</button>
    <button type="button" data-mode="night" aria-pressed="false">شب</button>`;
  frame.appendChild(controls);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  camera.position.set(0, 5.2, 13.8);
  camera.lookAt(0, 2.4, -1.5);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const gold = new THREE.MeshStandardMaterial({
    color: 0xd6a83f, metalness: 0.88, roughness: 0.22
  });
  const brightGold = new THREE.MeshStandardMaterial({
    color: 0xffd978, metalness: 0.82, roughness: 0.18,
    emissive: 0x6d3e08, emissiveIntensity: 0.16
  });
  const darkGold = new THREE.MeshStandardMaterial({
    color: 0x78501a, metalness: 0.82, roughness: 0.3
  });

  const hemi = new THREE.HemisphereLight(0xffe7b5, 0x171323, 2.0);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffd88a, 4.1);
  key.position.set(-5, 10, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  scene.add(key);
  const rim = new THREE.PointLight(0xffbd45, 28, 24);
  rim.position.set(2, 5, -7);
  scene.add(rim);

  // Ground and ascending staircase
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({
    color: 0x29202a, metalness: 0.45, roughness: 0.55
  }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.08;
  ground.receiveShadow = true;
  scene.add(ground);

  const stairs = new THREE.Group();
  scene.add(stairs);
  for (let i = 0; i < 13; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.22, 1.05), i % 2 ? gold : brightGold);
    step.position.set(0, i * 0.34, -i * 0.92);
    step.castShadow = true;
    step.receiveShadow = true;
    stairs.add(step);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(3.68, 0.035, 0.045), brightGold);
    edge.position.set(0, i * 0.34 + 0.125, -i * 0.92 + 0.5);
    stairs.add(edge);
  }

  // Architectural light portal at the summit
  const portal = new THREE.Group();
  portal.position.set(0, 4.55, -12.1);
  scene.add(portal);
  const pillarGeo = new THREE.BoxGeometry(0.22, 5.2, 0.28);
  [-2.0, 2.0].forEach(x => {
    const p = new THREE.Mesh(pillarGeo, brightGold);
    p.position.set(x, 2.6, 0);
    p.castShadow = true;
    portal.add(p);
  });
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.24, 0.3), brightGold);
  lintel.position.set(0, 5.2, 0);
  portal.add(lintel);
  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(3.65, 4.8),
    new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.25, side: THREE.DoubleSide })
  );
  halo.position.set(0, 2.55, -0.12);
  portal.add(halo);

  // Soft floating particles
  const particleCount = 180;
  const particlePositions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    particlePositions[i * 3] = (Math.random() - 0.5) * 11;
    particlePositions[i * 3 + 1] = Math.random() * 8;
    particlePositions[i * 3 + 2] = -Math.random() * 17;
  }
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
  const particles = new THREE.Points(particleGeo, new THREE.PointsMaterial({
    color: 0xffd477, size: 0.045, transparent: true, opacity: 0.8, sizeAttenuation: true
  }));
  scene.add(particles);

  // Fallback articulated gold figure. Replace with the rigged GLB for photorealism.
  const character = new THREE.Group();
  scene.add(character);
  const joints = {};
  const sphere = (r, material) => new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), material);
  const limb = (a, b, radius, material) => {
    const v = new THREE.Vector3().subVectors(b, a);
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(radius, Math.max(0.05, v.length() - radius * 2), 5, 12), material);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize());
    m.castShadow = true;
    return m;
  };
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.72, 8, 20), brightGold);
  torso.position.y = 1.45; torso.castShadow = true; character.add(torso);
  const head = sphere(0.25, gold); head.position.set(0, 2.18, 0); head.castShadow = true; character.add(head);
  const shoulderL = sphere(0.15, brightGold); shoulderL.position.set(-0.4, 1.75, 0); character.add(shoulderL);
  const shoulderR = sphere(0.15, brightGold); shoulderR.position.set(0.4, 1.75, 0); character.add(shoulderR);
  const hipL = sphere(0.16, gold); hipL.position.set(-0.19, 1.0, 0); character.add(hipL);
  const hipR = sphere(0.16, gold); hipR.position.set(0.19, 1.0, 0); character.add(hipR);
  joints.legs = [];
  joints.arms = [];
  function makeLimbPair(parent, pairs, radius, mat) {
    const parts = [];
    for (const [a, b] of pairs) {
      const pivot = new THREE.Group();
      pivot.position.copy(a);
      parent.add(pivot);
      const localB = b.clone().sub(a);
      const bone = limb(new THREE.Vector3(0,0,0), localB, radius, mat);
      pivot.add(bone);
      parts.push(pivot);
    }
    return parts;
  }
  joints.legs = makeLimbPair(character, [
    [new THREE.Vector3(-0.19, 1.0, 0), new THREE.Vector3(-0.2, 0.48, 0)],
    [new THREE.Vector3(0.19, 1.0, 0), new THREE.Vector3(0.2, 0.48, 0)]
  ], 0.12, gold);
  joints.arms = makeLimbPair(character, [
    [new THREE.Vector3(-0.4, 1.75, 0), new THREE.Vector3(-0.53, 1.22, 0)],
    [new THREE.Vector3(0.4, 1.75, 0), new THREE.Vector3(0.53, 1.22, 0)]
  ], 0.095, brightGold);
  const footL = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.11, 0.38), darkGold);
  const footR = footL.clone();
  footL.position.set(-0.2, 0.08, 0.12); footR.position.set(0.2, 0.08, 0.12);
  character.add(footL, footR);
  character.position.set(0.72, 0.34, -1.0);
  character.rotation.y = -0.12;

  // If a licensed rigged GLB is supplied, use its own walk/climb animation.
  let mixer = null;
  const loader = new GLTFLoader();
  loader.load("./images/golden-hero.glb", gltf => {
    const model = gltf.scene;
    model.scale.setScalar(1.05);
    model.position.set(0.72, 0.34, -1.0);
    model.traverse(o => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        o.material = new THREE.MeshStandardMaterial({
          color: 0xd5a33b, metalness: 0.88, roughness: 0.2
        });
      }
    });
    character.visible = false;
    scene.add(model);
    if (gltf.animations.length) {
      mixer = new THREE.AnimationMixer(model);
      const clip = gltf.animations.find(a => /walk|run|climb|idle/i.test(a.name)) || gltf.animations[0];
      mixer.clipAction(clip).play();
    }
  }, undefined, () => {
    // No model file: keep the procedural preview character.
  });

  let mode = "auto";
  let currentNight = false;
  function setLighting(night) {
    currentNight = night;
    scene.background = new THREE.Color(night ? 0x080b1b : 0xb9c9d5);
    hemi.intensity = night ? 0.48 : 2.0;
    key.intensity = night ? 1.1 : 4.1;
    key.color.set(night ? 0x9cb8ff : 0xffd88a);
    rim.intensity = night ? 42 : 28;
    ground.material.color.set(night ? 0x111526 : 0x29202a);
    particles.material.color.set(night ? 0x9fbaff : 0xffd477);
    renderer.toneMappingExposure = night ? 0.92 : 1.12;
    controls.querySelectorAll("button").forEach(b =>
      b.setAttribute("aria-pressed", String(b.dataset.mode === mode)));
  }
  function applyMode() {
    const hour = new Date().getHours();
    const night = mode === "night" || (mode === "auto" && (hour < 6 || hour >= 19));
    setLighting(night);
  }
  controls.addEventListener("click", e => {
    const btn = e.target.closest("button[data-mode]");
    if (!btn) return;
    mode = btn.dataset.mode;
    applyMode();
  });
  applyMode();

  const clock = new THREE.Clock();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function resize() {
    const w = Math.max(1, frame.clientWidth);
    const h = Math.max(1, frame.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  const ro = new ResizeObserver(resize);
  ro.observe(frame);
  resize();

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.04);
    const t = clock.elapsedTime;
    if (!reducedMotion) {
      if (mixer) mixer.update(dt);
      character.position.y = 0.34 + Math.sin(t * 2.5) * 0.035;
      joints.legs[0].rotation.x = Math.sin(t * 3.2) * 0.48;
      joints.legs[1].rotation.x = -Math.sin(t * 3.2) * 0.48;
      joints.arms[0].rotation.x = -Math.sin(t * 3.2) * 0.36;
      joints.arms[1].rotation.x = Math.sin(t * 3.2) * 0.36;
      particles.rotation.y = t * 0.012;
      camera.position.x = Math.sin(t * 0.18) * 0.16;
      camera.lookAt(0, 2.4, -1.5);
    }
    renderer.render(scene, camera);
  }
  animate();
})();
