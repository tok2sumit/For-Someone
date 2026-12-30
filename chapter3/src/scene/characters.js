import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createSilkTexture } from './textures.js';

// Shared exact ring-finger radius (meters) so Phase 3's ring inner radius
// has guaranteed surface clearance with ZERO clipping.
export const BRIDE_RING_FINGER_RADIUS = 0.0086;

const ARKIT_BLINK_L = 'eyeBlinkLeft';
const ARKIT_BLINK_R = 'eyeBlinkRight';
const ARKIT_SMILE_L = 'mouthSmileLeft';
const ARKIT_SMILE_R = 'mouthSmileRight';
const ARKIT_SQUINT_L = 'cheekSquintLeft';
const ARKIT_SQUINT_R = 'cheekSquintRight';
const ARKIT_BROW_UP = 'browInnerUp';

const RING_BONE_CANDIDATES = [
  'LeftHandRing1',
  'mixamorigLeftHandRing1',
  'ring_01_l',
  'LeftRingProximal',
  'L_Ring1',
];

function findMorphMeshes(root) {
  const meshes = [];
  root.traverse((obj) => {
    if (obj.isMesh && obj.morphTargetDictionary && obj.morphTargetInfluences) {
      meshes.push(obj);
    }
  });
  return meshes;
}

function setBlendShape(morphMeshes, name, value) {
  for (const m of morphMeshes) {
    const idx = m.morphTargetDictionary[name];
    if (idx !== undefined) {
      m.morphTargetInfluences[idx] = THREE.MathUtils.clamp(value, 0, 1);
    }
  }
}

function findBone(root, names) {
  for (const target of names) {
    let found = null;
    root.traverse((obj) => {
      if (!found && obj.isBone && obj.name === target) found = obj;
    });
    if (found) return found;
  }
  return null;
}

/**
 * Builds an expressive stylized face rig (eyes with catchlights, eyelids,
 * arched eyebrows, nose bridge, blush, and dynamic smiling mouth).
 */
function buildFaceRig(skinMat, { isBride = false, hasBeard = false } = {}) {
  const group = new THREE.Group();
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xfbf7f0, roughness: 0.16 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x261710, roughness: 0.12 });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const browMat = new THREE.MeshStandardMaterial({ color: 0x1b120e, roughness: 0.85 });
  const lipMat = new THREE.MeshStandardMaterial({
    color: isBride ? 0x9b242c : 0x8e4c42,
    roughness: isBride ? 0.36 : 0.62,
  });

  const makeEye = (side) => {
    const eGroup = new THREE.Group();
    eGroup.position.set(side * 0.036, 0.022, 0.098);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 12), eyeWhiteMat);
    sclera.scale.set(1.08, 0.82, 0.55);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 10, 10), irisMat);
    iris.scale.set(1, 1, 0.45);
    iris.position.set(0, 0, 0.0075);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.0024, 6, 6), catchlightMat);
    glint.position.set(0.003, 0.003, 0.0115);

    const eyelid = new THREE.Mesh(new THREE.SphereGeometry(0.0175, 10, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), skinMat);
    eyelid.scale.set(1.12, 0.86, 0.65);
    eyelid.rotation.x = -0.78; // open

    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.0035, 0.028, 4, 8), browMat);
    brow.rotation.z = Math.PI / 2 - side * (isBride ? 0.14 : 0.06);
    brow.position.set(0, 0.028, 0.006);

    eGroup.add(sclera, iris, glint, eyelid, brow);
    return { eGroup, eyelid, brow, iris };
  };

  const leftEye = makeEye(-1);
  const rightEye = makeEye(1);
  group.add(leftEye.eGroup, rightEye.eGroup);

  // Soft warm nose
  const nose = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.022, 5, 8), skinMat);
  nose.position.set(0, -0.003, 0.109);
  nose.rotation.x = 0.24;
  group.add(nose);

  // Cheek blush for joyful warmth
  const blushMat = new THREE.MeshBasicMaterial({
    color: isBride ? 0xe05860 : 0xd67c68,
    transparent: true,
    opacity: isBride ? 0.22 : 0.11,
    depthWrite: false,
  });
  for (const s of [-1, 1]) {
    const blush = new THREE.Mesh(new THREE.CircleGeometry(0.022, 16), blushMat);
    blush.position.set(s * 0.056, -0.01, 0.095);
    blush.rotation.y = s * 0.42;
    group.add(blush);
  }

  // Animated curved smile
  const smileCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.026, -0.036, 0.098),
    new THREE.Vector3(0, -0.044, 0.106),
    new THREE.Vector3(0.026, -0.036, 0.098)
  );
  const smile = new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 12, isBride ? 0.0052 : 0.0048, 8, false), lipMat);
  group.add(smile);

  if (isBride) {
    // Traditional tiny red bindi
    const bindi = new THREE.Mesh(
      new THREE.CircleGeometry(0.006, 12),
      new THREE.MeshBasicMaterial({ color: 0xaa111a })
    );
    bindi.position.set(0, 0.056, 0.106);
    group.add(bindi);
  }

  if (hasBeard) {
    // Neat trimmed groom stubble/jawline beard
    const beardMat = new THREE.MeshStandardMaterial({ color: 0x1d1410, roughness: 0.92 });
    const jawBeard = new THREE.Mesh(
      new THREE.SphereGeometry(0.096, 18, 12, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.45),
      beardMat
    );
    jawBeard.scale.set(0.96, 0.96, 1.02);
    jawBeard.position.set(0, -0.008, 0.016);
    const mustache = new THREE.Mesh(new THREE.CapsuleGeometry(0.005, 0.032, 4, 8), beardMat);
    mustache.rotation.z = Math.PI / 2;
    mustache.position.set(0, -0.025, 0.104);
    group.add(jawBeard, mustache);
  }

  return {
    group,
    setExpression({ smileAmt = 0.5, blink = 0, lookYaw = 0, lookPitch = 0 } = {}) {
      // Smile raises corners slightly & squishes cheeks softly
      smile.scale.set(0.92 + smileAmt * 0.24, 0.65 + smileAmt * 1.1, 1);
      smile.position.y = -0.004 * (1 - smileAmt) + smileAmt * 0.006;

      // Blink lowers upper eyelid cleanly
      const lidRot = THREE.MathUtils.lerp(-0.78, 0.15, THREE.MathUtils.clamp(blink, 0, 1));
      leftEye.eyelid.rotation.x = lidRot;
      rightEye.eyelid.rotation.x = lidRot;

      // Slight happy brow lift
      const browY = 0.028 + smileAmt * 0.005;
      leftEye.brow.position.y = browY;
      rightEye.brow.position.y = browY;

      // Subtle eye tracking direction
      const ix = THREE.MathUtils.clamp(lookYaw * 0.005, -0.0045, 0.0045);
      const iy = THREE.MathUtils.clamp(lookPitch * 0.004, -0.003, 0.003);
      leftEye.iris.position.set(ix, iy, 0.0075);
      rightEye.iris.position.set(ix, iy, 0.0075);
    },
  };
}

