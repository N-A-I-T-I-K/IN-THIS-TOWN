import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xFFD6A5, 0.011);

// Warm Golden-Hour Gradient Sky Dome
const skyCanvas = document.createElement('canvas'); skyCanvas.width = 32; skyCanvas.height = 256;
const sctx = skyCanvas.getContext('2d');
const grad = sctx.createLinearGradient(0, 0, 0, 256);
grad.addColorStop(0.0, '#1D4E89');
grad.addColorStop(0.45, '#56CFE1');
grad.addColorStop(0.78, '#FFBE76');
grad.addColorStop(1.0, '#FF7979');
sctx.fillStyle = grad; sctx.fillRect(0, 0, 32, 256);
scene.add(new THREE.Mesh(
  new THREE.SphereGeometry(105, 24, 16),
  new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(skyCanvas), side: THREE.BackSide, fog: false })
));

const camera = new THREE.PerspectiveCamera(56, 720 / 1280, 0.1, 160);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(720, 1280);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.14;
document.body.appendChild(renderer.domElement);

// Golden-Hour 3-Point Lighting
scene.add(new THREE.HemisphereLight(0xffe8cc, 0x3b5e2b, 0.95));
const sunLight = new THREE.DirectionalLight(0xffd280, 1.75);
sunLight.position.set(-14, 24, -22);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
const d = 22;
sunLight.shadow.camera.left = -d; sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d; sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const frontFill = new THREE.DirectionalLight(0xfff5e4, 0.65);
frontFill.position.set(12, 16, 20);
scene.add(frontFill);

// Glowing Sun + Soft Halo in Sky
const sunMesh = new THREE.Mesh(new THREE.SphereGeometry(3.2, 24, 24), new THREE.MeshBasicMaterial({ color: 0xFFF3B0, fog: false }));
sunMesh.position.set(-6, 17, -44);
const sunHalo = new THREE.Mesh(
  new THREE.SphereGeometry(5.5, 24, 24),
  new THREE.MeshBasicMaterial({ color: 0xFFCA3A, transparent: true, opacity: 0.25, fog: false })
);
sunHalo.position.copy(sunMesh.position);
scene.add(sunMesh, sunHalo);

const clouds = [];
function addCloud(x, y, z, s) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xFFF3E0, roughness: 0.9 });
  const parts = new Array(
    new Array(0, 0, 0, 3.4, 1.1, 2.0),
    new Array(1.6, 0.4, 0.3, 2.2, 1.2, 1.8),
    new Array(-1.5, 0.3, -0.2, 2.4, 1.0, 1.8)
  );
  for (const [px, py, pz, w, h, dep] of parts) {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, dep, 2, 0.25), mat);
    m.position.set(px, py, pz); g.add(m);
  }
  g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g); clouds.push(g);
}
addCloud(-5, 15, -24, 1.2); addCloud(5, 17, -30, 1.4); addCloud(0, 14, -17, 1.0);

const grass = new THREE.Mesh(new THREE.BoxGeometry(100, 0.5, 100), new THREE.MeshStandardMaterial({ color: 0x4C956C, roughness: 0.85 }));
grass.position.y = -0.25; grass.receiveShadow = true; scene.add(grass);

const road = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.52, 100), new THREE.MeshStandardMaterial({ color: 0x2B2D42, roughness: 0.9 }));
road.position.set(0, -0.24, 0); road.receiveShadow = true; scene.add(road);

for (let z = -35; z <= 35; z += 3.6) {
  const dash = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.54, 1.6), new THREE.MeshBasicMaterial({ color: 0xFFD166 }));
  dash.position.set(0, -0.23, z); scene.add(dash);
}

const walkMat = new THREE.MeshStandardMaterial({ color: 0xE5E5E5, roughness: 0.75 });
const leftWalk = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.56, 100), walkMat);
leftWalk.position.set(-4.8, -0.22, 0); leftWalk.receiveShadow = true;
const rightWalk = leftWalk.clone(); rightWalk.position.x = 4.8;
scene.add(leftWalk, rightWalk);

