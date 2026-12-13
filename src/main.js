import * as THREE from "three";

const byId = (id) => document.getElementById(id);
const ui = {
  canvas: byId("world"),
  sceneWrap: byId("sceneWrap"),
  overlay: byId("overlay"),
  menuView: byId("menuView"),
  resultView: byId("resultView"),
  playBtn: byId("playBtn"),
  retryBtn: byId("retryBtn"),
  pauseBtn: byId("pauseBtn"),
  fireBtn: byId("fireBtn"),
  reloadBtn: byId("reloadBtn"),
  soundBtn: byId("soundBtn"),
  soundIcon: byId("soundIcon"),
  toast: byId("toast"),
  crosshair: byId("crosshair"),
  phaseLabel: byId("phaseLabel"),
  scoreValue: byId("scoreValue"),
  accuracyValue: byId("accuracyValue"),
  hitsValue: byId("hitsValue"),
  timerValue: byId("timerValue"),
  levelValue: byId("levelValue"),
  progressFill: byId("progressFill"),
  missionText: byId("missionText"),
  targetCount: byId("targetCount"),
  ammoValue: byId("ammoValue"),
  ammoFill: byId("ammoFill"),
  ammoState: byId("ammoState"),
  resultTitle: byId("resultTitle"),
  resultMessage: byId("resultMessage"),
  resultScore: byId("resultScore"),
  resultAccuracy: byId("resultAccuracy"),
  resultHits: byId("resultHits"),
  resultLevel: byId("resultLevel"),
  resultMedal: byId("resultMedal")
};

const DIFFICULTIES = {
  easy: {
    label: "Débutant",
    ammo: 12,
    time: 90,
    radius: 0.82,
    speed: 0.42,
    movement: 0.42,
    hits: 4
  },
  normal: {
    label: "Confirmé",
    ammo: 10,
    time: 78,
    radius: 0.66,
    speed: 0.82,
    movement: 0.82,
    hits: 5
  },
  hard: {
    label: "Expert",
    ammo: 9,
    time: 68,
    radius: 0.52,
    speed: 1.28,
    movement: 1.18,
    hits: 6
  }
};

const state = {
  active: false,
  paused: false,
  difficulty: "easy",
  level: 1,
  score: 0,
  shots: 0,
  hits: 0,
  hitsThisLevel: 0,
  hitsRequired: 4,
  ammo: 12,
  timeLeft: 90,
  reloading: false,
  transitioning: false,
  sound: true,
  lastTimer: -1
};

let renderer;
let scene;
let camera;
let clock;
let elapsed = 0;
let selectedDifficulty = "easy";
let targets = [];
let bullets = [];
let particles = [];
let toastTimer = 0;
let audioContext = null;

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2(0, 0);
const bulletGeometry = new THREE.SphereGeometry(0.075, 16, 16);
const particleGeometry = new THREE.SphereGeometry(0.035, 8, 8);

