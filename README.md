# PC Evolution

A static website about the history and evolution of PC components. It has an interactive 3D explorer and a draggable timeline.
It's built for desktop first and also works on mobile.

No build step: plain HTML, CSS and JavaScript. [three.js](https://threejs.org) is loaded from a CDN through an import map.

## Run locally

The pages use ES modules, so they must be served over HTTP. Opening the files directly (`file://`) won't work.
Pick one:

- VS Code: install the **Live Server** extension, then right-click `index.html` and choose **Open with Live Server**
- `npx serve .`
- `python -m http.server 8000`, then open http://localhost:8000

## Structure

| Path | Purpose |
| --- | --- |
| `index.html` | Main / home page |
| `explore.html` | 3D explorer: rotate the PC, click a part to pop it out and see its history |
| `timeline.html` | Draggable timeline of the 10 biggest moments in PC history |
| `history.html` | Historical significance of the PC (placeholder text) |
| `build-guide.html` | First-PC build guide with a saved checklist (placeholder text) |
| `sources.html` | References and 3D model credits (placeholders to fill in) |
| `assets/parts/*.webp` | Renders of the whole PC and each part, used on the home page and build guide (taken from the 3D scene) |
| `css/style.css` | All styles, including mobile breakpoints |
| `js/nav.js` | Shared navigation bar (add new pages here) |
| `js/parts-data.js` | Part history shown in the 3D explorer panel |
| `js/timeline-data.js` | **The 10 timeline milestones** (edit the text here) |
| `js/build-guide.js` | Build guide steps (edit the text here) |
| `js/explorer.js` | Scene, lighting, glow and outline effects, clicking parts, exploded view, camera moves |
| `js/pc/components.js` | Detailed procedural parts: motherboard, CPU, tower cooler, RAM, graphics card, SSD, power supply, fans, cables |
| `js/pc/case.js` | Mid-tower case: glass side panel, PSU shroud, RGB fans |
| `js/pc/build.js` | Puts the parts together and sets how each part moves when selected or exploded |
| `js/pc/materials.js`, `textures.js`, `util.js` | Shared materials, drawn textures (circuit traces, labels, grilles), geometry helpers |
| `js/timeline.js` | Timeline rendering, arrows, drag-to-scroll |
| `js/pc/realbuild.js` | Loads the real 3D models, fits each one into place, splits the AIO cooler, sets up spinning fans |
| `models/desktop/` | Full-detail models for PCs (meshopt-compressed, textures up to 4096 px) |
| `models/mobile/` | Lighter models for phones (simplified meshes, 1024 px textures) |

## Adding content

- **New part history entry:** add it to the part's `history` array in `js/parts-data.js` (explorer panel).
- **Timeline text:** edit `js/timeline-data.js`; keep it to 10 entries.
- **RGB lighting:** the Lighting swatches in the explorer recolour every LED; which meshes count as LEDs is set in the RGB section of `js/pc/realbuild.js`.
- **New page:** copy an existing HTML page and add a link in `js/nav.js`.
- **Link to a part:** `explore.html?part=gpu` opens the explorer with that part pulled out; `explore.html?explode=1` starts in exploded view. Part ids: `case`, `motherboard`, `cpu`, `cooler`, `ram`, `gpu`, `storage`, `psu`.
- **Real models vs built-in:** the explorer loads the real models from `models/`. Phones get `models/mobile`, PCs get `models/desktop`. Force one with `?quality=mobile` or `?quality=desktop`. If the models fail to load it falls back to the built-in, code-drawn PC; `?builtin` forces that.
- **Replacing a model:** compress the new `.glb` into both folders with the same file name (`case`, `motherboard`, `cpu`, `cooler`, `ram`, `gpu`, `storage`), then adjust its placement in `js/pc/realbuild.js`. It finds parts by node name, so a different model needs the names updated.
- **Tweak how parts move:** edit `SELECT_POSES` and `EXPLODE_POSE` in `js/pc/build.js`.
