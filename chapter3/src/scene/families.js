import * as THREE from 'three';

/**
 * Builds a stylized articulated festive wedding guest (either male kurta/sherwani + optional turban,
 * or female saree/lehenga + dupatta) for both families arriving in Scene IV (65%–100%).
 */
function buildGuest({
  outfitColor = '#2a6f68',
  accentColor = '#e2b64e',
  skinColor = '#c48c66',
  hairColor = '#1c130f',
  isFemale = false,
  hasTurban = false,
  heightScale = 1.0,
} = {}) {
  const root = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.56 });
  const outfitMat = new THREE.MeshStandardMaterial({ color: outfitColor, roughness: 0.52, metalness: 0.12 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.34, metalness: 0.65 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.72 });
  const trouserMat = new THREE.MeshStandardMaterial({ color: 0xeee2cc, roughness: 0.68 });

  const hips = new THREE.Group();
  hips.position.y = 0.9 * heightScale;
  hips.scale.setScalar(heightScale);
  root.add(hips);

  // Legs or flared skirt
  let leftLeg = null;
  let rightLeg = null;
  if (isFemale) {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.38, 0.88, 18), outfitMat);
    skirt.position.y = -0.44;
    skirt.castShadow = true;
    skirt.receiveShadow = true;
    const hem = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.015, 6, 22), accentMat);
    hem.rotation.x = Math.PI / 2;
    hem.position.y = -0.87;
    hips.add(skirt, hem);
  } else {
    const makeLeg = (s) => {
      const l = new THREE.Group();
      l.position.set(s * 0.095, 0, 0);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.048, 0.88, 10), trouserMat);
      leg.position.y = -0.44;
      leg.castShadow = true;
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.055, 0.2), new THREE.MeshStandardMaterial({ color: 0x611c20, roughness: 0.5 }));
      shoe.position.set(0, -0.875, 0.045);
      shoe.castShadow = true;
      l.add(leg, shoe);
      return l;
    };
    leftLeg = makeLeg(-1);
    rightLeg = makeLeg(1);
    hips.add(leftLeg, rightLeg);
  }

  // Torso
  const torso = new THREE.Group();
  hips.add(torso);

  const upperProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(isFemale ? 0.14 : 0.165, 0),
    new THREE.Vector2(isFemale ? 0.165 : 0.195, 0.38),
    new THREE.Vector2(isFemale ? 0.135 : 0.165, 0.5),
    new THREE.Vector2(0.075, 0.54),
    new THREE.Vector2(0, 0.54),
  ];
  const body = new THREE.Mesh(new THREE.LatheGeometry(upperProfile, 16), outfitMat);
  body.scale.set(1.08, 1, 0.74);
  body.castShadow = true;
  torso.add(body);

  if (!isFemale) {
    const kurtaHem = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.215, 0.42, 16), outfitMat);
    kurtaHem.scale.set(1.06, 1, 0.78);
    kurtaHem.position.y = -0.18;
    kurtaHem.castShadow = true;
    torso.add(kurtaHem);
  }

  // Festive sash / pallu diagonal drape
  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.024, 6, 20), accentMat);
  sash.position.set(0, 0.32, 0.02);
  sash.rotation.set(0.35, 0, isFemale ? 0.65 : -0.58);
  torso.add(sash);

  // Arms
  const makeArm = (s) => {
    const sh = new THREE.Group();
    sh.position.set(s * 0.2, 0.46, 0);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), outfitMat);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.036, 0.27, 8), isFemale ? skinMat : outfitMat);
    upper.position.y = -0.135;
    const el = new THREE.Group();
    el.position.y = -0.27;
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.028, 0.24, 8), isFemale ? skinMat : outfitMat);
    fore.position.y = -0.12;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), skinMat);
    hand.position.y = -0.25;
    el.add(fore, hand);
    sh.add(ball, upper, el);
    return { sh, el };
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  torso.add(leftArm.sh, rightArm.sh);

  // Head
  const head = new THREE.Group();
  head.position.y = 0.66;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.102, 14, 12), skinMat);
  skull.scale.set(0.92, 1.06, 0.95);
  skull.castShadow = true;
  head.add(skull);

  // Simple joyful smile & eyes
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1c120d });
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), eyeMat);
    e.position.set(s * 0.032, 0.018, 0.092);
    head.add(e);
  }
  const smileCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.022, -0.03, 0.092),
    new THREE.Vector3(0, -0.04, 0.098),
    new THREE.Vector3(0.022, -0.03, 0.092)
  );
  head.add(new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 8, 0.004, 6, false), new THREE.MeshBasicMaterial({ color: 0x8e2e32 })));

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.106, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
  hair.position.set(0, 0.014, -0.02);
  hair.rotation.x = -0.68;
  head.add(hair);

  if (hasTurban) {
    const turb = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.034, 8, 16), accentMat);
    turb.position.set(0, 0.088, 0);
    turb.rotation.x = Math.PI / 2;
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), outfitMat);
    crown.scale.set(1.02, 0.65, 1.04);
    crown.position.set(0, 0.095, -0.005);
    head.add(crown, turb);
  } else if (isFemale) {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), hairMat);
    bun.position.set(0, 0.0, -0.095);
    head.add(bun);
  }

  torso.add(head);

  return { root, hips, torso, head, leftArm, rightArm, leftLeg, rightLeg, baseHipY: 0.9 * heightScale };
}

