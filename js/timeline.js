import { parts, allEvents } from "./parts-data.js";

const track = document.getElementById("timeline-track");
const viewport = document.getElementById("timeline-viewport");
const filters = document.getElementById("filters");

function render(filter = "all") {
  const events = filter === "all" ? allEvents : allEvents.filter((e) => e.partId === filter);
  track.innerHTML = events
    .map(
      (e) => `<div class="event">
        <span class="year">${e.year}</span><div class="dot"></div>
        <div class="body"><span class="tag">${e.partName}</span><h3>${e.title}</h3><p>${e.text}</p></div>
      </div>`
    )
    .join("");
  viewport.scrollLeft = 0;
}

// Filter buttons
const options = [["all", "All"], ...Object.entries(parts).map(([id, p]) => [id, p.name])];
filters.innerHTML = options.map(([id, label]) => `<button data-id="${id}">${label}</button>`).join("");
filters.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  filters.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
  render(btn.dataset.id);
});
filters.firstElementChild.classList.add("active");

// Drag to scroll with a mouse (touch devices already scroll natively).
let drag = null;
viewport.addEventListener("pointerdown", (e) => {
  if (e.pointerType !== "mouse") return;
  drag = { x: e.clientX, scroll: viewport.scrollLeft };
  viewport.classList.add("dragging");
});
window.addEventListener("pointermove", (e) => {
  if (drag) viewport.scrollLeft = drag.scroll - (e.clientX - drag.x);
});
window.addEventListener("pointerup", () => {
  drag = null;
  viewport.classList.remove("dragging");
});
// Mouse wheel scrolls horizontally.
viewport.addEventListener("wheel", (e) => {
  if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
    viewport.scrollLeft += e.deltaY;
    e.preventDefault();
  }
}, { passive: false });

render();
