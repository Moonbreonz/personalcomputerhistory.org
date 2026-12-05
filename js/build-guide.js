// Steps for build-guide.html. Replace the placeholder text with your own.
// `part` links the step to that part in the 3D explorer.
const steps = [
  { title: "Plan your build and check compatibility", part: null,
    body: "PLACEHOLDER: budget, what the PC is for, and checking that the parts work together." },
  { title: "Prepare your workspace", part: null,
    body: "PLACEHOLDER: clear table, good light, ground yourself, keep screws organised." },
  { title: "Install the CPU", part: "cpu",
    body: "PLACEHOLDER: lift the socket lever, line up the triangle, set it in without force." },
  { title: "Install the M.2 SSD", part: "storage",
    body: "PLACEHOLDER: slide it into the M.2 slot at an angle and secure it." },
  { title: "Install the memory (RAM)", part: "ram",
    body: "PLACEHOLDER: use the slots the manual recommends and press until the clips click." },
  { title: "Mount the CPU cooler", part: "cooler",
    body: "PLACEHOLDER: thermal paste, mounting the pump or heatsink, fitting the radiator." },
  { title: "Install the motherboard in the case", part: "motherboard",
    body: "PLACEHOLDER: standoffs, I/O shield, screws." },
  { title: "Install the power supply", part: "psu",
    body: "PLACEHOLDER: fan orientation and routing the cables." },
  { title: "Install the graphics card", part: "gpu",
    body: "PLACEHOLDER: remove slot covers, seat it in the top PCIe slot, connect power." },
  { title: "Connect the cables", part: null,
    body: "PLACEHOLDER: 24-pin, CPU power, front panel, fans." },
  { title: "First boot and setup", part: null,
    body: "PLACEHOLDER: enter the BIOS, enable XMP/EXPO, install the operating system and drivers." },
];

const KEY = "pc-evolution-guide";
const done = new Set(JSON.parse(localStorage.getItem(KEY) || "[]"));

const list = document.getElementById("steps");
const toc = document.getElementById("guide-toc");

// Text still starting with "PLACEHOLDER:" gets the editor's TK mark.
const tk = (s) => (s.startsWith("PLACEHOLDER:") ? `<span class="placeholder">${s.slice(12).trim()}</span>` : s);
const num = (i) => String(i + 1).padStart(2, "0");

list.innerHTML = steps
  .map((s, i) => `<article class="step" id="step-${i + 1}">
    <span class="num">${num(i)}</span>
    <div>
      <h3>${s.title}</h3>
      <p>${tk(s.body)}</p>
      <div class="step-foot">
        <label><input type="checkbox" data-i="${i}"> Done</label>
        ${s.part ? `<a href="explore.html?part=${s.part}">View in 3D &rarr;</a>` : ""}
      </div>
    </div>
  </article>`)
  .join("");
toc.innerHTML = steps.map((s, i) => `<li><a href="#step-${i + 1}">${num(i)} ${s.title}</a></li>`).join("");

function refresh() {
  list.querySelectorAll("input[type=checkbox]").forEach((cb) => {
    const on = done.has(+cb.dataset.i);
    cb.checked = on;
    cb.closest(".step").classList.toggle("done", on);
    toc.children[+cb.dataset.i].firstElementChild.classList.toggle("done", on);
  });
  document.getElementById("guide-count").textContent = `${done.size} of ${steps.length} steps done`;
  document.getElementById("guide-bar").style.width = `${(done.size / steps.length) * 100}%`;
}

list.addEventListener("change", (e) => {
  const i = +e.target.dataset.i;
  e.target.checked ? done.add(i) : done.delete(i);
  localStorage.setItem(KEY, JSON.stringify([...done]));
  refresh();
});
refresh();
