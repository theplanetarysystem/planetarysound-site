# Planetary Sound

The checked-in site is ready to serve from its root. Run `python -m http.server 8597 --bind 127.0.0.1` there for local review. The rental subdomain rewrite is in functions/_middleware.js and needs the Pages runtime. Open /rental.html to review the rental page locally.

## Motion

Blood 0.0.26 drives camera progression, scroll smoothing, waveform samples, text transitions and cabinet separation. The browser passes a normalized scroll position into the compiled WebAssembly module. The two static views remain available if WebAssembly fails. The product scrub uses 61 WebP renders from the same standalone Blender model as the GLB. The WebGL viewer loads on request.

With Blood and wasm-ld on PATH, rebuild from this directory.

```
blood build planetary --emit cdylib --target wasm32-unknown-unknown --release -o ../assets/tour.wasm
node check.mjs
```

Set BLOOD_WASM_LD to the linker executable if it is outside PATH. The Three.js viewer source is viewer.mjs. To rebuild it, use the following commands in a development copy.

```
npm install --no-save --no-package-lock three@0.180.0 esbuild@0.28.2
npx esbuild viewer.mjs --bundle --minify --format=esm --outfile=../assets/viewer.js
```

Keep node_modules outside any public deployment. Font and Three.js license files are in assets.

## Contact

The original FormSubmit account, confirmation target and rental booking flow are retained. Submitting a valid form sends a real inquiry. The visual model illustrates cabinet construction. Interior angles and dimensions are estimates.

## Rental booth

The rental viewer shares the speaker controls and loads the three DJ units from assets/booth.glb. The unit origins define the left player, mixer and right player. The downloadable Blender scene has separate control objects. The GLB uses one named node per unit, and both decks share geometry. Export those three named nodes, then run these commands from motion/ with gltfpack 1.3, Three.js and esbuild available.

```
gltfpack -i booth.glb -o ../assets/booth.glb -cc -kn -km -vp 16 -vt 15 -vn 10
npx esbuild booth.mjs --bundle --minify --format=esm --outfile=../assets/gear-viewer.js
```

Use the #dj-booth, #cdj-3000, #djm-a9 and #speakers-3d links to exercise the rental viewer. Verify the overhead and individual stills with WebGL disabled. The modeled controls illustrate the equipment. The displays show original sample graphics.
