import * as THREE from 'three';
import { BRIDE_RING_FINGER_RADIUS } from './characters.js';

/**
 * Procedural engagement ring engineered for mathematical ZERO clipping on
 * Simran's left ring finger (`BRIDE_RING_FINGER_RADIUS = 0.0086m`).
 *
 * Geometry guarantees:
 *   fingerRadius = 0.0086 m
 *   clearance    = 0.00075 m  (0.75 mm radial gap around skin)
 *   bandTubeR    = 0.0019 m   (sleek comfort-fit 22k gold shank)
 *   bandMajorR   = fingerRadius + clearance + bandTubeR = 0.01125 m
 *   => band inner surface radius = 0.00935 m > 0.0086 m ALWAYS!
 */
export function createEngagementRing() {
  const fingerR = BRIDE_RING_FINGER_RADIUS;
  const clearance = 0.00075;
  const tubeR = 0.0019;
  const majorR = fingerR + clearance + tubeR; // 0.01125 m

  const ringGroup = new THREE.Group();
  ringGroup.name = 'EngagementRing';

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf1c24e,
    roughness: 0.14,
    metalness: 0.96,
    emissive: new THREE.Color(0x3a2405),
    emissiveIntensity: 0.18,
  });

  // Ultra-crisp faceted brilliant diamond (high-IOR PBR + flatShading; zero expensive transmission pass!)
  const diamondMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f8ff,
    roughness: 0.04,
    metalness: 0.12,
    ior: 2.417,
    reflectivity: 1.0,
    specularIntensity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 2.8,
    flatShading: true,
    emissive: new THREE.Color(0.95, 0.96, 1.0),
    emissiveIntensity: 0.14,
  });

  // 1. Comfort-fit gold band aligned so its hole runs along Y (the finger axis)
  const bandGeo = new THREE.TorusGeometry(majorR, tubeR, 20, 48);
  const band = new THREE.Mesh(bandGeo, goldMat);
  band.rotation.x = Math.PI / 2;
  band.castShadow = true;
  band.receiveShadow = true;
  ringGroup.add(band);

  // Inner subtle chamfer highlight rim (still strictly outside fingerR + clearance!)
  const rimGeo = new THREE.TorusGeometry(majorR, tubeR * 0.42, 10, 48);
  const rimTop = new THREE.Mesh(rimGeo, goldMat);
  rimTop.rotation.x = Math.PI / 2;
  rimTop.position.y = tubeR * 0.78;
  const rimBot = rimTop.clone();
  rimBot.position.y = -tubeR * 0.78;
  ringGroup.add(rimTop, rimBot);

  // 2. Crown / Basket Setting seated on the outer dorsal (+Z) surface of the band
  const settingGroup = new THREE.Group();
  settingGroup.position.set(0, 0, majorR + tubeR * 0.92);

  // Base gallery cup
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(0.0046, 0.0028, 0.0032, 12), goldMat);
  gallery.rotation.x = Math.PI / 2;
  gallery.position.z = 0.0014;
  settingGroup.add(gallery);

  // 4 delicate claw prongs gripping the diamond girdle
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const prong = new THREE.Mesh(new THREE.CapsuleGeometry(0.00068, 0.0048, 4, 8), goldMat);
    prong.position.set(Math.cos(a) * 0.0036, Math.sin(a) * 0.0036, 0.0038);
    prong.rotation.x = Math.PI / 2;
    settingGroup.add(prong);
  }

  // Faceted brilliant-cut solitaire diamond (custom LatheGeometry crown + pavilion)
  const diaProfile = [
    new THREE.Vector2(0.0, 0.0),         // culet tip
    new THREE.Vector2(0.0041, 0.0034),   // girdle edge
    new THREE.Vector2(0.0027, 0.0054),   // table rim
    new THREE.Vector2(0.0, 0.0054),      // table center
  ];
  const diamondGeo = new THREE.LatheGeometry(diaProfile, 8);
  const diamond = new THREE.Mesh(diamondGeo, diamondMat);
  diamond.rotation.x = Math.PI / 2;
  diamond.position.z = 0.001;
  settingGroup.add(diamond);

  ringGroup.add(settingGroup);

  // 3. Delicate flanking pavé accent stones hugging the shoulders of the band
  const paveGeo = new THREE.OctahedronGeometry(0.00135, 0);
  for (const s of [-1, 1]) {
    for (let k = 1; k <= 2; k++) {
      const theta = s * k * 0.25;
      const r = majorR + tubeR * 0.9;
      const stone = new THREE.Mesh(paveGeo, diamondMat);
      stone.position.set(Math.sin(theta) * r, 0, Math.cos(theta) * r);
      ringGroup.add(stone);
    }
  }

  // 4. Subtle star sparkle flare sprite (peaks right as ring seats at 42-46%)
  const flareCanvas = document.createElement('canvas');
  flareCanvas.width = 128;
  flareCanvas.height = 128;
  const fCtx = flareCanvas.getContext('2d');
  const rad = fCtx.createRadialGradient(64, 64, 0, 64, 64, 58);
  rad.addColorStop(0, 'rgba(255, 250, 232, 1)');
  rad.addColorStop(0.25, 'rgba(255, 224, 148, 0.72)');
  rad.addColorStop(1, 'rgba(255, 210, 120, 0)');
  fCtx.fillStyle = rad;
  fCtx.fillRect(0, 0, 128, 128);
  // Crisp 4-point star glint
  fCtx.fillStyle = 'rgba(255,255,255,0.95)';
  fCtx.beginPath();
  fCtx.moveTo(64, 6); fCtx.lineTo(68, 60); fCtx.lineTo(122, 64); fCtx.lineTo(68, 68);
  fCtx.lineTo(64, 122); fCtx.lineTo(60, 68); fCtx.lineTo(6, 64); fCtx.lineTo(60, 60);
  fCtx.closePath();
  fCtx.fill();

  const flareTex = new THREE.CanvasTexture(flareCanvas);
  const sparkle = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: flareTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  sparkle.scale.setScalar(0.032);
  sparkle.position.set(0, 0, majorR + tubeR + 0.008);
  ringGroup.add(sparkle);

  // Subtle dedicated micro-rim light for the ring close-up (gentle so skin never blows out!)
  const ringLight = new THREE.PointLight(0xffe0a8, 0.025, 0.8, 2);
  ringLight.position.set(0.08, 0.07, 0.14);
  ringGroup.add(ringLight);

  return {
    mesh: ringGroup,
    majorR,
    innerR: fingerR + clearance,
    fingerR,
    attachToFinger(socket) {
      if (!socket) return;
      socket.add(ringGroup);
      ringGroup.position.set(0, 0, 0);
      ringGroup.rotation.set(0, 0, 0);
    },
    /**
     * Animates the ring sliding along the finger's EXACT local -Y axis
     * from tip (y = -0.044 relative to socket) cleanly into seat (y = 0).
     */
    update(p, elapsed) {
      // Visible smoothly from 24% onward (faded in right before close-up)
      const show = p >= 0.23;
      ringGroup.visible = show;
      if (!show) return;

      // Slide progress: starts near fingertip at 26%, seats cleanly by 42%
      const slideT = THREE.MathUtils.smoothstep(p, 0.26, 0.42);
      const slideOffset = THREE.MathUtils.lerp(-0.042, 0.0, slideT);
      ringGroup.position.set(0, slideOffset, 0);

      // Gentle joyful diamond shimmer peaking right as it seats (41%–47%) — crisp without hiding stone
      const seatFlash = Math.exp(-Math.pow((p - 0.43) / 0.024, 2));
      const twinkle = 0.5 + 0.5 * Math.sin(elapsed * 7.5);
      sparkle.material.opacity = Math.min(0.82, seatFlash * 0.65 + (p > 0.42 ? 0.14 * twinkle : 0));
      sparkle.scale.setScalar(0.018 + seatFlash * 0.018);
      ringLight.intensity = p > 0.24 && p < 0.49 ? 0.032 + seatFlash * 0.06 : 0.01;
    },
  };
}
