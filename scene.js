import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeCaptions } from './extras/captions.js';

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
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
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
sunLight.shadow.mapSize.set(512, 512);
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
  g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g); g.userData.bx = x; clouds.push(g);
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
  porchRoof.position.set(0, 6.05, 3.5); porchRoof.castShadow = true;

  for (const px of new Array(-1.55, 1.55)) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 5.8, 12), new THREE.MeshStandardMaterial({ color: 0xFFFFFF }));
    pillar.position.set(px, 3.0, 4.1); pillar.castShadow = true; h.add(pillar);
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
  m.userData.by = m.position.y; scene.add(m); motes.push(m);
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

  // FACE: transparent 1024x648 decal on a thin cylinder panel hugging the front of the head
  // (the old lathe UVs squashed the face onto the head bevels, so it is drawn on its own panel now)
  const FACE_W = 512, FACE_H = 324;
  const faceCanvas = document.createElement('canvas'); faceCanvas.width = FACE_W * 2; faceCanvas.height = FACE_H * 2;
  const ctx = faceCanvas.getContext('2d');
  const faceTex = new THREE.CanvasTexture(faceCanvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  faceTex.anisotropy = 4;
  let faceMode = '';

  function sweatDrop(x, y) {
    ctx.fillStyle = '#4FC3F7';
    ctx.beginPath();
    ctx.moveTo(x, y - 22);
    ctx.bezierCurveTo(x + 18, y - 2, x + 15, y + 16, x, y + 16);
    ctx.bezierCurveTo(x - 15, y + 16, x - 18, y - 2, x, y - 22);
    ctx.fill();
    ctx.fillStyle = '#E1F5FE';
    ctx.beginPath(); ctx.arc(x - 5, y + 3, 4, 0, Math.PI * 2); ctx.fill();
  }

  function drawFace(mode) {
    if (mode === faceMode) return;
    faceMode = mode;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, FACE_W, FACE_H);
    const scared = mode === 'scared';
    const talk = mode === 'talk';
    const ex = 78, eyeY = scared ? 106 : 112;

    // eyes
    for (const s of [-1, 1]) {
      const cx = 256 + s * ex;
      if (scared) {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.ellipse(cx, eyeY, 34, 44, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#111111'; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.ellipse(cx, eyeY, 34, 44, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#111111';
        ctx.beginPath(); ctx.arc(cx - s * 4, eyeY + 2, 11, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = '#111111';
        ctx.beginPath(); ctx.ellipse(cx, eyeY, 25, 35, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(cx - 8, eyeY - 12, 9, 0, Math.PI * 2); ctx.fill();
      }
    }

    // eyebrows (inner ends rise when scared)
    ctx.strokeStyle = '#111111'; ctx.lineWidth = 13; ctx.lineCap = 'round';
    const by = scared ? 44 : (talk ? 52 : 60);
    for (const s of [-1, 1]) {
      const bx = 256 + s * ex;
      ctx.beginPath();
      if (scared) { ctx.moveTo(bx - s * 30, by - 12); ctx.lineTo(bx + s * 30, by + 8); }
      else { ctx.moveTo(bx - 30, by); ctx.lineTo(bx + 30, by); }
      ctx.stroke();
    }

    // mouth
    ctx.fillStyle = '#111111';
    if (talk) {
      ctx.beginPath(); ctx.ellipse(256, 240, 36, 32, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#E53935'; ctx.beginPath(); ctx.ellipse(256, 254, 20, 12, 0, 0, Math.PI * 2); ctx.fill();
    } else if (scared) {
      ctx.beginPath(); ctx.ellipse(256, 248, 28, 42, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#E53935'; ctx.beginPath(); ctx.ellipse(256, 268, 16, 12, 0, 0, Math.PI * 2); ctx.fill();
      sweatDrop(256 - 150, 78); sweatDrop(256 + 158, 120);
    } else {
      ctx.strokeStyle = '#111111'; ctx.lineWidth = 12; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(256, 205, 54, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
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
  const headMesh = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), skinMat);
  headMesh.castShadow = true;
  headPivot.add(headMesh);

  // cylinder panel: theta 0 = +Z (front), width = canvas aspect so nothing is stretched
  const FACE_ARC = Math.PI * 0.55;
  const faceMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.456, 0.456, 0.5, 24, 1, true, -FACE_ARC / 2, FACE_ARC),
    new THREE.MeshBasicMaterial({ map: faceTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  );
  faceMesh.position.y = 0.45;
  headPivot.add(faceMesh);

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

// ============================================================
// TIMELINE (written by update_audio.js) - captions, motion and sound all lock to the voice
// ============================================================
const subEl = document.getElementById('subtitle');
document.getElementById('subtitle-box').style.zIndex = '5';

let timeline;
try {
  timeline = await (await fetch('./timeline.json?' + Date.now())).json();
} catch (e) {
  console.error('timeline.json missing - run: node update_audio.js');
  timeline = { total: 60, lines: [], events: [] };
}
const lines = timeline.lines;
const drawCaps = (timeline.caps && timeline.caps.length) ? makeCaptions(subEl, timeline.caps) : null;
const EV = timeline.events || [];
window.videoDuration = timeline.total;

const NONE = { start: 0, end: 0, capEnd: 0 };
const beat = (n) => lines.find((l) => l.beat === n) || NONE;
const evs = (type, who) => EV.filter((e) => e.type === type && (!who || e.who === who));

const bIntro = beat('intro'), bLie1 = beat('lie1'), bBrag = beat('brag'), bDare = beat('dare');
const bPorch = beat('porch'), bGhost = beat('ghost'), bLie3 = beat('lie3'), bRun = beat('run');
const bCrash = beat('crash'), bStuck = beat('stuck'), bLie4 = beat('lie4'), bOutro = beat('outro');
const bRule = beat('rule');

const heroPops = evs('pop', 'hero'), friendPops = evs('pop', 'friend');
const bonkT = evs('bonk').length ? evs('bonk')[0].t : bCrash.start + 1.9;
const booT = evs('boo').length ? evs('boo')[0].t : bGhost.start + 1.1;
const heroPop2 = heroPops.length > 1 ? heroPops[1].t : bLie4.start + 1.6;
const freezeT = heroPop2 + 1.3;                       // freeze-frame ending starts here
const runStart = bRun.start;                           // sprint starts exactly when the line starts

// ---------- small helpers ----------
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const easeOutBack = (x) => { x = clamp01(x) - 1; return 1 + 2.70158 * x * x * x + 1.70158 * x * x; };
const lerp = (a, b, k) => a + (b - a) * k;
const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

// head scale: each pop eases from the previous size to the new one with a bouncy overshoot
function popScale(pops, t) {
  let prev = 1, out = 1;
  for (const p of pops) {
    if (t >= p.t) out = prev + (p.scale - prev) * easeOutBack((t - p.t) / 0.55);
    prev = p.scale;
  }
  return out;
}

function placeChar(ch, x, y, z, rot) { ch.group.position.set(x, y, z); ch.group.rotation.y = rot; }
function gesture(ch, tt) { ch.rightArm.rotation.x = -1.1 + Math.sin(tt * 10) * 0.35; }
function runLimbs(ch, tt, speed, amp) {
  const sw = Math.sin(tt * speed) * amp;
  ch.leftLeg.rotation.x = sw; ch.rightLeg.rotation.x = -sw;
  ch.leftArm.rotation.x = -sw; ch.rightArm.rotation.x = sw;
}
function face(ch, talking, scared, tt) {
  const open = talking && Math.sin(tt * 22) > 0;
  ch.drawFace(open ? 'talk' : (scared ? 'scared' : 'idle'));
}

// ---------- ghost (pops out of the haunted house) ----------
function createGhost() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xF4FBFF, roughness: 0.35, emissive: 0x88C8FF, emissiveIntensity: 0.45, transparent: true, opacity: 0.93 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.85, 24, 18), mat); head.position.y = 1.7;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 1.3, 24), mat); body.position.y = 1.05;
  g.add(head, body);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), mat);
    tail.position.set(Math.cos(a) * 0.62, 0.42 + (i % 2) * 0.12, Math.sin(a) * 0.62);
    g.add(tail);
  }
  const dark = new THREE.MeshBasicMaterial({ color: 0x111111 });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), dark);
  eyeL.scale.set(1, 1.5, 0.5); eyeL.position.set(-0.32, 1.85, 0.78);
  const eyeR = eyeL.clone(); eyeR.position.x = 0.32;
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), dark);
  mouth.scale.set(1, 1.3, 0.5); mouth.position.set(0, 1.35, 0.8);
  const armL = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), mat);
  armL.scale.set(0.8, 1.4, 0.8); armL.position.set(-1.0, 1.6, 0.2); armL.rotation.z = 0.8;
  const armR = armL.clone(); armR.position.x = 1.0; armR.rotation.z = -0.8;
  g.add(eyeL, eyeR, mouth, armL, armR);
  g.visible = false;
  return g;
}
const ghost = createGhost();
scene.add(ghost);

