# ÉCLAT — 3D Character Fashion Studio prototype

ÉCLAT is a static Three.js application. It uses a real skinned MakeHuman-derived GLB, morph targets, separate fitted hair and clothing GLBs, and an animated skeleton. This is an **early prototype**, not an AAA-quality photorealistic character creator.

## Run locally

From the repository root:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000/eclat/`. Use HTTP rather than opening the HTML directly: browsers block module and asset loading from `file://` URLs. No build step or API key is required. Three.js is bundled; Google Fonts is optional and fonts fall back when unavailable.

## Included

- One adult female base character with a textured, skinned 3D mesh, morph targets, facial features, eyes, and an idle animation.
- Full-body, face, side and back views; drag to orbit and pinch or scroll to zoom.
- Face and body morph controls, skin/eye tint, eight separately loaded hair meshes, hair/root tint.
- Ten curated outfits assembled from shared, separately loaded GLB garments. Individual top, bottom, outerwear, and shoe options are selectable; incompatible layers are resolved by the clothing rules.
- Browser-local save/load of appearance, screenshot PNG, three lighting presets, and low/medium/high rendering resolution.
- Individual hair and garment files load on demand. The body GLB is approximately 7 MB; the initial hair and outfit add several MB. Mobile performance varies by device and WebGL support.

The catalog tiles are text labels, not 3D previews. The look presets reuse and combine garments; they are not ten unique couture dress assets. The current hair and clothing are starter assets and do not meet the requested AAA photorealistic standard. Faces, hair strands, fabric simulation and lighting would require professionally authored and optimized assets for that level of fidelity.

## Not yet implemented / assets required

Makeup layers (including lip and eye products), nails, jewelry, bags and other accessories, additional detailed face and body morphs, independent hair length and strand settings, fashion-specific authored poses/expressions, individual fabric material types, photography backgrounds, and large high-fidelity wardrobe collections. No controls claim to implement those features. Realistic results require licensed assets built, rigged and tested for the same character, rather than overlaying images or adding placeholder buttons.

## Extending the asset catalog

The runtime in `main.js` uses `hair.json` and `clothing.json`; `studio.js` defines the visible hair catalog, curated outfit combinations and supported UI controls. Each selected asset is loaded only when needed and cached thereafter.

- **Hair:** create an appropriately fitted, skinned GLB with compatible skeleton, bind pose, morph target names and color/material conventions; add an entry with a unique ID and local filename to `hair.json`, add its label to `hairs` in `studio.js`, and place the GLB beside the manifest.
- **Garments:** make a separately skinned and fitted GLB compatible with the body skeleton, bind matrix, target names and body-zone conventions. Register its slot, `occupies`, conflicts, hidden body zones, color metadata and file in `clothing.json`. Add it to `studio.js`'s selectors and/or `looks` as appropriate. Test interactions with morphs, animation and every supported layer before shipping. A generic GLB does not automatically fit or inherit the right morphs.
- **Morphs:** add matching shape keys to the body and dependent assets, export them consistently, provide skeleton adjustment data where required, and register mappings in `character.js` before adding controls.
- **Third-party assets:** verify each license and redistribution rights; include attribution and license notices where required. Do not replace compatible meshes with flat images.

For the underlying authoring contracts and validation guidance, see the upstream [clothing guide](https://github.com/alefe7z/3d-editor-human-/blob/3d196429a07622a74b44fa4d434494524f51cef6/docs/CLOTHING_GUIDE.md) and [CharacterCreator repository](https://github.com/alefe7z/3d-editor-human-/tree/3d196429a07622a74b44fa4d434494524f51cef6).

## Attribution and licensing

The character runtime and generated GLB assets are adapted from [CharacterCreator](https://github.com/alefe7z/3d-editor-human-), commit `3d196429a07622a74b44fa4d434494524f51cef6`. Runtime code is MIT; the generated models and their MakeHuman system-asset sources are described as CC0 by the upstream project. See `LICENSE-UPSTREAM.txt`, `ASSET-LICENSES.md`, `asset_licenses.json`, and each asset manifest. Three.js and the vendored hair shader retain their own MIT license files in their directories.