function initScene() {
  renderer = new THREE.WebGLRenderer({
    canvas: ui.canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance"
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070d18);
  scene.fog = new THREE.Fog(0x070d18, 17, 45);

  camera = new THREE.PerspectiveCamera(54, 1, 0.1, 90);
  camera.position.set(0, 1.85, 10);
  camera.lookAt(0, 1.9, -5);

  const hemisphere = new THREE.HemisphereLight(0xa6c9ff, 0x1b2537, 1.7);
  scene.add(hemisphere);

  const keyLight = new THREE.DirectionalLight(0xe4f6ff, 2.1);
  keyLight.position.set(-5, 9, 7);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  scene.add(keyLight);

  const cyanLight = new THREE.PointLight(0x22d3ee, 26, 18, 2);
  cyanLight.position.set(-7, 4, -7);
  scene.add(cyanLight);

  const blueLight = new THREE.PointLight(0x5577ff, 20, 20, 2);
  blueLight.position.set(7, 5, -10);
  scene.add(blueLight);

  buildEnvironment();
  buildLauncher();
  resizeRenderer();

  clock = new THREE.Clock();
  window.addEventListener("resize", resizeRenderer);
  renderer.setAnimationLoop(animate);
}

function buildEnvironment() {
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.MeshStandardMaterial({ color: 0x111c2c, roughness: 0.92, metalness: 0.12 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -0.08, -9);
  floor.receiveShadow = true;
  scene.add(floor);

  const grid = new THREE.GridHelper(54, 54, 0x2a6478, 0x1d344c);
  grid.position.set(0, 0.006, -9);
  grid.material.transparent = true;
  grid.material.opacity = 0.26;
  scene.add(grid);

  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(34, 13, 0.55),
    new THREE.MeshStandardMaterial({ color: 0x111d30, roughness: 0.88, metalness: 0.22 })
  );
  backWall.position.set(0, 6.15, -15.5);
  backWall.receiveShadow = true;
  scene.add(backWall);

  const trimMaterial = new THREE.MeshStandardMaterial({
    color: 0x27435b,
    metalness: 0.6,
    roughness: 0.35,
    emissive: 0x0b263c,
    emissiveIntensity: 0.65
  });
  for (const x of [-10.5, -7.2, 7.2, 10.5]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.12, 10.5, 0.14), trimMaterial);
    beam.position.set(x, 5.2, -15.15);
    scene.add(beam);
  }

  const stripMaterial = new THREE.MeshBasicMaterial({ color: 0x43c7d9 });
  for (const y of [1.0, 8.9]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(23, 0.025, 0.08), stripMaterial);
    strip.position.set(0, y, -15.08);
    scene.add(strip);
  }

  const sideMaterial = new THREE.MeshStandardMaterial({ color: 0x18263b, roughness: 0.7, metalness: 0.35 });
  for (const x of [-12.5, 12.5]) {
    const column = new THREE.Mesh(new THREE.BoxGeometry(1.0, 12, 1.2), sideMaterial);
    column.position.set(x, 5.9, -7.2);
    column.castShadow = true;
    scene.add(column);
  }

  const floorMarks = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 0.035),
    new THREE.MeshBasicMaterial({ color: 0x246079, transparent: true, opacity: 0.55 })
  );
  floorMarks.rotation.x = -Math.PI / 2;
  floorMarks.position.set(0, 0.012, 2.0);
  scene.add(floorMarks);
}

function buildLauncher() {
  const launcher = new THREE.Group();
  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: 0x172b43,
    metalness: 0.72,
    roughness: 0.28
  });
  const accentMaterial = new THREE.MeshStandardMaterial({
    color: 0x24b8c8,
    metalness: 0.5,
    roughness: 0.22,
    emissive: 0x075b68,
    emissiveIntensity: 0.8
  });
  const gripMaterial = new THREE.MeshStandardMaterial({ color: 0x0a1422, roughness: 0.72 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.25, 0.67), bodyMaterial);
  body.position.set(0.02, 0, 0);
  launcher.add(body);

  const top = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.07, 0.48), accentMaterial);
  top.position.set(0.02, 0.15, -0.04);
  launcher.add(top);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.11, 0.58, 18), bodyMaterial);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0.02, 0.04, -0.46);
  launcher.add(barrel);

  const muzzle = new THREE.Mesh(new THREE.TorusGeometry(0.086, 0.016, 8, 24), accentMaterial);
  muzzle.rotation.x = Math.PI / 2;
  muzzle.position.set(0.02, 0.04, -0.76);
  launcher.add(muzzle);

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.34, 0.25), gripMaterial);
  grip.position.set(0.06, -0.26, 0.12);
  grip.rotation.z = -0.17;
  launcher.add(grip);

  const sideLight = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.055, 0.23), accentMaterial);
  sideLight.position.set(0.19, 0.02, -0.03);
  launcher.add(sideLight);

  launcher.position.set(0.64, -0.49, -1.05);
  camera.add(launcher);
  scene.add(camera);
}

