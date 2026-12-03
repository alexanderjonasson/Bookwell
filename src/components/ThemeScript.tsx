// Picks light or dark mode before the page is drawn, so it never flashes the
// wrong theme: a choice saved with the theme button wins, otherwise the
// system setting is followed (and followed live if it changes).
// It has to be plain inline JavaScript in <head>, before React loads.
const script = `(() => {
  const root = document.documentElement;
  const system = window.matchMedia("(prefers-color-scheme: dark)");
  const apply = () => {
    let saved = null;
    try { saved = localStorage.getItem("theme"); } catch {}
    const dark = saved === "dark" || (saved !== "light" && system.matches);
    root.classList.toggle("dark", dark);
  };
  apply();
  system.addEventListener("change", apply);
})();`;

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
