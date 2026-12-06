# PersonalComputerHistory.org

A static website about the history and evolution of personal computer hardware, 1980 to 2026. It has an interactive 3D explorer and a draggable timeline.
It's built for desktop first and also works on mobile.

No build step: plain HTML, CSS and JavaScript. [three.js](https://threejs.org) 0.170.0 (MIT licence) is served from `vendor/three/` through an import map in `explore.html`. [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) 0.8.3 (MIT licence), in `vendor/three-mesh-bvh/`, makes clicking and hovering over the detailed models fast.

## Run locally

The pages use ES modules, so they must be served over HTTP. Opening the files directly (`file://`) won't work.
Links use clean addresses (`/timeline`, not `timeline.html`), the way GitHub Pages serves them, so preview with a server that does the same:

- `npx serve .`, then open the address it prints

(VS Code Live Server and `python -m http.server` will load the pages but the menu links will 404, because they don't map `/timeline` to `timeline.html`.)

The live site is https://personalcomputerhistory.org, published by GitHub Pages from the `main` branch (`CNAME` holds the domain).

## Structure

| Path | Purpose |
| --- | --- |
| `index.html` | Home page (`/`) |
| `explore.html` | 3D explorer (`/explore`): rotate the computer, click a part to pop it out, click it again to view it on its own, drag it to spin it |
| `timeline.html` | Timeline (`/timeline`): 10 milestones, 1981 to 2026, each linked to its source |
| `why-it-matters.html` | Historical significance (`/why-it-matters`): question, thesis, context, primary sources, decades |
| `sources.html` | Works cited and 3D model credits (`/sources`) |
| `assets/parts/*.webp` | Renders of the whole PC and each part, used on the home page (taken from the 3D scene) |
| `css/style.css` | All styles, including mobile breakpoints |
| `js/nav.js` | Shared navigation bar (add new pages here) |
| `js/parts-data.js` | Part history shown in the 3D explorer panel (3 entries per part: your own writing or exact quotes) |
| `js/timeline-data.js` | **The 10 timeline milestones** (edit the text here) |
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

- **New part history entry:** add it to the part's `history` array in `js/parts-data.js` (explorer panel). For a quote, copy it word for word and set `by` to who said it; it then shows in quotation marks. Cite the source on `sources.html` too.
- **Timeline text:** edit `js/timeline-data.js`; keep it to 10 entries.
- **RGB lighting:** the Lighting swatches in the explorer recolour every LED; which meshes count as LEDs is set in the RGB section of `js/pc/realbuild.js`.
- **New page:** copy an existing HTML page (e.g. `about.html`, served at `/about`) and add a link in `js/nav.js`.
- **Link to a part:** `/explore?part=gpu` opens the explorer with that part pulled out; `/explore?explode=1` starts in exploded view. Part ids: `case`, `motherboard`, `cpu`, `cooler`, `ram`, `gpu`, `storage`, `psu`.
- **Real models vs built-in:** the explorer loads the real models from `models/`. Phones get `models/mobile`, PCs get `models/desktop`. Force one with `?quality=mobile` or `?quality=desktop`. If the models fail to load it falls back to the built-in, code-drawn PC; `?builtin` forces that.
- **Replacing a model:** compress the new `.glb` into both folders with the same file name (`case`, `motherboard`, `cpu`, `cooler`, `ram`, `gpu`, `storage`), then adjust its placement in `js/pc/realbuild.js`. It finds parts by node name, so a different model needs the names updated.
- **Tweak how parts move:** edit `SELECT_POSES` and `EXPLODE_POSE` in `js/pc/build.js`.
- **After changing CSS or JS:** bump the `?v=` number on the `style.css`, `nav.js`, `explorer.js` and `timeline.js` links in every page (e.g. `?v=20261205` → today's date). GitHub Pages lets browsers keep files for 10 minutes, and without a new number visitors can get the new page with the old stylesheet.
- **Old address:** `history.html` only redirects to `/why-it-matters`, so old links still work. Keep it.

## Security

The site is static (no server code, forms, logins or cookies), so most attacks have nothing to target. On top of that:

- **Content Security Policy:** every page has a `<meta http-equiv="Content-Security-Policy">` that lets only this site's own scripts run. Fonts come from Google Fonts; nothing else is loaded from other sites, and pages can't embed content from other sites (`frame-src 'none'`).
- **No third-party scripts:** three.js and three-mesh-bvh are copied into `vendor/` rather than loaded from a CDN, so a compromised CDN can't inject code. To update it, replace those files with the same paths from the new three.js version.
- **No inline scripts or `style=""` attributes:** the policy blocks them. Put code in `js/` and styles in `css/style.css`. The one exception is the import map in `explore.html`, allowed by its SHA-256 hash: **if you edit the import map, recompute the hash** (`openssl dgst -sha256 -binary` of the text between the `<script type="importmap">` tags, base64-encoded) and update it in the policy on every page, or the 3D explorer won't load. `.gitattributes` keeps line endings fixed so the hash stays valid.
- **New outside resource?** A new font, embedded video or image host has to be added to the policy on every page.
- External links open with `rel="noopener"`.
