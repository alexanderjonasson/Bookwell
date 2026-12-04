// Inline in <head> so the theme is set before the first paint. A saved
// choice wins, otherwise it follows the system setting.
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