function resizeRenderer() {
  if (!renderer || !camera) return;
  const rect = ui.canvas.getBoundingClientRect();
  const width = Math.max(1, Math.floor(rect.width));
  const height = Math.max(1, Math.floor(rect.height));
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

function makeTarget(slot) {
  const config = DIFFICULTIES[state.difficulty];
  const laneXs = [-3.15, 0, 3.15];
  const laneYs = [2.25, 2.9, 2.35];
  const laneZs = [-4.9, -5.7, -4.8];
  const lane = typeof slot === "number" ? slot : Math.floor(Math.random() * 3);
  const radius = config.radius * (1 - (state.level - 1) * 0.055);
  const centerY = laneYs[lane] + randomBetween(-0.15, 0.18);
  const centerX = laneXs[lane] + randomBetween(-0.18, 0.18);
  const centerZ = laneZs[lane] + randomBetween(-0.35, 0.3);

  const group = new THREE.Group();
  const target = {
    group,
    radius,
    hit: false,
    pending: false,
    baseX: centerX,
    baseY: centerY,
    baseZ: centerZ,
    phase: Math.random() * Math.PI * 2,
    speed: (config.speed + (state.level - 1) * 0.13) * randomBetween(0.76, 1.25),
    movement: config.movement * randomBetween(0.65, 1.22),
    hitArea: null
  };

  const supportMaterial = new THREE.MeshStandardMaterial({
    color: 0x53677f,
    metalness: 0.76,
    roughness: 0.32
  });
  const supportHeight = Math.max(0.85, centerY - radius * 0.88);
  const support = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.075, supportHeight, 12),
    supportMaterial
  );
  support.position.set(0, -radius - supportHeight / 2, -0.12);
  support.castShadow = true;
  group.add(support);

  const foot = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.09, 0.35),
    new THREE.MeshStandardMaterial({ color: 0x26374d, metalness: 0.6, roughness: 0.4 })
  );
  foot.position.set(0, -radius - supportHeight + 0.04, -0.12);
  group.add(foot);

  const layers = [
    [1.0, 0x192638, 0.0],
    [0.91, 0xf0f4f8, 0.012],
    [0.73, 0xef5458, 0.024],
    [0.57, 0xf5f7fb, 0.036],
    [0.42, 0x357de4, 0.048],
    [0.28, 0xf5f7fb, 0.060],
    [0.17, 0xe94e54, 0.072],
    [0.075, 0xffd166, 0.084]
  ];

  for (const layer of layers) {
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(radius * layer[0], 64),
      new THREE.MeshStandardMaterial({
        color: layer[1],
        roughness: 0.54,
        metalness: 0.13,
        side: THREE.DoubleSide
      })
    );
    disc.position.z = layer[2];
    disc.castShadow = true;
    disc.receiveShadow = true;
    group.add(disc);
  }

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 1.015, 0.035, 10, 64),
    new THREE.MeshStandardMaterial({ color: 0xa8bbce, metalness: 0.86, roughness: 0.23 })
  );
  rim.position.z = 0.096;
  group.add(rim);

  const hitArea = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 56),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.001,
      colorWrite: false,
      depthWrite: false,
      side: THREE.DoubleSide
    })
  );
  hitArea.position.z = 0.15;
  hitArea.userData.targetRef = target;
  hitArea.frustumCulled = false;
  group.add(hitArea);
  target.hitArea = hitArea;

  for (let i = 0; i < 4; i += 1) {
    const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const bolt = new THREE.Mesh(
      new THREE.SphereGeometry(0.027, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x25364c, metalness: 0.9, roughness: 0.24 })
    );
    bolt.position.set(Math.cos(angle) * radius * 0.955, Math.sin(angle) * radius * 0.955, 0.115);
    group.add(bolt);
  }

  group.position.set(centerX, centerY, centerZ);
  group.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  scene.add(group);
  targets.push(target);
  return target;
}

function clearTargets() {
  for (const target of targets) scene.remove(target.group);
  targets = [];
}

