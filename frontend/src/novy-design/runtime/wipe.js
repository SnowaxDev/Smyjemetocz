/* Přechod mezi stránkami: kruhová „vodní“ clona od místa kliknutí (z původního motion.js). */
let wipe = null;
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function el() {
  if (!wipe || !wipe.isConnected) {
    wipe = document.querySelector(".mo-wipe");
    if (!wipe) {
      wipe = document.createElement("div");
      wipe.className = "mo-wipe";
      wipe.setAttribute("aria-hidden", "true");
      document.body.appendChild(wipe);
    }
  }
  return wipe;
}

/** Zakryje stránku a po dokončení zavolá go(). Při omezeném pohybu rovnou. */
export function wipeIn(x, y, go) {
  if (reduced()) { go(); return; }
  const w = el();
  w.style.setProperty("--x", x + "px");
  w.style.setProperty("--y", y + "px");
  w.classList.add("is-full");
  setTimeout(go, 520);
}

/** Odkryje novou stránku. */
export function wipeOut() {
  const w = el();
  if (!w.classList.contains("is-full")) return;
  requestAnimationFrame(() => requestAnimationFrame(() => w.classList.remove("is-full")));
}
