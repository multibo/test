try {
  var introPrefs = JSON.parse(localStorage.getItem("propertyOS_intro_preferences_v1") || "{}");
  if (introPrefs.enabled !== false && !sessionStorage.getItem("propertyOS_launched")) {
    document.documentElement.classList.add("launching");
    sessionStorage.setItem("propertyOS_launched", "1");
  }
} catch (e) {}