function clearShots() {
  for (const bullet of bullets) {
    scene.remove(bullet.mesh);
    if (bullet.trail) scene.remove(bullet.trail);
  }
  bullets = [];
}

function startGame(difficulty) {
  state.difficulty = difficulty || selectedDifficulty;
  selectedDifficulty = state.difficulty;
  const config = DIFFICULTIES[state.difficulty];
  state.active = true;
  state.paused = false;
  state.level = 1;
  state.score = 0;
  state.shots = 0;
  state.hits = 0;
  state.hitsThisLevel = 0;
  state.hitsRequired = config.hits;
  state.ammo = config.ammo;
  state.timeLeft = config.time;
  state.reloading = false;
  state.transitioning = false;
  state.lastTimer = -1;
  ui.menuView.hidden = true;
  ui.resultView.hidden = true;
  ui.overlay.classList.remove("visible");
  ui.pauseBtn.textContent = "Ⅱ";
  ui.pauseBtn.disabled = false;
  startLevel();
  updateHud();
  showToast("BONNE CHANCE — VISE LES CIBLES");
}

function startLevel() {
  if (!state.active) return;
  const config = DIFFICULTIES[state.difficulty];
  state.transitioning = false;
  state.hitsThisLevel = 0;
  state.hitsRequired = config.hits + state.level - 1;
  state.ammo = config.ammo;
  state.reloading = false;
  clearShots();
  clearTargets();
  makeTarget(0);
  makeTarget(1);
  makeTarget(2);
  updateHud();
}

function finishGame(won) {
  state.active = false;
  clearShots();
  state.paused = false;
  state.reloading = false;
  state.transitioning = false;
  ui.pauseBtn.textContent = "Ⅱ";
  ui.phaseLabel.textContent = won ? "SESSION TERMINÉE" : "TEMPS ÉCOULÉ";
  ui.phaseLabel.parentElement.classList.remove("is-active");
  const accuracy = state.shots > 0 ? Math.round((state.hits / state.shots) * 100) : 0;
  ui.resultTitle.innerHTML = won ? "Champion<span>.</span>" : "Bien tenté<span>.</span>";
  ui.resultMessage.textContent = won
    ? "Les cinq niveaux sont terminés. Belle maîtrise du stand !"
    : "Le chronomètre est arrivé à zéro. Reprends ton souffle et retente ta chance.";
  ui.resultScore.textContent = formatScore(state.score);
  ui.resultAccuracy.textContent = accuracy + "%";
  ui.resultHits.textContent = String(state.hits);
  ui.resultLevel.textContent = Math.min(state.level, 5) + " / 5";
  ui.resultMedal.textContent = won ? "★" : "↻";
  ui.resultMedal.classList.toggle("is-loss", !won);
  ui.menuView.hidden = true;
  ui.resultView.hidden = false;
  ui.overlay.classList.add("visible");
  updateHud();
}

function completeLevel() {
  if (!state.active || state.transitioning) return;
  state.transitioning = true;
  clearShots();
  showToast(state.level === 5 ? "DERNIER NIVEAU VALIDÉ !" : "NIVEAU " + state.level + " VALIDÉ !");
  playTone(680, 0.13, 0.045);
  if (state.level >= 5) {
    window.setTimeout(() => finishGame(true), 850);
    return;
  }
  window.setTimeout(() => {
    if (!state.active) return;
    state.level += 1;
    startLevel();
    showToast("NIVEAU " + state.level + " — ON ACCÉLÈRE !");
  }, 1000);
}

function registerHit(target, point, points) {
  if (!state.active || target.hit || !target.pending || state.transitioning) return;
  target.hit = true;
  target.group.visible = false;
  state.hits += 1;
  state.hitsThisLevel += 1;
  state.score += points;
  createBurst(point, points === 100 ? 0xffd166 : 0x59e5ed);
  playTone(points === 100 ? 880 : 610, 0.09, 0.04);
  showToast((points === 100 ? "PLEIN CENTRE" : "IMPACT") + "  +" + points + " PTS");
  updateHud();

  if (state.hitsThisLevel >= state.hitsRequired) {
    completeLevel();
  } else {
    window.setTimeout(() => {
      if (state.active && !state.transitioning && activeTargetCount() < 3) makeTarget();
    }, 320);
  }
}