function createBigHouse(x, z, rotY, wallColor, roofColor) {
  const h = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(6.4, 6.4, 5.8, 2, 0.12), new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.6 }));
  body.position.y = 3.2; body.castShadow = true; body.receiveShadow = true;

  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.9, 2.6, 4), new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.55 }));
  roof.position.y = 7.7; roof.rotation.y = Math.PI / 4; roof.castShadow = true;

  // Tall porch roof (y = 4.65) so 2.3x big heads fit cleanly underneath without clipping
  const porch = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.35, 1.5), new THREE.MeshStandardMaterial({ color: 0x8D6E63 }));
  porch.position.set(0, 0.17, 3.5); porch.receiveShadow = true;
  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.25, 1.6), new THREE.MeshStandardMaterial({ color: roofColor }));
  porchRoof.position.set(0, 4.65, 3.5); porchRoof.castShadow = true;

  for (const px of new Array(-1.55, 1.55)) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 4.35, 12), new THREE.MeshStandardMaterial({ color: 0xFFFFFF }));
    pillar.position.set(px, 2.3, 4.1); pillar.castShadow = true; h.add(pillar);
  }

  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.9, 4.3, 0.25), new THREE.MeshStandardMaterial({ color: 0xFFFFFF }));
  doorFrame.position.set(0, 2.25, 2.92);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.6, 4.1, 0.3), new THREE.MeshStandardMaterial({ color: 0x5D4037 }));
  door.position.set(0, 2.15, 2.95);

  const winMat = new THREE.MeshBasicMaterial({ color: 0xFFE082 });
  const winPositions = new Array(
    new Array(-2.0, 2.4), new Array(2.0, 2.4),
    new Array(-1.6, 5.1), new Array(0, 5.1), new Array(1.6, 5.1)
  );
  for (const [wx, wy] of winPositions) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 0.15), winMat);
    w.position.set(wx, wy, 2.92); h.add(w);
  }

  h.add(body, roof, porch, porchRoof, doorFrame, door);
  h.position.set(x, 0, z); h.rotation.y = rotY;
  scene.add(h);
}

createBigHouse(-9.8, -2.5, Math.PI / 2, 0xFFF8E7, 0x4E342E);
createBigHouse(9.8, -2.5, -Math.PI / 2, 0x263238, 0x4A148C);
createBigHouse(-9.8, -11.0, Math.PI / 2, 0xF3E5F5, 0x6A1B9A);
createBigHouse(9.8, -11.0, -Math.PI / 2, 0xFFF3E0, 0xE65100);
createBigHouse(-9.8, 6.0, Math.PI / 2, 0xE8F5E9, 0x2E7D32);
createBigHouse(9.8, 6.0, -Math.PI / 2, 0xFFEBEE, 0xC62828);

function addSignboard(x, z, rotY, line1, line2) {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0x5D4037 });
  const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.8, 10), postMat); p1.position.set(-1.1, 1.4, 0); p1.castShadow = true;
  const p2 = p1.clone(); p2.position.x = 1.1;

  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3E2723'; ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#FFD54F'; ctx.lineWidth = 14; ctx.strokeRect(10, 10, 492, 236);
  ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 46px Arial'; ctx.textAlign = 'center';
  ctx.fillText(line1, 256, 105);
  ctx.fillStyle = '#FFE600'; ctx.font = 'bold 42px Arial';
  ctx.fillText(line2, 256, 175);

  const board = new THREE.Mesh(
    new RoundedBoxGeometry(2.6, 1.3, 0.18, 2, 0.06),
    new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), roughness: 0.5 })
  );
  board.position.y = 2.3; board.castShadow = true;
  g.add(p1, p2, board); g.position.set(x, 0, z); g.rotation.y = rotY;
  scene.add(g);
}
addSignboard(-3.8, 3.4, 0.45, 'NO LYING TOWN', 'HEAD GROWS +100%');
addSignboard(4.2, -6.5, -0.35, 'HAUNTED HOUSE', 'ENTER IF BRAVE');
// Lamps placed outside the sidewalk (x = +/-6.3) so characters & camera never collide with poles
const lampPositions = new Array(
  new Array(-6.3, 2.6), new Array(6.3, 2.6),
  new Array(-6.3, -8.5), new Array(6.3, -8.5)
);
for (const [lx, lz] of lampPositions) {
  const lamp = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 4.6, 10), new THREE.MeshStandardMaterial({ color: 0x263238 }));
  pole.position.y = 2.3; pole.castShadow = true;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 12), new THREE.MeshBasicMaterial({ color: 0xFFF59D }));
  bulb.position.y = 4.7;
  lamp.add(pole, bulb); lamp.position.set(lx, 0, lz); scene.add(lamp);
}