// ---------- confetti burst for the exploding-head ending ----------
const confetti = new THREE.Group();
const confettiColors = [0xFFE600, 0xFF5252, 0x40C4FF, 0x69F0AE, 0xFFFFFF, 0xFFAB40];
const confettiData = [];
for (let i = 0; i < 44; i++) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.05), new THREE.MeshBasicMaterial({ color: confettiColors[i % 6] }));
  const a = i * 2.399963, e = ((i * 37) % 100) / 100, sp = 3 + (((i * 53) % 100) / 100) * 5;
  confettiData.push({ vx: Math.cos(a) * sp, vy: 2 + e * 6, vz: Math.sin(a) * sp * 0.6, spin: 4 + (i % 5) });
  confetti.add(m);
}
confetti.visible = false;
scene.add(confetti);

// white flash overlay (DOM, so the screenshot captures it)
const flashEl = document.createElement('div');
flashEl.style.cssText = 'position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:3;';
document.body.appendChild(flashEl);

function resetPose(char) {
  char.leftLeg.rotation.set(0, 0, 0);
  char.rightLeg.rotation.set(0, 0, 0);
  char.leftArm.rotation.set(0, 0, 0);
  char.rightArm.rotation.set(0, 0, 0);
  char.headPivot.rotation.set(0, 0, 0);
  char.group.position.y = 0;
}

