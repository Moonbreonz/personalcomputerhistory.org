// header + footer for every page
const links = [
  { href: "/", label: "Home" },
  { href: "/explore", label: "3D Explorer" },
  { href: "/timeline", label: "Timeline" },
  { href: "/why-it-matters", label: "Historical Importance" },
  { href: "/sources", label: "Sources" },
];
// clean urls (no .html)
const current = "/" + location.pathname.split("/").pop().replace(/\.html$/, "").replace(/^index$/, "");

// fonts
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
  <a class="brand" href="/"><svg class="mark" viewBox="0 0 32 32" aria-hidden="true"><rect x="6.5" y="3.5" width="19" height="14" rx="2.5"/><rect class="acc" x="10.5" y="9" width="5" height="2.4" rx="1"/><rect x="3.5" y="20.5" width="25" height="8" rx="2"/><rect class="acc" x="15" y="23.5" width="9" height="2" rx="1"/></svg>PersonalComputerHistory<span class="tld">.org</span></a>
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

// footer (not on the explorer)
if (current !== "/explore") {
  const footer = document.createElement("footer");
  footer.className = "site-footer";
  footer.innerHTML = `<div class="inner">
    <span>PersonalComputerHistory.org &middot; The Personal Computer, 1980&ndash;2026</span>
    <nav>${links.map((l) => `<a href="${l.href}">${l.label}</a>`).join("")}</nav>
  </div>`;
  document.body.append(footer);
}