function addPineTree(x, z) {
  const t = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.6, 10), new THREE.MeshStandardMaterial({ color: 0x5D4037 }));
  trunk.position.y = 0.8; trunk.castShadow = true;
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2D6A4F, roughness: 0.7 });
  const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.5, 1.8, 8), leafMat); c1.position.y = 2.2; c1.castShadow = true;
  const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.5, 8), leafMat); c2.position.y = 3.2; c2.castShadow = true;
  t.add(trunk, c1, c2); t.position.set(x, 0, z); scene.add(t);
}
addPineTree(-6.8, 1.4); addPineTree(6.8, 1.4); addPineTree(-6.8, -6.8); addPineTree(6.8, -6.8);

const motes = [];
for (let i = 0; i < 55; i++) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), new THREE.MeshBasicMaterial({ color: 0xFFF3B0 }));
  m.position.set(((i * 19) % 14) - 7, 0.6 + ((i * 7) % 6), ((i * 23) % 18) - 10);
  scene.add(m); motes.push(m);
}

function createCharacter({ skin, shirt, sleeveColor, pants, hairColor, outfit }) {
  const group = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.35 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.5 });

  const torso = new THREE.Mesh(new RoundedBoxGeometry(1.18, 1.38, 0.62, 4, 0.14), shirtMat);
  torso.position.y = 1.88; torso.castShadow = true;
  group.add(torso);

  const belt = new THREE.Mesh(new RoundedBoxGeometry(1.22, 0.16, 0.65, 2, 0.04), new THREE.MeshStandardMaterial({ color: 0x1A1A1A }));
  belt.position.y = 1.26;
  const buckle = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.2, 0.69, 2, 0.04), new THREE.MeshStandardMaterial({ color: 0xFFD54F, metalness: 0.6 }));
  buckle.position.y = 1.26;
  group.add(belt, buckle);

  if (outfit === 'hoodie') {
    const pocket = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.42, 0.66, 2, 0.08), new THREE.MeshStandardMaterial({ color: 0x1565C0 }));
    pocket.position.set(0, 1.55, 0.02);
    const hood = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.35, 0.35, 3, 0.12), shirtMat);
    hood.position.set(0, 2.48, -0.35);
    const pack = new THREE.Mesh(new RoundedBoxGeometry(0.85, 1.0, 0.38, 3, 0.12), new THREE.MeshStandardMaterial({ color: 0xFFB300 }));
    pack.position.set(0, 1.9, -0.45); pack.castShadow = true;
    group.add(pocket, hood, pack);
  } else if (outfit === 'jacket') {
    const lapelL = new THREE.Mesh(new RoundedBoxGeometry(0.32, 1.34, 0.65, 2, 0.06), new THREE.MeshStandardMaterial({ color: 0x212121 }));
    lapelL.position.set(-0.38, 1.88, 0);
    const lapelR = lapelL.clone(); lapelR.position.x = 0.38;
    const tie = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.85, 0.66, 2, 0.03), new THREE.MeshStandardMaterial({ color: 0xD50000 }));
    tie.position.set(0, 1.98, 0.02);
    group.add(lapelL, lapelR, tie);
  }

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 2.58, 0);

  const faceCanvas = document.createElement('canvas'); faceCanvas.width = 512; faceCanvas.height = 256;
  const ctx = faceCanvas.getContext('2d');
  const faceTex = new THREE.CanvasTexture(faceCanvas);

  function drawFace(mode) {
    ctx.fillStyle = skin; ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#111111';
    ctx.fillRect(204, mode === 'scared' ? 62 : 76, 32, 8);
    ctx.fillRect(276, mode === 'scared' ? 62 : 76, 32, 8);
    ctx.beginPath(); ctx.ellipse(222, 108, 12, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(290, 108, 12, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(218, 100, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(286, 100, 4.5, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#111111';
    if (mode === 'talk') {
      ctx.beginPath(); ctx.arc(256, 165, 19, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#E53935'; ctx.beginPath(); ctx.arc(256, 173, 10, 0, Math.PI); ctx.fill();
    } else if (mode === 'scared') {
      ctx.beginPath(); ctx.ellipse(256, 168, 15, 23, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.strokeStyle = '#111111'; ctx.lineWidth = 8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(256, 148, 28, 0.18 * Math.PI, 0.82 * Math.PI); ctx.stroke();
    }
    faceTex.needsUpdate = true;
  }
  drawFace('idle');

  const pts = new Array(
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.45, 0.14),
    new THREE.Vector2(0.45, 0.72),
    new THREE.Vector2(0.32, 0.86),
    new THREE.Vector2(0.0, 0.86)
  );
  const headGeo = new THREE.LatheGeometry(pts, 28);
  const headMesh = new THREE.Mesh(headGeo, new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.35 }));
  // Rotate LatheGeometry so canvas center (u=0.5) faces directly forward (+Z)
  headMesh.rotation.y = Math.PI;
  headMesh.castShadow = true;
  headPivot.add(headMesh);

  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.55 });
  const hairCap = new THREE.Mesh(new RoundedBoxGeometry(0.96, 0.32, 0.96, 4, 0.14), hairMat);
  hairCap.position.set(0, 0.82, -0.02); hairCap.castShadow = true;
  const hairBack = new THREE.Mesh(new RoundedBoxGeometry(0.94, 0.58, 0.32, 3, 0.12), hairMat);
  hairBack.position.set(0, 0.52, -0.34); hairBack.castShadow = true;
  const tuft1 = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.24, 0.42, 3, 0.1), hairMat);
  tuft1.position.set(-0.18, 0.96, 0.12); tuft1.rotation.z = 0.25;
  const tuft2 = tuft1.clone(); tuft2.position.set(0.2, 0.95, 0.08); tuft2.rotation.z = -0.25;
  headPivot.add(hairCap, hairBack, tuft1, tuft2);

  if (outfit === 'cap') {
    const cap = new THREE.Mesh(new RoundedBoxGeometry(0.98, 0.32, 0.98, 4, 0.14), new THREE.MeshStandardMaterial({ color: 0xD32F2F }));
    cap.position.y = 0.86;
    const brim = new THREE.Mesh(new RoundedBoxGeometry(0.88, 0.1, 0.48, 3, 0.04), new THREE.MeshStandardMaterial({ color: 0xB71C1C }));
    brim.position.set(0, 0.78, 0.56);
    headPivot.add(cap, brim);
  }
  group.add(headPivot);

  function makeLeg(px) {
    const pivot = new THREE.Group();
    pivot.position.set(px, 1.2, 0);
    const pant = new THREE.Mesh(new RoundedBoxGeometry(0.53, 0.98, 0.54, 4, 0.11), new THREE.MeshStandardMaterial({ color: pants, roughness: 0.6 }));
    pant.position.y = -0.49; pant.castShadow = true;
    const shoe = new THREE.Mesh(new RoundedBoxGeometry(0.55, 0.24, 0.64, 4, 0.09), new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.4 }));
    shoe.position.set(0, -1.08, 0.05); shoe.castShadow = true;
    pivot.add(pant, shoe); group.add(pivot);
    return pivot;
  }

  function makeArm(px) {
    const pivot = new THREE.Group();
    pivot.position.set(px, 2.48, 0);
    const sleeve = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.54, 0.52, 4, 0.11), new THREE.MeshStandardMaterial({ color: sleeveColor || shirt }));
    sleeve.position.y = -0.22; sleeve.castShadow = true;
    const arm = new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.66, 0.48, 4, 0.11), skinMat);
    arm.position.y = -0.74; arm.castShadow = true;
    const hand = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.28, 0.46, 4, 0.13), skinMat);
    hand.position.y = -1.12; hand.castShadow = true;
    pivot.add(sleeve, arm, hand); group.add(pivot);
    return pivot;
  }

  return {
    group,
    headPivot,
    leftLeg: makeLeg(-0.3),
    rightLeg: makeLeg(0.3),
    leftArm: makeArm(-0.88),
    rightArm: makeArm(0.88),
    drawFace
  };
}