/**
 * Articulated hand builder — gives Simran a true 5-finger left hand so
 * the engagement ring mounts onto the ring finger with zero clipping.
 */
function buildArticulatedHand(skinMat, { isLeft = true, detailed = false, isBride = false } = {}) {
  const hand = new THREE.Group();
  hand.name = isLeft ? 'LeftHand' : 'RightHand';
  const dir = isLeft ? 1 : -1; // palm faces inward; thumb offset

  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.024, 0.038, 12), skinMat);
  wrist.position.y = -0.015;
  hand.add(wrist);

  let ringSocket = null;
  let ringFinger = null;

  if (detailed) {
    // Detailed rounded palm & 5 individual fingers with clean clearance (for Ring Close-Up!)
    const palmRound = new THREE.Mesh(new THREE.SphereGeometry(0.044, 16, 14), skinMat);
    palmRound.scale.set(1.16, 1.12, 0.36);
    palmRound.position.set(0, -0.064, 0);
    palmRound.castShadow = true;
    hand.add(palmRound);

    const fingerSpecs = [
      { name: 'Index', x: -0.032 * dir, len: 0.068, r: 0.0084 },
      { name: 'Middle', x: -0.012 * dir, len: 0.076, r: 0.0086 },
      { name: 'Ring', x: 0.012 * dir, len: 0.07, r: BRIDE_RING_FINGER_RADIUS },
      { name: 'Pinky', x: 0.034 * dir, len: 0.055, r: 0.0072 },
    ];

    const nailMat = new THREE.MeshStandardMaterial({
      color: isBride ? 0xc22a38 : 0xe9cbbd,
      roughness: 0.22,
      metalness: 0.08,
    });

    for (const f of fingerSpecs) {
      const fGroup = new THREE.Group();
      fGroup.name = `${isLeft ? 'Left' : 'Right'}Finger_${f.name}`;
      fGroup.position.set(f.x, -0.09, 0);

      // Base phalanx cylinder extending downward (-Y)
      const seg = new THREE.Mesh(new THREE.CapsuleGeometry(f.r, f.len - f.r * 2, 6, 14), skinMat);
      seg.position.y = -f.len * 0.5;
      seg.castShadow = true;
      fGroup.add(seg);

      // Tiny sculpted oval manicured nail flush on dorsal (+Z) tip
      const nail = new THREE.Mesh(new THREE.SphereGeometry(f.r * 0.62, 10, 8), nailMat);
      nail.scale.set(0.84, 1.18, 0.28);
      nail.position.set(0, -f.len + f.r * 1.05, f.r * 0.9);
      fGroup.add(nail);

      if (f.name === 'Ring') {
        ringFinger = fGroup;
        // Exact center of the proximal phalanx — ring slides down this axis!
        ringSocket = new THREE.Group();
        ringSocket.name = 'RingSocket';
        ringSocket.position.set(0, -0.022, 0);
        fGroup.add(ringSocket);
      }

      hand.add(fGroup);
    }

    // Thumb angled naturally from the side of the palm
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0098, 0.042, 6, 10), skinMat);
    thumb.position.set(-0.042 * dir, -0.068, 0.008);
    thumb.rotation.z = 0.55 * dir;
    thumb.rotation.x = 0.25;
    hand.add(thumb);
  } else {
    // Clean rounded palm + stylized mitten hand with subtle thumb silhouette
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.066, 0.02), skinMat);
    palm.position.set(0, -0.055, 0);
    palm.castShadow = true;
    const fingers = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.056, 0.018), skinMat);
    fingers.position.set(0, -0.108, 0);
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.036, 4, 8), skinMat);
    thumb.position.set(-0.036 * dir, -0.07, 0.008);
    thumb.rotation.z = 0.55 * dir;
    hand.add(palm, fingers, thumb);
  }

  return { hand, ringSocket, ringFinger };
}

