// Shared top navigation, injected on every page so links live in one place.
const links = [
  { href: "index.html", label: "Home" },
  { href: "explore.html", label: "3D Explorer" },
  { href: "timeline.html", label: "Timeline" },
];
const current = location.pathname.split("/").pop() || "index.html";
const nav = document.createElement("nav");
nav.className = "site-nav";
nav.innerHTML = `
  <a class="brand" href="index.html">PC Evolution</a>
  <ul>${links
    .map((l) => `<li><a href="${l.href}" class="${l.href === current ? "active" : ""}">${l.label}</a></li>`)
    .join("")}</ul>`;
document.body.prepend(nav);