const hero = createCharacter({ skin: '#FFCC99', shirt: '#1E88E5', sleeveColor: '#1976D2', pants: '#1A237E', hairColor: '#4E342E', outfit: 'hoodie' });
scene.add(hero.group);

const friend = createCharacter({ skin: '#FFCC99', shirt: '#FFFFFF', sleeveColor: '#212121', pants: '#263238', hairColor: '#111111', outfit: 'jacket' });
scene.add(friend.group);

const npc1 = createCharacter({ skin: '#F5CD30', shirt: '#8E24AA', sleeveColor: '#8E24AA', pants: '#212121', hairColor: '#FDD835', outfit: 'cap' });
scene.add(npc1.group);
const npc2 = createCharacter({ skin: '#D7A87E', shirt: '#00ACC1', sleeveColor: '#00838F', pants: '#37474F', hairColor: '#3E2723', outfit: 'hoodie' });
scene.add(npc2.group);

const subEl = document.getElementById('subtitle');
const captions = new Array(
  { start: 0.0, end: 4.0, html: 'IN THIS TOWN,<br><span style="color:#FFE600">EVERY LIE GROWS YOUR HEAD!</span>' },
  { start: 4.0, end: 7.8, html: '"I TOTALLY ATE ALL MY <span style="color:#FFE600">BROCCOLI</span> TODAY!"' },
  { start: 7.8, end: 11.0, html: 'EVEN A TINY LIE MAKES IT <span style="color:#FFE600">POP!</span>' },
  { start: 11.0, end: 18.0, html: 'MY FRIEND BRAGGED HE WAS THE <span style="color:#FFE600">BRAVEST</span> IN ROBLOX' },
  { start: 18.0, end: 24.0, html: 'SO I DARED HIM TO KNOCK ON THE <span style="color:#FFE600">HAUNTED HOUSE</span>' },
  { start: 24.0, end: 31.0, html: 'THE SECOND THE DOOR CREAKED, HE STARTED <span style="color:#FFE600">SHAKING...</span>' },
  { start: 31.0, end: 38.0, html: '"I\'M NOT SCARED! THAT WAS JUST THE <span style="color:#FFE600">WIND!</span>"' },
  { start: 38.0, end: 44.0, html: 'HE PANICKED AND SPRINTED BACK TO <span style="color:#FFE600">MY HOUSE!</span>' },
  { start: 44.0, end: 50.0, html: 'STUCK SOLID IN THE DOORWAY!' },
  { start: 50.0, end: 55.8, html: '"BRO... DOES MY HEAD LOOK BIG?!"' },
  { start: 55.8, end: 60.0, html: '"NAH BRO, TOTALLY NORMAL!" 💀' }
);
function resetPose(char) {
  char.leftLeg.rotation.set(0, 0, 0);
  char.rightLeg.rotation.set(0, 0, 0);
  char.leftArm.rotation.set(0, 0, 0);
  char.rightArm.rotation.set(0, 0, 0);
  char.headPivot.rotation.set(0, 0, 0);
  char.group.position.y = 0;
}

