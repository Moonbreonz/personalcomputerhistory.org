// Shared header and footer, injected on every page so links live in one place.
const links = [
  { href: "index.html", label: "Home" },
  { href: "explore.html", label: "3D Explorer" },
  { href: "timeline.html", label: "Timeline" },
  { href: "history.html", label: "Why It Matters" },
  { href: "sources.html", label: "Sources" },
];
const current = location.pathname.split("/").pop() || "index.html";

// Web fonts (falls back to system fonts if offline).
for (const [rel, href, cross] of [
  ["preconnect", "https://fonts.googleapis.com"],
  ["preconnect", "https://fonts.gstatic.com", true],
  ["stylesheet", "https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500&display=swap"],
]) {
  const l = document.createElement("link");
  l.rel = rel;
  l.href = href;
  if (cross) l.crossOrigin = "";
  document.head.append(l);
}

const nav = document.createElement("nav");
nav.className = "site-nav";
nav.innerHTML = `
  <a class="brand" href="index.html"><span class="mark"></span>PersonalComputerHistory<span class="tld">.org</span></a>
  <button class="nav-toggle" aria-label="Menu" aria-expanded="false">Menu</button>
  <ul>${links
    .map((l, i) => `<li><a href="${l.href}" class="${l.href === current ? "active" : ""}">${l.label}</a></li>`)
    .join("")}</ul>`;
document.body.prepend(nav);

const toggle = nav.querySelector(".nav-toggle");
toggle.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  toggle.setAttribute("aria-expanded", open);
  toggle.textContent = open ? "Close" : "Menu";
});

// Footer on every page except the full-screen 3D explorer.
if (current !== "explore.html") {
  const footer = document.createElement("footer");
  footer.className = "site-footer";
  footer.innerHTML = `<div class="inner">
    <span>PersonalComputerHistory.org &middot; the personal computer, 1980&ndash;today</span>
    <nav>${links.map((l) => `<a href="${l.href}">${l.label}</a>`).join("")}</nav>
  </div>`;
  document.body.append(footer);
}