/**
 * Placeholder Sumit (Groom): Cream silk sherwani, royal wrapped turban + kalgi,
 * crimson-gold stole, churidar, and embroidered juttis.
 */
function buildGroomPlaceholder() {
  const root = new THREE.Group();
  root.name = 'Sumit_Placeholder';

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc28962, roughness: 0.56, metalness: 0.04 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1a120e, roughness: 0.85 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xdca93c, roughness: 0.24, metalness: 0.92 });
  const jewelMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0.35, 0.28, 0.16),
    roughness: 0.08,
    metalness: 0.95,
  });

  const sherwaniTex = createSilkTexture({
    baseColor: '#f5ead3',
    weaveColor: '#dfd0b3',
    accentColor: '#d1a13d',
    withBorder: true,
    repeatX: 2,
    repeatY: 1,
  });
  const sherwaniMat = new THREE.MeshStandardMaterial({
    map: sherwaniTex.map,
    bumpMap: sherwaniTex.bumpMap,
    bumpScale: 0.014,
    roughness: 0.5,
    metalness: 0.14,
  });
  const stoleTex = createSilkTexture({
    baseColor: '#8d1920',
    weaveColor: '#611015',
    accentColor: '#e4b952',
    withBorder: true,
    repeatX: 1,
    repeatY: 2,
  });
  const stoleMat = new THREE.MeshStandardMaterial({
    map: stoleTex.map,
    bumpMap: stoleTex.bumpMap,
    bumpScale: 0.012,
    roughness: 0.48,
    metalness: 0.18,
    side: THREE.DoubleSide,
  });
  const churidarMat = new THREE.MeshStandardMaterial({ color: 0xefe3cb, roughness: 0.62 });
  const juttiMat = new THREE.MeshStandardMaterial({ color: 0x731d22, roughness: 0.45, metalness: 0.15 });

  // Hips root (0.94m above ground)
  const hips = new THREE.Group();
  hips.position.y = 0.94;
  root.add(hips);

  // Legs
  const makeLeg = (side) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.105, 0, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.068, 0.44, 12), churidarMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;

    const knee = new THREE.Group();
    knee.position.y = -0.44;
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.048, 0.42, 12), churidarMat);
    shin.position.y = -0.21;
    shin.castShadow = true;

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.065, 0.24), juttiMat);
    foot.position.set(0, -0.455, 0.06);
    foot.castShadow = true;
    const footTip = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.075, 8), goldMat);
    footTip.rotation.x = Math.PI / 2 - 0.35;
    footTip.position.set(0, -0.455, 0.2);

    knee.add(shin, foot, footTip);
    hip.add(thigh, knee);
    return { hip, knee };
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  hips.add(leftLeg.hip, rightLeg.hip);

  // Torso & Sherwani Coat (smooth rounded shoulders via LatheGeometry)
  const torso = new THREE.Group();
  hips.add(torso);

  const upperProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.168, 0.0),
    new THREE.Vector2(0.188, 0.2),
    new THREE.Vector2(0.214, 0.42),
    new THREE.Vector2(0.195, 0.52),
    new THREE.Vector2(0.118, 0.575),
    new THREE.Vector2(0.068, 0.59),
    new THREE.Vector2(0.0, 0.59),
  ];
  const upperBody = new THREE.Mesh(new THREE.LatheGeometry(upperProfile, 24), sherwaniMat);
  upperBody.scale.set(1.16, 1, 0.74);
  upperBody.castShadow = true;
  torso.add(upperBody);

  // Flared knee-length sherwani skirt
  const coatSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.255, 0.58, 24), sherwaniMat);
  coatSkirt.scale.set(1.12, 1, 0.8);
  coatSkirt.position.y = -0.24;
  coatSkirt.castShadow = true;
  torso.add(coatSkirt);

  // Mandarin collar & gold placket buttons seated flush against chest contour
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.102, 0.068, 18), sherwaniMat);
  collar.position.y = 0.6;
  const collarTrim = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.0085, 8, 22), goldMat);
  collarTrim.rotation.x = Math.PI / 2;
  collarTrim.position.y = 0.632;
  torso.add(collar, collarTrim);

  const placket = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.54, 0.02), goldMat);
  placket.position.set(0, 0.27, 0.146);
  torso.add(placket);
  for (let i = 0; i < 6; i++) {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), goldMat);
    btn.position.set(0, 0.49 - i * 0.082, 0.158);
    torso.add(btn);
  }

  // Royal crimson & gold stole draped cleanly over rounded shoulders
  const stoleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.185, -0.18, 0.155),
    new THREE.Vector3(-0.2, 0.28, 0.145),
    new THREE.Vector3(-0.15, 0.56, 0.02),
    new THREE.Vector3(0.0, 0.57, -0.12),
    new THREE.Vector3(0.15, 0.56, 0.02),
    new THREE.Vector3(0.2, 0.28, 0.145),
    new THREE.Vector3(0.185, -0.18, 0.155),
  ]);
  const stoleGeo = new THREE.TubeGeometry(stoleCurve, 32, 0.044, 8, false);
  stoleGeo.scale(1.0, 1.0, 0.44);
  const stole = new THREE.Mesh(stoleGeo, stoleMat);
  stole.castShadow = true;
  torso.add(stole);

  // Arms with rounded shoulder & elbow joints (no flat caps!)
  const makeArm = (side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.228, 0.485, 0);
    const shBall = new THREE.Mesh(new THREE.SphereGeometry(0.064, 14, 12), sherwaniMat);
    shBall.castShadow = true;
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.047, 0.29, 14), sherwaniMat);
    upper.position.y = -0.145;
    upper.castShadow = true;

    const elbow = new THREE.Group();
    elbow.position.y = -0.29;
    const elBall = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), sherwaniMat);
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.038, 0.275, 14), sherwaniMat);
    fore.position.y = -0.138;
    fore.castShadow = true;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.0075, 8, 16), goldMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.262;

    const { hand } = buildArticulatedHand(skinMat, { isLeft: side < 0, detailed: side > 0 });
    hand.position.y = -0.276;

    elbow.add(elBall, fore, cuff, hand);
    shoulder.add(shBall, upper, elbow);
    return { shoulder, elbow, hand };
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  torso.add(leftArm.shoulder, rightArm.shoulder);

  // Neck & Head
  const neck = new THREE.Group();
  neck.position.y = 0.62;
  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.064, 0.1, 14), skinMat);
  neckMesh.position.y = 0.045;
  neck.add(neckMesh);
  torso.add(neck);

  const head = new THREE.Group();
  head.position.y = 0.165;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.112, 24, 20), skinMat);
  skull.scale.set(0.92, 1.08, 0.96);
  skull.castShadow = true;
  head.add(skull);

  // Ears
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), skinMat);
    ear.scale.set(0.55, 1.05, 0.72);
    ear.position.set(s * 0.104, 0.0, -0.006);
    head.add(ear);
  }

  // Side hair peek below turban
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.114, 16, 12, 0, Math.PI * 2, Math.PI * 0.25, Math.PI * 0.45), hairMat);
  hairBack.position.set(0, 0.01, -0.025);
  head.add(hairBack);

  // Face rig
  const face = buildFaceRig(skinMat, { isBride: false, hasBeard: true });
  head.add(face.group);

  // Royal Wrapped Ivory & Gold Turban (Safa) + Kalgi Brooch
  const turbanMat = new THREE.MeshStandardMaterial({
    map: sherwaniTex.map,
    color: 0xf4dfb4,
    roughness: 0.44,
    metalness: 0.18,
  });
  const turbanGroup = new THREE.Group();
  turbanGroup.position.set(0, 0.095, -0.005);

  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.132, 20, 14), turbanMat);
  crown.scale.set(1.04, 0.76, 1.08);
  crown.castShadow = true;
  turbanGroup.add(crown);

  for (let i = 0; i < 4; i++) {
    const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.118 + (i % 2) * 0.008, 0.032, 10, 24), i === 1 ? stoleMat : turbanMat);
    wrap.position.set(0, -0.015 + i * 0.022, 0.004);
    wrap.rotation.set(Math.PI / 2 + (i % 2 === 0 ? 0.16 : -0.16), 0, (i - 1.5) * 0.14);
    wrap.castShadow = true;
    turbanGroup.add(wrap);
  }

  // Jeweled Kalgi brooch + subtle plume
  const kalgi = new THREE.Mesh(new THREE.OctahedronGeometry(0.024, 0), goldMat);
  kalgi.scale.set(0.85, 1.4, 0.45);
  kalgi.position.set(-0.045, 0.055, 0.135);
  const gem = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), jewelMat);
  gem.position.set(-0.045, 0.055, 0.148);
  const plume = new THREE.Mesh(
    new THREE.ConeGeometry(0.016, 0.095, 7),
    new THREE.MeshStandardMaterial({ color: 0xfbf4e4, roughness: 0.68 })
  );
  plume.position.set(-0.05, 0.115, 0.13);
  plume.rotation.z = 0.25;
  turbanGroup.add(kalgi, gem, plume);

  head.add(turbanGroup);
  neck.add(head);

  // Subtle golden pearl necklace (mala) flush to chest
  const mala = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.0085, 8, 26), goldMat);
  mala.position.set(0, 0.48, 0.062);
  mala.rotation.x = 1.12;
  torso.add(mala);

  return {
    root,
    hips,
    torso,
    neck,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    face,
    morphMeshes: [],
    isGLB: false,
  };
}

