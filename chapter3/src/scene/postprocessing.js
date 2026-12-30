import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

/**
 * Creates the selective Bloom + animated Depth-of-Field post-processing stack.
 * Automatically bypasses heavy passes when Lite (mobile) mode is enabled.
 */
export function createPostProcessing(renderer, scene, camera, width, height, { liteMode = false } = {}) {
  const composer = new EffectComposer(renderer);
  composer.setSize(width, height);
  composer.setPixelRatio(renderer.getPixelRatio());

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  // Only HDR emissive lights (diyas, string lights, fireworks, glowing date) trigger bloom
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(width, height),
    0.26, // crisp selective strength so marble stays sharp
    0.42, // radius
    1.22  // threshold > 1.2 so only true HDR emissives glow
  );
  composer.addPass(bloomPass);

  // Animated Depth-of-Field pass (strongest in Phase 3 ring close-up)
  const bokehPass = new BokehPass(scene, camera, {
    focus: 9.0,
    aperture: 0.00018,
    maxblur: 0.006,
  });
  bokehPass.enabled = false; // enabled dynamically when aperture > 0
  composer.addPass(bokehPass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  let isLite = liteMode;

  return {
    setLiteMode(lite) {
      isLite = lite;
      if (isLite) {
        bokehPass.enabled = false;
      }
    },
    setFocus(distance, aperture = 0, maxblur = 0.008) {
      if (isLite || aperture <= 0.00001) {
        bokehPass.enabled = false;
        return;
      }
      bokehPass.enabled = true;
      bokehPass.uniforms.focus.value = distance;
      bokehPass.uniforms.aperture.value = aperture;
      bokehPass.uniforms.maxblur.value = maxblur;
    },
    setBloomStrength(strength) {
      bloomPass.strength = strength;
    },
    resize(w, h, pr) {
      composer.setSize(w, h);
      composer.setPixelRatio(pr);
      bloomPass.setSize(w, h);
    },
    render() {
      if (isLite) {
        renderer.render(scene, camera);
      } else {
        composer.render();
      }
    },
    dispose() {
      composer.dispose();
    },
  };
}