function shootAt(clientX, clientY) {
  if (!state.active || state.paused || state.reloading || state.transitioning) return;
  if (state.ammo <= 0) {
    showToast("CHARGEUR VIDE — RECHARGE");
    return;
  }

  const rect = ui.canvas.getBoundingClientRect();
  const x = clientX === undefined ? rect.left + rect.width / 2 : clientX;
  const y = clientY === undefined ? rect.top + rect.height / 2 : clientY;
  const localX = x - rect.left;
  const localY = y - rect.top;

  pointer.x = (localX / rect.width) * 2 - 1;
  pointer.y = -(localY / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  ui.crosshair.style.left = localX + "px";
  ui.crosshair.style.top = localY + "px";

  const hitObjects = targets
    .filter((target) => !target.hit && !target.pending && target.group.visible)
    .map((target) => target.hitArea);
  const intersections = raycaster.intersectObjects(hitObjects, false);
  const intersection = intersections.length ? intersections[0] : null;
  let targetHit = null;
  let hitPoint = null;
  let earnedPoints = 0;

  if (intersection) {
    targetHit = intersection.object.userData.targetRef;
    hitPoint = intersection.point.clone();
    const localPoint = targetHit.group.worldToLocal(hitPoint.clone());
    const ring = Math.sqrt(localPoint.x * localPoint.x + localPoint.y * localPoint.y) / targetHit.radius;
    earnedPoints = ring <= 0.13 ? 100 : ring <= 0.31 ? 75 : ring <= 0.55 ? 50 : ring <= 0.82 ? 30 : 10;
    targetHit.pending = true;
  }

  const direction = raycaster.ray.direction.clone().normalize();
  const start = camera.position.clone().addScaledVector(direction, 0.55);
  const end = hitPoint || raycaster.ray.origin.clone().addScaledVector(direction, 24);
  const distance = start.distanceTo(end);

  const bulletMaterial = new THREE.MeshStandardMaterial({
    color: 0xc5fcff,
    emissive: 0x25d9e8,
    emissiveIntensity: 3.2,
    roughness: 0.22
  });
  const bullet = new THREE.Mesh(bulletGeometry, bulletMaterial);
  bullet.position.copy(start);
  scene.add(bullet);

  const trail = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([start, end]),
    new THREE.LineBasicMaterial({ color: 0x61e6ec, transparent: true, opacity: 0.38 })
  );
  scene.add(trail);

  bullets.push({
    mesh: bullet,
    trail,
    material: bulletMaterial,
    start,
    end,
    targetHit,
    hitPoint,
    earnedPoints,
    elapsed: 0,
    duration: Math.max(0.16, Math.min(0.55, distance / 42))
  });

  state.ammo -= 1;
  state.shots += 1;
  updateHud();
  playTone(250, 0.055, 0.022);
}

function reload() {
  if (!state.active || state.paused || state.reloading || state.ammo >= DIFFICULTIES[state.difficulty].ammo) return;
  state.reloading = true;
  ui.reloadBtn.disabled = true;
  ui.ammoState.textContent = "RECHARGEMENT";
  showToast("RECHARGEMENT...");
  window.setTimeout(() => {
    state.reloading = false;
    ui.reloadBtn.disabled = false;
    if (state.active) {
      state.ammo = DIFFICULTIES[state.difficulty].ammo;
      updateHud();
      showToast("CHARGEUR PRÊT");
    }
  }, 720);
}

function togglePause() {
  if (!state.active) return;
  state.paused = !state.paused;
  ui.pauseBtn.textContent = state.paused ? "▶" : "Ⅱ";
  ui.pauseBtn.setAttribute("aria-label", state.paused ? "Reprendre" : "Mettre en pause");
  ui.phaseLabel.textContent = state.paused ? "PAUSE" : "EN COURS";
  showToast(state.paused ? "PARTIE EN PAUSE" : "C'EST REPARTI");
}

