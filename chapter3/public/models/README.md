# Character glTF Models (`chapter3/public/models/`)

Place your rigged `.glb` human models here. Until these files are present, the app uses articulated stylized placeholders dressed in Sumit's cream sherwani + turban and Simran's red & gold lehenga + dupatta + jewellery.

## Expected Filenames
- `groom.glb` — Sumit
- `bride.glb` — Simran
- `family_1.glb` … `family_6.glb` — Optional family guests

## Recommended Blend Shapes (Apple ARKit names)
The facial expression driver looks for these morph targets on any mesh inside the `.glb`:
- `mouthSmileLeft`, `mouthSmileRight`
- `cheekSquintLeft`, `cheekSquintRight`
- `eyeBlinkLeft`, `eyeBlinkRight`
- `browInnerUp`

## Ring Attachment Bone
On `bride.glb`, the ring attaches to the first matching bone name:
- `LeftHandRing1` / `mixamorigLeftHandRing1` / `ring_01_l` / `LeftRingProximal`

## Free, Properly Licensed Sources (Active in 2026)
> Note: Ready Player Me's public creator and APIs were shut down on Jan 31, 2026. Only previously downloaded `.glb` files still work locally.

1. **Microsoft Rocketbox (Three.js GLB pack)** — `https://github.com/ch-bas/rocketbox-threejs` — MIT license, 115 diverse rigged human `.glb` avatars with built-in ARKit blend shapes & visemes.
2. **MPFB2 / MakeHuman (Blender add-on)** — Free & open-source (CC0-compatible output). Use `faceunits01` + MakeExpression to bake all 52 ARKit facial blend shapes and export `.glb`.
3. **Avatar SDK** — Automated rigging pipeline with 52 ARKit blend shapes and `.glb` export (check free-tier licensing).
4. **Grab3D** — CC0 humanoid `.glb` rigs (great for background family members).
5. **Mixamo (Adobe)** — Free walk, idle, turn, clap, and dance animation clips (`.fbx` → convert to `.glb` in Blender).