// ---------- world layout ----------
const HERO0 = { x: -1.3, z: 1.5 }, FRIEND0 = { x: 1.2, z: 1.5 };
const PORCH_F = { x: 4.9, z: -2.5 };       // in front of the haunted porch (right side)
const DOOR_F = { x: -6.1, z: -2.5 };       // hero's porch (left side)
const HERO_WATCH = { x: -2.2, z: 1.0 }, HERO_STAND = { x: -3.6, z: -0.2 };
const FACE_CAM = -0.2;
const heroWatchRot = Math.atan2(HERO_WATCH.x - HERO0.x, HERO_WATCH.z - HERO0.z);
const heroStandRot = Math.atan2(HERO_STAND.x - HERO_WATCH.x, HERO_STAND.z - HERO_WATCH.z);

const LIE3_CAM = [3.4, 3.2, 3.2, 5.0, 3.3, -2.4];
const STUCK_CAM = [-1.0, 3.4, 6.2, -5.0, 3.3, -2.0];
const FINAL_CAM = [0.5, 3.8, 7.0, -4.6, 3.3, -1.8];
const chaseCam = (x) => [x + 3.2, 3.4, 4.2, x - 2.0, 3.0, -2.5];
const shake = (t, t0, mag, dur) => (t >= t0 && t < t0 + dur ? mag * Math.exp(-(t - t0) * 6) : 0);

window.setRenderSize = (w, h) => { renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); };

