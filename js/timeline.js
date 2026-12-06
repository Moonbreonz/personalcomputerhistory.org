import { milestones } from "./timeline-data.js";

// Text still starting with "PLACEHOLDER:" gets the editor's TK mark.
const tk = (s) => (s.startsWith("PLACEHOLDER:") ? `<span class="placeholder">${s.slice(12).trim()}</span>` : s);

const track = document.getElementById("timeline-track");
const viewport = document.getElementById("timeline-viewport");
const bar = document.getElementById("timeline-progress");

track.innerHTML = milestones
  .map(
    (m) => `<article class="event">
      <span class="year">${m.year}</span><div class="dot"></div>
      <div class="body">
        <div class="meta"><span class="tag">${m.tag}</span> <span class="date">/ ${m.date}</span></div>
        <h3>${m.title}</h3>
        <p>${tk(m.text)}</p>
        ${m.link ? `<a class="more" href="${m.link}" target="_blank" rel="noopener">Read the source &rarr;</a>` : ""}
      </div>
    </article>`
  )
  .join("");

// Progress bar follows the scroll position.
const updateBar = () => {
  const max = viewport.scrollWidth - viewport.clientWidth;
  bar.style.width = `${max > 0 ? (viewport.scrollLeft / max) * 100 : 100}%`;
};
viewport.addEventListener("scroll", updateBar, { passive: true });
window.addEventListener("resize", updateBar);
updateBar();

// Arrow buttons and keyboard step one card at a time.
const step = (dir) => {
  const card = track.querySelector(".event");
  const w = card ? card.offsetWidth + 24 : 320;
  viewport.scrollBy({ left: dir * w, behavior: "smooth" });
};
document.getElementById("tl-prev").addEventListener("click", () => step(-1));
document.getElementById("tl-next").addEventListener("click", () => step(1));
window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight") step(1);
  if (e.key === "ArrowLeft") step(-1);
});

// Drag to scroll with a mouse (touch devices already scroll natively).
let drag = null;
viewport.addEventListener("pointerdown", (e) => {
  if (e.pointerType !== "mouse" || e.target.closest("a")) return;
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