/**
 * Placeholder Simran (Bride): Crimson-red & gold brocade lehenga, embroidered choli,
 * sheer draped dupatta, bridal jewellery (necklace, maang tikka, jhumkas, chooda),
 * jasmine gajra bun, and detailed 5-finger left hand with RingSocket.
 */
function buildBridePlaceholder() {
  const root = new THREE.Group();
  root.name = 'Simran_Placeholder';

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xcd946f, roughness: 0.52, metalness: 0.04 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x18100d, roughness: 0.48 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe3b142, roughness: 0.2, metalness: 0.94 });
  const pearlMat = new THREE.MeshStandardMaterial({ color: 0xfaf2e2, roughness: 0.24, metalness: 0.15 });
  const redBangleMat = new THREE.MeshStandardMaterial({ color: 0xa21822, roughness: 0.22, metalness: 0.35 });

  const lehengaTex = createSilkTexture({
    baseColor: '#9e1922',
    weaveColor: '#690e15',
    accentColor: '#e8bf55',
    withBorder: true,
    repeatX: 4,
    repeatY: 1,
  });
  const lehengaMat = new THREE.MeshStandardMaterial({
    map: lehengaTex.map,
    bumpMap: lehengaTex.bumpMap,
    bumpScale: 0.018,
    roughness: 0.44,
    metalness: 0.2,
    side: THREE.DoubleSide,
  });
  const dupattaMat = new THREE.MeshStandardMaterial({
    map: lehengaTex.map,
    color: 0xd9383c,
    roughness: 0.38,
    metalness: 0.22,
    transparent: true,
    opacity: 0.8,
    side: THREE.DoubleSide,
  });

  // Hips / Waist root (0.95m above ground)
  const hips = new THREE.Group();
  hips.position.y = 0.95;
  root.add(hips);

  // Pleated flared lehenga skirt via custom LatheGeometry + ripple pleats
  const skirtPoints = [
    new THREE.Vector2(0.14, 0.02),
    new THREE.Vector2(0.18, -0.12),
    new THREE.Vector2(0.28, -0.35),
    new THREE.Vector2(0.42, -0.64),
    new THREE.Vector2(0.54, -0.92),
    new THREE.Vector2(0.56, -0.94),
  ];
  const skirtGeo = new THREE.LatheGeometry(skirtPoints, 48);
  const sPos = skirtGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const x = sPos.getX(i);
    const y = sPos.getY(i);
    const z = sPos.getZ(i);
    const angle = Math.atan2(z, x);
    const flare = THREE.MathUtils.clamp(-y / 0.94, 0, 1);
    const pleat = 1 + Math.sin(angle * 16) * 0.045 * flare;
    sPos.setX(i, x * pleat);
    sPos.setZ(i, z * pleat);
  }
  skirtGeo.computeVertexNormals();
  const skirt = new THREE.Mesh(skirtGeo, lehengaMat);
  skirt.castShadow = true;
  skirt.receiveShadow = true;
  hips.add(skirt);

  // Gold embroidered waistband belt (kamarbandh)
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.146, 0.013, 10, 28), goldMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.025;
  hips.add(belt);

  // Torso & Fitted Choli (smooth rounded shoulders via LatheGeometry)
  const torso = new THREE.Group();
  hips.add(torso);

  // Brief bare midriff sliver above waistband for authentic lehenga silhouette
  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.126, 0.136, 0.14, 18), skinMat);
  waist.scale.set(1.06, 1, 0.78);
  waist.position.y = 0.095;
  torso.add(waist);

  const choliProfile = [
    new THREE.Vector2(0.0, 0.15),
    new THREE.Vector2(0.132, 0.15),
    new THREE.Vector2(0.152, 0.28),
    new THREE.Vector2(0.172, 0.39),
    new THREE.Vector2(0.156, 0.455),
    new THREE.Vector2(0.098, 0.49),
    new THREE.Vector2(0.056, 0.5),
    new THREE.Vector2(0.0, 0.5),
  ];
  const choli = new THREE.Mesh(new THREE.LatheGeometry(choliProfile, 24), lehengaMat);
  choli.scale.set(1.12, 1, 0.76);
  choli.castShadow = true;
  torso.add(choli);

  // Gold hem border on choli
  const choliHem = new THREE.Mesh(new THREE.TorusGeometry(0.138, 0.009, 8, 24), goldMat);
  choliHem.rotation.x = Math.PI / 2;
  choliHem.scale.set(1.08, 0.76, 1);
  choliHem.position.y = 0.155;
  torso.add(choliHem);

  // Layered bridal gold & kundan necklace seated flush on chest
  const choker = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.009, 8, 24), goldMat);
  choker.position.set(0, 0.51, 0.008);
  choker.rotation.x = 1.42;
  const raniHaar = new THREE.Mesh(new THREE.TorusGeometry(0.094, 0.007, 8, 26), goldMat);
  raniHaar.position.set(0, 0.45, 0.052);
  raniHaar.rotation.x = 0.85;
  const pendant = new THREE.Mesh(new THREE.OctahedronGeometry(0.017, 0), goldMat);
  pendant.position.set(0, 0.375, 0.128);
  torso.add(choker, raniHaar, pendant);

  // Draped sheer red-gold dupatta flowing from left shoulder across chest & down back
  const dupCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, -0.52, -0.18),
    new THREE.Vector3(-0.25, 0.04, -0.15),
    new THREE.Vector3(-0.14, 0.47, 0.03),
    new THREE.Vector3(0.0, 0.28, 0.155),
    new THREE.Vector3(0.22, 0.06, 0.13),
    new THREE.Vector3(0.32, -0.45, -0.02),
  ]);
  const dupGeo = new THREE.TubeGeometry(dupCurve, 34, 0.07, 8, false);
  dupGeo.scale(1.0, 1.0, 0.3);
  const dupatta = new THREE.Mesh(dupGeo, dupattaMat);
  dupatta.castShadow = true;
  torso.add(dupatta);

  // Bridal Arms with rounded shoulder & elbow spheres (Left arm has detailed 5-finger hand + RingSocket!)
  const makeArm = (side) => {
    const isLeft = side < 0;
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.192, 0.425, 0);

    const shBall = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), lehengaMat);
    shBall.castShadow = true;
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.043, 0.12, 14), lehengaMat);
    sleeve.position.y = -0.06;
    sleeve.castShadow = true;
    const sleeveTrim = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.0065, 8, 16), goldMat);
    sleeveTrim.rotation.x = Math.PI / 2;
    sleeveTrim.position.y = -0.118;

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.035, 0.145, 12), skinMat);
    upper.position.y = -0.19;

    const elbow = new THREE.Group();
    elbow.position.y = -0.262;
    const elBall = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 10), skinMat);
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.026, 0.245, 12), skinMat);
    fore.position.y = -0.122;
    fore.castShadow = true;

    // Stacked red & gold chooda bangles along forearm
    for (let b = 0; b < 6; b++) {
      const bangle = new THREE.Mesh(
        new THREE.TorusGeometry(0.029, 0.0044, 6, 16),
        b % 2 === 0 ? goldMat : redBangleMat
      );
      bangle.rotation.x = Math.PI / 2;
      bangle.position.y = -0.176 - b * 0.0112;
      elbow.add(bangle);
    }

    const handBuilt = buildArticulatedHand(skinMat, { isLeft, detailed: isLeft, isBride: true });
    handBuilt.hand.position.y = -0.248;

    elbow.add(elBall, fore, handBuilt.hand);
    shoulder.add(shBall, sleeve, sleeveTrim, upper, elbow);
    return { shoulder, elbow, hand: handBuilt.hand, ringSocket: handBuilt.ringSocket, ringFinger: handBuilt.ringFinger };
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  torso.add(leftArm.shoulder, rightArm.shoulder);

  // Neck & Head
  const neck = new THREE.Group();
  neck.position.y = 0.505;
  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.1, 14), skinMat);
  neckMesh.position.y = 0.045;
  neck.add(neckMesh);
  torso.add(neck);

  const head = new THREE.Group();
  head.position.y = 0.16;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.106, 24, 20), skinMat);
  skull.scale.set(0.92, 1.07, 0.96);
  skull.castShadow = true;
  head.add(skull);

  // Face rig
  const face = buildFaceRig(skinMat, { isBride: true, hasBeard: false });
  head.add(face.group);

  // Lustrous dark hair pulled back neatly (zero overlap across eyes!) + bridal bun + gajra
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.111, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
  hairCap.scale.set(0.95, 1.04, 1.01);
  hairCap.position.set(0, 0.016, -0.026);
  hairCap.rotation.x = -0.78;
  head.add(hairCap);

  // Subtle top parted crown hair
  const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.104, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.34), hairMat);
  hairTop.scale.set(0.94, 0.85, 0.96);
  hairTop.position.set(0, 0.036, -0.008);
  hairTop.rotation.x = -0.18;
  head.add(hairTop);

  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), hairMat);
  bun.position.set(0, 0.01, -0.112);
  head.add(bun);

  // Jasmine gajra blossom ring around the bun
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), pearlMat);
    petal.position.set(Math.cos(a) * 0.064, 0.01 + Math.sin(a) * 0.064, -0.09);
    head.add(petal);
  }

  // Soft red bridal veil edge resting cleanly over crown & bun behind maang tikka
  const veil = new THREE.Mesh(new THREE.SphereGeometry(0.12, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), dupattaMat);
  veil.scale.set(1.03, 0.96, 1.08);
  veil.position.set(0, 0.022, -0.032);
  veil.rotation.x = -0.72;
  head.add(veil);

  // Maang Tikka on center parting
  const tikkaChain = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.048, 0.005), goldMat);
  tikkaChain.position.set(0, 0.092, 0.092);
  tikkaChain.rotation.x = 0.6;
  const tikkaDrop = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 10), goldMat);
  tikkaDrop.scale.set(0.95, 1.1, 0.55);
  tikkaDrop.position.set(0, 0.076, 0.104);
  head.add(tikkaChain, tikkaDrop);

  // Dangling gold Jhumka earrings
  for (const s of [-1, 1]) {
    const jhumka = new THREE.Group();
    jhumka.position.set(s * 0.102, -0.022, 0.002);
    const bell = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.024, 10), goldMat);
    bell.position.y = -0.014;
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 8), pearlMat);
    drop.position.y = -0.028;
    jhumka.add(bell, drop);
    head.add(jhumka);
  }

  neck.add(head);

  return {
    root,
    hips,
    torso,
    neck,
    head,
    leftArm,
    rightArm,
    face,
    ringSocket: leftArm.ringSocket,
    ringFinger: leftArm.ringFinger,
    morphMeshes: [],
    isGLB: false,
  };
}

