(function () {
  var savedTheme = localStorage.getItem("ejudge_tracker_theme") || "dark";
  document.documentElement.setAttribute("data-theme", savedTheme);
})();