function createBurst(position, color) {
  const material = new THREE.MeshBasicMaterial({ color });
  for (let i = 0; i < 14; i += 1) {
    const mesh = new THREE.Mesh(particleGeometry, material.clone());
    mesh.position.copy(position);
    scene.add(mesh);
    const velocity = new THREE.Vector3(
      randomBetween(-1.7, 1.7),
      randomBetween(-1.4, 1.6),
      randomBetween(-0.7, 0.8)
    );
    particles.push({ mesh, velocity, life: randomBetween(0.34, 0.72), maxLife: 0.72 });
  }
}

function animate() {
  if (!renderer || !scene || !camera) return;
  const delta = Math.min(clock.getDelta(), 0.05);
  elapsed += delta;

  if (state.active && !state.paused) {
    state.timeLeft -= delta;
    const displayedSecond = Math.max(0, Math.ceil(state.timeLeft));
    if (displayedSecond !== state.lastTimer) {
      state.lastTimer = displayedSecond;
      updateTimer();
    }
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      finishGame(false);
    }

    for (const target of targets) {
      if (target.hit || target.pending || !target.group.visible) continue;
      const t = elapsed * target.speed + target.phase;
      target.group.position.x = target.baseX + Math.sin(t) * target.movement;
      target.group.position.y = target.baseY + Math.sin(t * 0.73 + target.phase) * target.movement * 0.22;
      target.group.rotation.y = Math.sin(t * 0.45) * 0.045;
      target.group.rotation.z = Math.sin(t * 0.65) * 0.018;
    }

    updateBullets(delta);
  }

  updateParticles(delta);
  renderer.render(scene, camera);
}

function updateBullets(delta) {
  const remaining = [];
  for (const bullet of bullets) {
    bullet.elapsed += delta;
    const progress = Math.min(1, bullet.elapsed / bullet.duration);
    const eased = 1 - Math.pow(1 - progress, 2);
    bullet.mesh.position.lerpVectors(bullet.start, bullet.end, eased);
    bullet.mesh.scale.setScalar(0.7 + Math.sin(progress * Math.PI) * 0.55);

    if (progress >= 1) {
      scene.remove(bullet.mesh);
      scene.remove(bullet.trail);
      bullet.material.dispose();
      if (bullet.targetHit) {
        registerHit(bullet.targetHit, bullet.hitPoint, bullet.earnedPoints);
      }
    } else {
      remaining.push(bullet);
    }
  }
  bullets = remaining;
}

function updateParticles(delta) {
  const remaining = [];
  for (const particle of particles) {
    particle.life -= delta;
    particle.velocity.y -= delta * 1.7;
    particle.mesh.position.addScaledVector(particle.velocity, delta);
    particle.mesh.scale.setScalar(Math.max(0.05, particle.life / particle.maxLife));
    if (particle.life <= 0) {
      scene.remove(particle.mesh);
      particle.mesh.material.dispose();
    } else {
      remaining.push(particle);
    }
  }
  particles = remaining;
}