/**
 * Wraps a user-supplied rigged .glb avatar into the same interface as placeholders.
 */
async function tryLoadGLB(loader, fileName, targetHeight) {
  if (!fileName) return null;
  const url = `./models/${fileName}`;
  const gltf = await loader.loadAsync(url);
  const model = gltf.scene;
  model.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  const box = new THREE.Box3().setFromObject(model);
  const h = Math.max(box.max.y - box.min.y, 0.01);
  model.scale.setScalar(targetHeight / h);
  box.setFromObject(model);
  model.position.y -= box.min.y; // seat feet on y = 0

  const root = new THREE.Group();
  root.add(model);
  const morphMeshes = findMorphMeshes(model);
  const ringBone = findBone(model, RING_BONE_CANDIDATES);
  let ringSocket = null;
  if (ringBone) {
    ringSocket = new THREE.Group();
    ringSocket.name = 'RingSocket';
    ringBone.add(ringSocket);
  }

  return {
    root,
    model,
    animations: gltf.animations || [],
    morphMeshes,
    ringSocket,
    isGLB: true,
    face: {
      setExpression({ smileAmt = 0.5, blink = 0 } = {}) {
        setBlendShape(morphMeshes, ARKIT_SMILE_L, smileAmt);
        setBlendShape(morphMeshes, ARKIT_SMILE_R, smileAmt);
        setBlendShape(morphMeshes, ARKIT_SQUINT_L, smileAmt * 0.4);
        setBlendShape(morphMeshes, ARKIT_SQUINT_R, smileAmt * 0.4);
        setBlendShape(morphMeshes, ARKIT_BROW_UP, smileAmt * 0.25);
        setBlendShape(morphMeshes, ARKIT_BLINK_L, blink);
        setBlendShape(morphMeshes, ARKIT_BLINK_R, blink);
      },
    },
  };
}