/**
 * Both families arriving from the left & right scalloped courtyard arches (65%–100%),
 * clapping, dancing joyfully, and showering marigold & rose petals around the couple.
 */
export function createFamilies(scene, { liteMode = false } = {}) {
  const root = new THREE.Group();
  root.name = 'WeddingFamilies';
  scene.add(root);

  const specs = [
    // --- Groom's Family (left wing arch entrance) ---
    { start: [-7.8, -6.4], end: [-4.25, 1.85], delay: 0.0, role: 'dance', outfitColor: '#c97b28', accentColor: '#f2cf70', isFemale: false, hasTurban: true, heightScale: 1.02, hairColor: '#4e4844' },
    { start: [-8.3, -6.0], end: [-3.95, 3.05], delay: 0.02, role: 'clap', outfitColor: '#8d243a', accentColor: '#ecc05a', isFemale: true, heightScale: 0.92, hairColor: '#2d231f' },
    { start: [-7.5, -5.6], end: [-5.15, 0.95], delay: 0.035, role: 'dance', outfitColor: '#1f6a64', accentColor: '#e9c158', isFemale: false, hasTurban: false, heightScale: 1.0 },
    { start: [-8.0, -5.2], end: [-5.25, 2.75], delay: 0.045, role: 'shower', outfitColor: '#d45870', accentColor: '#f3cf6e', isFemale: true, heightScale: 0.95 },
    { start: [-8.6, -6.2], end: [-6.1, 1.8], delay: 0.06, role: 'clap', outfitColor: '#2f4578', accentColor: '#e8c46a', isFemale: false, hasTurban: true, heightScale: 0.98 },
    { start: [-8.4, -5.5], end: [-4.8, 3.85], delay: 0.07, role: 'dance', outfitColor: '#cf8e2e', accentColor: '#a62630', isFemale: true, heightScale: 0.91 },

    // --- Bride's Family (right wing arch entrance) ---
    { start: [7.8, -6.4], end: [4.25, 1.85], delay: 0.0, role: 'clap', outfitColor: '#264d73', accentColor: '#f0c762', isFemale: false, hasTurban: true, heightScale: 1.01, hairColor: '#4b4541' },
    { start: [8.3, -6.0], end: [3.95, 3.05], delay: 0.02, role: 'shower', outfitColor: '#b5235c', accentColor: '#f0c965', isFemale: true, heightScale: 0.93, hairColor: '#2a201c' },
    { start: [7.5, -5.6], end: [5.15, 0.95], delay: 0.035, role: 'dance', outfitColor: '#d97a26', accentColor: '#f2d37a', isFemale: false, hasTurban: false, heightScale: 0.99 },
    { start: [8.0, -5.2], end: [5.25, 2.75], delay: 0.045, role: 'dance', outfitColor: '#287a58', accentColor: '#f0c55c', isFemale: true, heightScale: 0.94 },
    { start: [8.6, -6.2], end: [6.1, 1.8], delay: 0.06, role: 'clap', outfitColor: '#7a2538', accentColor: '#edc162', isFemale: false, hasTurban: true, heightScale: 0.97 },
    { start: [8.4, -5.5], end: [4.8, 3.85], delay: 0.07, role: 'dance', outfitColor: '#c93a32', accentColor: '#f5d272', isFemale: true, heightScale: 0.92 },
  ];

  const members = specs.map((sp, i) => {
    const guest = buildGuest(sp);
    guest.root.position.set(sp.start[0], 0.02, sp.start[1]);
    root.add(guest.root);
    return { sp, guest, phase: i * 1.13 };
  });

  // --- Upward Petal-Shower Bursts tossed by the families around the couple ---
  const tossCount = liteMode ? 90 : 190;
  const tossGeo = new THREE.PlaneGeometry(0.09, 0.115);
  const tossMat = new THREE.MeshStandardMaterial({ roughness: 0.72, side: THREE.DoubleSide });
  const tossPetals = new THREE.InstancedMesh(tossGeo, tossMat, tossCount);
  const tossPalette = [
    new THREE.Color('#d62839'),
    new THREE.Color('#ff8e1a'),
    new THREE.Color('#ffc233'),
    new THREE.Color('#f4a2a8'),
  ];
  const tossData = [];
  for (let i = 0; i < tossCount; i++) {
    const fromLeft = i % 2 === 0;
    tossPetals.setColorAt(i, tossPalette[i % tossPalette.length]);
    tossData.push({
      originX: (fromLeft ? -1 : 1) * (3.1 + (i % 7) * 0.16),
      originZ: 0.8 + ((i * 37) % 100) / 100 * 2.2,
      targetX: (fromLeft ? -1 : 1) * (((i * 19) % 100) / 100 * 1.8 - 0.5),
      targetZ: 0.1 + ((i * 23) % 100) / 100 * 0.9,
      delay: ((i * 53) % 100) / 100,
      peak: 2.8 + ((i * 41) % 100) / 100 * 1.9,
    });
  }
  if (tossPetals.instanceColor) tossPetals.instanceColor.needsUpdate = true;
  root.add(tossPetals);

  const dummy = new THREE.Object3D();

  return {
    root,
    update(p, elapsed = 0) {
      const visible = p >= 0.62;
      root.visible = visible;
      if (!visible) return;

      const coupleCenter = new THREE.Vector3(0, 1.4, 0.28);

      for (const { sp, guest, phase } of members) {
        const localStart = 0.63 + sp.delay;
        const walkT = THREE.MathUtils.clamp((p - localStart) / 0.16, 0, 1);
        const ease = walkT * walkT * (3 - 2 * walkT);

        const x = THREE.MathUtils.lerp(sp.start[0], sp.end[0], ease);
        const z = THREE.MathUtils.lerp(sp.start[1], sp.end[1], ease);
        const walking = walkT > 0 && walkT < 0.98 ? Math.sin(walkT * Math.PI) : 0;
        const arrived = THREE.MathUtils.smoothstep(walkT, 0.82, 1.0);

        const stride = Math.sin(elapsed * 8.2 + phase) * walking;
        const danceBeat = Math.sin(elapsed * 6.4 + phase);
        const bounce = arrived * Math.abs(danceBeat) * (sp.role === 'dance' ? 0.08 : 0.032);

        guest.root.position.set(x, 0.02 + bounce, z);

        // Face walking direction first, then warmly turn toward the couple
        const walkYaw = Math.atan2(sp.end[0] - sp.start[0], sp.end[1] - sp.start[1]);
        const coupleYaw = Math.atan2(coupleCenter.x - x, coupleCenter.z - z);
        guest.root.rotation.y = THREE.MathUtils.lerp(walkYaw, coupleYaw, arrived);

        if (guest.leftLeg && guest.rightLeg) {
          guest.leftLeg.rotation.x = stride * 0.36;
          guest.rightLeg.rotation.x = -stride * 0.36;
        }

        if (arrived > 0.1) {
          guest.torso.rotation.z = sp.role === 'dance' ? danceBeat * 0.1 * arrived : danceBeat * 0.03 * arrived;
          guest.torso.rotation.y = sp.role === 'dance' ? Math.sin(elapsed * 3.2 + phase) * 0.25 * arrived : 0;

          if (sp.role === 'dance') {
            // Joyful bhangra / garba raised arms celebration
            const lift = 1.65 + Math.sin(elapsed * 6.4 + phase) * 0.38;
            guest.leftArm.sh.rotation.set(-lift, 0, -0.45);
            guest.rightArm.sh.rotation.set(-lift, 0, 0.45);
            guest.leftArm.el.rotation.set(-0.65, 0, 0);
            guest.rightArm.el.rotation.set(-0.65, 0, 0);
          } else if (sp.role === 'clap') {
            // Enthusiastic rhythmic clapping
            const clap = Math.abs(Math.sin(elapsed * 9.0 + phase));
            guest.leftArm.sh.rotation.set(-1.12, 0.22 + clap * 0.28, 0.1);
            guest.rightArm.sh.rotation.set(-1.12, -0.22 - clap * 0.28, -0.1);
            guest.leftArm.el.rotation.set(-0.85, 0, 0);
            guest.rightArm.el.rotation.set(-0.85, 0, 0);
          } else {
            // Showering petals upward toward the couple
            const toss = Math.sin(elapsed * 3.8 + phase) * 0.5 + 0.5;
            guest.leftArm.sh.rotation.set(-1.05 - toss * 0.85, 0.15, -0.25);
            guest.rightArm.sh.rotation.set(-1.05 - toss * 0.85, -0.15, 0.25);
            guest.leftArm.el.rotation.set(-0.4, 0, 0);
            guest.rightArm.el.rotation.set(-0.4, 0, 0);
          }
        } else {
          // Natural brisk walking arm swing
          guest.torso.rotation.z = 0;
          guest.torso.rotation.y = -stride * 0.08;
          guest.leftArm.sh.rotation.set(-stride * 0.3, 0, 0.08);
          guest.rightArm.sh.rotation.set(stride * 0.3, 0, -0.08);
          guest.leftArm.el.rotation.set(-0.25, 0, 0);
          guest.rightArm.el.rotation.set(-0.25, 0, 0);
        }
      }

      // --- Family Petal Toss Arcs ---
      const showerAmt = THREE.MathUtils.smoothstep(p, 0.72, 0.82);
      tossPetals.visible = showerAmt > 0.01;
      if (tossPetals.visible) {
        const age = Math.max(0, (p - 0.72) * 30);
        for (let i = 0; i < tossCount; i++) {
          const d = tossData[i];
          const t = ((age * 0.55 + d.delay) % 1.0);
          const x = THREE.MathUtils.lerp(d.originX, d.targetX, t);
          const z = THREE.MathUtils.lerp(d.originZ, d.targetZ, t);
          const y = 1.4 + Math.sin(t * Math.PI) * d.peak - t * 0.6;
          dummy.position.set(x, Math.max(0.15, y), z);
          dummy.rotation.set(t * 7 + i, t * 5, i * 0.6);
          dummy.scale.setScalar((0.75 + Math.sin(t * Math.PI) * 0.4) * showerAmt);
          dummy.updateMatrix();
          tossPetals.setMatrixAt(i, dummy.matrix);
        }
        tossPetals.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
