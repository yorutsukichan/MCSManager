/**
 * Pre-paint theme boot script (DESIGN.md §9.5).
 * Reads stored theme & derived CSS variables from localStorage before first paint
 * so there is no flash of default theme when custom colors or dark mode are active.
 */
export function ThemeBoot() {
  const script = `
(function() {
  try {
    var root = document.documentElement;
    var mode = localStorage.getItem("mcsm:theme") || "auto";
    var prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    var isDark = mode === "dark" || (mode === "auto" && prefersDark);
    root.setAttribute("data-theme", isDark ? "dark" : "light");
    root.style.colorScheme = isDark ? "dark" : "light";

    var raw = localStorage.getItem("mcsm:appearance-cache");
    if (raw) {
      var cached = JSON.parse(raw);
      if (cached && cached.scheme) {
        root.setAttribute("data-theme", cached.scheme);
        root.style.colorScheme = cached.scheme;
      }
      if (cached && cached.vars && typeof cached.vars === "object") {
        Object.keys(cached.vars).forEach(function(k) {
          root.style.setProperty(k, cached.vars[k]);
        });
      }
      if (cached && cached.bgImageCss) {
        root.style.setProperty("--bg-image", cached.bgImageCss);
        root.setAttribute("data-bg-image", "true");
        root.setAttribute("data-glass", "true");
      }
    }
  } catch (e) {}
})();
`;
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