/**
 * Loads groom & bride (from manifest.json GLBs if provided, otherwise styled placeholders)
 * and drives Scene I (0-25%) walk, turn, eye contact, and natural smiles.
 */
export async function createCharacters(scene, stageY = 0.54) {
  const group = new THREE.Group();
  group.name = 'WeddingCouple';
  scene.add(group);

  let manifest = { groom: null, bride: null, families: [] };
  try {
    const res = await fetch('./models/manifest.json', { cache: 'no-store' });
    if (res.ok) manifest = await res.json();
  } catch {
    // stay on placeholders silently
  }

  const loader = new GLTFLoader();
  const groom = (await tryLoadGLB(loader, manifest.groom, 1.78).catch(() => null)) || buildGroomPlaceholder();
  const bride = (await tryLoadGLB(loader, manifest.bride, 1.64).catch(() => null)) || buildBridePlaceholder();

  group.add(groom.root, bride.root);

  // Key spatial anchors
  const groomStart = new THREE.Vector3(0, 0.02, 5.25);
  const groomMeet = new THREE.Vector3(-0.46, stageY, 0.34);
  const brideSpot = new THREE.Vector3(0.46, stageY, 0.22);

  // Precompute ground-height ramp as Sumit walks onto the stepped mandap
  function groomFloorY(z) {
    if (z > 4.35) return 0.02;
    if (z > 3.45) return THREE.MathUtils.lerp(0.18, 0.02, (z - 3.45) / 0.9);
    if (z > 2.75) return THREE.MathUtils.lerp(stageY, 0.18, (z - 2.75) / 0.7);
    return stageY;
  }

  const worldRightHand = new THREE.Vector3();
  const worldLeftHand = new THREE.Vector3();

  return {
    group,
    groom,
    bride,
    manifest,
    groomMeet,
    brideSpot,
    getBrideRingSocket() {
      return bride.ringSocket;
    },
    getWorldPositions() {
      return {
        groomPos: groom.root.position.clone(),
        bridePos: bride.root.position.clone(),
        groomRightHand: groom.rightArm ? groom.rightArm.hand.getWorldPosition(worldRightHand) : groom.root.position.clone(),
        brideLeftHand: bride.leftArm ? bride.leftArm.hand.getWorldPosition(worldLeftHand) : bride.root.position.clone(),
      };
    },
    /**
     * Animates the couple smoothly across film timeline [0..1].
     * Phase 2 focuses on 0..0.25 (Walk, Turn, Smile, Eye Contact).
     */
    update(p, elapsed) {
      // Natural periodic blink (~every 3.6s)
      const blinkWave = (t, offset) => {
        const phase = (t + offset) % 3.8;
        if (phase > 3.62) return Math.sin(((phase - 3.62) / 0.18) * Math.PI);
        return 0;
      };
      const gBlink = blinkWave(elapsed, 0.3);
      const bBlink = blinkWave(elapsed, 1.9);

      // Walk progress: Sumit walks smoothly from 0% to 20% and settles facing Simran
      const walkT = THREE.MathUtils.clamp(p / 0.21, 0, 1);
      const walkEase = walkT * walkT * (3 - 2 * walkT); // smoothstep
      const gx = THREE.MathUtils.lerp(groomStart.x, groomMeet.x, walkEase);
      const gz = THREE.MathUtils.lerp(groomStart.z, groomMeet.z, walkEase);
      const gy = groomFloorY(gz);

      // Slight stride envelope that fades gently as he arrives
      const walkingAmt = walkT < 0.99 ? Math.sin(walkT * Math.PI) : 0;
      const stridePhase = walkT * Math.PI * 7.0;
      const stride = Math.sin(stridePhase) * walkingAmt;
      const bob = Math.abs(Math.sin(stridePhase)) * 0.032 * walkingAmt;

      groom.root.position.set(gx, gy + bob, gz);
      // Starts walking straight toward the mandap (yaw PI), turns smoothly right to face Simran
      const turnToBride = THREE.MathUtils.smoothstep(p, 0.16, 0.24);
      const facingBrideAngle = Math.atan2(brideSpot.x - groomMeet.x, brideSpot.z - groomMeet.z);
      groom.root.rotation.y = THREE.MathUtils.lerp(Math.PI, facingBrideAngle, turnToBride);

      // Simran starts angled toward the havan/arch, gracefully turns & smiles between 9% and 22%
      bride.root.position.copy(brideSpot);
      const brideTurn = THREE.MathUtils.smoothstep(p, 0.09, 0.22);
      const facingGroomAngle = Math.atan2(groomMeet.x - brideSpot.x, groomMeet.z - brideSpot.z);
      bride.root.rotation.y = THREE.MathUtils.lerp(-Math.PI * 0.72, facingGroomAngle, brideTurn);

      // Gentle alive breathing
      const breath = Math.sin(elapsed * 2.1) * 0.012;

      if (!groom.isGLB) {
        // Walking legs
        groom.leftLeg.hip.rotation.x = stride * 0.42;
        groom.rightLeg.hip.rotation.x = -stride * 0.42;
        groom.leftLeg.knee.rotation.x = Math.max(0, -stride * 0.46);
        groom.rightLeg.knee.rotation.x = Math.max(0, stride * 0.46);

        // Relaxed torso posture & counter-sway
        groom.torso.rotation.y = -stride * 0.08;
        groom.torso.rotation.x = 0.04 * walkingAmt + breath * 0.8;
        groom.head.rotation.y = THREE.MathUtils.lerp(0, -0.06, turnToBride);
        groom.head.rotation.x = -0.04 + Math.sin(elapsed * 1.4) * 0.018;

        // Arms swing during walk, then Sumit gently reaches forward (24%->45%), then joyful sway/wave (60%->100%)
        const gRingPose = THREE.MathUtils.smoothstep(p, 0.22, 0.30) * (1 - THREE.MathUtils.smoothstep(p, 0.46, 0.56));
        const gEaseBack = THREE.MathUtils.smoothstep(p, 0.39, 0.45);
        const gCelebrate = THREE.MathUtils.smoothstep(p, 0.62, 0.76);
        const sway = Math.sin(elapsed * 3.2) * 0.04 * gCelebrate;
        groom.torso.rotation.z = sway;
        groom.leftArm.shoulder.rotation.x = -stride * 0.26 - gCelebrate * 0.55;
        groom.leftArm.shoulder.rotation.z = 0.08 - gCelebrate * 0.35;
        groom.leftArm.elbow.rotation.x = -0.22 - Math.abs(stride) * 0.1 - gCelebrate * 0.3;
        groom.rightArm.shoulder.rotation.x = stride * 0.26 - turnToBride * 0.34 - gRingPose * (0.48 - gEaseBack * 0.12) - gCelebrate * (1.25 + Math.sin(elapsed * 5.2) * 0.18);
        groom.rightArm.elbow.rotation.x = -0.26 - turnToBride * 0.32 - gRingPose * 0.18 - gCelebrate * 0.35;
        groom.rightArm.shoulder.rotation.z = -0.08 - gRingPose * 0.08 + gCelebrate * 0.38;
      }

      if (!bride.isGLB) {
        bride.torso.rotation.x = breath;
        bride.torso.rotation.y = THREE.MathUtils.lerp(0, 0.05, brideTurn);
        // Head leads slightly before shoulders as she notices Sumit
        const headAnticipate = THREE.MathUtils.smoothstep(p, 0.07, 0.18);
        bride.head.rotation.y = THREE.MathUtils.lerp(0.28, 0.05, brideTurn) * headAnticipate;
        bride.head.rotation.x = -0.03 + Math.sin(elapsed * 1.6 + 1.0) * 0.02;

        // Graceful arms softly clasped near waist; transition smoothly into Ring Close-Up presentation (24%->45%)
        const handLift = THREE.MathUtils.smoothstep(p, 0.21, 0.29);
        const closeUpDrop = THREE.MathUtils.smoothstep(p, 0.46, 0.56);
        const ringPose = handLift * (1 - closeUpDrop);

        // Left hand lifts forward, dorsal side angled slightly toward camera & light so ring finger & diamond shine
        bride.leftArm.shoulder.rotation.set(
          THREE.MathUtils.lerp(-0.22, -0.78, ringPose),
          THREE.MathUtils.lerp(0.0, 0.18, ringPose),
          THREE.MathUtils.lerp(0.12, 0.06, ringPose)
        );
        bride.leftArm.elbow.rotation.set(
          THREE.MathUtils.lerp(-0.55, -0.45, ringPose),
          THREE.MathUtils.lerp(0.0, -0.35, ringPose),
          THREE.MathUtils.lerp(-0.18, 0.08, ringPose)
        );
        if (bride.leftArm.hand) {
          // Rotate wrist so fingers point gently forward-left & dorsal nails/diamond face outward-up
          bride.leftArm.hand.rotation.set(
            THREE.MathUtils.lerp(0.0, 0.42, ringPose),
            THREE.MathUtils.lerp(0.0, 0.28, ringPose),
            THREE.MathUtils.lerp(0.0, -0.18, ringPose)
          );
        }

        const bCelebrate = THREE.MathUtils.smoothstep(p, 0.62, 0.76);
        bride.torso.rotation.z = -Math.sin(elapsed * 3.2) * 0.035 * bCelebrate;
        bride.rightArm.shoulder.rotation.set(-0.25 - bCelebrate * (1.1 + Math.sin(elapsed * 5.0 + 0.8) * 0.16), 0.0, -0.14 - bCelebrate * 0.32);
        bride.rightArm.elbow.rotation.set(-0.62 - bCelebrate * 0.25, 0, 0.22);
      }

      // Warm growing smiles & eye contact
      const gSmile = 0.45 + THREE.MathUtils.smoothstep(p, 0.08, 0.22) * 0.52;
      const bSmile = 0.25 + THREE.MathUtils.smoothstep(p, 0.09, 0.21) * 0.72;
      groom.face.setExpression({ smileAmt: gSmile, blink: gBlink, lookYaw: 0.15, lookPitch: -0.05 });
      bride.face.setExpression({ smileAmt: bSmile, blink: bBlink, lookYaw: -0.15, lookPitch: 0.05 });
    },
  };
}