function updateHud() {
  const config = DIFFICULTIES[state.difficulty];
  const accuracy = state.shots > 0 ? Math.round((state.hits / state.shots) * 100) : 100;
  const progress = state.hitsRequired > 0 ? Math.min(100, (state.hitsThisLevel / state.hitsRequired) * 100) : 0;
  const ammoRatio = config.ammo > 0 ? state.ammo / config.ammo : 0;

  ui.scoreValue.textContent = formatScore(state.score);
  ui.accuracyValue.textContent = accuracy + "%";
  ui.hitsValue.textContent = String(state.hits);
  ui.levelValue.textContent = "NIVEAU " + String(state.level).padStart(2, "0") + " / 05";
  ui.progressFill.style.width = progress + "%";
  ui.missionText.textContent = state.active
    ? "Encore " + Math.max(0, state.hitsRequired - state.hitsThisLevel) + " impact(s) pour valider."
    : "Choisis une difficulté pour commencer.";
  ui.targetCount.textContent = activeTargetCount() + " cible(s)";
  ui.ammoValue.innerHTML = state.ammo + "<span>/" + config.ammo + "</span>";
  ui.ammoFill.style.width = Math.max(0, ammoRatio * 100) + "%";
  ui.ammoState.textContent = state.reloading ? "RECHARGEMENT" : state.ammo === 0 ? "VIDE" : "PRÊT";
  ui.reloadBtn.disabled = !state.active || state.reloading || state.ammo >= config.ammo;
  ui.fireBtn.disabled = !state.active || state.paused || state.reloading || state.ammo <= 0;
  ui.phaseLabel.textContent = state.paused ? "PAUSE" : state.active ? "EN COURS" : "EN ATTENTE";
  ui.phaseLabel.parentElement.classList.toggle("is-active", state.active && !state.paused);
  updateTimer();
}

function updateTimer() {
  const seconds = Math.max(0, Math.ceil(state.timeLeft));
  ui.timerValue.innerHTML = seconds + "<span>s</span>";
  ui.timerValue.classList.toggle("urgent", seconds <= 10 && state.active);
}

function activeTargetCount() {
  return targets.filter((target) => !target.hit && target.group.visible).length;
}

function showToast(message) {
  ui.toast.textContent = message;
  ui.toast.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => ui.toast.classList.remove("show"), 1250);
}

function playTone(frequency, duration, volume) {
  if (!state.sound) return;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    if (!audioContext) audioContext = new AudioContextClass();
    if (audioContext.state === "suspended") audioContext.resume();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(70, frequency * 0.58), audioContext.currentTime + duration);
    gain.gain.setValueAtTime(volume, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  } catch (error) {
    // Le jeu reste jouable même si le navigateur bloque l'audio.
  }
}

function setDifficulty(mode) {
  if (!DIFFICULTIES[mode]) return;
  selectedDifficulty = mode;
  for (const button of document.querySelectorAll(".mode-card")) {
    button.classList.toggle("selected", button.dataset.mode === mode);
  }
}

function formatScore(value) {
  return String(value).padStart(4, "0");
}

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

for (const button of document.querySelectorAll(".mode-card")) {
  button.addEventListener("click", () => setDifficulty(button.dataset.mode));
}

ui.playBtn.addEventListener("click", () => startGame(selectedDifficulty));
ui.retryBtn.addEventListener("click", () => startGame(selectedDifficulty));
ui.fireBtn.addEventListener("click", () => shootAt());
ui.reloadBtn.addEventListener("click", reload);
ui.pauseBtn.addEventListener("click", togglePause);

ui.soundBtn.addEventListener("click", () => {
  state.sound = !state.sound;
  ui.soundBtn.setAttribute("aria-pressed", String(state.sound));
  ui.soundIcon.textContent = state.sound ? "♫" : "♪";
  ui.soundBtn.lastChild.textContent = state.sound ? " SON ACTIVÉ" : " SON COUPÉ";
  if (state.sound) playTone(560, 0.08, 0.025);
});

ui.canvas.addEventListener("pointermove", (event) => {
  const rect = ui.canvas.getBoundingClientRect();
  ui.crosshair.style.left = (event.clientX - rect.left) + "px";
  ui.crosshair.style.top = (event.clientY - rect.top) + "px";
});

ui.canvas.addEventListener("pointerdown", (event) => {
  if (event.button !== 0) return;
  shootAt(event.clientX, event.clientY);
});

window.addEventListener("keydown", (event) => {
  if (event.code === "Space") {
    event.preventDefault();
    shootAt();
  } else if (event.key.toLowerCase() === "r") {
    reload();
  } else if (event.key === "Escape") {
    togglePause();
  }
});

try {
  initScene();
  updateHud();
} catch (error) {
  console.error("Impossible d'initialiser la scène 3D :", error);
  showToast("La 3D n'est pas disponible dans ce navigateur.");
}