window.renderAtTime = (t) => {
  const tf = Math.min(t, freezeT);                       // animation clock (stops at the freeze-frame)

  if (drawCaps) drawCaps(t); else {
    const act = lines.find((l) => t >= l.start && t < l.capEnd);
    subEl.innerHTML = act ? act.html : '';
  }

  clouds.forEach((c, i) => { c.position.x = c.userData.bx + Math.sin(tf * 0.5 + i) * 0.6; });
  motes.forEach((m, i) => { m.position.y = m.userData.by + Math.sin(tf * 2 + i) * 0.15; });

  // background NPCs walk the sidewalks until the haunted-house cut, then park off-camera
  if (t < bPorch.start) {
    npc1.group.position.set(-4.6, 0, -19 + ((t * 0.95) % 24)); npc1.group.rotation.y = 0;
    runLimbs(npc1, t, 10, 0.65); npc1.group.position.y = Math.abs(Math.sin(t * 10)) * 0.08;
    npc2.group.position.set(4.6, 0, 15 - ((t * 1.0) % 26)); npc2.group.rotation.y = Math.PI;
    runLimbs(npc2, t, 9, 0.65); npc2.group.position.y = Math.abs(Math.sin(t * 9)) * 0.08;
  } else {
    npc1.group.position.set(-4.6, 0, -24);
    npc2.group.position.set(4.6, 0, -24);
  }

  resetPose(hero);
  resetPose(friend);

  // who is speaking right now (mouths flap from the real voice timing)
  const spk = lines.find((l) => t >= l.start && t < l.end);
  const heroTalk = !!spk && spk.who === 'hero' && t < heroPop2;
  const friendTalk = !!spk && spk.who === 'friend';

  // head pops
  hero.headPivot.scale.setScalar(popScale(heroPops, t));
  friend.headPivot.scale.setScalar(popScale(friendPops, t));

  const heroScared = (heroPops.length > 0 && t >= heroPops[0].t && t < heroPops[0].t + 2.4) || t >= heroPop2;
  const friendScared = (friendPops.length > 0 && t >= friendPops[0].t && t < friendPops[0].t + 2.0) || t >= bGhost.start;
  face(hero, heroTalk, heroScared, tf);
  face(friend, friendTalk, friendScared, tf);
  if (heroTalk) gesture(hero, tf);
  if (friendTalk) gesture(friend, tf);

  // ---------------- HERO ----------------
  let hx = HERO0.x, hz = HERO0.z, hrot = 0.3, hWalking = false;
  if (t >= bDare.start) {
    hrot = lerp(0.3, 1.15, ease((t - bDare.start) / 0.8));
    if (t < bDare.end + 0.4) { hero.rightArm.rotation.x = -1.55; hero.rightArm.rotation.z = -0.45; }
  }
  if (t >= bRun.start) {
    const k = clamp01((t - bRun.start) / 1.6);
    hx = lerp(HERO0.x, HERO_WATCH.x, ease(k)); hz = lerp(HERO0.z, HERO_WATCH.z, ease(k));
    hrot = lerp(1.15, heroWatchRot, ease(k * 2));
    hWalking = k > 0 && k < 1;
  }
  if (t >= bStuck.start) {
    const k = clamp01((t - bStuck.start) / Math.max(0.6, bStuck.end - bStuck.start + 0.4));
    hx = lerp(HERO_WATCH.x, HERO_STAND.x, ease(k)); hz = lerp(HERO_WATCH.z, HERO_STAND.z, ease(k));
    hrot = lerp(heroWatchRot, heroStandRot, ease(k * 2));
    hWalking = k > 0 && k < 1;
  }
  if (t >= bLie4.start) hrot = lerp(heroStandRot, 0.5, ease((t - bLie4.start) / 0.5));   // turns to camera to lie
  if (hWalking) runLimbs(hero, tf, 10, 0.65);
  placeChar(hero, hx, hWalking ? Math.abs(Math.sin(tf * 10)) * 0.08 : 0, hz, hrot);
  if (t >= heroPop2 && t < heroPop2 + 0.6) hero.headPivot.rotation.z = Math.sin(t * 60) * 0.08;  // tension before the burst
  if (t >= heroPop2) { hero.leftArm.rotation.x = -2.4; hero.rightArm.rotation.x = -2.4; }

  // ---------------- FRIEND ----------------
  let fx = FRIEND0.x, fz = FRIEND0.z, fy = 0, frot = -0.35, fMoving = false;
  if (t >= bBrag.start) frot = -0.25;
  if (t >= bDare.start) frot = lerp(-0.25, 0.85, ease((t - bDare.start) / 0.8));

  if (t >= bPorch.start) {                              // walk to the haunted porch
    const w0 = bPorch.start + 0.2, w1 = Math.max(w0 + 1, bGhost.start - 0.3);
    const k = clamp01((t - w0) / (w1 - w0));
    const dir = Math.atan2(PORCH_F.x - FRIEND0.x, PORCH_F.z - FRIEND0.z);
    fx = lerp(FRIEND0.x, PORCH_F.x, k); fz = lerp(FRIEND0.z, PORCH_F.z, k);
    frot = k < 1 ? lerp(0.85, dir, ease(k * 5)) : lerp(dir, FACE_CAM, ease((t - w1) / 0.4));
    fMoving = k > 0 && k < 1;
    if (fMoving) runLimbs(friend, tf, Math.min(9, 2 + (5.5 / (w1 - w0)) * 3), 0.55);
  }
  if (t >= booT) {                                      // ghost jump-scare
    const dt = t - booT;
    if (dt < 0.45) fy = Math.sin((dt / 0.45) * Math.PI) * 0.9;
    if (dt < 1.6) { friend.leftArm.rotation.x = -2.6; friend.rightArm.rotation.x = -2.6; }
  }
  if (t >= booT + 0.45 && t < runStart) {               // trembling in fear
    fx += Math.sin(tf * 40) * 0.03;
    friend.leftArm.rotation.x = -1.1; friend.rightArm.rotation.x = -1.1;
  }
  if (t >= runStart && t < bonkT) {                     // sprint across the road
    const k = clamp01((t - runStart) / Math.max(0.5, bonkT - runStart));
    fx = lerp(PORCH_F.x, DOOR_F.x, k); fz = PORCH_F.z;
    frot = lerp(FACE_CAM, -Math.PI / 2, ease((t - runStart) / 0.3));
    fMoving = k > 0 && k < 1;
    if (fMoving) { runLimbs(friend, tf, 18, 0.8); fy = Math.abs(Math.sin(tf * 18)) * 0.14; }
  }
  if (t >= bonkT) {                                     // BONK: wedged in the doorway
    const dt = t - bonkT;
    fx = DOOR_F.x + Math.exp(-dt * 6) * Math.sin(dt * 30) * 0.18; fz = DOOR_F.z; fy = 0.35;
    frot = lerp(-Math.PI / 2, 0.65, ease((dt - 0.25) / 0.7));
    friend.leftLeg.rotation.x = Math.sin(tf * 14) * 0.5; friend.rightLeg.rotation.x = -Math.sin(tf * 14) * 0.5;
    friend.leftArm.rotation.x = -2.4 + Math.sin(tf * 12) * 0.3;
    if (!friendTalk) friend.rightArm.rotation.x = -2.4 - Math.sin(tf * 12) * 0.3;
    friend.headPivot.rotation.z = Math.sin(tf * 24) * 0.06;
  }
  placeChar(friend, fx, fy, fz, frot);

  // ---------------- GHOST ----------------
  const gdt = t - booT;
  if (gdt > 0 && gdt < 3.4) {
    const k = ease(gdt / 0.8);
    const s = gdt < 0.6 ? easeOutBack(gdt / 0.6) : (gdt > 2.7 ? 1 - ease((gdt - 2.7) / 0.7) : 1);
    const gx = lerp(6.7, 4.4, k), gz = lerp(-2.4, 0.6, k);
    ghost.visible = true;
    ghost.position.set(gx, lerp(0.6, 1.3, k) + Math.sin(t * 5) * 0.12, gz);
    ghost.rotation.y = Math.atan2(3.6 - gx, 3.8 - gz);
    ghost.scale.setScalar(Math.max(0.001, s));
  } else {
    ghost.visible = false;
  }

  // ---------------- EXPLODING HEAD ENDING ----------------
  const cdt = tf - (heroPop2 + 0.6);
  if (cdt > 0) {
    confetti.visible = true;
    const ox = HERO_STAND.x, oy = 2.58 + 0.43 * 3.5, oz = HERO_STAND.z;
    confetti.children.forEach((m, i) => {
      const c = confettiData[i];
      m.position.set(ox + c.vx * cdt, oy + c.vy * cdt - 4.5 * cdt * cdt, oz + c.vz * cdt);
      m.rotation.set(cdt * c.spin, cdt * c.spin * 0.7, 0);
    });
  } else {
    confetti.visible = false;
  }
  const fl = t - (heroPop2 + 0.55);
  flashEl.style.opacity = fl >= 0 ? String(Math.max(0, 1 - fl / 0.45)) : '0';

  // ---------------- CAMERA ----------------
  let C;
  const lt = (b) => t - b.start;
  const camLine = lines.find((l) => t >= l.start && t < l.capEnd) || NONE;
  const camWho = camLine.beat === 'react' ? 'hero' : camLine.who;       // 'react' shows the hero's big head
  if (t < bRule.start) C = [0, 9.8 - t * 0.45, 13.5 - t * 0.85, 0, 2.2, -2.5];                       // opening crane (first line only)
  else if (t < bPorch.start && camLine.beat === 'dare') C = [0, 3.0, 9.8 - (t - camLine.start) * 0.12, 0, 3.0, 1.5];   // wide two-shot
  else if (t < bPorch.start && camWho === 'friend') C = [1.3, 2.5, 6.2 - (t - camLine.start) * 0.08, 1.1, 2.9, 1.5];   // friend close-up
  else if (t < bPorch.start) C = [-1.3, 2.35, 5.6 - (t - camLine.start) * 0.1, -1.2, 2.6, 1.5];                       // hero close-up
  else if (t < bGhost.start) C = [fx - 2.4, 3.2, fz + 5.2, fx + 0.6, 2.6, fz];
  else if (t < bLie3.start) C = [3.6, 3.0, 3.8 - lt(bGhost) * 0.1, 5.4, 3.0, -2.3];
  else if (t < bonkT && camLine.who === 'hero' && t < runStart - 0.4) C = [-1.3, 2.35, 5.6, -1.2, 2.6, 1.5];
  else if (t < bonkT) C = mix(LIE3_CAM, chaseCam(fx), ease((t - (runStart - 0.4)) / 0.7));
  else if (t < bStuck.start) C = mix(chaseCam(DOOR_F.x), STUCK_CAM, ease((t - bonkT) / 1.3));
  else if (t < bLie4.start) C = [STUCK_CAM[0] - lt(bStuck) * 0.02, STUCK_CAM[1], STUCK_CAM[2] - lt(bStuck) * 0.08, STUCK_CAM[3], STUCK_CAM[4], STUCK_CAM[5]];
  else {
    const base = mix(STUCK_CAM, FINAL_CAM, ease(lt(bLie4) / 0.9));
    C = [base[0], base[1], base[2] - lt(bLie4) * 0.1, base[3], base[4], base[5]];
  }

  let sh = shake(t, booT, 0.14, 0.8) + shake(t, bonkT, 0.26, 1.0);
  heroPops.concat(friendPops).forEach((p) => { sh += shake(t, p.t, 0.07, 0.7); });
  camera.position.set(C[0] + Math.sin(t * 61) * sh, C[1] + Math.cos(t * 53) * sh, C[2]);
  camera.lookAt(C[3], C[4], C[5]);

  renderer.render(scene, camera);
};

window.renderAtTime(0);
window.sceneReady = true;