import * as THREE from 'three';
import {
  createMarbleTextures,
  createSandstoneTextures,
  createSilkTexture,
  createLotusMedallionTexture,
} from './textures.js';

/**
 * Creates a scalloped Mughal/Rajasthani arch shape with an inner cutout.
 */
function createScallopedArchGeometry(outerW, outerH, innerW, innerH, depth, scallops = 7) {
  const shape = new THREE.Shape();
  shape.moveTo(-outerW / 2, 0);
  shape.lineTo(outerW / 2, 0);
  shape.lineTo(outerW / 2, outerH);
  shape.lineTo(-outerW / 2, outerH);
  shape.closePath();

  const hole = new THREE.Path();
  const halfInner = innerW / 2;
  const springY = innerH * 0.54;

  hole.moveTo(-halfInner, 0);
  hole.lineTo(halfInner, 0);
  hole.lineTo(halfInner, springY);

  // Scalloped arch curve from right spring point to left spring point
  const archR = halfInner;
  const peakRise = innerH - springY;
  for (let i = 0; i < scallops; i++) {
    const t0 = i / scallops;
    const t1 = (i + 1) / scallops;
    const a0 = t0 * Math.PI;
    const a1 = t1 * Math.PI;
    const am = (a0 + a1) * 0.5;

    const ex = Math.cos(a1) * archR;
    const ey = springY + Math.sin(a1) * peakRise;
    // More pronounced inward cusp creates authentic Rajasthani scalloped silhouette
    const bulge = 1.16 + (i === Math.floor(scallops / 2) ? 0.08 : 0);
    const cx = Math.cos(am) * archR * bulge;
    const cy = springY + Math.sin(am) * peakRise * bulge;

    hole.quadraticCurveTo(cx, cy, ex, ey);
  }

  hole.lineTo(-halfInner, 0);
  shape.holes.push(hole);

  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.045,
    bevelThickness: 0.045,
    curveSegments: 16,
  });
}

/**
 * Generates an ornate courtyard mandap:
 * - Stepped veined marble floor & lotus medallion
 * - Carved 4-pillar mandap with scalloped arches, silk drapes & domed canopy
 * - Grand courtyard colonnade wall & scalloped entrance arch
 * - GPU-instanced marigold garlands (*genda phool*)
 * - Fluted clay diyas with animated flickering emissive flames
 * - GPU-instanced overhead catenary string lights
 * - Brass urli bowls with floating petals & low havan kund
 */
