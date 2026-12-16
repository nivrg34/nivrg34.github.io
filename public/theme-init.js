(function () {
  var themes = ["sage", "midnight", "ocean", "plum", "black", "white"];
  var preference = "ocean";
  try {
    var storedPreference = localStorage.getItem("handy-tools-theme");
    if (storedPreference === "system" || themes.indexOf(storedPreference) !== -1) {
      preference = storedPreference;
    }
    document.documentElement.dataset.theme =
      preference === "system"
        ? window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "midnight"
          : "sage"
        : preference;
    document.documentElement.dataset.themePreference = preference;
  } catch {
    document.documentElement.dataset.theme = "ocean";
    document.documentElement.dataset.themePreference = "ocean";
  }
})();
