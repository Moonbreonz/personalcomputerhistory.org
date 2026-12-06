// Show script errors on screen instead of a stuck loading message.
window.addEventListener("error", (e) => {
  const l = document.getElementById("loading");
  if (l) l.textContent = "Error: " + e.message;
});
