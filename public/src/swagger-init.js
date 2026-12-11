window.addEventListener('DOMContentLoaded', () => {
  window.ui = SwaggerUIBundle({
    url: './docs.json',
    dom_id: '#swagger-ui',
    deepLinking: true,
    displayRequestDuration: true,
    filter: true,
    supportedSubmitMethods: ['get'], // Restricts "Try it out" to read-only GET requests
    validatorUrl: null,
    presets: [
      SwaggerUIBundle.presets.apis,
      SwaggerUIStandalonePreset
    ],
    layout: 'BaseLayout'
  });
});

 document.addEventListener("DOMContentLoaded", () => {
  const rootEl = document.documentElement;
  const themeBtn = document.getElementById("theme-toggle");
  const cbBtn = document.getElementById("cb-toggle");

  // 1. Initialize Light / Dark Mode
  const savedTheme = localStorage.getItem("psgc-docs-theme");
  if (savedTheme === "light") {
    rootEl.classList.remove("dark-mode");
    themeBtn.textContent = "🌙 Dark Mode";
  }

  themeBtn.addEventListener("click", () => {
    const isDark = rootEl.classList.toggle("dark-mode");
    themeBtn.textContent = isDark ? "☀️ Light Mode" : "🌙 Dark Mode";
    localStorage.setItem("psgc-docs-theme", isDark ? "dark" : "light");
  });

  // 2. Initialize Color Blind Mode
  const savedCB = localStorage.getItem("psgc-docs-colorblind");
  if (savedCB === "true") {
    rootEl.classList.add("color-blind");
    cbBtn.setAttribute("aria-pressed", "true");
    cbBtn.textContent = "👁️ Color Blind: On";
  }

  cbBtn.addEventListener("click", () => {
    const isCB = rootEl.classList.toggle("color-blind");
    cbBtn.setAttribute("aria-pressed", String(isCB));
    cbBtn.textContent = isCB ? "👁️ Color Blind: On" : "👁️ Color Blind: Off";
    localStorage.setItem("psgc-docs-colorblind", String(isCB));
  });
});
