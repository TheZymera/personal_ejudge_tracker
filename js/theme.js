/* УПРАВЛЕНИЕ ТЕМОЙ (ИЗНАЧАЛЬНО ТЁМНАЯ) */
const STORAGE_KEY_THEME = "ejudge_tracker_theme";
const themeSwitchBtn = document.getElementById("themeSwitch");
const metaThemeColor = document.getElementById("metaThemeColor");

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem(STORAGE_KEY_THEME, theme);
  if (metaThemeColor) {
    metaThemeColor.setAttribute("content", theme === "dark" ? "#0e0e12" : "#f6f6f2");
  }
}

applyTheme(localStorage.getItem(STORAGE_KEY_THEME) || "dark");

themeSwitchBtn.addEventListener("click", () => {
  const current = document.documentElement.getAttribute("data-theme") || "dark";
  applyTheme(current === "dark" ? "light" : "dark");
});
