try {
  var vp = JSON.parse(localStorage.getItem("propertyOS_visual_preferences_v1") || "null");
  var t =
    vp && vp.version === 1
      ? vp.theme
      : (JSON.parse(localStorage.getItem("propertyOS_wallet_v2") || "{}").settings || {}).theme;
  if (t === "light" || t === "dark") document.documentElement.dataset.theme = t;
} catch (e) {}
