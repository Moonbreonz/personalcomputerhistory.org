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
| `timeline.html` | Draggable, filterable timeline of all parts |
| `css/style.css` | All styles, including mobile breakpoints |
| `js/nav.js` | Shared navigation bar (add new pages here) |
| `js/parts-data.js` | **All history content.** It drives both the explorer and the timeline |
| `js/explorer.js` | three.js scene, part picking, pop-out animation |
| `js/timeline.js` | Timeline rendering, filters, drag-to-scroll |
| `models/` | Future `.glb` 3D models |

## Adding content

- **New history entry:** add it to the part's `history` array in `js/parts-data.js`. It shows up in both the explorer and the timeline.
- **New page:** copy an existing HTML page and add a link in `js/nav.js`.
- **Real 3D models:** the explorer currently uses placeholder boxes. Load a `.glb` with `GLTFLoader` and set `userData.partId` on each part.