export function createMandap(scene, { liteMode = false } = {}) {
  const root = new THREE.Group();
  root.name = 'CourtyardMandap';
  scene.add(root);

  // --- Shared PBR Materials ---
  const marbleTex = createMarbleTextures({ repeat: 7, withInlay: true });
  const plinthTex = createMarbleTextures({ repeat: 2, withInlay: false });
  const stoneTex = createSandstoneTextures({ repeatX: 2, repeatY: 2 });
  const creamSilk = createSilkTexture({
    baseColor: '#f6ebd4',
    weaveColor: '#dec8a3',
    accentColor: '#d9a941',
    withBorder: true,
    repeatX: 2,
    repeatY: 1,
  });
  const crimsonSilk = createSilkTexture({
    baseColor: '#8d1920',
    weaveColor: '#5c0e13',
    accentColor: '#e4ba53',
    withBorder: true,
    repeatX: 2,
    repeatY: 1,
  });
  const medallionTex = createLotusMedallionTexture();

  const floorMat = new THREE.MeshStandardMaterial({
    map: marbleTex.map,
    roughnessMap: marbleTex.roughnessMap,
    bumpMap: marbleTex.bumpMap,
    bumpScale: 0.015,
    roughness: 0.46,
    metalness: 0.06,
    color: 0xe6d6be,
  });

  const plinthMat = new THREE.MeshStandardMaterial({
    map: plinthTex.map,
    roughnessMap: plinthTex.roughnessMap,
    roughness: 0.42,
    metalness: 0.05,
    color: 0xebdcca,
  });

  const sandstoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex.map,
    bumpMap: stoneTex.bumpMap,
    bumpScale: 0.04,
    roughness: 0.72,
    metalness: 0.05,
    color: 0xd9b389,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xdca93c,
    roughness: 0.24,
    metalness: 0.92,
  });

  const darkBrassMat = new THREE.MeshStandardMaterial({
    color: 0x9f7126,
    roughness: 0.34,
    metalness: 0.85,
  });

  const creamDrapeMat = new THREE.MeshStandardMaterial({
    map: creamSilk.map,
    bumpMap: creamSilk.bumpMap,
    bumpScale: 0.012,
    roughness: 0.56,
    metalness: 0.14,
    side: THREE.DoubleSide,
  });

  const crimsonDrapeMat = new THREE.MeshStandardMaterial({
    map: crimsonSilk.map,
    bumpMap: crimsonSilk.bumpMap,
    bumpScale: 0.015,
    roughness: 0.52,
    metalness: 0.18,
    side: THREE.DoubleSide,
  });

  const terracottaMat = new THREE.MeshStandardMaterial({
    color: 0x9c4e2e,
    roughness: 0.8,
    metalness: 0.04,
  });

  // --- 1. Courtyard Marble Floor & Distant Garden Horizon ---
  const courtyard = new THREE.Mesh(new THREE.PlaneGeometry(110, 110), floorMat);
  courtyard.rotation.x = -Math.PI / 2;
  courtyard.receiveShadow = true;
  root.add(courtyard);

  // Outer dusk garden ground beyond the colonnade so arches look out onto lush evening silhouettes
  const gardenMat = new THREE.MeshStandardMaterial({ color: 0x161210, roughness: 0.96, metalness: 0.0 });
  const outerGarden = new THREE.Mesh(new THREE.PlaneGeometry(140, 42), gardenMat);
  outerGarden.rotation.x = -Math.PI / 2;
  outerGarden.position.set(0, 0.015, -30);
  root.add(outerGarden);

  const treeTrunkMat = new THREE.MeshStandardMaterial({ color: 0x241712, roughness: 0.9 });
  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x1a2618, roughness: 0.92 });
  const backTrees = [
    [-11.5, -14.5, 1.35], [-7.2, -16.2, 1.1], [-2.5, -18.5, 1.45],
    [2.8, -17.5, 1.2], [7.8, -15.8, 1.4], [12.0, -14.2, 1.25],
    [-14.5, -11.0, 1.15], [14.8, -10.5, 1.2],
  ];
  for (const [tx, tz, sc] of backTrees) {
    const tGroup = new THREE.Group();
    tGroup.position.set(tx, 0, tz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * sc, 0.28 * sc, 3.6 * sc, 7), treeTrunkMat);
    trunk.position.y = 1.8 * sc;
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(2.1 * sc, 1), foliageMat);
    crown.scale.set(1.2, 0.92, 1.0);
    crown.position.y = 4.3 * sc;
    tGroup.add(trunk, crown);
    root.add(tGroup);
  }

  // Low garden boundary wall far behind the arches
  const farWall = new THREE.Mesh(new THREE.BoxGeometry(64, 2.2, 0.8), sandstoneMat);
  farWall.position.set(0, 1.1, -22);
  root.add(farWall);

  // Subtle decorative carpet runner leading from the front aisle to the mandap steps
  const runnerMat = new THREE.MeshStandardMaterial({
    map: crimsonSilk.map,
    bumpMap: crimsonSilk.bumpMap,
    bumpScale: 0.02,
    roughness: 0.82,
    metalness: 0.08,
    color: 0x9c2024,
  });
  const runner = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.025, 11.5), runnerMat);
  runner.position.set(0, 0.012, 8.2);
  runner.receiveShadow = true;
  root.add(runner);

  // Gold edge strips on the runner
  for (const s of [-1, 1]) {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.03, 11.5), goldMat);
    trim.position.set(s * 1.24, 0.015, 8.2);
    trim.receiveShadow = true;
    root.add(trim);
  }

  // --- 2. Stepped Mandap Plinth (y top = 0.52) ---
  const plinthGroup = new THREE.Group();
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.24, 6.8), plinthMat);
  step1.position.y = 0.12;
  step1.castShadow = true;
  step1.receiveShadow = true;

  const step1Trim = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.045, 6.9), goldMat);
  step1Trim.position.y = 0.245;

  const step2 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.28, 5.6), plinthMat);
  step2.position.y = 0.38;
  step2.castShadow = true;
  step2.receiveShadow = true;

  const step2Trim = new THREE.Mesh(new THREE.BoxGeometry(5.7, 0.05, 5.7), goldMat);
  step2Trim.position.y = 0.515;

  // Front entry step
  const entryStep = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.16, 0.9), plinthMat);
  entryStep.position.set(0, 0.08, 3.85);
  entryStep.castShadow = true;
  entryStep.receiveShadow = true;

  // Inlaid Lotus Medallion on center of the mandap stage
  const medallion = new THREE.Mesh(
    new THREE.CircleGeometry(2.15, 64),
    new THREE.MeshStandardMaterial({
      map: medallionTex,
      roughness: 0.32,
      metalness: 0.18,
    })
  );
  medallion.rotation.x = -Math.PI / 2;
  medallion.position.y = 0.545;
  medallion.receiveShadow = true;

  plinthGroup.add(step1, step1Trim, step2, step2Trim, entryStep, medallion);
  root.add(plinthGroup);

  const stageY = 0.54;

  // --- 3. Four Carved Mandap Pillars ---
  const pillarSpan = 2.18;
  const pillarHeight = 3.9;
  const pillarCorners = [
    [-pillarSpan, -pillarSpan],
    [pillarSpan, -pillarSpan],
    [-pillarSpan, pillarSpan],
    [pillarSpan, pillarSpan],
  ];

  const createPillar = () => {
    const g = new THREE.Group();

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.42, 8), sandstoneMat);
    base.position.y = 0.21;
    base.castShadow = true;
    base.receiveShadow = true;

    const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.045, 10, 20), goldMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.44;

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.23, pillarHeight - 1.15, 14), sandstoneMat);
    shaft.position.y = 0.42 + (pillarHeight - 1.15) / 2;
    shaft.castShadow = true;
    shaft.receiveShadow = true;

    // Gold decorative collar bands along the shaft
    for (const h of [1.1, 2.05, 3.05]) {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.032, 8, 20), goldMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = h;
      g.add(collar);
    }

    // Lotus capital
    const capital = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.19, 0.38, 12), sandstoneMat);
    capital.position.y = pillarHeight - 0.52;
    capital.castShadow = true;

    const abacus = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.18, 0.68), goldMat);
    abacus.position.y = pillarHeight - 0.24;
    abacus.castShadow = true;

    g.add(base, baseRing, shaft, capital, abacus);
    return g;
  };

  for (const [px, pz] of pillarCorners) {
    const p = createPillar();
    p.position.set(px, stageY, pz);
    root.add(p);
  }

  // --- 4. Mandap Entablature, Draped Canopy & Domed Chhatri ---
  const beamY = stageY + pillarHeight - 0.08;
  const beamMat = sandstoneMat;

  const sidePairs = [
    { start: [-pillarSpan, pillarSpan], end: [pillarSpan, pillarSpan] },   // front
    { start: [-pillarSpan, -pillarSpan], end: [pillarSpan, -pillarSpan] }, // back
    { start: [-pillarSpan, -pillarSpan], end: [-pillarSpan, pillarSpan] }, // left
    { start: [pillarSpan, -pillarSpan], end: [pillarSpan, pillarSpan] },   // right
  ];

  // Top frieze frame + gold cornice trim
  const friezeGeo = new THREE.BoxGeometry(pillarSpan * 2 + 0.62, 0.34, 0.42);
  const corniceGeo = new THREE.BoxGeometry(pillarSpan * 2 + 0.88, 0.1, 0.58);
  sidePairs.forEach((side, idx) => {
    const isZ = idx >= 2;
    const beam = new THREE.Mesh(friezeGeo, beamMat);
    const cornice = new THREE.Mesh(corniceGeo, goldMat);
    const mx = (side.start[0] + side.end[0]) * 0.5;
    const mz = (side.start[1] + side.end[1]) * 0.5;
    beam.position.set(mx, beamY + 0.12, mz);
    cornice.position.set(mx, beamY + 0.34, mz);
    if (isZ) {
      beam.rotation.y = Math.PI / 2;
      cornice.rotation.y = Math.PI / 2;
    }
    beam.castShadow = true;
    cornice.castShadow = true;
    root.add(beam, cornice);
  });

  // Flowing silk valance swags along all 4 sides
  const createSwag = (x0, z0, x1, z1, drop, mat) => {
    const midX = (x0 + x1) * 0.5;
    const midZ = (z0 + z1) * 0.5;
    const len = Math.hypot(x1 - x0, z1 - z0);
    const segsU = 22;
    const segsV = 8;
    const geo = new THREE.PlaneGeometry(len, 1, segsU, segsV);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const u = (pos.getX(i) / len) + 0.5; // 0..1 across span
      const v = 0.5 - pos.getY(i);         // 0 at top, 1 at bottom edge
      const sag = Math.sin(u * Math.PI) * drop;
      const pleat = Math.sin(u * Math.PI * 10) * 0.045 * v;
      pos.setY(i, -v * (0.34 + sag));
      pos.setZ(i, pleat + Math.sin(v * Math.PI) * 0.08);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(midX, beamY + 0.02, midZ);
    mesh.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    mesh.castShadow = true;
    return mesh;
  };

  root.add(createSwag(-pillarSpan, pillarSpan + 0.16, pillarSpan, pillarSpan + 0.16, 0.58, crimsonDrapeMat));
  root.add(createSwag(-pillarSpan, -pillarSpan - 0.16, pillarSpan, -pillarSpan - 0.16, 0.58, crimsonDrapeMat));
  root.add(createSwag(-pillarSpan - 0.16, -pillarSpan, -pillarSpan - 0.16, pillarSpan, 0.55, creamDrapeMat));
  root.add(createSwag(pillarSpan + 0.16, -pillarSpan, pillarSpan + 0.16, pillarSpan, 0.55, creamDrapeMat));

  // Corner vertical silk drapes wrapping softly inside each pillar
  for (const [px, pz] of pillarCorners) {
    const sx = Math.sign(px);
    const sz = Math.sign(pz);
    const curtainGeo = new THREE.CylinderGeometry(0.14, 0.34, pillarHeight - 0.25, 10, 10, true, 0, Math.PI * 1.15);
    const curtainPos = curtainGeo.attributes.position;
    for (let i = 0; i < curtainPos.count; i++) {
      const yNorm = (curtainPos.getY(i) + (pillarHeight - 0.25) / 2) / (pillarHeight - 0.25);
      // Graceful tie-back waist around mid height
      const waist = 1.0 - Math.sin(yNorm * Math.PI) * 0.24;
      curtainPos.setX(i, curtainPos.getX(i) * waist);
      curtainPos.setZ(i, curtainPos.getZ(i) * waist);
    }
    curtainGeo.computeVertexNormals();
    const curtain = new THREE.Mesh(curtainGeo, sx * sz > 0 ? creamDrapeMat : crimsonDrapeMat);
    curtain.position.set(px - sx * 0.14, stageY + pillarHeight * 0.5, pz - sz * 0.14);
    curtain.rotation.y = Math.atan2(-sx, -sz);
    curtain.castShadow = true;
    root.add(curtain);

    // Golden tie-back tassel band
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 8, 16), goldMat);
    tie.rotation.x = Math.PI / 2;
    tie.position.set(px - sx * 0.14, stageY + 1.65, pz - sz * 0.14);
    root.add(tie);
  }

  // Tiered scalloped pyramid canopy roof with onion-inspired golden dome & kalash finial
  const roofBase = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.22, 5.1), crimsonDrapeMat);
  roofBase.position.y = beamY + 0.48;
  roofBase.castShadow = true;
  root.add(roofBase);

  const upperTier = new THREE.Mesh(new THREE.CylinderGeometry(1.72, 3.15, 0.92, 4), creamDrapeMat);
  upperTier.rotation.y = Math.PI / 4;
  upperTier.position.y = beamY + 1.04;
  upperTier.castShadow = true;
  root.add(upperTier);

  const domePoints = [
    new THREE.Vector2(0.01, 1.55),
    new THREE.Vector2(0.18, 1.32),
    new THREE.Vector2(0.55, 1.15),
    new THREE.Vector2(1.12, 0.85),
    new THREE.Vector2(1.36, 0.45),
    new THREE.Vector2(1.22, 0.1),
    new THREE.Vector2(1.3, 0.0),
  ];
  const dome = new THREE.Mesh(new THREE.LatheGeometry(domePoints, 28), sandstoneMat);
  dome.position.y = beamY + 1.48;
  dome.castShadow = true;
  root.add(dome);

  // Golden kalash spire
  const kalashPoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.2, 0.08),
    new THREE.Vector2(0.12, 0.2),
    new THREE.Vector2(0.18, 0.34),
    new THREE.Vector2(0.08, 0.48),
    new THREE.Vector2(0.02, 0.78),
  ];
  const kalash = new THREE.Mesh(new THREE.LatheGeometry(kalashPoints, 18), goldMat);
  kalash.position.y = beamY + 2.95;
  root.add(kalash);

  // --- 5. Grand Courtyard Scalloped Arch & Colonnade Wall ---
  const backdropGroup = new THREE.Group();
  backdropGroup.position.set(0, 0, -7.8);

  const heroArchGeo = createScallopedArchGeometry(10.8, 7.6, 5.8, 5.5, 0.85, 7);
  const heroArch = new THREE.Mesh(heroArchGeo, sandstoneMat);
  heroArch.position.z = -0.42;
  heroArch.castShadow = true;
  heroArch.receiveShadow = true;
  backdropGroup.add(heroArch);

  // Architectural pilasters, gold dado bands & warm glowing wall niches on the hero arch
  for (const sx of [-1, 1]) {
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.62, 7.6, 1.12), sandstoneMat);
    pilaster.position.set(sx * 4.55, 3.8, 0.02);
    pilaster.castShadow = true;
    backdropGroup.add(pilaster);

    const pBand = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 1.24), goldMat);
    pBand.position.set(sx * 4.55, 1.6, 0.02);
    const pBandTop = pBand.clone();
    pBandTop.position.y = 5.4;
    backdropGroup.add(pBand, pBandTop);

    // Recessed warm backlit decorative niche inside each pier
    const nicheFrame = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.75, 0.12), goldMat);
    nicheFrame.position.set(sx * 3.72, 2.65, 0.44);
    const nicheGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.84, 1.45),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.45, 0.88, 0.34), toneMapped: false })
    );
    nicheGlow.position.set(sx * 3.72, 2.65, 0.52);
    backdropGroup.add(nicheFrame, nicheGlow);
  }

  // Gold dado strip along the arch facade top & lower base
  const archBaseTrim = new THREE.Mesh(new THREE.BoxGeometry(11.1, 0.18, 1.05), goldMat);
  archBaseTrim.position.set(0, 0.09, 0.02);
  backdropGroup.add(archBaseTrim);

  // Gold cresting cornice & central finial atop hero arch
  const archCornice = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.22, 1.16), goldMat);
  archCornice.position.y = 7.72;
  backdropGroup.add(archCornice);

  const archFinial = new THREE.Mesh(new THREE.LatheGeometry(kalashPoints, 16), goldMat);
  archFinial.scale.setScalar(1.35);
  archFinial.position.y = 7.8;
  backdropGroup.add(archFinial);

  // Flanking side arches (where both families enter in Phase 5!)
  const sideArchGeo = createScallopedArchGeometry(5.6, 5.8, 3.1, 4.1, 0.72, 5);
  for (const s of [-1, 1]) {
    const sArch = new THREE.Mesh(sideArchGeo, sandstoneMat);
    sArch.position.set(s * 8.15, 0, 0.15);
    sArch.rotation.y = -s * 0.22;
    sArch.castShadow = true;
    sArch.receiveShadow = true;
    backdropGroup.add(sArch);

    const sCap = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.16, 0.96), goldMat);
    sCap.position.set(s * 8.15, 5.88, 0.15);
    sCap.rotation.y = -s * 0.22;
    backdropGroup.add(sCap);

    // Small decorative chhatri dome on each wing
    const wingDome = new THREE.Mesh(new THREE.LatheGeometry(domePoints, 20), sandstoneMat);
    wingDome.scale.setScalar(0.68);
    wingDome.position.set(s * 8.15, 5.95, 0.48);
    backdropGroup.add(wingDome);
  }

  root.add(backdropGroup);

  // Side low courtyard parapet walls framing the space
  const wallGeo = new THREE.BoxGeometry(0.65, 1.35, 18);
  const wallCapGeo = new THREE.BoxGeometry(0.84, 0.14, 18.2);
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(wallGeo, sandstoneMat);
    w.position.set(s * 10.6, 0.675, 2.2);
    w.castShadow = true;
    w.receiveShadow = true;
    const cap = new THREE.Mesh(wallCapGeo, goldMat);
    cap.position.set(s * 10.6, 1.4, 2.2);
    root.add(w, cap);
  }

  // --- 6. GPU-Instanced Marigold Garlands (*genda phool*) ---
  const garlandTransforms = [];
  const garlandColors = [];
  const marigoldPalette = [
    new THREE.Color('#ff8c12'), // vibrant marigold
    new THREE.Color('#ff6b08'), // deep saffron orange
    new THREE.Color('#ffb824'), // warm turmeric yellow
    new THREE.Color('#ff9d1a'), // classic genda orange
    new THREE.Color('#fff1d6'), // jasmine tip accent
  ];

  const pushCatenaryGarland = (p0, p1, sag, spacing = 0.145, scaleBase = 0.088, jasmineEvery = 0) => {
    const dist = p0.distanceTo(p1);
    const count = Math.max(4, Math.floor(dist / spacing));
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const pos = new THREE.Vector3().lerpVectors(p0, p1, t);
      pos.y -= Math.sin(t * Math.PI) * sag;
      // Subtle organic wobble
      const jx = (Math.sin(i * 12.7) * 0.018);
      const jz = (Math.cos(i * 9.3) * 0.018);
      pos.x += jx;
      pos.z += jz;

      const s = scaleBase * (0.86 + (Math.sin(i * 5.1) * 0.5 + 0.5) * 0.28);
      const m = new THREE.Matrix4().compose(
        pos,
        new THREE.Quaternion().setFromEuler(new THREE.Euler(i * 0.6, i * 0.9, i * 0.3)),
        new THREE.Vector3(s, s * 0.92, s)
      );
      garlandTransforms.push(m);
      const isJasmine = jasmineEvery > 0 && i % jasmineEvery === 0;
      const col = isJasmine
        ? marigoldPalette[4]
        : marigoldPalette[(i + Math.floor(dist)) % 4];
      garlandColors.push(col);
    }
  };

  // Multi-swag marigold torans on all 4 sides of the mandap (denser & velvety)
  const topY = beamY + 0.04;
  const mandapSpans = [
    [new THREE.Vector3(-pillarSpan, topY, pillarSpan + 0.24), new THREE.Vector3(pillarSpan, topY, pillarSpan + 0.24)],
    [new THREE.Vector3(-pillarSpan, topY, -pillarSpan - 0.24), new THREE.Vector3(pillarSpan, topY, -pillarSpan - 0.24)],
    [new THREE.Vector3(-pillarSpan - 0.24, topY, -pillarSpan), new THREE.Vector3(-pillarSpan - 0.24, topY, pillarSpan)],
    [new THREE.Vector3(pillarSpan + 0.24, topY, -pillarSpan), new THREE.Vector3(pillarSpan + 0.24, topY, pillarSpan)],
  ];
  for (const [a, b] of mandapSpans) {
    const mid = new THREE.Vector3().lerpVectors(a, b, 0.5);
    pushCatenaryGarland(a, mid, 0.48, 0.092, 0.072, 9);
    pushCatenaryGarland(mid, b, 0.48, 0.092, 0.072, 9);
    pushCatenaryGarland(a, b, 0.86, 0.105, 0.062, 7);
  }

  // Vertical hanging marigold strands (ladi) framing the mandap corners & backdrop arch
  const addVerticalStrand = (x, z, yTop, yBottom, spacing = 0.098, scale = 0.056) => {
    pushCatenaryGarland(
      new THREE.Vector3(x, yTop, z),
      new THREE.Vector3(x, yBottom, z),
      0,
      spacing,
      scale,
      8
    );
  };

  for (const [px, pz] of pillarCorners) {
    for (let k = -1; k <= 1; k += 2) {
      addVerticalStrand(px + k * 0.34, pz + Math.sign(pz) * 0.22, topY - 0.05, stageY + 1.05 + (k > 0 ? 0.38 : 0), 0.1, 0.056);
    }
  }

  // Delicate marigold curtain strands behind the hero arch
  const archStrandCount = liteMode ? 11 : 17;
  for (let i = 0; i < archStrandCount; i++) {
    const u = i / (archStrandCount - 1);
    const x = THREE.MathUtils.lerp(-2.55, 2.55, u);
    const archCurveY = 4.95 - Math.abs(u - 0.5) * 1.15;
    const dropLen = 1.1 + Math.sin(u * Math.PI) * 0.85;
    addVerticalStrand(x, -7.22, archCurveY, archCurveY - dropLen, 0.108, 0.054);
  }

  // Marigold festoon curving across the top of the hero arch
  pushCatenaryGarland(new THREE.Vector3(-4.8, 6.2, -7.2), new THREE.Vector3(0, 5.8, -7.2), 0.55, 0.115, 0.072, 8);
  pushCatenaryGarland(new THREE.Vector3(0, 5.8, -7.2), new THREE.Vector3(4.8, 6.2, -7.2), 0.55, 0.115, 0.072, 8);

  const blossomGeo = new THREE.IcosahedronGeometry(1, 2);
  // Subtle ruffled displacement for marigold texture
  const bPos = blossomGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const vx = bPos.getX(i);
    const vy = bPos.getY(i);
    const vz = bPos.getZ(i);
    const ruffle = 0.88 + 0.24 * Math.abs(Math.sin(vx * 5 + vy * 7 + vz * 4));
    bPos.setXYZ(i, vx * ruffle, vy * ruffle, vz * ruffle);
  }
  blossomGeo.computeVertexNormals();

  const blossomMat = new THREE.MeshStandardMaterial({
    roughness: 0.78,
    metalness: 0.04,
  });

  const garlandMesh = new THREE.InstancedMesh(blossomGeo, blossomMat, garlandTransforms.length);
  garlandTransforms.forEach((m, i) => {
    garlandMesh.setMatrixAt(i, m);
    garlandMesh.setColorAt(i, garlandColors[i]);
  });
  garlandMesh.instanceMatrix.needsUpdate = true;
  if (garlandMesh.instanceColor) garlandMesh.instanceColor.needsUpdate = true;
  garlandMesh.castShadow = !liteMode;
  garlandMesh.receiveShadow = true;
  root.add(garlandMesh);

  // --- 7. Fluted Clay Diyas with Flickering HDR Emissive Flames ---
  const diyaPositions = [];
  // Encircle the lower mandap plinth
  const edgeOffset = 3.2;
  for (let i = -3; i <= 3; i++) {
    const t = i * 0.92;
    if (Math.abs(t) > 1.2) diyaPositions.push([t, 0.265, edgeOffset]); // leave front step clear
    diyaPositions.push([t, 0.265, -edgeOffset]);
    diyaPositions.push([-edgeOffset, 0.265, t]);
    diyaPositions.push([edgeOffset, 0.265, t]);
  }
  // Aisle diyas flanking the crimson runner
  for (let z = 4.5; z <= 11.5; z += 1.4) {
    diyaPositions.push([-1.58, 0.015, z]);
    diyaPositions.push([1.58, 0.015, z]);
  }
  // Corner diyas on the upper mandap stage
  for (const [px, pz] of pillarCorners) {
    diyaPositions.push([px - Math.sign(px) * 0.45, stageY + 0.01, pz - Math.sign(pz) * 0.45]);
  }

  const diyaBowlGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.065, 0.0),
    new THREE.Vector2(0.11, 0.045),
    new THREE.Vector2(0.098, 0.055),
    new THREE.Vector2(0.062, 0.02),
    new THREE.Vector2(0.0, 0.02),
  ], 14);
  const diyaOilGeo = new THREE.CircleGeometry(0.072, 12);
  diyaOilGeo.rotateX(-Math.PI / 2);

  const diyaBowls = new THREE.InstancedMesh(diyaBowlGeo, terracottaMat, diyaPositions.length);
  const diyaOil = new THREE.InstancedMesh(
    diyaOilGeo,
    new THREE.MeshStandardMaterial({ color: 0x3b220c, roughness: 0.14, metalness: 0.2 }),
    diyaPositions.length
  );

  // Flame geometry (teardrop)
  const flameGeo = new THREE.ConeGeometry(0.024, 0.095, 8);
  flameGeo.translate(0, 0.048, 0);
  const flameMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(2.2, 1.35, 0.36), // HDR emissive intensity for selective bloom
    toneMapped: false,
  });
  const flameHaloGeo = new THREE.SphereGeometry(0.07, 8, 8);
  const flameHaloMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.2, 0.58, 0.14),
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });

  const flames = new THREE.InstancedMesh(flameGeo, flameMat, diyaPositions.length);
  const flameHalos = new THREE.InstancedMesh(flameHaloGeo, flameHaloMat, diyaPositions.length);

  const dummy = new THREE.Object3D();
  diyaPositions.forEach(([x, y, z], i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, i * 1.1, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    diyaBowls.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, y + 0.032, z);
    dummy.updateMatrix();
    diyaOil.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, y + 0.035, z);
    dummy.updateMatrix();
    flames.setMatrixAt(i, dummy.matrix);
    flameHalos.setMatrixAt(i, dummy.matrix);
  });
  diyaBowls.instanceMatrix.needsUpdate = true;
  diyaOil.instanceMatrix.needsUpdate = true;
  flames.instanceMatrix.needsUpdate = true;
  flameHalos.instanceMatrix.needsUpdate = true;
  root.add(diyaBowls, diyaOil, flames, flameHalos);

  // --- 8. Low Brass Havan Kund (back edge of mandap) ---
  const havan = new THREE.Group();
  havan.position.set(0, stageY, -1.55);
  const hBase = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.09, 0.76), darkBrassMat);
  hBase.position.y = 0.045;
  const hRim = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.62), goldMat);
  hRim.position.y = 0.14;
  const hEmber = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.46),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.9, 0.25), toneMapped: false })
  );
  hEmber.rotation.x = -Math.PI / 2;
  hEmber.position.y = 0.215;

  const hFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.14, 0.34, 9),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.35, 0.35), toneMapped: false, transparent: true, opacity: 0.9 })
  );
  hFlame.position.y = 0.36;
  havan.add(hBase, hRim, hEmber, hFlame);
  root.add(havan);

  // --- 9. Brass Urli Bowls Flanking Front Entrance ---
  const urliGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.24, 0.02),
    new THREE.Vector2(0.42, 0.14),
    new THREE.Vector2(0.46, 0.24),
    new THREE.Vector2(0.42, 0.26),
    new THREE.Vector2(0.36, 0.16),
    new THREE.Vector2(0, 0.12),
  ], 24);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x3b2a22,
    roughness: 0.06,
    metalness: 0.4,
  });

  for (const s of [-1, 1]) {
    const urliGroup = new THREE.Group();
    urliGroup.position.set(s * 2.55, 0, 4.15);

    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.28, 12), sandstoneMat);
    ped.position.y = 0.14;
    ped.castShadow = true;
    ped.receiveShadow = true;

    const bowl = new THREE.Mesh(urliGeo, goldMat);
    bowl.position.y = 0.28;
    bowl.castShadow = true;

    const water = new THREE.Mesh(new THREE.CircleGeometry(0.39, 20), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.47;

    urliGroup.add(ped, bowl, water);

    // Floating marigold blossoms
    for (let f = 0; f < 7; f++) {
      const a = (f / 7) * Math.PI * 2;
      const r = f === 0 ? 0 : 0.19 + (f % 2) * 0.06;
      const fl = new THREE.Mesh(
        blossomGeo,
        new THREE.MeshStandardMaterial({ color: f % 2 === 0 ? 0xff9314 : 0xffbe2e, roughness: 0.72 })
      );
      fl.scale.set(0.055, 0.036, 0.055);
      fl.position.set(Math.cos(a) * r, 0.49, Math.sin(a) * r);
      urliGroup.add(fl);
    }
    root.add(urliGroup);
  }

  // --- 10. Courtyard Lamp Posts & GPU-Instanced Overhead String Lights ---
  const postPositions = [
    [-7.4, 5.2], [7.4, 5.2],
    [-8.2, -1.6], [8.2, -1.6],
    [-6.6, 10.2], [6.6, 10.2],
  ];
  const postMat = new THREE.MeshStandardMaterial({ color: 0x2d2118, roughness: 0.42, metalness: 0.85 });
  const lanternGlassMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.48, 0.58), toneMapped: false });

  const postTops = [];
  for (const [px, pz] of postPositions) {
    const postH = 5.4;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.09, postH, 10), postMat);
    pole.position.set(px, postH / 2, pz);
    pole.castShadow = true;

    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.3, 8), darkBrassMat);
    foot.position.set(px, 0.15, pz);

    const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), lanternGlassMat);
    lantern.scale.set(0.85, 1.3, 0.85);
    lantern.position.set(px, postH + 0.18, pz);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.2, 8), darkBrassMat);
    cap.position.set(px, postH + 0.44, pz);

    root.add(pole, foot, lantern, cap);
    postTops.push(new THREE.Vector3(px, postH + 0.02, pz));
  }

  // String-light catenary connections
  const wireMat = new THREE.LineBasicMaterial({ color: 0x3b2c1e, transparent: true, opacity: 0.72 });
  const bulbMatrices = [];
  const bulbPhases = [];

  const mandapTopCorners = [
    new THREE.Vector3(-pillarSpan - 0.18, beamY + 0.38, pillarSpan + 0.18),  // FL
    new THREE.Vector3(pillarSpan + 0.18, beamY + 0.38, pillarSpan + 0.18),   // FR
    new THREE.Vector3(-pillarSpan - 0.18, beamY + 0.38, -pillarSpan - 0.18), // BL
    new THREE.Vector3(pillarSpan + 0.18, beamY + 0.38, -pillarSpan - 0.18),  // BR
  ];

  const stringLines = [
    [postTops[0], mandapTopCorners[0], 0.55],
    [postTops[1], mandapTopCorners[1], 0.55],
    [postTops[2], mandapTopCorners[2], 0.5],
    [postTops[3], mandapTopCorners[3], 0.5],
    [postTops[4], postTops[5], 0.75],
    [postTops[0], postTops[4], 0.55],
    [postTops[1], postTops[5], 0.55],
    [postTops[2], postTops[0], 0.58],
    [postTops[3], postTops[1], 0.58],
    [postTops[2], new THREE.Vector3(-5.0, 6.2, -7.2), 0.55],
    [postTops[3], new THREE.Vector3(5.0, 6.2, -7.2), 0.55],
    [new THREE.Vector3(-5.2, 6.25, -7.2), new THREE.Vector3(5.2, 6.25, -7.2), 0.6],
  ];

  // Add subtle fairy light curtain under the front mandap beam
  for (const [p0, p1, sag] of stringLines) {
    const pts = [];
    const wireSteps = 24;
    for (let i = 0; i <= wireSteps; i++) {
      const t = i / wireSteps;
      const p = new THREE.Vector3().lerpVectors(p0, p1, t);
      p.y -= Math.sin(t * Math.PI) * sag;
      pts.push(p);
    }
    const wireGeo = new THREE.BufferGeometry().setFromPoints(pts);
    root.add(new THREE.Line(wireGeo, wireMat));

    const bulbCount = liteMode ? 10 : 16;
    for (let i = 1; i < bulbCount; i++) {
      const t = i / bulbCount;
      const p = new THREE.Vector3().lerpVectors(p0, p1, t);
      p.y -= Math.sin(t * Math.PI) * sag + 0.04;
      const m = new THREE.Matrix4().makeTranslation(p.x, p.y, p.z);
      bulbMatrices.push(m);
      bulbPhases.push(Math.random() * Math.PI * 2);
    }
  }

  const bulbGeo = new THREE.SphereGeometry(0.044, 8, 8);
  const bulbMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.9, 1.35, 0.62), // warm HDR amber bulb color for selective bloom
    toneMapped: false,
  });
  const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, bulbMatrices.length);
  bulbMatrices.forEach((m, i) => bulbs.setMatrixAt(i, m));
  bulbs.instanceMatrix.needsUpdate = true;
  root.add(bulbs);

  // Reusable flame update matrix
  const fDummy = new THREE.Object3D();

  return {
    root,
    stageY,
    mandapCenter: new THREE.Vector3(0, stageY, 0),
    update(elapsed, celebrationBoost = 0) {
      // Flicker every diya flame organically
      const flameBoost = 1 + celebrationBoost * 0.45;
      for (let i = 0; i < diyaPositions.length; i++) {
        const [x, y, z] = diyaPositions[i];
        const phase = i * 1.73;
        const flick = 0.88 + Math.sin(elapsed * 9.5 + phase) * 0.14 + Math.sin(elapsed * 17.3 + phase * 1.7) * 0.06;
        const swayX = Math.sin(elapsed * 6.4 + phase) * 0.09;
        fDummy.position.set(x, y + 0.036, z);
        fDummy.rotation.set(swayX, 0, Math.cos(elapsed * 5.8 + phase) * 0.08);
        fDummy.scale.set(1, flick * flameBoost, 1);
        fDummy.updateMatrix();
        flames.setMatrixAt(i, fDummy.matrix);

        fDummy.position.set(x, y + 0.068, z);
        fDummy.rotation.set(0, 0, 0);
        fDummy.scale.setScalar((0.92 + flick * 0.18) * flameBoost);
        fDummy.updateMatrix();
        flameHalos.setMatrixAt(i, fDummy.matrix);
      }
      flames.instanceMatrix.needsUpdate = true;
      flameHalos.instanceMatrix.needsUpdate = true;

      // Subtle havan ceremonial flame breath
      const hScale = 0.92 + Math.sin(elapsed * 7.5) * 0.14 + Math.sin(elapsed * 14.2) * 0.06;
      hFlame.scale.set(1, hScale * (1 + celebrationBoost * 0.3), 1);

      // String light surge when the ring goes on (Phase 4)
      const bulbIntensity = 2.0 + Math.sin(elapsed * 2.1) * 0.12 + celebrationBoost * 1.45;
      bulbMat.color.setRGB(bulbIntensity, bulbIntensity * 0.72, bulbIntensity * 0.34);
      flameHaloMat.opacity = 0.25 + celebrationBoost * 0.18;
    },
  };
}