function animateWalk(char, t, speed) {
  const swing = Math.sin(t * speed) * 0.65;
  char.leftLeg.rotation.x = swing; char.rightLeg.rotation.x = -swing;
  char.leftArm.rotation.x = -swing; char.rightArm.rotation.x = swing;
  char.group.position.y = Math.abs(Math.sin(t * speed)) * 0.08;
}

window.renderAtTime = (t) => {
  const active = captions.find(c => t >= c.start && t < c.end);
  subEl.innerHTML = active ? active.html : '';

  clouds.forEach((c, i) => { c.position.x += Math.sin(t + i) * 0.002; });
  motes.forEach((m, i) => { m.position.y += Math.sin(t * 2 + i) * 0.004; });

  // Background NPCs walk on sidewalks during Acts 1-3, then stay off-camera during Acts 4-5
  if (t < 37.5) {
    const npc1Z = -19 + ((t * 0.95) % 24);
    npc1.group.position.set(-4.6, 0, npc1Z);
    npc1.group.rotation.y = 0;
    animateWalk(npc1, t, 10);

    const npc2Z = 15 - ((t * 1.0) % 26);
    npc2.group.position.set(4.6, 0, npc2Z);
    npc2.group.rotation.y = Math.PI;
    animateWalk(npc2, t, 9);
  } else {
    npc1.group.position.set(-4.6, 0, -24);
    npc2.group.position.set(4.6, 0, -24);
  }

  resetPose(hero);
  resetPose(friend);

  // ACT 1 (0 - 11s): Town Intro & Hero's Tiny White Lie
  if (t < 4.0) {
    camera.position.set(0, 9.8 - t * 0.45, 13.5 - t * 0.85);
    camera.lookAt(0, 2.2, -2.5);
    hero.group.position.set(-1.3, 0, 1.5); hero.group.rotation.y = 0.25;
    friend.group.position.set(1.2, 0, 1.5); friend.group.rotation.y = -0.35;
    hero.headPivot.scale.setScalar(1.0);
    friend.headPivot.scale.setScalar(1.0);
    hero.drawFace('idle'); friend.drawFace('idle');
  } else if (t < 11.0) {
    const lt = t - 4.0;
    camera.position.set(-1.3, 2.35, 5.6 - lt * 0.1);
    camera.lookAt(-1.2, 2.6, 1.5);
    hero.group.position.set(-1.3, 0, 1.5); hero.group.rotation.y = 0.2;
    friend.group.position.set(1.2, 0, 1.5); friend.group.rotation.y = -0.45;

    if (t < 6.8) {
      hero.drawFace(Math.sin(t * 22) > 0 ? 'talk' : 'idle');
      hero.rightArm.rotation.x = -1.1 + Math.sin(t * 10) * 0.35;
      hero.headPivot.scale.setScalar(1.0);
    } else {
      const popT = Math.min((t - 6.8) * 2.5, 1);
      hero.headPivot.scale.setScalar(1.0 + 0.35 * popT);
      hero.drawFace('scared');
      friend.drawFace('talk');
      friend.rightArm.rotation.x = -1.3;
    }
  }
  // ACT 2 (11 - 24s): Friend Brags & Accepts the Haunted House Dare
  else if (t < 24.0) {
    const lt = t - 11.0;
    hero.headPivot.scale.setScalar(1.35);
    hero.group.position.set(-1.3, 0, 1.5); hero.group.rotation.y = 0.4;
    friend.group.position.set(1.2, 0, 1.5); friend.group.rotation.y = -0.25;

    if (t < 18.0) {
      camera.position.set(1.3, 2.4, 5.8 - (lt * 0.08));
      camera.lookAt(1.1, 2.6, 1.5);
      friend.drawFace(Math.sin(t * 22) > 0 ? 'talk' : 'idle');
      friend.rightArm.rotation.x = -1.4 + Math.sin(t * 11) * 0.4;
      const fScale = t > 16.5 ? 1.0 + Math.min((t - 16.5) * 1.5, 0.35) : 1.0;
      friend.headPivot.scale.setScalar(fScale);
    } else {
      camera.position.set(-2.3, 3.2, 6.6);
      camera.lookAt(2.4, 2.6, -1.5);
      friend.headPivot.scale.setScalar(1.35);
      hero.drawFace('talk');
      hero.rightArm.rotation.x = -1.55;
      hero.rightArm.rotation.z = -0.45;
      friend.group.rotation.y = 0.85;
    }
  }
  // ACT 3 (24 - 38s): Haunted House Porch & Giant Lie Inflation
  else if (t < 38.0) {
    const lt = t - 24.0;
    hero.headPivot.scale.setScalar(1.35);
    hero.group.position.set(-2.0, 0, 1.0); hero.group.rotation.y = 1.2;

    if (t < 29.0) {
      const walkProg = Math.min(lt / 4.8, 1);
      const fx = 1.2 + walkProg * 5.0;
      const fz = 1.5 - walkProg * 4.0;
      friend.group.position.set(fx, 0, fz);
      // Face exact diagonal walking angle toward Haunted House porch
      friend.group.rotation.y = Math.atan2(5.0, -4.0);
      animateWalk(friend, t, 9);
      friend.headPivot.scale.setScalar(1.35);
      camera.position.set(0.8, 3.3, 4.8);
      camera.lookAt(fx, 2.5, fz);
    } else {
      friend.group.position.set(6.2, 0.35, -2.5);
      friend.group.rotation.y = -Math.PI / 2;
      camera.position.set(1.6, 3.0, 1.2);
      camera.lookAt(6.2, 2.8, -2.5);

      if (t < 33.8) {
        friend.drawFace('scared');
        friend.headPivot.scale.setScalar(1.35);
        friend.group.position.x = 6.2 + Math.sin(t * 45) * 0.05;
        friend.leftArm.rotation.x = -1.1; friend.rightArm.rotation.x = -1.1;
      } else {
        const inflateProg = Math.min((t - 33.8) / 1.4, 1);
        friend.headPivot.scale.setScalar(1.35 + inflateProg * 0.95);
        friend.drawFace(Math.sin(t * 24) > 0 ? 'talk' : 'scared');
        friend.rightArm.rotation.x = -1.2 + Math.sin(t * 14) * 0.3;
      }
    }
  }
  // ACT 4 (38 - 50s): Sprint Across Road & Doorway Crash
  else if (t < 50.0) {
    const lt = t - 38.0;
    hero.headPivot.scale.setScalar(1.35);
    hero.group.position.set(-2.6, 0, 1.2); hero.group.rotation.y = 2.4;
    friend.headPivot.scale.setScalar(2.30);
    friend.drawFace('scared');
    friend.group.rotation.y = -Math.PI / 2;

    // Clean elevated road camera tracking Friend's sprint to Hero's porch
    camera.position.set(2.4, 3.5, 2.6 - lt * 0.14);
    camera.lookAt(-5.8, 2.6, -2.5);

    const runProg = Math.min(lt / 4.5, 1);
    const targetX = 6.2 - runProg * 12.3;
    const isRunning = runProg < 1;

    friend.group.position.set(targetX, isRunning ? Math.abs(Math.sin(lt * 18)) * 0.14 : 0.35, -2.5);
    const swing = isRunning ? Math.sin(lt * 18) * 0.8 : Math.sin(lt * 14) * 0.25;
    friend.leftLeg.rotation.x = swing; friend.rightLeg.rotation.x = -swing;
    friend.leftArm.rotation.x = -swing; friend.rightArm.rotation.x = swing;
    if (!isRunning) {
      friend.headPivot.rotation.z = Math.sin(lt * 28) * 0.1;
    }
  }
  // ACT 5 (50 - 60s): Unobstructed Three-Quarter Punchline Shot
  else {
    const lt = t - 50.0;
    // Friend wedged in doorway looking toward camera/Hero
    friend.group.position.set(-6.1, 0.35, -2.5);
    friend.group.rotation.y = 0.65;
    friend.headPivot.scale.setScalar(2.30);
    friend.headPivot.rotation.z = Math.sin(lt * 12) * 0.05;

    // Clean unobstructed camera from front-right of porch
    camera.position.set(-1.6, 2.8, -5.6);
    camera.lookAt(-5.2, 2.6, -2.0);

    if (t < 53.0) {
      const walkProg = Math.min(lt / 3.0, 1);
      const hx = -2.6 - walkProg * 1.6;
      const hz = 1.2 - walkProg * 2.1;
      hero.group.position.set(hx, 0, hz);
      hero.group.rotation.y = Math.atan2(-1.6, -2.1);
      animateWalk(hero, t, 10);
      hero.headPivot.scale.setScalar(1.35);
    } else {
      // Hero stands to the side of porch facing Friend & camera clearly
      hero.group.position.set(-4.2, 0, -0.9);
      hero.group.rotation.y = -2.35;

      if (t < 55.8) {
        friend.drawFace(Math.sin(t * 22) > 0 ? 'talk' : 'scared');
        hero.drawFace('idle');
        hero.headPivot.scale.setScalar(1.35);
      } else if (t < 56.8) {
        friend.drawFace('scared');
        hero.drawFace(Math.sin(t * 24) > 0 ? 'talk' : 'idle');
        hero.rightArm.rotation.x = -1.1;
        hero.headPivot.scale.setScalar(1.35);
      } else {
        const finalPop = Math.min((t - 56.8) * 2.2, 1);
        hero.headPivot.scale.setScalar(1.35 + finalPop * 0.95);
        hero.drawFace('scared');
        friend.drawFace('scared');
      }
    }
  }

  renderer.render(scene, camera);
};

window.renderAtTime(0);
window.sceneReady = true;
