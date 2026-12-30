import * as THREE from 'three';

/**
 * Generates an evening twilight sky dome, stars, crescent moon,
 * procedural PMREM environment map, and warm courtyard lighting rig.
 */
export function createEnvironment(scene, renderer, { liteMode = false } = {}) {
  // Subtle warm atmospheric haze for cinematic depth
  scene.fog = new THREE.FogExp2(0x1f1420, 0.0175);

  // --- Evening Sky Dome ---
  const skyGeo = new THREE.SphereGeometry(95, 48, 32);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color('#070b1d') },
      uMid: { value: new THREE.Color('#1d1734') },
      uHorizon: { value: new THREE.Color('#6f332c') },
      uGlow: { value: new THREE.Color('#e89249') },
      uSunDir: { value: new THREE.Vector3(0.12, 0.14, -1.0).normalize() },
      uBoost: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uGlow;
      uniform vec3 uSunDir;
      uniform float uBoost;
      varying vec3 vWorldDir;

      void main() {
        vec3 d = normalize(vWorldDir);
        float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
        float elev = clamp(d.y, 0.0, 1.0);

        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.34, elev));
        col = mix(col, uZenith, smoothstep(0.24, 0.85, elev));

        // Warm sunset afterglow behind the courtyard arch
        float sunAmt = max(dot(d, uSunDir), 0.0);
        col += uGlow * pow(sunAmt, 6.0) * (0.48 + uBoost * 0.18);
        col += vec3(1.0, 0.72, 0.38) * pow(sunAmt, 24.0) * 0.25;

        // Faint horizon band for warm courtyard reflection
        col += vec3(0.55, 0.24, 0.14) * exp(-abs(d.y - 0.02) * 9.0) * 0.35;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  scene.add(sky);

  // --- Soft Twinkling Stars ---
  const starCount = liteMode ? 220 : 520;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.18 + Math.random() * 0.82); // upper hemisphere above horizon
    const r = 78 + Math.random() * 10;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xffe9c2,
    size: 0.48,
    transparent: true,
    opacity: 0.75,
    sizeAttenuation: true,
    depthWrite: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // --- True Crescent Moon via crisp alpha CanvasTexture (zero geometry artifacts) ---
  const mCanvas = document.createElement('canvas');
  mCanvas.width = 256;
  mCanvas.height = 256;
  const mCtx = mCanvas.getContext('2d');
  // Soft warm halo
  const halo = mCtx.createRadialGradient(128, 128, 28, 128, 128, 120);
  halo.addColorStop(0, 'rgba(255, 224, 165, 0.42)');
  halo.addColorStop(0.5, 'rgba(255, 198, 130, 0.14)');
  halo.addColorStop(1, 'rgba(255, 198, 130, 0)');
  mCtx.fillStyle = halo;
  mCtx.fillRect(0, 0, 256, 256);
  // Draw crescent onto offscreen layer so cutout only removes moon pixels, never sky
  const cLayer = document.createElement('canvas');
  cLayer.width = 256;
  cLayer.height = 256;
  const cCtx = cLayer.getContext('2d');
  cCtx.fillStyle = '#fff1cf';
  cCtx.beginPath();
  cCtx.arc(128, 128, 56, 0, Math.PI * 2);
  cCtx.fill();
  cCtx.globalCompositeOperation = 'destination-out';
  cCtx.beginPath();
  cCtx.arc(154, 114, 48, 0, Math.PI * 2);
  cCtx.fill();
  mCtx.drawImage(cLayer, 0, 0);

  const moonTex = new THREE.CanvasTexture(mCanvas);
  moonTex.colorSpace = THREE.SRGBColorSpace;
  const moonMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 7.2),
    new THREE.MeshBasicMaterial({
      map: moonTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    })
  );
  moonMesh.position.set(14.5, 18.0, -52);
  moonMesh.lookAt(0, 4, 0);
  scene.add(moonMesh);

  // --- Procedural PMREM Environment Map (warm gold & twilight reflections) ---
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x231622);

  const addEnvPanel = (pos, size, color, intensity) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size[0], size[1]), mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.lookAt(0, 0, 0);
    envScene.add(mesh);
  };

  addEnvPanel([0, 12, 0], [32, 32], 0x3b4274, 1.6);     // cool evening zenith
  addEnvPanel([0, 3, -14], [28, 10], 0xffa756, 3.2);    // warm sunset glow
  addEnvPanel([10, 5, 10], [18, 12], 0xffcf82, 2.4);    // warm marigold key bounce
  addEnvPanel([-12, 4, 8], [16, 10], 0xffb26b, 1.7);    // warm diya side bounce
  addEnvPanel([0, -6, 0], [34, 34], 0x5c3820, 1.1);     // marble floor warmth

  const envRT = pmrem.fromScene(envScene, 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.85;
  pmrem.dispose();

  // --- Lighting Rig ---
  // Cool twilight sky / warm amber ground hemisphere balance
  const hemi = new THREE.HemisphereLight(0x6c7ac2, 0x7d4322, 0.48);
  scene.add(hemi);

  // Key Directional Light (warm golden evening slant casting soft shadows)
  const keyLight = new THREE.DirectionalLight(0xffcb86, 1.95);
  keyLight.position.set(11, 14, 10);
  keyLight.castShadow = true;
  const shadowSize = liteMode ? 1024 : 2048;
  keyLight.shadow.mapSize.set(shadowSize, shadowSize);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 42;
  keyLight.shadow.camera.left = -15;
  keyLight.shadow.camera.right = 15;
  keyLight.shadow.camera.top = 15;
  keyLight.shadow.camera.bottom = -15;
  keyLight.shadow.bias = -0.00045;
  keyLight.shadow.normalBias = 0.035;
  scene.add(keyLight);

  // Rim / Backlight through the arch for cinematic golden edge separation
  const rimLight = new THREE.DirectionalLight(0xff9248, 1.05);
  rimLight.position.set(-4, 7, -14);
  scene.add(rimLight);

  // Hero warm interior glow inside the mandap canopy
  const mandapLight = new THREE.PointLight(0xffb454, 11.5, 20, 1.7);
  mandapLight.position.set(0, 3.85, 0);
  scene.add(mandapLight);

  // Subtle warm fill near front steps
  const frontFill = new THREE.PointLight(0xffc98a, 4.8, 16, 1.85);
  frontFill.position.set(0, 2.2, 6.2);
  scene.add(frontFill);

  // Flanking courtyard arch warm uplights
  const archLightL = new THREE.PointLight(0xff9d4a, 7.5, 16, 1.65);
  archLightL.position.set(-5.6, 2.6, -6.2);
  const archLightR = new THREE.PointLight(0xff9d4a, 7.5, 16, 1.65);
  archLightR.position.set(5.6, 2.6, -6.2);
  scene.add(archLightL, archLightR);

  return {
    keyLight,
    mandapLight,
    frontFill,
    archLightL,
    archLightR,
    update(elapsed, celebrationBoost = 0) {
      skyMat.uniforms.uBoost.value = celebrationBoost;
      starMat.opacity = 0.65 + Math.sin(elapsed * 1.1) * 0.14;
      const flicker = Math.sin(elapsed * 5.2) * 0.35 + Math.sin(elapsed * 11.7) * 0.18;
      mandapLight.intensity = 11.5 + flicker + celebrationBoost * 14;
      frontFill.intensity = 4.8 + celebrationBoost * 7.5;
      archLightL.intensity = 7.5 + celebrationBoost * 11;
      archLightR.intensity = 7.5 + celebrationBoost * 11;
      keyLight.intensity = 1.95 + celebrationBoost * 0.5;
    },
    dispose() {
      envRT.dispose();
      skyGeo.dispose();
      skyMat.dispose();
      starGeo.dispose();
      starMat.dispose();
    },
  };
}
